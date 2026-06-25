/**
 * Purchases service — purchase orders to suppliers and their goods-receipt.
 *
 * Flow:
 *   create  -> a PO (status: ordered) with line items + computed totals.
 *   receive -> set receivedQty per line; bump product stock for the received
 *              delta; status becomes partial or received; supplier's
 *              outstandingBalance rises by the bill value on first full receipt.
 *   payment -> record a supplier payment; lowers outstandingBalance + amountDue.
 *
 * Every query is tenant-scoped. PO numbers are gap-free via the Counter util.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { formatNumber } = require('../../utils/sequence');
const { Purchase, Product, Supplier } = require('../../models');
const { PURCHASE_STATUS, PAYMENT_MODE_VALUES } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

async function getPurchases(tenantId, query = {}) {
  const { supplier, status, sort = '-createdAt', page = 1, limit = 25 } = query;
  const filter = { tenantId: oid(tenantId) };
  if (supplier) filter.supplier = oid(supplier);
  if (status) filter.status = status;

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total] = await Promise.all([
    Purchase.find(filter)
      .populate('supplier', 'name phone')
      .sort(sort).skip(skip).limit(lim)
      .select('poNumber supplier grandTotal amountPaid amountDue paymentStatus status expectedDate receivedDate createdAt items')
      .lean(),
    Purchase.countDocuments(filter),
  ]);

  return {
    rows: rows.map((p) => ({ ...p, itemCount: p.items?.length || 0, items: undefined })),
    total, page: parseInt(page), pages: Math.ceil(total / lim), perPage: lim,
  };
}

async function getPurchase(tenantId, id) {
  const purchase = await Purchase.findOne({ tenantId, _id: id })
    .populate('supplier', 'name phone gstin address')
    .populate('createdBy', 'name')
    .lean();
  if (!purchase) throw ApiError.notFound('Purchase not found');
  return purchase;
}

// Build line items from input, snapshotting product name/sku + computing totals.
async function buildItems(tenantId, inputItems) {
  if (!inputItems || inputItems.length === 0) throw ApiError.badRequest('Add at least one item');
  const ids = inputItems.map((i) => oid(i.product));
  const products = await Product.find({ tenantId, _id: { $in: ids } }).lean();
  const map = {};
  products.forEach((p) => { map[p._id.toString()] = p; });

  let subTotal = 0; let totalTax = 0;
  const items = inputItems.map((inp) => {
    const prod = map[inp.product];
    if (!prod) throw ApiError.notFound(`Product not found: ${inp.product}`);
    const orderedQty = Math.max(1, parseInt(inp.orderedQty) || 1);
    const costPrice = Number(inp.costPrice) || prod.costPrice || 0;
    const taxRate = inp.taxRate != null ? Number(inp.taxRate) : (prod.gstRate || 0);
    const base = orderedQty * costPrice;
    const taxAmount = Math.round((taxRate / 100) * base * 100) / 100;
    subTotal += base; totalTax += taxAmount;
    return {
      product: prod._id, name: prod.name, sku: prod.sku,
      orderedQty, receivedQty: 0, costPrice, taxRate, taxAmount,
      lineTotal: Math.round((base + taxAmount) * 100) / 100,
      batchNumber: inp.batchNumber || undefined,
      expiryDate: inp.expiryDate || undefined,
    };
  });

  return { items, subTotal: Math.round(subTotal * 100) / 100, totalTax: Math.round(totalTax * 100) / 100 };
}

async function createPurchase(tenantId, userId, input) {
  const { supplier, items: inputItems, expectedDate, notes } = input;
  const supplierDoc = await Supplier.findOne({ tenantId, _id: supplier });
  if (!supplierDoc) throw ApiError.notFound('Supplier not found');

  const { items, subTotal, totalTax } = await buildItems(tenantId, inputItems);
  const grandTotal = Math.round((subTotal + totalTax) * 100) / 100;
  const poNumber = await formatNumber(tenantId, 'purchase', 'PO');

  const purchase = await Purchase.create({
    tenantId, poNumber, supplier,
    items, subTotal, totalTax, grandTotal,
    amountDue: grandTotal, amountPaid: 0, paymentStatus: 'unpaid',
    status: PURCHASE_STATUS.ORDERED,
    expectedDate: expectedDate || undefined,
    createdBy: userId, notes,
  });

  return getPurchase(tenantId, purchase._id);
}

/**
 * Receive goods. `receipts` = [{ itemId, receivedQty, batchNumber?, expiryDate? }].
 * Bumps product stock by the *delta* received since last time, so receiving can
 * be partial and repeated safely. On first transition out of 'ordered' the
 * supplier's outstandingBalance is raised by the bill value.
 */
async function receivePurchase(tenantId, id, receipts) {
  const purchase = await Purchase.findOne({ tenantId, _id: id });
  if (!purchase) throw ApiError.notFound('Purchase not found');
  if (purchase.status === PURCHASE_STATUS.CANCELLED) throw ApiError.badRequest('This PO was cancelled');
  if (purchase.status === PURCHASE_STATUS.RECEIVED) throw ApiError.badRequest('This PO is already fully received');

  const byId = {};
  (receipts || []).forEach((r) => { byId[r.itemId] = r; });

  let stockChanged = false;
  for (const item of purchase.items) {
    const r = byId[item._id.toString()];
    if (!r) continue;
    const newReceived = Math.min(item.orderedQty, Math.max(0, parseInt(r.receivedQty) || 0));
    const delta = newReceived - item.receivedQty;
    if (delta !== 0) {
      await Product.updateOne(
        { tenantId, _id: item.product, trackInventory: true },
        { $inc: { stock: delta } }
      );
      stockChanged = true;
    }
    item.receivedQty = newReceived;
    if (r.batchNumber) item.batchNumber = r.batchNumber;
    if (r.expiryDate) item.expiryDate = r.expiryDate;
  }

  // Recompute status from line receipts.
  const allReceived = purchase.items.every((it) => it.receivedQty >= it.orderedQty);
  const anyReceived = purchase.items.some((it) => it.receivedQty > 0);
  const wasUnreceived = purchase.status === PURCHASE_STATUS.ORDERED || purchase.status === PURCHASE_STATUS.DRAFT;

  purchase.status = allReceived
    ? PURCHASE_STATUS.RECEIVED
    : (anyReceived ? PURCHASE_STATUS.PARTIAL : purchase.status);
  if (allReceived) purchase.receivedDate = new Date();

  await purchase.save();

  // Raise supplier dues the first time goods start arriving (once per PO).
  if (stockChanged && wasUnreceived && anyReceived) {
    await Supplier.updateOne(
      { tenantId, _id: purchase.supplier },
      { $inc: { outstandingBalance: purchase.amountDue } }
    );
  }

  return getPurchase(tenantId, purchase._id);
}

async function recordPayment(tenantId, id, { amount, mode = 'cash', reference }) {
  const amt = Number(amount);
  if (!amt || amt <= 0) throw ApiError.badRequest('Enter a payment amount greater than zero');
  if (!PAYMENT_MODE_VALUES.includes(mode)) throw ApiError.badRequest(`Unknown payment mode: ${mode}`);

  const purchase = await Purchase.findOne({ tenantId, _id: id });
  if (!purchase) throw ApiError.notFound('Purchase not found');

  const pay = Math.min(amt, purchase.amountDue);
  purchase.payments.push({ mode, amount: amt, reference, paidAt: new Date() });
  purchase.amountPaid = Math.round((purchase.amountPaid + amt) * 100) / 100;
  purchase.amountDue = Math.max(0, Math.round((purchase.amountDue - amt) * 100) / 100);
  purchase.paymentStatus = purchase.amountDue <= 0 ? 'paid' : (purchase.amountPaid > 0 ? 'partial' : 'unpaid');
  await purchase.save();

  // Lower what we owe the supplier.
  await Supplier.updateOne(
    { tenantId, _id: purchase.supplier },
    { $inc: { outstandingBalance: -pay } }
  );

  return getPurchase(tenantId, purchase._id);
}

async function cancelPurchase(tenantId, id) {
  const purchase = await Purchase.findOne({ tenantId, _id: id });
  if (!purchase) throw ApiError.notFound('Purchase not found');
  if (purchase.status === PURCHASE_STATUS.RECEIVED || purchase.status === PURCHASE_STATUS.PARTIAL) {
    throw ApiError.badRequest('Cannot cancel a PO that has already received goods');
  }
  purchase.status = PURCHASE_STATUS.CANCELLED;
  await purchase.save();
  return getPurchase(tenantId, purchase._id);
}

module.exports = {
  getPurchases, getPurchase, createPurchase, receivePurchase, recordPayment, cancelPurchase,
};

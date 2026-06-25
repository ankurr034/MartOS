/**
 * POS service — the cashier's speed layer.
 *
 * Design notes:
 * - Every sale snapshots product details (name/sku/price/cost) so editing a
 *   product later never rewrites history.
 * - Invoice numbers are tenant-scoped, gap-free via the atomic Counter.
 * - Stock is decremented on sale; returns put it back.
 * - Loyalty points are earned on paid sales; redeemed as a payment mode.
 * - Credit/khata sales set amountDue > 0 and update the customer's balance.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { formatNumber } = require('../../utils/sequence');
const {
  Sale, Product, Customer, User,
} = require('../../models');
const {
  SALE_STATUS, PAYMENT_MODE_VALUES, PAYMENT_STATUS, DISCOUNT_TYPES,
} = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

// ─── Search ──────────────────────────────────────────────────────────────────

async function searchProducts(tenantId, q) {
  if (!q || q.trim().length < 1) {
    // Return the first 30 active products sorted by name.
    return Product.find({ tenantId, isActive: true })
      .select('name sku barcode sellingPrice costPrice mrp stock unit gstRate priceIncludesTax category')
      .populate('category', 'name')
      .sort('name')
      .limit(30)
      .lean({ virtuals: true });
  }

  const term = escapeRegex(q.trim());
  const isBarcode = /^\d{8,}$/.test(q.trim());

  // If the query looks like a barcode, do an exact match first.
  if (isBarcode) {
    const exact = await Product.findOne({ tenantId, barcode: q.trim(), isActive: true })
      .select('name sku barcode sellingPrice costPrice mrp stock unit gstRate priceIncludesTax category')
      .populate('category', 'name')
      .lean({ virtuals: true });
    if (exact) return [exact];
  }

  return Product.find({
    tenantId,
    isActive: true,
    $or: [
      { name: { $regex: term, $options: 'i' } },
      { sku: { $regex: term, $options: 'i' } },
      { barcode: { $regex: term, $options: 'i' } },
    ],
  })
    .select('name sku barcode sellingPrice costPrice mrp stock unit gstRate priceIncludesTax category')
    .populate('category', 'name')
    .sort('name')
    .limit(30)
    .lean({ virtuals: true });
}

// ─── Hold / Retrieve ─────────────────────────────────────────────────────────

async function holdBill(tenantId, userId, bill) {
  const sale = await Sale.create({
    tenantId,
    invoiceNumber: 'HOLD-' + Date.now().toString(36).toUpperCase(),
    cashier: userId,
    items: bill.items || [],
    customer: bill.customer || null,
    subTotal: bill.subTotal || 0,
    grandTotal: bill.grandTotal || 0,
    payments: [],
    amountPaid: 0,
    paymentStatus: 'unpaid',
    status: SALE_STATUS.HELD,
    notes: bill.note || '',
  });
  return sale;
}

async function getHeldBills(tenantId) {
  return Sale.find({ tenantId, status: SALE_STATUS.HELD })
    .populate('customer', 'name phone address')
    .sort('-createdAt')
    .limit(20)
    .lean();
}

async function deleteHeldBill(tenantId, billId) {
  const bill = await Sale.findOneAndDelete({ tenantId, _id: billId, status: SALE_STATUS.HELD });
  if (!bill) throw ApiError.notFound('Held bill not found');
  return bill;
}

// ─── Create Sale ─────────────────────────────────────────────────────────────

/**
 * Create a completed POS sale. `input` from the cashier screen:
 * {
 *   customer? : ObjectId,
 *   items     : [{ product, name?, sku?, quantity, unitPrice? }],
 *   discounts? : [{ type:'percentage'|'flat', value, applyTo?: 'all'|'item'|itemIndex }],
 *   payments   : [{ mode, amount, reference? }],
 *   redeemPoints? : number (loyalty points to redeem),
 *   note?
 * }
 */
async function createSale(tenantId, cashierId, input) {
  const { items: inputItems, discounts, payments, redeemPoints, note, customer: customerId } = input;

  if (!inputItems || inputItems.length === 0) throw ApiError.badRequest('Add at least one item');

  // 1) Resolve products from DB (fetch current price if not overridden).
  const productIds = inputItems.map((i) => oid(i.product));
  const productsArr = await Product.find({ tenantId, _id: { $in: productIds } })
    .populate('category', 'name')
    .lean();
  const productMap = {};
  productsArr.forEach((p) => { productMap[p._id.toString()] = p; });

  // 2) Build sale items with snapshots.
  const saleItems = [];
  let subTotal = 0;

  for (const inp of inputItems) {
    const prod = productMap[inp.product];
    if (!prod) throw ApiError.notFound(`Product not found: ${inp.product}`);
    if (prod.trackInventory && prod.stock < (inp.quantity || 1)) {
      throw ApiError.badRequest(`Not enough stock for "${prod.name}" (${prod.stock} left)`);
    }

    const qty = Math.max(1, parseInt(inp.quantity) || 1);
    const unitPrice = inp.unitPrice || prod.sellingPrice;
    const costPrice = prod.costPrice;
    const lineBase = qty * unitPrice;
    const gstRate = prod.gstRate || 0;

    saleItems.push({
      product: prod._id,
      variantId: inp.variantId || undefined,
      batchNumber: inp.batchNumber || undefined,
      name: prod.name,
      sku: prod.sku,
      hsnCode: prod.hsnCode,
      quantity: qty,
      unitPrice,
      costPrice,
      discount: {},
      taxRate: gstRate,
      taxAmount: 0,
      lineTotal: lineBase,
    });

    subTotal += lineBase;
  }

  // 3) Apply per-item discounts from the cart inputs.
  let totalDiscount = 0;
  for (let idx = 0; idx < saleItems.length; idx += 1) {
    const inp = inputItems[idx];
    if (inp.discountValue && inp.discountValue > 0) {
      const dType = inp.discountType === 'percentage' ? 'percentage' : 'flat';
      const dAmount = dType === 'percentage'
        ? (inp.discountValue / 100) * saleItems[idx].lineTotal
        : Number(inp.discountValue);
      const rounded = Math.round(dAmount * 100) / 100;
      saleItems[idx].discount = { type: dType, value: Number(inp.discountValue), amount: rounded };
      saleItems[idx].lineTotal = Math.max(0, saleItems[idx].lineTotal - rounded);
      totalDiscount += rounded;
    }
  }

  // 3b) Bill-level discount (applied as a second pass).
  if (input.billDiscount && input.billDiscount.value > 0) {
    const bd = input.billDiscount;
    const bdAmount = bd.type === 'percentage'
      ? (bd.value / 100) * saleItems.reduce((s, it) => s + it.lineTotal, 0)
      : Number(bd.value);
    const bdRounded = Math.round(bdAmount * 100) / 100;
    totalDiscount += bdRounded;
    // Spread bill discount proportionally across items.
    const itemTotal = saleItems.reduce((s, it) => s + it.lineTotal, 0) || 1;
    for (const item of saleItems) {
      const share = (item.lineTotal / itemTotal) * bdRounded;
      item.lineTotal = Math.round((item.lineTotal - share) * 100) / 100;
      const existing = item.discount?.amount || 0;
      item.discount = { type: bd.type, value: bd.value, amount: Math.round((existing + share) * 100) / 100 };
    }
  }

  // 4) Calculate tax.
  let totalTax = 0;
  for (const item of saleItems) {
    if (item.taxRate > 0) {
      // Tax applied on discounted line total.
      item.taxAmount = Math.round((item.taxRate / 100) * item.lineTotal * 100) / 100;
      item.lineTotal += item.taxAmount;
      totalTax += item.taxAmount;
    }
  }

  // 5) Grand total.
  const beforeRound = saleItems.reduce((sum, it) => sum + it.lineTotal, 0);
  const roundOff = Math.round(beforeRound) - beforeRound;
  const grandTotal = Math.round(beforeRound);

  // 6) Validate payments.
  if (!payments || payments.length === 0) throw ApiError.badRequest('Select a payment mode');
  let amountPaid = 0;
  for (const pmt of payments) {
    if (!PAYMENT_MODE_VALUES.includes(pmt.mode)) throw ApiError.badRequest(`Unknown payment mode: ${pmt.mode}`);
    amountPaid += Number(pmt.amount) || 0;
  }
  amountPaid = Math.round(amountPaid * 100) / 100;

  // Loyalty points redemption — treat as a discount-to-payment.
  let loyaltyRedeemed = 0;
  if (redeemPoints && Number(redeemPoints) > 0 && customerId) {
    const cust = await Customer.findOne({ tenantId, _id: customerId });
    if (cust) {
      // Each point = ₹1 (configurable in tenant settings; simplify here).
      const toRedeem = Math.min(Number(redeemPoints), cust.loyaltyPoints, grandTotal - amountPaid);
      if (toRedeem > 0) {
        loyaltyRedeemed = Math.round(toRedeem);
        amountPaid += loyaltyRedeemed;
      }
    }
  }

  // 7) Determine payment status.
  const changeReturned = Math.max(0, amountPaid - grandTotal);
  const amountDue = Math.max(0, grandTotal - amountPaid);
  let paymentStatus = 'paid';
  if (amountDue > 0 && amountPaid > 0) paymentStatus = 'partial';
  else if (amountDue > 0 && amountPaid === 0 && payments.some((p) => p.mode === 'credit')) paymentStatus = 'unpaid';

  // Credit/khata sale: update customer's creditBalance.
  if (amountDue > 0 && customerId) {
    await Customer.updateOne(
      { tenantId, _id: customerId },
      { $inc: { creditBalance: amountDue } }
    );
  }

  // Loyalty points earned (1 point per ₹100, rounded down).
  let loyaltyEarned = 0;
  if (customerId) {
    loyaltyEarned = Math.floor(grandTotal / 100);
  }

  // 8) Create sale with atomically incremented invoice number.
  const invoiceNumber = await formatNumber(tenantId, 'invoice', 'INV');

  const sale = await Sale.create({
    tenantId,
    invoiceNumber,
    customer: customerId || null,
    cashier: cashierId,
    items: saleItems,
    subTotal,
    billDiscount: input.billDiscount
      ? { type: input.billDiscount.type || 'flat', value: input.billDiscount.value || 0, amount: totalDiscount }
      : { type: 'flat', value: 0, amount: 0 },
    totalDiscount,
    totalTax,
    roundOff,
    grandTotal,
    payments: payments.map((p) => ({
      mode: p.mode,
      amount: Number(p.amount),
      reference: p.reference || undefined,
      paidAt: new Date(),
    })),
    amountPaid: Math.min(amountPaid, grandTotal),
    changeReturned,
    amountDue,
    paymentStatus,
    loyaltyPointsEarned: loyaltyEarned,
    loyaltyPointsRedeemed: loyaltyRedeemed,
    status: SALE_STATUS.COMPLETED,
    notes: note || '',
  });

  // 9) Update customer stats.
  if (customerId) {
    await Customer.updateOne(
      { tenantId, _id: customerId },
      {
        $inc: {
          loyaltyPoints: loyaltyEarned - loyaltyRedeemed,
          totalSpent: grandTotal,
          totalOrders: 1,
        },
        $set: { lastPurchaseAt: new Date() },
      }
    );
  }

  // 10) Deduct stock.
  for (const inp of inputItems) {
    await Product.updateOne(
      { tenantId, _id: inp.product, trackInventory: true },
      { $inc: { stock: -(inp.quantity || 1) } }
    );
  }

  // 11) Return with populated customer + cashier for the receipt screen.
  return Sale.findById(sale._id)
    .populate('customer', 'name phone address')
    .populate('cashier', 'name')
    .lean();
}

// ─── Return / Refund ─────────────────────────────────────────────────────────

async function returnSale(tenantId, originalId, cashierId) {
  const original = await Sale.findOne({ tenantId, _id: originalId, status: SALE_STATUS.COMPLETED });
  if (!original) throw ApiError.notFound('Sale not found');

  // Re-stock the items.
  for (const item of original.items) {
    await Product.updateOne(
      { tenantId, _id: item.product, trackInventory: true },
      { $inc: { stock: item.quantity } }
    );
  }

  // Reverse customer stats.
  if (original.customer) {
    await Customer.updateOne(
      { tenantId, _id: original.customer },
      { $inc: {
        loyaltyPoints: -original.loyaltyPointsEarned,
        totalSpent: -original.grandTotal,
        totalOrders: -1,
      } }
    );
  }

  // Mark original as returned, create a return record.
  original.status = SALE_STATUS.RETURNED;
  await original.save();

  const returnInvoice = await formatNumber(tenantId, 'invoice', 'RET');

  const refund = await Sale.create({
    tenantId,
    invoiceNumber: returnInvoice,
    customer: original.customer,
    cashier: cashierId,
    items: original.items.map((it) => ({
      product: it.product, variantId: it.variantId, batchNumber: it.batchNumber,
      name: it.name, sku: it.sku, hsnCode: it.hsnCode,
      quantity: it.quantity, // original qty; status=refunded conveys meaning
      unitPrice: it.unitPrice, costPrice: it.costPrice,
      discount: it.discount || {}, taxRate: it.taxRate, taxAmount: 0,
      lineTotal: 0,
    })),
    subTotal: 0,
    grandTotal: 0,
    totalTax: 0,
    totalDiscount: 0,
    roundOff: 0,
    billDiscount: { type: 'flat', value: 0, amount: 0 },
    payments: [{ mode: 'cash', amount: 0 }],
    amountPaid: 0,
    changeReturned: 0,
    amountDue: 0,
    paymentStatus: 'paid',
    loyaltyPointsEarned: 0,
    loyaltyPointsRedeemed: 0,
    status: SALE_STATUS.REFUNDED,
    originalSale: original._id,
    notes: `Refund for ${original.invoiceNumber}. Original amount: ₹${original.grandTotal}`,
  });

  return Sale.findById(refund._id)
    .populate('customer', 'name phone')
    .populate('cashier', 'name')
    .lean();
}

// ─── Daily Cash Summary ──────────────────────────────────────────────────────

async function getDailySummary(tenantId) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  const [sales, heldBills] = await Promise.all([
    Sale.find({
      tenantId,
      status: { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.REFUNDED] },
      createdAt: { $gte: todayStart, $lt: tomorrowStart },
    }).lean(),
    Sale.countDocuments({ tenantId, status: SALE_STATUS.HELD }),
  ]);

  let totalSales = 0;
  let totalRefunds = 0;
  const byMode = {};

  for (const sale of sales) {
    if (sale.status === SALE_STATUS.REFUNDED) {
      totalRefunds += Math.abs(sale.grandTotal);
    } else {
      totalSales += sale.grandTotal;
    }
    for (const pmt of sale.payments) {
      byMode[pmt.mode] = (byMode[pmt.mode] || 0) + pmt.amount;
    }
  }

  return {
    date: todayStart.toISOString().slice(0, 10),
    orderCount: sales.filter((s) => s.status === SALE_STATUS.COMPLETED).length,
    totalSales,
    totalRefunds,
    netCash: totalSales - totalRefunds,
    byMode,
    heldBills,
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function escapeRegex(s) {
  return (s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  searchProducts,
  holdBill, getHeldBills, deleteHeldBill,
  createSale,
  returnSale,
  getDailySummary,
};

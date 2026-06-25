/**
 * Sales & Reports service — read-only over the Sale collection.
 * Sales themselves are created by the POS module; here we list, inspect, and
 * aggregate them for reports. Every query is tenant-scoped.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { Sale } = require('../../models');
const { SALE_STATUS } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

function dayRange(from, to) {
  const out = {};
  if (from) { const d = new Date(from); d.setHours(0, 0, 0, 0); out.$gte = d; }
  if (to) { const d = new Date(to); d.setHours(23, 59, 59, 999); out.$lte = d; }
  return out;
}

async function getSales(tenantId, query = {}) {
  const {
    from, to, status, paymentStatus, cashier, customer,
    sort = '-createdAt', page = 1, limit = 25,
  } = query;

  const filter = { tenantId: oid(tenantId) };
  // Default to "real" bills (completed/returned/refunded), never held drafts.
  filter.status = status
    ? status
    : { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.RETURNED, SALE_STATUS.REFUNDED] };
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (cashier) filter.cashier = oid(cashier);
  if (customer) filter.customer = oid(customer);

  const range = dayRange(from, to);
  if (range.$gte || range.$lte) filter.createdAt = range;

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total, totalsRow] = await Promise.all([
    Sale.find(filter)
      .populate('customer', 'name phone')
      .populate('cashier', 'name')
      .sort(sort).skip(skip).limit(lim)
      .select('invoiceNumber customer cashier grandTotal amountPaid amountDue paymentStatus status createdAt items')
      .lean(),
    Sale.countDocuments(filter),
    Sale.aggregate([
      { $match: { ...filter, status: SALE_STATUS.COMPLETED } },
      { $group: { _id: null, sales: { $sum: '$grandTotal' }, due: { $sum: '$amountDue' } } },
    ]),
  ]);

  return {
    rows: rows.map((s) => ({ ...s, itemCount: s.items?.length || 0, items: undefined })),
    total,
    page: parseInt(page),
    pages: Math.ceil(total / lim),
    perPage: lim,
    totals: { sales: totalsRow[0]?.sales || 0, due: totalsRow[0]?.due || 0 },
  };
}

async function getSale(tenantId, id) {
  const sale = await Sale.findOne({ tenantId, _id: id })
    .populate('customer', 'name phone email')
    .populate('cashier', 'name')
    .lean();
  if (!sale) throw ApiError.notFound('Sale not found');
  return sale;
}

// Revenue + COGS + profit + order count for a date range (mirrors dashboard).
async function getSummaryReport(tenantId, query = {}) {
  const range = dayRange(query.from, query.to);
  const createdAt = {};
  if (range.$gte) createdAt.$gte = range.$gte;
  if (range.$lte) createdAt.$lte = range.$lte;

  const match = { tenantId: oid(tenantId), status: SALE_STATUS.COMPLETED };
  if (createdAt.$gte || createdAt.$lte) match.createdAt = createdAt;

  const [row] = await Sale.aggregate([
    { $match: match },
    {
      $project: {
        grandTotal: 1, totalTax: 1, totalDiscount: 1,
        cogs: {
          $sum: {
            $map: { input: '$items', as: 'it', in: { $multiply: ['$$it.costPrice', '$$it.quantity'] } },
          },
        },
      },
    },
    {
      $group: {
        _id: null,
        revenue: { $sum: '$grandTotal' },
        tax: { $sum: '$totalTax' },
        discount: { $sum: '$totalDiscount' },
        cogs: { $sum: '$cogs' },
        orders: { $sum: 1 },
      },
    },
  ]);

  const revenue = row?.revenue || 0;
  const cogs = row?.cogs || 0;
  return {
    revenue,
    cogs,
    grossProfit: revenue - cogs,
    tax: row?.tax || 0,
    discount: row?.discount || 0,
    orders: row?.orders || 0,
    avgOrderValue: row?.orders ? Math.round(revenue / row.orders) : 0,
  };
}

// GST report: taxable value + tax collected, grouped by GST slab.
async function getGstReport(tenantId, query = {}) {
  const range = dayRange(query.from, query.to);
  const createdAt = {};
  if (range.$gte) createdAt.$gte = range.$gte;
  if (range.$lte) createdAt.$lte = range.$lte;

  const match = { tenantId: oid(tenantId), status: SALE_STATUS.COMPLETED };
  if (createdAt.$gte || createdAt.$lte) match.createdAt = createdAt;

  const rows = await Sale.aggregate([
    { $match: match },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.taxRate',
        taxable: { $sum: { $subtract: ['$items.lineTotal', '$items.taxAmount'] } },
        tax: { $sum: '$items.taxAmount' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const slabs = rows.map((r) => ({
    gstRate: r._id || 0,
    taxableValue: Math.round(r.taxable * 100) / 100,
    // Split into CGST + SGST (intra-state — the common case for a local mart).
    cgst: Math.round((r.tax / 2) * 100) / 100,
    sgst: Math.round((r.tax / 2) * 100) / 100,
    totalTax: Math.round(r.tax * 100) / 100,
  }));

  const totals = slabs.reduce(
    (acc, s) => ({
      taxableValue: acc.taxableValue + s.taxableValue,
      totalTax: acc.totalTax + s.totalTax,
    }),
    { taxableValue: 0, totalTax: 0 }
  );

  return { slabs, totals };
}

module.exports = { getSales, getSale, getSummaryReport, getGstReport };

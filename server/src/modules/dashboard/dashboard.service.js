/**
 * Dashboard aggregations — every query is scoped by tenantId so one shop never
 * sees another's numbers. Returns one bundle the frontend renders directly.
 */
const mongoose = require('mongoose');
const { Sale, Product, Customer } = require('../../models');
const { SALE_STATUS } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

// Revenue + COGS (cost of goods sold) + order count for a date range.
async function rangeTotals(tenantId, start, end) {
  const createdAt = { $gte: start };
  if (end) createdAt.$lt = end;

  const [row] = await Sale.aggregate([
    { $match: { tenantId: oid(tenantId), status: SALE_STATUS.COMPLETED, createdAt } },
    {
      $project: {
        grandTotal: 1,
        // sum(item.costPrice * item.quantity) across the bill's items
        cogs: {
          $sum: {
            $map: {
              input: '$items',
              as: 'it',
              in: { $multiply: ['$$it.costPrice', '$$it.quantity'] },
            },
          },
        },
      },
    },
    { $group: { _id: null, revenue: { $sum: '$grandTotal' }, cogs: { $sum: '$cogs' }, orders: { $sum: 1 } } },
  ]);

  const revenue = row?.revenue || 0;
  const cogs = row?.cogs || 0;
  return { revenue, profit: revenue - cogs, orders: row?.orders || 0 };
}

async function getSummary(tenantId) {
  const todayStart = startOfDay();
  const tomorrowStart = addDays(todayStart, 1);
  const yesterdayStart = addDays(todayStart, -1);
  const weekStart = addDays(todayStart, -6); // last 7 days incl. today
  const monthAgo = addDays(todayStart, -30);

  const [
    today,
    yesterday,
    weekRows,
    lowStockProducts,
    lowStockCount,
    customersCount,
    duesRow,
    recentSales,
    topProducts,
  ] = await Promise.all([
    rangeTotals(tenantId, todayStart, tomorrowStart),
    rangeTotals(tenantId, yesterdayStart, todayStart),

    // Daily revenue for the week chart.
    Sale.aggregate([
      { $match: { tenantId: oid(tenantId), status: SALE_STATUS.COMPLETED, createdAt: { $gte: weekStart } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
          total: { $sum: '$grandTotal' },
        },
      },
    ]),

    // Low-stock list (top 5) + total count.
    Product.find({
      tenantId: oid(tenantId), isActive: true, trackInventory: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }).select('name stock lowStockThreshold').limit(5).lean(),
    Product.countDocuments({
      tenantId: oid(tenantId), isActive: true, trackInventory: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }),

    Customer.countDocuments({ tenantId: oid(tenantId), isActive: true }),

    // Total outstanding khata/credit across customers.
    Customer.aggregate([
      { $match: { tenantId: oid(tenantId), creditBalance: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$creditBalance' }, count: { $sum: 1 } } },
    ]),

    // Latest 5 bills.
    Sale.find({ tenantId: oid(tenantId), status: SALE_STATUS.COMPLETED })
      .sort('-createdAt').limit(5)
      .populate('customer', 'name')
      .select('invoiceNumber grandTotal createdAt customer')
      .lean(),

    // Best sellers (last 30 days) by quantity.
    Sale.aggregate([
      { $match: { tenantId: oid(tenantId), status: SALE_STATUS.COMPLETED, createdAt: { $gte: monthAgo } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          qty: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
        },
      },
      { $sort: { qty: -1 } },
      { $limit: 5 },
    ]),
  ]);

  // Build a gap-free 7-day chart (fill days with no sales as 0).
  // NOTE: keys must be built in the SAME timezone the aggregation grouped by
  // (Asia/Kolkata), else boundary days land on the wrong bucket. 'en-CA' yields
  // a YYYY-MM-DD string matching the $dateToString format above.
  const byDay = Object.fromEntries(weekRows.map((r) => [r._id, r.total]));
  const weekChart = [];
  for (let i = 0; i < 7; i += 1) {
    const d = addDays(weekStart, i);
    const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    weekChart.push({
      date: key,
      label: d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }),
      total: byDay[key] || 0,
    });
  }

  // % change today vs yesterday.
  const pctChange = yesterday.revenue
    ? Math.round(((today.revenue - yesterday.revenue) / yesterday.revenue) * 100)
    : null;

  return {
    today: { ...today, vsYesterdayPct: pctChange },
    yesterday,
    lowStock: { count: lowStockCount, items: lowStockProducts },
    customers: { count: customersCount },
    dues: { total: duesRow[0]?.total || 0, count: duesRow[0]?.count || 0 },
    weekChart,
    recentSales: recentSales.map((s) => ({
      invoiceNumber: s.invoiceNumber,
      customerName: s.customer?.name || 'Walk-in',
      grandTotal: s.grandTotal,
      createdAt: s.createdAt,
    })),
    topProducts: topProducts.map((p) => ({ name: p.name, qty: p.qty, revenue: p.revenue })),
  };
}

module.exports = { getSummary };

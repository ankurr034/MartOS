/**
 * Expenses service — money out that isn't a supplier purchase (rent, salary,
 * electricity, misc). Feeds the profit-after-expenses view. Tenant-scoped.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { Expense } = require('../../models');
const { EXPENSE_CATEGORIES } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

function dayRange(from, to) {
  const out = {};
  if (from) { const d = new Date(from); d.setHours(0, 0, 0, 0); out.$gte = d; }
  if (to) { const d = new Date(to); d.setHours(23, 59, 59, 999); out.$lte = d; }
  return out;
}

async function getExpenses(tenantId, query = {}) {
  const { category, from, to, sort = '-date', page = 1, limit = 25 } = query;
  const filter = { tenantId: oid(tenantId) };
  if (category) filter.category = category;
  const range = dayRange(from, to);
  if (range.$gte || range.$lte) filter.date = range;

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total, sumRow, byCat] = await Promise.all([
    Expense.find(filter).populate('recordedBy', 'name').sort(sort).skip(skip).limit(lim).lean(),
    Expense.countDocuments(filter),
    Expense.aggregate([{ $match: filter }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Expense.aggregate([
      { $match: filter },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
  ]);

  return {
    rows, total, page: parseInt(page), pages: Math.ceil(total / lim), perPage: lim,
    totalAmount: sumRow[0]?.total || 0,
    byCategory: byCat.map((c) => ({ category: c._id, total: c.total })),
  };
}

const ALLOWED = ['title', 'category', 'amount', 'date', 'paymentMode', 'attachmentUrl', 'notes'];
function sanitise(payload) {
  const out = {};
  for (const k of ALLOWED) if (payload[k] !== undefined) out[k] = payload[k];
  return out;
}

async function createExpense(tenantId, userId, payload) {
  const data = sanitise(payload);
  if (!data.title) throw ApiError.badRequest('Expense title is required');
  if (!(Number(data.amount) > 0)) throw ApiError.badRequest('Amount must be greater than zero');
  if (data.category && !EXPENSE_CATEGORIES.includes(data.category)) {
    throw ApiError.badRequest(`Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}`);
  }
  data.tenantId = tenantId;
  data.recordedBy = userId;
  return Expense.create(data);
}

async function updateExpense(tenantId, id, payload) {
  const data = sanitise(payload);
  const expense = await Expense.findOneAndUpdate(
    { tenantId, _id: id }, { $set: data }, { new: true, runValidators: true }
  );
  if (!expense) throw ApiError.notFound('Expense not found');
  return expense;
}

async function deleteExpense(tenantId, id) {
  const expense = await Expense.findOneAndDelete({ tenantId, _id: id });
  if (!expense) throw ApiError.notFound('Expense not found');
  return expense;
}

module.exports = { getExpenses, createExpense, updateExpense, deleteExpense };

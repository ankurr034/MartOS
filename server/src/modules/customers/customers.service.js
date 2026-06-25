/**
 * Customers / CRM service — every query tenant-scoped.
 * `creditBalance` is the khata (due) balance: positive means the customer owes
 * the shop. POS credit sales raise it; repayments recorded here lower it.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { Customer, Sale } = require('../../models');
const { CUSTOMER_SEGMENTS, SALE_STATUS } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

function escapeRegex(s) {
  return (s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getCustomers(tenantId, query = {}) {
  const {
    search, segment, duesOnly, sort = '-createdAt', page = 1, limit = 25,
  } = query;

  const filter = { tenantId: oid(tenantId) };
  if (segment) filter.segment = segment;
  if (duesOnly === 'true') filter.creditBalance = { $gt: 0 };
  if (search) {
    const term = escapeRegex(search);
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { phone: { $regex: term, $options: 'i' } },
      { email: { $regex: term, $options: 'i' } },
    ];
  }

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total] = await Promise.all([
    Customer.find(filter).sort(sort).skip(skip).limit(lim).lean(),
    Customer.countDocuments(filter),
  ]);

  return { rows, total, page: parseInt(page), pages: Math.ceil(total / lim), perPage: lim };
}

async function getCustomer(tenantId, id) {
  const customer = await Customer.findOne({ tenantId, _id: id }).lean();
  if (!customer) throw ApiError.notFound('Customer not found');

  const recentSales = await Sale.find({
    tenantId, customer: id, status: { $in: [SALE_STATUS.COMPLETED, SALE_STATUS.RETURNED] },
  })
    .sort('-createdAt').limit(10)
    .select('invoiceNumber grandTotal amountDue paymentStatus createdAt')
    .lean();

  return { ...customer, recentSales };
}

const ALLOWED = [
  'name', 'phone', 'email', 'address', 'dob', 'anniversary',
  'segment', 'tags', 'creditLimit', 'notes', 'isActive',
];
function sanitise(payload) {
  const out = {};
  for (const k of ALLOWED) if (payload[k] !== undefined) out[k] = payload[k];
  return out;
}

async function createCustomer(tenantId, payload) {
  const data = sanitise(payload);
  if (!data.name || !data.phone) throw ApiError.badRequest('Name and phone are required');
  data.tenantId = tenantId;
  try {
    return await Customer.create(data);
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('A customer with this phone already exists in your shop');
    throw err;
  }
}

async function updateCustomer(tenantId, id, payload) {
  const data = sanitise(payload);
  const customer = await Customer.findOneAndUpdate(
    { tenantId, _id: id }, { $set: data }, { new: true, runValidators: true }
  );
  if (!customer) throw ApiError.notFound('Customer not found');
  return customer;
}

async function deleteCustomer(tenantId, id) {
  // Soft-delete: keep the record (sales reference it) but mark inactive.
  const customer = await Customer.findOneAndUpdate(
    { tenantId, _id: id }, { $set: { isActive: false } }, { new: true }
  );
  if (!customer) throw ApiError.notFound('Customer not found');
  return customer;
}

// Khata ledger: credit sales (raised the balance) + repayments (lowered it).
async function getLedger(tenantId, id) {
  const customer = await Customer.findOne({ tenantId, _id: id })
    .select('name phone creditBalance creditLimit loyaltyPoints repayments')
    .lean();
  if (!customer) throw ApiError.notFound('Customer not found');

  const creditSales = await Sale.find({
    tenantId, customer: id, amountDue: { $gt: 0 },
    status: { $in: [SALE_STATUS.COMPLETED] },
  })
    .sort('-createdAt')
    .select('invoiceNumber grandTotal amountPaid amountDue paymentStatus createdAt')
    .lean();

  return {
    customer: {
      _id: id, name: customer.name, phone: customer.phone,
      creditBalance: customer.creditBalance, creditLimit: customer.creditLimit,
      loyaltyPoints: customer.loyaltyPoints,
    },
    creditSales,
    repayments: (customer.repayments || []).slice().reverse(),
  };
}

// Record a khata repayment → reduce creditBalance, log it.
async function recordPayment(tenantId, id, { amount, mode = 'cash', note }) {
  const amt = Number(amount);
  if (!amt || amt <= 0) throw ApiError.badRequest('Enter a payment amount greater than zero');

  const customer = await Customer.findOne({ tenantId, _id: id });
  if (!customer) throw ApiError.notFound('Customer not found');

  customer.creditBalance = Math.max(0, (customer.creditBalance || 0) - amt);
  if (!Array.isArray(customer.repayments)) customer.repayments = [];
  customer.repayments.push({ amount: amt, mode, note, paidAt: new Date() });
  await customer.save();

  return customer;
}

module.exports = {
  getCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer,
  getLedger, recordPayment,
};

/**
 * Suppliers service — vendors you buy stock from. Tenant-scoped throughout.
 * `outstandingBalance` is what YOU owe the supplier; the purchases module
 * raises it on goods-receipt and lowers it on payment.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { Supplier, Purchase } = require('../../models');
const { PURCHASE_STATUS } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);
function escapeRegex(s) { return (s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

async function getSuppliers(tenantId, query = {}) {
  const { search, duesOnly, sort = 'name', page = 1, limit = 25 } = query;
  const filter = { tenantId: oid(tenantId) };
  if (duesOnly === 'true') filter.outstandingBalance = { $gt: 0 };
  if (search) {
    const term = escapeRegex(search);
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { phone: { $regex: term, $options: 'i' } },
      { contactPerson: { $regex: term, $options: 'i' } },
      { gstin: { $regex: term, $options: 'i' } },
    ];
  }

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total] = await Promise.all([
    Supplier.find(filter).sort(sort).skip(skip).limit(lim).lean(),
    Supplier.countDocuments(filter),
  ]);
  return { rows, total, page: parseInt(page), pages: Math.ceil(total / lim), perPage: lim };
}

async function getSupplier(tenantId, id) {
  const supplier = await Supplier.findOne({ tenantId, _id: id }).lean();
  if (!supplier) throw ApiError.notFound('Supplier not found');
  const recentPurchases = await Purchase.find({ tenantId, supplier: id })
    .sort('-createdAt').limit(10)
    .select('poNumber grandTotal amountDue paymentStatus status createdAt')
    .lean();
  return { ...supplier, recentPurchases };
}

const ALLOWED = [
  'name', 'contactPerson', 'phone', 'email', 'gstin', 'address', 'bank',
  'paymentTerms', 'openingBalance', 'notes', 'isActive',
];
function sanitise(payload) {
  const out = {};
  for (const k of ALLOWED) if (payload[k] !== undefined) out[k] = payload[k];
  return out;
}

async function createSupplier(tenantId, payload) {
  const data = sanitise(payload);
  if (!data.name) throw ApiError.badRequest('Supplier name is required');
  data.tenantId = tenantId;
  // Seed the running balance from any opening balance.
  if (data.openingBalance) data.outstandingBalance = data.openingBalance;
  return Supplier.create(data);
}

async function updateSupplier(tenantId, id, payload) {
  const data = sanitise(payload);
  const supplier = await Supplier.findOneAndUpdate(
    { tenantId, _id: id }, { $set: data }, { new: true, runValidators: true }
  );
  if (!supplier) throw ApiError.notFound('Supplier not found');
  return supplier;
}

async function deleteSupplier(tenantId, id) {
  const supplier = await Supplier.findOneAndUpdate(
    { tenantId, _id: id }, { $set: { isActive: false } }, { new: true }
  );
  if (!supplier) throw ApiError.notFound('Supplier not found');
  return supplier;
}

module.exports = {
  getSuppliers, getSupplier, createSupplier, updateSupplier, deleteSupplier,
};

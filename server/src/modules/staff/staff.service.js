/**
 * Staff service — HR records (salary, attendance, salary payments). A staff
 * member may optionally link to a User login. Attendance + salaryPayments are
 * embedded arrays (see staff.model.js). Tenant-scoped throughout.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { Staff } = require('../../models');
const { ATTENDANCE_STATUS, PAYMENT_MODE_VALUES } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);
function escapeRegex(s) { return (s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

async function getStaff(tenantId, query = {}) {
  const { search, activeOnly, sort = 'name', page = 1, limit = 25 } = query;
  const filter = { tenantId: oid(tenantId) };
  if (activeOnly === 'true') filter.isActive = true;
  if (search) {
    const term = escapeRegex(search);
    filter.$or = [
      { name: { $regex: term, $options: 'i' } },
      { phone: { $regex: term, $options: 'i' } },
      { designation: { $regex: term, $options: 'i' } },
    ];
  }

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total] = await Promise.all([
    // Trim the heavy embedded arrays for the list view.
    Staff.find(filter).sort(sort).skip(skip).limit(lim)
      .select('name phone email designation monthlySalary joiningDate isActive')
      .lean(),
    Staff.countDocuments(filter),
  ]);
  return { rows, total, page: parseInt(page), pages: Math.ceil(total / lim), perPage: lim };
}

async function getOne(tenantId, id) {
  const staff = await Staff.findOne({ tenantId, _id: id }).populate('user', 'name email role').lean();
  if (!staff) throw ApiError.notFound('Staff member not found');
  // Return recent attendance + salary history newest-first.
  staff.attendance = (staff.attendance || []).slice(-60).reverse();
  staff.salaryPayments = (staff.salaryPayments || []).slice().reverse();
  return staff;
}

const ALLOWED = ['name', 'phone', 'email', 'designation', 'monthlySalary', 'joiningDate', 'user', 'isActive'];
function sanitise(payload) {
  const out = {};
  for (const k of ALLOWED) if (payload[k] !== undefined) out[k] = payload[k];
  if (out.user === '' || out.user === null) out.user = null;
  return out;
}

async function createStaff(tenantId, payload) {
  const data = sanitise(payload);
  if (!data.name) throw ApiError.badRequest('Staff name is required');
  data.tenantId = tenantId;
  return Staff.create(data);
}

async function updateStaff(tenantId, id, payload) {
  const data = sanitise(payload);
  const staff = await Staff.findOneAndUpdate(
    { tenantId, _id: id }, { $set: data }, { new: true, runValidators: true }
  );
  if (!staff) throw ApiError.notFound('Staff member not found');
  return staff;
}

async function deleteStaff(tenantId, id) {
  const staff = await Staff.findOneAndUpdate(
    { tenantId, _id: id }, { $set: { isActive: false } }, { new: true }
  );
  if (!staff) throw ApiError.notFound('Staff member not found');
  return staff;
}

async function markAttendance(tenantId, id, { date, status, checkIn, checkOut, method, notes }) {
  if (status && !ATTENDANCE_STATUS.includes(status)) {
    throw ApiError.badRequest(`Status must be one of: ${ATTENDANCE_STATUS.join(', ')}`);
  }
  const day = date ? new Date(date) : new Date();
  day.setHours(0, 0, 0, 0);

  const staff = await Staff.findOne({ tenantId, _id: id });
  if (!staff) throw ApiError.notFound('Staff member not found');

  // One record per day — replace if the same date already exists.
  const existing = staff.attendance.find((a) => {
    const ad = new Date(a.date); ad.setHours(0, 0, 0, 0);
    return ad.getTime() === day.getTime();
  });
  if (existing) {
    existing.status = status || existing.status;
    if (checkIn) existing.checkIn = checkIn;
    if (checkOut) existing.checkOut = checkOut;
    if (method) existing.method = method;
    if (notes !== undefined) existing.notes = notes;
  } else {
    staff.attendance.push({ date: day, status: status || 'present', checkIn, checkOut, method: method || 'manual', notes });
  }
  await staff.save();
  return getOne(tenantId, id);
}

async function paySalary(tenantId, id, { period, amount, mode = 'cash', notes }) {
  if (!period) throw ApiError.badRequest('Salary period (e.g. "2026-06") is required');
  if (!(Number(amount) > 0)) throw ApiError.badRequest('Amount must be greater than zero');
  if (!PAYMENT_MODE_VALUES.includes(mode)) throw ApiError.badRequest(`Unknown payment mode: ${mode}`);

  const staff = await Staff.findOne({ tenantId, _id: id });
  if (!staff) throw ApiError.notFound('Staff member not found');
  staff.salaryPayments.push({ period, amount: Number(amount), mode, notes, paidOn: new Date() });
  await staff.save();
  return getOne(tenantId, id);
}

module.exports = {
  getStaff, getOne, createStaff, updateStaff, deleteStaff, markAttendance, paySalary,
};

/**
 * Settings service — the shop's own profile + the team (users) management.
 * Tenant profile lives on the Tenant doc (incl. embedded `settings`). User
 * creation reuses auth.service.createSubUser so the plan's maxUsers limit and
 * password hashing stay in one place.
 */
const ApiError = require('../../utils/ApiError');
const { Tenant, User } = require('../../models');
const authService = require('../auth/auth.service');
const { ROLES } = require('../../config/constants');

// Top-level tenant profile fields editable from Settings.
const PROFILE_FIELDS = [
  'name', 'businessType', 'ownerName', 'email', 'phone', 'gstin', 'logoUrl', 'address',
];

async function getProfile(tenantId) {
  const tenant = await Tenant.findById(tenantId).lean();
  if (!tenant) throw ApiError.notFound('Shop not found');
  return tenant;
}

async function updateProfile(tenantId, payload) {
  const set = {};
  for (const k of PROFILE_FIELDS) if (payload[k] !== undefined) set[k] = payload[k];
  // Nested shop settings (tax/loyalty/receipt) merged key-by-key.
  if (payload.settings && typeof payload.settings === 'object') {
    for (const [k, v] of Object.entries(payload.settings)) set[`settings.${k}`] = v;
  }
  const tenant = await Tenant.findByIdAndUpdate(
    tenantId, { $set: set }, { new: true, runValidators: true }
  ).lean();
  if (!tenant) throw ApiError.notFound('Shop not found');
  return tenant;
}

async function listUsers(tenantId) {
  return User.find({ tenantId }).sort('-createdAt').lean();
}

async function createUser(tenant, payload) {
  // Delegates to auth.service: enforces maxUsers + role allow-list + hashing.
  const user = await authService.createSubUser(tenant, payload);
  return user.toJSON();
}

async function updateUser(tenantId, userId, payload) {
  const set = {};
  if (payload.name !== undefined) set.name = payload.name;
  if (payload.phone !== undefined) set.phone = payload.phone;
  if (payload.isActive !== undefined) set.isActive = payload.isActive;
  if (payload.role !== undefined) {
    // Never let this endpoint mint another owner.
    if (![ROLES.MANAGER, ROLES.CASHIER, ROLES.STAFF].includes(payload.role)) {
      throw ApiError.badRequest('Role must be manager, cashier or staff');
    }
    const target = await User.findOne({ tenantId, _id: userId });
    if (target && target.role === ROLES.OWNER) throw ApiError.badRequest("You can't change the owner's role");
    set.role = payload.role;
  }

  const user = await User.findOneAndUpdate(
    { tenantId, _id: userId }, { $set: set }, { new: true, runValidators: true }
  );
  if (!user) throw ApiError.notFound('User not found');
  return user.toJSON();
}

async function deleteUser(tenantId, userId, requesterId) {
  const user = await User.findOne({ tenantId, _id: userId });
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === ROLES.OWNER) throw ApiError.badRequest('The shop owner account cannot be removed');
  if (String(userId) === String(requesterId)) throw ApiError.badRequest('You cannot remove your own account');
  // Soft-deactivate so audit trails (sales.cashier) still resolve.
  user.isActive = false;
  await user.save();
  return user.toJSON();
}

module.exports = {
  getProfile, updateProfile, listUsers, createUser, updateUser, deleteUser,
};

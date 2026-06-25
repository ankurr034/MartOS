/**
 * USER = a login account inside a tenant (owner / manager / cashier / staff).
 *
 * Note the difference from the Staff model:
 *   - User  = someone who can LOG IN (auth + RBAC).
 *   - Staff = an HR record (salary, attendance) which may or may not have a login.
 * A staff member who also logs in links back here via Staff.user.
 *
 * Password handling, refresh-token rotation and a comparePassword() helper are
 * built in so the auth module can use this model directly.
 */
const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLE_VALUES, ROLES } = require('../config/constants');

// Hashed refresh tokens (so a DB leak can't reuse them) + device info.
const refreshTokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true },
    userAgent: { type: String },
    expiresAt: { type: Date, required: true },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const userSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },

    // Never returned by default — must .select('+password') to read it.
    password: { type: String, required: true, select: false },

    role: { type: String, enum: ROLE_VALUES, default: ROLES.CASHIER, required: true },

    // Optional fine-grained overrides on top of the role (e.g. 'reports:export').
    permissions: { type: [String], default: [] },

    avatarUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },

    refreshTokens: { type: [refreshTokenSchema], default: [], select: false },
  },
  { timestamps: true }
);

// Email must be unique WITHIN a tenant, but the same email may exist in another shop.
userSchema.index({ tenantId: 1, email: 1 }, { unique: true });

// Hash the password whenever it is set/changed.
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Used by the login route.
userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

// Strip sensitive fields whenever a user is serialized to JSON.
userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  return obj;
};

module.exports = model('User', userSchema);

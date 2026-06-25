/**
 * TENANT = one shop / business. The root of the multi-tenant tree.
 * Every other collection points back here via `tenantId`.
 *
 * `plan` and `subscriptionStatus` are cached copies of what lives in the
 * Subscription document, kept here so plan-gating middleware can decide access
 * from the JWT/tenant without a second query on every request.
 */
const { Schema, model } = require('mongoose');
const { addressSchema } = require('./subSchemas');
const {
  PLAN_VALUES, PLANS,
  SUBSCRIPTION_STATUS_VALUES, SUBSCRIPTION_STATUS,
  GST_RATES,
} = require('../config/constants');

// Shop-level configuration (Settings module lives here).
const settingsSchema = new Schema(
  {
    currency: { type: String, default: 'INR' },
    language: { type: String, default: 'en' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },

    // Tax
    pricesIncludeTax: { type: Boolean, default: true }, // MRP usually tax-inclusive in India
    defaultGstRate: { type: Number, enum: GST_RATES, default: 0 },

    // Inventory defaults
    defaultLowStockThreshold: { type: Number, default: 5, min: 0 },

    // Loyalty
    loyalty: {
      enabled: { type: Boolean, default: false },
      pointsPerAmount: { type: Number, default: 1 },   // points earned per ₹ spent (e.g. 1 pt / ₹100 -> set amountPerPoint)
      amountPerPoint: { type: Number, default: 100 },  // ₹ that earns 1 point
      redeemValue: { type: Number, default: 1 },       // ₹ value of 1 point on redemption
    },

    // Receipt customization
    receipt: {
      footerMessage: { type: String, default: 'Thank you, visit again!' },
      headerNote: { type: String, default: '' },
      showUpiQr: { type: Boolean, default: false },
      upiId: { type: String, default: '' },
    },
  },
  { _id: false }
);

const tenantSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    // URL-safe handle, e.g. "sharma-mart" — unique across the whole platform.
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },

    businessType: {
      type: String,
      enum: ['mart', 'grocery', 'retail', 'wholesale', 'other'],
      default: 'retail',
    },

    // Contact / legal
    ownerName: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    gstin: { type: String, trim: true, uppercase: true },
    logoUrl: { type: String, trim: true },
    address: addressSchema,

    settings: { type: settingsSchema, default: () => ({}) },

    // Cached subscription state for fast gating (source of truth: Subscription doc)
    plan: { type: String, enum: PLAN_VALUES, default: PLANS.BASIC },
    subscriptionStatus: {
      type: String,
      enum: SUBSCRIPTION_STATUS_VALUES,
      default: SUBSCRIPTION_STATUS.TRIALING,
    },
    trialEndsAt: { type: Date },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = model('Tenant', tenantSchema);

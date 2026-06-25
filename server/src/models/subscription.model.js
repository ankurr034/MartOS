/**
 * SUBSCRIPTION = the SaaS billing record for a tenant (one per tenant).
 * This is the SOURCE OF TRUTH for plan/status; Tenant.plan is just a cache.
 *
 * Razorpay subscription/customer ids are stored so webhooks can map an incoming
 * event back to the right tenant. `invoices[]` keeps a billing history for the
 * auto-generated subscription invoices.
 */
const { Schema, model } = require('mongoose');
const {
  PLAN_VALUES, PLANS,
  SUBSCRIPTION_STATUS_VALUES, SUBSCRIPTION_STATUS,
  BILLING_CYCLES,
} = require('../config/constants');

const invoiceSchema = new Schema(
  {
    invoiceNumber: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    periodStart: { type: Date },
    periodEnd: { type: Date },
    status: { type: String, enum: ['paid', 'pending', 'failed'], default: 'pending' },
    razorpayPaymentId: { type: String },
    pdfUrl: { type: String },
    paidAt: { type: Date },
  },
  { _id: true, timestamps: true }
);

const subscriptionSchema = new Schema(
  {
    // One subscription per tenant.
    tenant: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true },

    plan: { type: String, enum: PLAN_VALUES, default: PLANS.BASIC },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUS_VALUES,
      default: SUBSCRIPTION_STATUS.TRIALING,
    },
    billingCycle: { type: String, enum: BILLING_CYCLES, default: 'monthly' },

    amount: { type: Number, default: 0 },   // current recurring amount
    currency: { type: String, default: 'INR' },
    maxUsers: { type: Number, default: 1 }, // resolved from plan at purchase time

    // Lifecycle dates
    trialEndsAt: { type: Date },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    cancelledAt: { type: Date },

    // Razorpay linkage
    razorpay: {
      customerId: { type: String },
      subscriptionId: { type: String },
      planId: { type: String },
      lastPaymentId: { type: String },
    },

    invoices: { type: [invoiceSchema], default: [] },
  },
  { timestamps: true }
);

// Fast webhook lookups.
subscriptionSchema.index({ 'razorpay.subscriptionId': 1 });
subscriptionSchema.index({ status: 1, currentPeriodEnd: 1 }); // expiry reminders

module.exports = model('Subscription', subscriptionSchema);

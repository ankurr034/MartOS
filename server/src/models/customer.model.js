/**
 * CUSTOMER = a buyer in the CRM.
 * `loyaltyPoints` is the earned-points balance.
 * `creditBalance` is the khata/due: amount the customer OWES the shop
 *   (positive = they owe you). Updated by POS credit sales and repayments.
 */
const { Schema, model } = require('mongoose');
const { addressSchema } = require('./subSchemas');
const { CUSTOMER_SEGMENTS, PAYMENT_MODE_VALUES } = require('../config/constants');

// A khata repayment: money the customer pays back against their dues.
const repaymentSchema = new Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    mode: { type: String, enum: PAYMENT_MODE_VALUES, default: 'cash' },
    note: { type: String, trim: true },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const customerSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: addressSchema,

    dob: { type: Date },          // for birthday offers
    anniversary: { type: Date },  // for anniversary offers

    segment: { type: String, enum: CUSTOMER_SEGMENTS, default: 'new' },
    tags: { type: [String], default: [] },

    // Loyalty + credit
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    creditBalance: { type: Number, default: 0 }, // dues; + means customer owes shop
    creditLimit: { type: Number, default: 0 },   // 0 = no credit allowed
    repayments: { type: [repaymentSchema], default: [] }, // khata repayment history

    // Denormalized stats for fast CRM listing / segmentation.
    totalSpent: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    lastPurchaseAt: { type: Date },

    notes: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Phone is the natural key for a customer within a shop.
customerSchema.index({ tenantId: 1, phone: 1 }, { unique: true });

module.exports = model('Customer', customerSchema);

/**
 * Small reusable sub-document schemas.
 * `_id: false` keeps embedded objects clean (no extra ObjectId per address).
 */
const { Schema } = require('mongoose');

// Postal address used by tenants, suppliers, customers.
const addressSchema = new Schema(
  {
    line1: { type: String, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
    country: { type: String, trim: true, default: 'India' },
  },
  { _id: false }
);

// Bank / UPI details used by suppliers (and could be reused for payouts).
const bankSchema = new Schema(
  {
    accountName: { type: String, trim: true },
    accountNumber: { type: String, trim: true },
    ifsc: { type: String, trim: true, uppercase: true },
    bankName: { type: String, trim: true },
    upiId: { type: String, trim: true },
  },
  { _id: false }
);

// A discount applied to a line item or whole bill.
const discountSchema = new Schema(
  {
    type: { type: String, enum: ['percentage', 'flat'], default: 'flat' },
    value: { type: Number, default: 0, min: 0 },  // e.g. 10 (% or ₹)
    amount: { type: Number, default: 0, min: 0 },  // resolved ₹ amount
  },
  { _id: false }
);

module.exports = { addressSchema, bankSchema, discountSchema };

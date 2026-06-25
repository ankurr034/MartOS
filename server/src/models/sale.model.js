/**
 * SALE = one POS bill / invoice.
 *
 * Line items snapshot the product details (name, sku, price, cost) AT SALE TIME
 * so later price/cost edits never rewrite history — essential for honest
 * profit reports. `payments[]` is an array so split payments (e.g. ₹200 cash +
 * ₹300 UPI) are just multiple entries.
 *
 * `status` covers the POS "hold bill" feature (held) and returns/refunds.
 */
const { Schema, model } = require('mongoose');
const { discountSchema } = require('./subSchemas');
const {
  PAYMENT_MODE_VALUES,
  PAYMENT_STATUS,
  SALE_STATUS_VALUES,
  SALE_STATUS,
} = require('../config/constants');

const saleItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: Schema.Types.ObjectId }, // which variant, if any
    batchNumber: { type: String },              // which batch sold, if tracked

    // Snapshot fields (do not rely on the live product for reports)
    name: { type: String, required: true },
    sku: { type: String },
    hsnCode: { type: String },

    quantity: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 }, // selling price at sale time
    costPrice: { type: Number, default: 0, min: 0 },     // for profit calc

    discount: { type: discountSchema, default: () => ({}) },
    taxRate: { type: Number, default: 0 },  // GST %
    taxAmount: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true, min: 0 }, // qty*price - discount + tax
  },
  { _id: true }
);

const paymentSchema = new Schema(
  {
    mode: { type: String, enum: PAYMENT_MODE_VALUES, required: true },
    amount: { type: Number, required: true, min: 0 },
    reference: { type: String }, // UPI ref / card txn id / note
    razorpay: {
      orderId: { type: String },
      paymentId: { type: String },
      signature: { type: String },
    },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const saleSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    invoiceNumber: { type: String, required: true }, // e.g. INV-000043 (via sequence util)
    customer: { type: Schema.Types.ObjectId, ref: 'Customer' }, // optional walk-in
    cashier: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    items: {
      type: [saleItemSchema],
      validate: [(v) => v.length > 0, 'A sale must have at least one item'],
    },

    // Totals
    subTotal: { type: Number, required: true, min: 0 },        // sum of line bases before bill discount
    billDiscount: { type: discountSchema, default: () => ({}) }, // discount on the whole bill
    totalDiscount: { type: Number, default: 0 },              // item + bill discounts
    totalTax: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, required: true, min: 0 },

    // Payment
    payments: { type: [paymentSchema], default: [] },
    amountPaid: { type: Number, default: 0 },
    changeReturned: { type: Number, default: 0 },
    amountDue: { type: Number, default: 0 }, // goes to customer khata on credit
    paymentStatus: { type: String, enum: PAYMENT_STATUS, default: 'paid' },

    // Loyalty
    loyaltyPointsEarned: { type: Number, default: 0 },
    loyaltyPointsRedeemed: { type: Number, default: 0 },

    status: { type: String, enum: SALE_STATUS_VALUES, default: SALE_STATUS.COMPLETED },
    // If this sale is a return/refund of an earlier one, link it.
    originalSale: { type: Schema.Types.ObjectId, ref: 'Sale' },

    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

// Invoice number unique per shop.
saleSchema.index({ tenantId: 1, invoiceNumber: 1 }, { unique: true });
// Common report queries.
saleSchema.index({ tenantId: 1, createdAt: -1 });
saleSchema.index({ tenantId: 1, customer: 1 });
saleSchema.index({ tenantId: 1, cashier: 1 });
saleSchema.index({ tenantId: 1, status: 1 });

module.exports = model('Sale', saleSchema);

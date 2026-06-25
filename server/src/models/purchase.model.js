/**
 * PURCHASE = a purchase order (PO) to a supplier and its goods-receipt.
 *
 * `orderedQty` vs `receivedQty` on each line drives the status:
 *   nothing received -> ordered, some -> partial, all -> received.
 * When goods are received the inventory module bumps product stock and the
 * supplier's outstandingBalance.
 */
const { Schema, model } = require('mongoose');
const {
  PURCHASE_STATUS_VALUES,
  PURCHASE_STATUS,
  PAYMENT_STATUS,
  PAYMENT_MODE_VALUES,
} = require('../config/constants');

const purchaseItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true }, // snapshot
    sku: { type: String },

    orderedQty: { type: Number, required: true, min: 0 },
    receivedQty: { type: Number, default: 0, min: 0 },
    costPrice: { type: Number, required: true, min: 0 },

    taxRate: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    lineTotal: { type: Number, required: true, min: 0 },

    // Batch details captured at receiving time (for grocery/expiry).
    batchNumber: { type: String },
    expiryDate: { type: Date },
  },
  { _id: true }
);

const purchasePaymentSchema = new Schema(
  {
    mode: { type: String, enum: PAYMENT_MODE_VALUES },
    amount: { type: Number, required: true, min: 0 },
    reference: { type: String },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const purchaseSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    poNumber: { type: String, required: true }, // e.g. PO-000007
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },

    items: {
      type: [purchaseItemSchema],
      validate: [(v) => v.length > 0, 'A purchase must have at least one item'],
    },

    subTotal: { type: Number, default: 0 },
    totalTax: { type: Number, default: 0 },
    totalDiscount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },

    status: { type: String, enum: PURCHASE_STATUS_VALUES, default: PURCHASE_STATUS.DRAFT },
    expectedDate: { type: Date },
    receivedDate: { type: Date },

    payments: { type: [purchasePaymentSchema], default: [] },
    amountPaid: { type: Number, default: 0 },
    amountDue: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUS, default: 'unpaid' },

    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

purchaseSchema.index({ tenantId: 1, poNumber: 1 }, { unique: true });
purchaseSchema.index({ tenantId: 1, supplier: 1 });
purchaseSchema.index({ tenantId: 1, status: 1 });
purchaseSchema.index({ tenantId: 1, createdAt: -1 });

module.exports = model('Purchase', purchaseSchema);

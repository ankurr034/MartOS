/**
 * SUPPLIER = a vendor you buy stock from.
 * `outstandingBalance` is what YOU owe the supplier; it is updated by the
 * purchase module when goods are received and payments are made.
 */
const { Schema, model } = require('mongoose');
const { addressSchema, bankSchema } = require('./subSchemas');

const supplierSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    name: { type: String, required: true, trim: true },
    contactPerson: { type: String, trim: true },
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    gstin: { type: String, trim: true, uppercase: true },
    address: addressSchema,
    bank: bankSchema,

    paymentTerms: { type: String, trim: true }, // e.g. "Net 30"
    openingBalance: { type: Number, default: 0 },
    // Running amount payable to this supplier (>= 0 means you owe them).
    outstandingBalance: { type: Number, default: 0 },

    notes: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

supplierSchema.index({ tenantId: 1, phone: 1 });
supplierSchema.index({ tenantId: 1, name: 1 });

module.exports = model('Supplier', supplierSchema);

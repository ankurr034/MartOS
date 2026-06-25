/**
 * Counter collection — generates gap-free sequential numbers PER TENANT.
 *
 * Why not just count documents? Counting races under concurrent billing and
 * can repeat a number. A findOneAndUpdate with $inc is atomic, so two cashiers
 * billing at the same instant always get different invoice numbers.
 *
 * Each (tenantId, key) pair has its own running sequence, e.g.
 *   { tenantId, key: 'invoice', seq: 42 }
 *   { tenantId, key: 'po',      seq: 7  }
 */
const { Schema, model } = require('mongoose');

const counterSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    key: { type: String, required: true }, // 'invoice' | 'po' | 'sku' ...
    seq: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// One running counter per key per tenant.
counterSchema.index({ tenantId: 1, key: 1 }, { unique: true });

module.exports = model('Counter', counterSchema);

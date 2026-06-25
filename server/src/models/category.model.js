/**
 * CATEGORY = product grouping (e.g. "Beverages", "Snacks").
 * Supports an optional parent for simple two-level trees.
 */
const { Schema, model } = require('mongoose');

const categorySchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    parent: { type: Schema.Types.ObjectId, ref: 'Category', default: null },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// No two categories with the same name inside one shop.
categorySchema.index({ tenantId: 1, name: 1 }, { unique: true });

module.exports = model('Category', categorySchema);

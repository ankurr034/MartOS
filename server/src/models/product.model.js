/**
 * PRODUCT = an item you sell.
 *
 * Three layers of stock detail, used as needed:
 *   1. Simple product            -> use top-level `stock`, `sellingPrice`, etc.
 *   2. Product with variants     -> set hasVariants=true, fill `variants[]`
 *                                   (each variant carries its own sku/price/stock).
 *   3. Grocery with batches/expiry-> fill `batches[]` for FEFO + expiry alerts.
 *
 * A virtual `isLowStock` lets the dashboard/alerts query stock vs threshold.
 */
const { Schema, model } = require('mongoose');
const { GST_RATES, PRODUCT_UNITS } = require('../config/constants');

// One purchasable variant, e.g. "500g" or "Red / L".
const variantSchema = new Schema(
  {
    name: { type: String, required: true, trim: true }, // display label
    // Flexible attributes: { size: 'L', color: 'Red', weight: '500g' }
    attributes: { type: Map, of: String, default: {} },
    sku: { type: String, trim: true },
    barcode: { type: String, trim: true },
    costPrice: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, default: 0, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 0 },
  },
  { _id: true }
);

// A received lot for grocery/perishable items.
const batchSchema = new Schema(
  {
    batchNumber: { type: String, trim: true },
    quantity: { type: Number, default: 0, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },
    manufactureDate: { type: Date },
    expiryDate: { type: Date },
  },
  { _id: true }
);

const productSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    sku: { type: String, required: true, trim: true },
    barcode: { type: String, trim: true },

    category: { type: Schema.Types.ObjectId, ref: 'Category', index: true },
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier' },

    unit: { type: String, enum: PRODUCT_UNITS, default: 'pcs' },
    hsnCode: { type: String, trim: true }, // for GST invoicing
    gstRate: { type: Number, enum: GST_RATES, default: 0 },
    priceIncludesTax: { type: Boolean, default: true },

    // Pricing (simple product). Variants override these when hasVariants=true.
    costPrice: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, default: 0, min: 0 },
    mrp: { type: Number, default: 0, min: 0 },

    // Inventory
    trackInventory: { type: Boolean, default: true },
    stock: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },

    hasVariants: { type: Boolean, default: false },
    variants: { type: [variantSchema], default: [] },
    batches: { type: [batchSchema], default: [] },

    images: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// SKU unique within a shop; barcode looked up constantly at POS.
productSchema.index({ tenantId: 1, sku: 1 }, { unique: true });
productSchema.index({ tenantId: 1, barcode: 1 });
// Text search for the POS "search by name" box.
productSchema.index({ tenantId: 1, name: 'text' });

// Convenience flag for low-stock alerts / dashboard.
productSchema.virtual('isLowStock').get(function isLowStock() {
  if (!this.trackInventory) return false;
  return this.stock <= this.lowStockThreshold;
});

module.exports = model('Product', productSchema);

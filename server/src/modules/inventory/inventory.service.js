/**
 * Inventory business logic — every query is tenant-scoped.
 * Products support simple mode, variants, and batch/expiry tracking.
 * Stock adjustments are logged as atomic $inc operations.
 */
const mongoose = require('mongoose');
const ApiError = require('../../utils/ApiError');
const { Product, Category } = require('../../models');
const { GST_RATES } = require('../../config/constants');

const oid = (id) => new mongoose.Types.ObjectId(id);

// ─── Products ────────────────────────────────────────────────────────────────

async function getProducts(tenantId, query = {}) {
  const {
    search, category, isActive, lowStock, sort = '-createdAt',
    page = 1, limit = 25,
  } = query;

  const filter = { tenantId: oid(tenantId) };

  if (typeof isActive === 'boolean') filter.isActive = isActive;
  if (category) filter.category = oid(category);

  // Text search across name, SKU, barcode.
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { sku: { $regex: search, $options: 'i' } },
      { barcode: { $regex: escapeRegex(search), $options: 'i' } },
    ];
  }

  // Low-stock filter uses the same logic as the virtual.
  if (lowStock === 'true') {
    filter.trackInventory = true;
    filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  }

  const skip = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
  const lim = Math.min(100, Math.max(1, parseInt(limit)));

  const [rows, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .sort(sort)
      .skip(skip)
      .limit(lim)
      .lean({ virtuals: true }),
    Product.countDocuments(filter),
  ]);

  return {
    rows,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / lim),
    perPage: lim,
  };
}

async function getProduct(tenantId, productId) {
  const product = await Product.findOne({ tenantId, _id: productId })
    .populate('category', 'name')
    .populate('supplier', 'name')
    .lean({ virtuals: true });

  if (!product) throw ApiError.notFound('Product not found');
  return product;
}

async function createProduct(tenantId, payload) {
  const data = sanitiseProduct(payload);
  data.tenantId = tenantId;

  try {
    const product = await Product.create(data);
    return product.populate('category', 'name');
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('A product with this SKU already exists in your shop');
    throw err;
  }
}

async function updateProduct(tenantId, productId, payload) {
  // Find and update — Mongoose `findOneAndUpdate` with runValidators ensures
  // the schema rules (GST, unit enums, min prices, etc.) still apply.
  const data = sanitiseProduct(payload);

  const product = await Product.findOneAndUpdate(
    { tenantId, _id: productId },
    { $set: data },
    { new: true, runValidators: true }
  ).populate('category', 'name');

  if (!product) throw ApiError.notFound('Product not found');
  return product;
}

async function deleteProduct(tenantId, productId) {
  const product = await Product.findOneAndDelete({ tenantId, _id: productId });
  if (!product) throw ApiError.notFound('Product not found');
  return product;
}

// ─── Stock Adjustment ────────────────────────────────────────────────────────

/**
 * Adjust a product's stock with a reason.
 *   type: recount | damage | loss | received
 * For a simple product `stock` is updated; for variants, pass `variantId`;
 * for batch-tracked, pass `batchNumber`.
 */
async function adjustStock(tenantId, { productId, variantId, batchNumber, type, delta, note }) {
  if (!['recount', 'damage', 'loss', 'received'].includes(type)) {
    throw ApiError.badRequest('Type must be recount, damage, loss or received');
  }
  if (typeof delta !== 'number' || delta === 0) {
    throw ApiError.badRequest('delta must be a non-zero number');
  }

  const update = {};
  if (variantId) {
    update['$inc'] = { 'variants.$.stock': delta };
    const product = await Product.findOneAndUpdate(
      { tenantId, _id: productId, 'variants._id': variantId },
      update,
      { new: true }
    );
    if (!product) throw ApiError.notFound('Product or variant not found');
    return product.populate('category', 'name');
  }

  // Simple product stock.
  const product = await Product.findOneAndUpdate(
    { tenantId, _id: productId },
    { $inc: { stock: delta } },
    { new: true }
  ).populate('category', 'name');
  if (!product) throw ApiError.notFound('Product not found');

  // TODO (Phase 4): persist { type, delta, note, user } in a stockMovement collection.
  return product;
}

// ─── CSV Import ──────────────────────────────────────────────────────────────

/**
 * Accepts an array of row objects: [{ name, sku, category, costPrice, sellingPrice, stock, ... }].
 * For each row, creates or upserts the product (match on SKU).
 * Returns { created, updated, errors } for the caller.
 */
async function importCsv(tenantId, rows) {
  const cats = await Category.find({ tenantId }).lean();
  const catByName = {};
  cats.forEach((c) => { catByName[c.name.toLowerCase()] = c._id; });

  let created = 0;
  let updated = 0;
  const errors = [];

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const line = i + 2; // +1 for 0-index, +1 for the header row
    try {
      if (!row.name || !row.sku) {
        errors.push({ line, message: 'Missing name or sku' });
        continue;
      }

      const data = {
        tenantId,
        name: String(row.name).trim(),
        sku: String(row.sku).trim(),
        barcode: row.barcode ? String(row.barcode).trim() : undefined,
        sellingPrice: parseFloat(row.sellingPrice) || 0,
        costPrice: parseFloat(row.costPrice) || 0,
        mrp: parseFloat(row.mrp) || undefined,
        stock: parseInt(row.stock) || 0,
        lowStockThreshold: parseInt(row.lowStockThreshold) || 5,
        gstRate: parseInt(row.gstRate) || 0,
        unit: row.unit || 'pcs',
      };

      if (row.category && catByName[row.category.toLowerCase()]) {
        data.category = catByName[row.category.toLowerCase()];
      }

      const existing = await Product.findOne({ tenantId, sku: data.sku });
      if (existing) {
        await Product.updateOne({ _id: existing._id }, { $set: data });
        updated += 1;
      } else {
        await Product.create(data);
        created += 1;
      }
    } catch (err) {
      if (err.code === 11000) errors.push({ line, message: `Duplicate SKU: ${row.sku}` });
      else errors.push({ line, message: err.message });
    }
  }

  return { created, updated, errors };
}

// ─── Categories ──────────────────────────────────────────────────────────────

async function getCategories(tenantId) {
  return Category.find({ tenantId }).sort('name').lean();
}

async function createCategory(tenantId, { name, description, parent }) {
  try {
    const cat = await Category.create({ tenantId, name, description, parent: parent || null });
    return cat;
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('A category with this name already exists in your shop');
    throw err;
  }
}

async function updateCategory(tenantId, catId, { name, description, parent }) {
  const cat = await Category.findOneAndUpdate(
    { tenantId, _id: catId },
    { $set: { name, description, parent: parent || null } },
    { new: true, runValidators: true }
  );
  if (!cat) throw ApiError.notFound('Category not found');
  return cat;
}

async function deleteCategory(tenantId, catId) {
  // Don't allow deleting a category that still has products.
  const count = await Product.countDocuments({ tenantId, category: catId });
  if (count > 0) {
    throw ApiError.badRequest(`Cannot delete: ${count} product(s) still use this category. Reassign them first.`);
  }
  const cat = await Category.findOneAndDelete({ tenantId, _id: catId });
  if (!cat) throw ApiError.notFound('Category not found');
  return cat;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Strip fields the client shouldn't set directly.
function sanitiseProduct(payload) {
  const allowed = [
    'name', 'description', 'sku', 'barcode',
    'category', 'supplier', 'unit', 'hsnCode', 'gstRate', 'priceIncludesTax',
    'costPrice', 'sellingPrice', 'mrp',
    'trackInventory', 'stock', 'lowStockThreshold',
    'hasVariants', 'variants', 'batches',
    'images', 'isActive',
  ];
  const out = {};
  for (const key of allowed) {
    if (payload[key] !== undefined) out[key] = payload[key];
  }
  return out;
}

function escapeRegex(s) {
  return (s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  getProducts, getProduct, createProduct, updateProduct, deleteProduct,
  adjustStock, importCsv,
  getCategories, createCategory, updateCategory, deleteCategory,
};

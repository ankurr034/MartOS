const inventoryService = require('./inventory.service');

// ─── Products ───

async function listProducts(req, res) {
  const result = await inventoryService.getProducts(req.tenantId, req.query);
  res.json(result);
}

async function getProduct(req, res) {
  const product = await inventoryService.getProduct(req.tenantId, req.params.id);
  res.json(product);
}

async function createProduct(req, res) {
  const product = await inventoryService.createProduct(req.tenantId, req.body);
  res.status(201).json(product);
}

async function updateProduct(req, res) {
  const product = await inventoryService.updateProduct(req.tenantId, req.params.id, req.body);
  res.json(product);
}

async function deleteProduct(req, res) {
  const product = await inventoryService.deleteProduct(req.tenantId, req.params.id);
  res.json({ message: 'Product deleted', sku: product.sku });
}

// ─── Stock ───

async function adjustStock(req, res) {
  const product = await inventoryService.adjustStock(req.tenantId, {
    productId: req.params.id,
    ...req.body,
  });
  res.json(product);
}

// ─── CSV ───

async function importCSV(req, res) {
  const { rows } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ message: 'rows must be a non-empty array' });
  }
  const result = await inventoryService.importCsv(req.tenantId, rows);
  res.json({ message: `Imported: ${result.created} new, ${result.updated} updated`, ...result });
}

// ─── Categories ───

async function listCategories(req, res) {
  const cats = await inventoryService.getCategories(req.tenantId);
  res.json(cats);
}

async function createCategory(req, res) {
  const cat = await inventoryService.createCategory(req.tenantId, req.body);
  res.status(201).json(cat);
}

async function updateCategory(req, res) {
  const cat = await inventoryService.updateCategory(req.tenantId, req.params.id, req.body);
  res.json(cat);
}

async function deleteCategory(req, res) {
  const cat = await inventoryService.deleteCategory(req.tenantId, req.params.id);
  res.json({ message: 'Category deleted', name: cat.name });
}

module.exports = {
  listProducts, getProduct, createProduct, updateProduct, deleteProduct,
  adjustStock, importCSV,
  listCategories, createCategory, updateCategory, deleteCategory,
};

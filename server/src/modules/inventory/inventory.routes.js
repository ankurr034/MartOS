const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize, requireFeature } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./inventory.controller.js');

const router = express.Router();

// All roles with inventory access can view products/categories.
router.use(protect);
router.use(requireFeature('inventory'));

const EDITORS = [ROLES.OWNER, ROLES.MANAGER];

// ─── Products ───
router.get('/products', asyncHandler(ctrl.listProducts));
router.get('/products/:id', asyncHandler(ctrl.getProduct));
router.post('/products', authorize(...EDITORS), asyncHandler(ctrl.createProduct));
router.put('/products/:id', authorize(...EDITORS), asyncHandler(ctrl.updateProduct));
router.delete('/products/:id', authorize(...EDITORS), asyncHandler(ctrl.deleteProduct));

// ─── Stock ───
router.post('/products/:id/stock', authorize(...EDITORS), asyncHandler(ctrl.adjustStock));

// ─── CSV ───
router.post('/import', authorize(...EDITORS), asyncHandler(ctrl.importCSV));

// ─── Categories ───
router.get('/categories', asyncHandler(ctrl.listCategories));
router.post('/categories', authorize(...EDITORS), asyncHandler(ctrl.createCategory));
router.put('/categories/:id', authorize(...EDITORS), asyncHandler(ctrl.updateCategory));
router.delete('/categories/:id', authorize(...EDITORS), asyncHandler(ctrl.deleteCategory));

module.exports = router;

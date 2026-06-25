const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize, requireFeature } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./sales.controller');

const router = express.Router();

router.use(protect);
router.use(requireFeature('basic_reports'));

const VIEW_ROLES = [ROLES.OWNER, ROLES.MANAGER];

// Reports first so '/reports/...' is not shadowed by '/:id'.
router.get('/reports/summary', authorize(...VIEW_ROLES), asyncHandler(ctrl.summary));
router.get('/reports/gst', authorize(...VIEW_ROLES), requireFeature('gst_reports'), asyncHandler(ctrl.gst));

router.get('/', authorize(...VIEW_ROLES, ROLES.CASHIER), asyncHandler(ctrl.list));
router.get('/:id', authorize(...VIEW_ROLES, ROLES.CASHIER), asyncHandler(ctrl.getOne));

module.exports = router;

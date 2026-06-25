const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize, requireFeature } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./pos.controller');

const router = express.Router();

router.use(protect);
router.use(requireFeature('pos'));

// All POS roles (owner, manager, cashier) can use the billing screen.
const POS_ROLES = [ROLES.OWNER, ROLES.MANAGER, ROLES.CASHIER];

// Product search
router.get('/search', authorize(...POS_ROLES), asyncHandler(ctrl.search));

// Hold / retrieve bills
router.post('/hold', authorize(...POS_ROLES), asyncHandler(ctrl.hold));
router.get('/held', authorize(...POS_ROLES), asyncHandler(ctrl.heldList));
router.delete('/held/:id', authorize(...POS_ROLES), asyncHandler(ctrl.deleteHeld));

// Create sale
router.post('/sale', authorize(...POS_ROLES), asyncHandler(ctrl.createSale));

// Return
router.post('/sale/:id/return', authorize(ROLES.OWNER, ROLES.MANAGER), asyncHandler(ctrl.returnSale));

// Cash drawer summary
router.get('/daily-summary', authorize(...POS_ROLES), asyncHandler(ctrl.dailySummary));

module.exports = router;

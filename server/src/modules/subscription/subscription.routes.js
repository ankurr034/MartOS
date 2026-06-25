const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./subscription.controller');

const router = express.Router();

router.use(protect);

// Plans list is informational — any logged-in user may read it.
router.get('/plans', asyncHandler(ctrl.plans));
router.get('/', asyncHandler(ctrl.current));

// Only the owner can change the shop's plan (billing decision).
router.post('/change-plan', authorize(ROLES.OWNER), asyncHandler(ctrl.changePlan));

module.exports = router;

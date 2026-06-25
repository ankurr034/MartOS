const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize, requireFeature } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./purchases.controller');

const router = express.Router();

router.use(protect);
router.use(requireFeature('purchases'));

const EDITORS = [ROLES.OWNER, ROLES.MANAGER];

router.get('/', authorize(...EDITORS), asyncHandler(ctrl.list));
router.get('/:id', authorize(...EDITORS), asyncHandler(ctrl.getOne));
router.post('/', authorize(...EDITORS), asyncHandler(ctrl.create));
router.post('/:id/receive', authorize(...EDITORS), asyncHandler(ctrl.receive));
router.post('/:id/payment', authorize(...EDITORS), asyncHandler(ctrl.payment));
router.post('/:id/cancel', authorize(ROLES.OWNER), asyncHandler(ctrl.cancel));

module.exports = router;

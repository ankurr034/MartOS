const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize, requireFeature } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./customers.controller');

const router = express.Router();

router.use(protect);
router.use(requireFeature('crm'));

// Owner/manager manage customers; cashier may view + look up for khata at POS.
const VIEW_ROLES = [ROLES.OWNER, ROLES.MANAGER, ROLES.CASHIER];
const EDITORS = [ROLES.OWNER, ROLES.MANAGER];

router.get('/', authorize(...VIEW_ROLES), asyncHandler(ctrl.list));
router.get('/:id', authorize(...VIEW_ROLES), asyncHandler(ctrl.getOne));
router.get('/:id/ledger', authorize(...VIEW_ROLES), asyncHandler(ctrl.ledger));

router.post('/', authorize(...EDITORS), asyncHandler(ctrl.create));
router.put('/:id', authorize(...EDITORS), asyncHandler(ctrl.update));
router.delete('/:id', authorize(...EDITORS), asyncHandler(ctrl.remove));

// Recording a khata repayment is a billing action — cashier allowed too.
router.post('/:id/payment', authorize(...VIEW_ROLES), asyncHandler(ctrl.payment));

module.exports = router;

const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize, requireFeature } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./expenses.controller');

const router = express.Router();

router.use(protect);
router.use(requireFeature('expenses'));

const EDITORS = [ROLES.OWNER, ROLES.MANAGER];

router.get('/', authorize(...EDITORS), asyncHandler(ctrl.list));
router.post('/', authorize(...EDITORS), asyncHandler(ctrl.create));
router.put('/:id', authorize(...EDITORS), asyncHandler(ctrl.update));
router.delete('/:id', authorize(...EDITORS), asyncHandler(ctrl.remove));

module.exports = router;

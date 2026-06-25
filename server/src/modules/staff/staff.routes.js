const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./staff.controller');

const router = express.Router();

// Staff/HR has no dedicated plan feature key — gate on role only.
router.use(protect);

const EDITORS = [ROLES.OWNER, ROLES.MANAGER];

router.get('/', authorize(...EDITORS), asyncHandler(ctrl.list));
router.get('/:id', authorize(...EDITORS), asyncHandler(ctrl.getOne));
router.post('/', authorize(...EDITORS), asyncHandler(ctrl.create));
router.put('/:id', authorize(...EDITORS), asyncHandler(ctrl.update));
router.delete('/:id', authorize(ROLES.OWNER), asyncHandler(ctrl.remove));
router.post('/:id/attendance', authorize(...EDITORS), asyncHandler(ctrl.attendance));
router.post('/:id/salary', authorize(ROLES.OWNER), asyncHandler(ctrl.salary));

module.exports = router;

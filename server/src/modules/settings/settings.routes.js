const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./settings.controller');

const router = express.Router();

router.use(protect);

const EDITORS = [ROLES.OWNER, ROLES.MANAGER];

// Shop profile — owner/manager may view & edit.
router.get('/profile', authorize(...EDITORS), asyncHandler(ctrl.getProfile));
router.put('/profile', authorize(...EDITORS), asyncHandler(ctrl.updateProfile));

// Team management — owner only (it controls logins).
router.get('/users', authorize(...EDITORS), asyncHandler(ctrl.listUsers));
router.post('/users', authorize(ROLES.OWNER), asyncHandler(ctrl.createUser));
router.put('/users/:id', authorize(ROLES.OWNER), asyncHandler(ctrl.updateUser));
router.delete('/users/:id', authorize(ROLES.OWNER), asyncHandler(ctrl.removeUser));

module.exports = router;

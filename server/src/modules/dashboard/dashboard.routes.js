const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, requireFeature } = require('../../middleware/auth.middleware');
const ctrl = require('./dashboard.controller');

const router = express.Router();

// All authenticated roles can view their shop's dashboard.
router.get('/summary', protect, requireFeature('dashboard'), asyncHandler(ctrl.summary));

module.exports = router;

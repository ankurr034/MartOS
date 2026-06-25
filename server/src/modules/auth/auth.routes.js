/**
 * Auth routes, mounted at /api/auth in app.js.
 *
 * Public:    register, login, refresh, logout
 * Protected: me, and user-management (RBAC: owner/manager only)
 *
 * A stricter rate limiter is applied to the credential endpoints to slow down
 * brute-force / credential-stuffing attempts.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const asyncHandler = require('../../utils/asyncHandler');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { ROLES } = require('../../config/constants');
const ctrl = require('./auth.controller');

const router = express.Router();

// Max 10 attempts / 15 min per IP on sensitive auth actions.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.' },
});

// --- Public ---
router.post('/register', authLimiter, asyncHandler(ctrl.register));
router.post('/login', authLimiter, asyncHandler(ctrl.login));
router.post('/refresh', asyncHandler(ctrl.refresh));
router.post('/logout', asyncHandler(ctrl.logout));

// --- Protected ---
router.get('/me', protect, asyncHandler(ctrl.me));

// User management within a shop (RBAC + plan maxUsers gating in the service).
router.post('/users', protect, authorize(ROLES.OWNER, ROLES.MANAGER), asyncHandler(ctrl.createUser));
router.get('/users', protect, authorize(ROLES.OWNER, ROLES.MANAGER), asyncHandler(ctrl.listUsers));

module.exports = router;

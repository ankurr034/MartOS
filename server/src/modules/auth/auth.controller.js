/**
 * Auth controllers — thin HTTP layer over auth.service.
 * Each is wrapped with asyncHandler at the route level, so they can just throw.
 */
const authService = require('./auth.service');
const { User } = require('../../models');

// POST /api/auth/register  (public) — shop setup wizard
async function register(req, res) {
  const { user, tenant, tokens } = await authService.register(req.body, req.headers['user-agent']);
  res.status(201).json({
    message: 'Shop registered successfully. Your 14-day trial has started.',
    user,
    tenant,
    ...tokens,
  });
}

// POST /api/auth/login  (public)
async function login(req, res) {
  const { user, tenant, tokens } = await authService.login(req.body, req.headers['user-agent']);
  res.json({ message: 'Logged in', user, tenant, ...tokens });
}

// POST /api/auth/refresh  (public — uses refresh token in body)
async function refresh(req, res) {
  const { tokens } = await authService.refresh(req.body.refreshToken, req.headers['user-agent']);
  res.json({ message: 'Token refreshed', ...tokens });
}

// POST /api/auth/logout  (public)
async function logout(req, res) {
  await authService.logout(req.body.refreshToken);
  res.json({ message: 'Logged out' });
}

// GET /api/auth/me  (protected)
async function me(req, res) {
  res.json({ user: req.user, tenant: req.tenant });
}

// POST /api/auth/users  (protected, owner/manager) — invite a staff login
async function createUser(req, res) {
  const user = await authService.createSubUser(req.tenant, req.body);
  res.status(201).json({ message: 'User created', user });
}

// GET /api/auth/users  (protected, owner/manager) — list shop logins
async function listUsers(req, res) {
  const users = await User.find({ tenantId: req.tenantId }).sort('-createdAt');
  res.json({ count: users.length, users });
}

module.exports = { register, login, refresh, logout, me, createUser, listUsers };

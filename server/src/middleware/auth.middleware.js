/**
 * The three guards that enforce the SaaS rules on every protected route:
 *
 *   protect          -> valid JWT? loads req.user + req.tenant + req.tenantId
 *   authorize(roles) -> RBAC: is the user's role allowed here?
 *   requireFeature   -> plan gating: does the tenant's plan include this feature?
 *
 * Usage:
 *   router.get('/reports', protect, authorize('owner','manager'),
 *                          requireFeature('gst_reports'), handler);
 */
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const { User, Tenant } = require('../models');
const { PLAN_LIMITS } = require('../config/constants');

// 1) Authentication — must run first on any protected route.
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw ApiError.unauthorized('No token provided');
  }

  const token = header.slice(7);
  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('User no longer exists or is inactive');
  }

  const tenant = await Tenant.findById(user.tenantId);
  if (!tenant || !tenant.isActive) {
    throw ApiError.forbidden('This shop account is inactive');
  }

  // Everything downstream reads these. tenantId is THE multi-tenant guard:
  // every query in feature modules must filter by req.tenantId.
  req.user = user;
  req.tenant = tenant;
  req.tenantId = tenant._id;
  next();
});

// 2) Role-based access control. Pass the roles allowed to hit the route.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!roles.includes(req.user.role)) {
    throw ApiError.forbidden('You do not have permission to perform this action');
  }
  next();
};

// 3) Plan-based feature gating. `feature` must match a key in PLAN_LIMITS.features.
const requireFeature = (feature) => (req, res, next) => {
  const limits = PLAN_LIMITS[req.tenant.plan] || { features: [] };
  const features = limits.features || [];
  const allowed = features.includes('*') || features.includes(feature);
  if (!allowed) {
    throw ApiError.forbidden(`Your current plan (${req.tenant.plan}) does not include "${feature}". Please upgrade.`);
  }
  next();
};

module.exports = { protect, authorize, requireFeature };

/**
 * Auth business logic — kept separate from the controller so it's easy to test
 * and reuse. Controllers just translate HTTP <-> these functions.
 */
const ApiError = require('../../utils/ApiError');
const { generateUniqueSlug } = require('../../utils/slug');
const { issueTokens, verifyRefreshToken, hashToken } = require('../../utils/jwt');
const {
  Tenant, User, Subscription,
} = require('../../models');
const {
  ROLES, PLANS, SUBSCRIPTION_STATUS, PLAN_LIMITS,
} = require('../../config/constants');

const TRIAL_DAYS = 14;
const ms = (days) => days * 24 * 60 * 60 * 1000;

// Save a refresh token (hashed) on the user so we can validate/rotate it later.
async function storeRefreshToken(user, refreshToken, userAgent) {
  const decoded = verifyRefreshToken(refreshToken);
  user.refreshTokens.push({
    tokenHash: hashToken(refreshToken),
    userAgent: userAgent || 'unknown',
    expiresAt: new Date(decoded.exp * 1000),
  });
  // Drop any expired tokens while we're here (cheap housekeeping).
  user.refreshTokens = user.refreshTokens.filter((t) => t.expiresAt > new Date());
  await user.save();
}

/**
 * Register = the shop-setup wizard. Creates, atomically-ish:
 *   tenant (shop) + owner user + a 14-day trial subscription.
 * If any step fails we roll back the tenant so no orphan shops are left.
 */
async function register(input, userAgent) {
  const { shopName, ownerName, email, password, phone, businessType } = input;

  if (!shopName || !ownerName || !email || !password) {
    throw ApiError.badRequest('shopName, ownerName, email and password are required');
  }
  if (password.length < 6) {
    throw ApiError.badRequest('Password must be at least 6 characters');
  }

  const slug = await generateUniqueSlug(Tenant, shopName);

  // 1) Shop
  const tenant = await Tenant.create({
    name: shopName,
    slug,
    businessType: businessType || 'retail',
    ownerName,
    email: email.toLowerCase(),
    phone,
    plan: PLANS.BASIC,
    subscriptionStatus: SUBSCRIPTION_STATUS.TRIALING,
    trialEndsAt: new Date(Date.now() + ms(TRIAL_DAYS)),
  });

  try {
    // 2) Owner login
    const user = await User.create({
      tenantId: tenant._id,
      name: ownerName,
      email: email.toLowerCase(),
      phone,
      password,
      role: ROLES.OWNER,
    });

    // 3) Trial subscription (source of truth for billing)
    await Subscription.create({
      tenant: tenant._id,
      plan: PLANS.BASIC,
      status: SUBSCRIPTION_STATUS.TRIALING,
      maxUsers: PLAN_LIMITS[PLANS.BASIC].maxUsers,
      trialEndsAt: tenant.trialEndsAt,
      currentPeriodStart: new Date(),
      currentPeriodEnd: tenant.trialEndsAt,
    });

    const tokens = issueTokens(user);
    await storeRefreshToken(user, tokens.refreshToken, userAgent);

    return { user, tenant, tokens };
  } catch (err) {
    // Roll back the shop so a failed signup doesn't leave junk behind.
    await Tenant.deleteOne({ _id: tenant._id });
    if (err.code === 11000) throw ApiError.conflict('An account with this email already exists');
    throw err;
  }
}

/**
 * Login. Email is unique only WITHIN a shop, so if the same email exists in
 * multiple shops we ask the caller to disambiguate with the shop `slug`.
 */
async function login({ email, password, slug }, userAgent) {
  if (!email || !password) throw ApiError.badRequest('Email and password are required');

  const query = { email: email.toLowerCase() };
  if (slug) {
    const tenant = await Tenant.findOne({ slug });
    if (!tenant) throw ApiError.unauthorized('Invalid credentials');
    query.tenantId = tenant._id;
  }

  const users = await User.find(query).select('+password +refreshTokens');
  if (users.length === 0) throw ApiError.unauthorized('Invalid credentials');
  if (users.length > 1) {
    throw ApiError.badRequest('This email is used by more than one shop. Please include your shop "slug".');
  }

  const user = users[0];
  const ok = await user.comparePassword(password);
  if (!ok) throw ApiError.unauthorized('Invalid credentials');
  if (!user.isActive) throw ApiError.forbidden('Your account is inactive');

  const tenant = await Tenant.findById(user.tenantId);
  if (!tenant || !tenant.isActive) throw ApiError.forbidden('This shop account is inactive');

  const tokens = issueTokens(user);
  await storeRefreshToken(user, tokens.refreshToken, userAgent);

  user.lastLoginAt = new Date();
  await user.save();

  return { user, tenant, tokens };
}

/**
 * Refresh = rotate tokens. The presented refresh token must match a stored
 * hash; we then remove it and issue a new pair (rotation). If a token is
 * presented that we don't recognise, it's treated as reuse -> reject.
 */
async function refresh(refreshToken, userAgent) {
  if (!refreshToken) throw ApiError.unauthorized('No refresh token provided');

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user || !user.isActive) throw ApiError.unauthorized('User no longer exists or is inactive');

  const presentedHash = hashToken(refreshToken);
  const exists = user.refreshTokens.some((t) => t.tokenHash === presentedHash);
  if (!exists) throw ApiError.unauthorized('Refresh token not recognised. Please log in again.');

  // Rotate: remove the used token, issue + store a new one.
  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== presentedHash);
  const tokens = issueTokens(user);
  await storeRefreshToken(user, tokens.refreshToken, userAgent);

  return { tokens };
}

// Logout = forget this device's refresh token (best-effort).
async function logout(refreshToken) {
  if (!refreshToken) return;
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    return; // already invalid — nothing to do
  }
  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) return;
  const presentedHash = hashToken(refreshToken);
  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== presentedHash);
  await user.save();
}

/**
 * Create another login inside the shop (owner/manager invites staff).
 * Enforces the plan's maxUsers limit — the core SaaS gating example.
 */
async function createSubUser(tenant, input) {
  const { name, email, password, phone, role } = input;
  if (!name || !email || !password) {
    throw ApiError.badRequest('name, email and password are required');
  }

  // You cannot create another owner via this endpoint.
  const allowedRoles = [ROLES.MANAGER, ROLES.CASHIER, ROLES.STAFF];
  if (!allowedRoles.includes(role)) {
    throw ApiError.badRequest(`role must be one of: ${allowedRoles.join(', ')}`);
  }

  // Plan limit check.
  const limit = PLAN_LIMITS[tenant.plan]?.maxUsers; // null = unlimited
  if (limit !== null && limit !== undefined) {
    const count = await User.countDocuments({ tenantId: tenant._id, isActive: true });
    if (count >= limit) {
      throw ApiError.forbidden(
        `Your ${tenant.plan} plan allows ${limit} user(s). Upgrade your plan to add more.`
      );
    }
  }

  try {
    const user = await User.create({
      tenantId: tenant._id,
      name,
      email: email.toLowerCase(),
      phone,
      password,
      role,
    });
    return user;
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('A user with this email already exists in your shop');
    throw err;
  }
}

module.exports = { register, login, refresh, logout, createSubUser };

/**
 * Subscription service — the SaaS billing record for a tenant.
 *
 * NOTE: Razorpay is not wired yet, so `changePlan` is a MOCK switch: it updates
 * the Subscription doc + the cached Tenant.plan immediately, with no payment.
 * When Razorpay lands, createOrder/verifyPayment will gate this transition.
 */
const ApiError = require('../../utils/ApiError');
const { Subscription, Tenant, User, Product } = require('../../models');
const {
  PLAN_VALUES, PLAN_LIMITS, PLANS, SUBSCRIPTION_STATUS,
} = require('../../config/constants');

// Display pricing for the plan cards (₹ / month). Mock figures.
const PLAN_PRICING = {
  basic: { monthly: 0, annual: 0 },
  pro: { monthly: 799, annual: 7990 },
  enterprise: { monthly: 1999, annual: 19990 },
};

const PLAN_LABELS = {
  basic: 'Basic', pro: 'Pro', enterprise: 'Enterprise',
};

function planCard(plan) {
  const limits = PLAN_LIMITS[plan];
  return {
    plan,
    label: PLAN_LABELS[plan],
    pricing: PLAN_PRICING[plan],
    maxUsers: limits.maxUsers,
    maxProducts: limits.maxProducts,
    features: limits.features,
  };
}

async function getCurrent(tenantId) {
  const [subscription, tenant, userCount, productCount] = await Promise.all([
    Subscription.findOne({ tenant: tenantId }).lean(),
    Tenant.findById(tenantId).lean(),
    User.countDocuments({ tenantId, isActive: true }),
    Product.countDocuments({ tenantId }),
  ]);

  const plan = subscription?.plan || tenant?.plan || PLANS.BASIC;
  const limits = PLAN_LIMITS[plan];

  // Trial countdown from whichever source has it.
  const trialEndsAt = subscription?.trialEndsAt || tenant?.trialEndsAt || null;
  const now = Date.now();
  const trialDaysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - now) / (24 * 60 * 60 * 1000)))
    : 0;

  return {
    plan,
    label: PLAN_LABELS[plan],
    status: subscription?.status || tenant?.subscriptionStatus || SUBSCRIPTION_STATUS.TRIALING,
    billingCycle: subscription?.billingCycle || 'monthly',
    pricing: PLAN_PRICING[plan],
    trialEndsAt,
    trialDaysLeft,
    currentPeriodEnd: subscription?.currentPeriodEnd || null,
    usage: {
      users: { used: userCount, limit: limits.maxUsers },
      products: { used: productCount, limit: limits.maxProducts },
    },
    invoices: (subscription?.invoices || []).slice().reverse(),
  };
}

function listPlans() {
  return PLAN_VALUES.map(planCard);
}

async function changePlan(tenantId, { plan, billingCycle = 'monthly' }) {
  if (!PLAN_VALUES.includes(plan)) {
    throw ApiError.badRequest(`Plan must be one of: ${PLAN_VALUES.join(', ')}`);
  }
  const limits = PLAN_LIMITS[plan];
  const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';
  const amount = PLAN_PRICING[plan][cycle];

  const now = new Date();
  const periodEnd = new Date(now);
  if (cycle === 'annual') periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  else periodEnd.setMonth(periodEnd.getMonth() + 1);

  // Update (or create) the subscription record — the source of truth.
  const subscription = await Subscription.findOneAndUpdate(
    { tenant: tenantId },
    {
      $set: {
        plan,
        status: SUBSCRIPTION_STATUS.ACTIVE,
        billingCycle: cycle,
        amount,
        maxUsers: limits.maxUsers ?? 9999,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  // Keep the cached copy on Tenant in sync (plan-gating reads this).
  await Tenant.updateOne(
    { _id: tenantId },
    { $set: { plan, subscriptionStatus: SUBSCRIPTION_STATUS.ACTIVE } }
  );

  return { subscription, message: `Plan changed to ${PLAN_LABELS[plan]} (${cycle}).` };
}

module.exports = { getCurrent, listPlans, changePlan };

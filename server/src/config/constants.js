/**
 * Central place for every enum and limit used across the schema.
 * Keeping these here (instead of hard-coding strings in each model) means
 * a value is spelled exactly the same everywhere, and changing a plan limit
 * is a one-line edit.
 *
 * Convention: the OBJECT form (e.g. ROLES.OWNER) is for use in code,
 * the ARRAY form (e.g. ROLE_VALUES) is what Mongoose `enum:` validators want.
 */

// --- User roles (login accounts) ---
const ROLES = {
  OWNER: 'owner',     // shop owner – full access to their tenant
  MANAGER: 'manager', // can manage inventory, staff, reports
  CASHIER: 'cashier', // POS / billing only
  STAFF: 'staff',     // limited helper access
};
const ROLE_VALUES = Object.values(ROLES);

// --- SaaS plans ---
const PLANS = {
  BASIC: 'basic',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
};
const PLAN_VALUES = Object.values(PLANS);

/**
 * Per-plan limits used by plan-gating middleware later.
 * `maxUsers: null` means unlimited.
 * `features` is the allow-list a feature flag check reads from.
 */
const PLAN_LIMITS = {
  basic: {
    maxUsers: 1,
    maxProducts: 500,
    features: ['inventory', 'pos', 'basic_reports', 'dashboard'],
  },
  pro: {
    maxUsers: 5,
    maxProducts: 10000,
    features: [
      'inventory', 'pos', 'basic_reports', 'dashboard',
      'crm', 'suppliers', 'purchases', 'expenses', 'gst_reports', 'whatsapp',
    ],
  },
  enterprise: {
    maxUsers: null,
    maxProducts: null,
    features: ['*'], // everything
  },
};

// --- Subscription lifecycle ---
const SUBSCRIPTION_STATUS = {
  TRIALING: 'trialing',
  ACTIVE: 'active',
  PAST_DUE: 'past_due',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
};
const SUBSCRIPTION_STATUS_VALUES = Object.values(SUBSCRIPTION_STATUS);

const BILLING_CYCLES = ['monthly', 'annual'];

// --- POS / payments ---
const PAYMENT_MODES = {
  CASH: 'cash',
  UPI: 'upi',
  CARD: 'card',
  CREDIT: 'credit', // goods on khata / due
};
const PAYMENT_MODE_VALUES = Object.values(PAYMENT_MODES);

const PAYMENT_STATUS = ['paid', 'partial', 'unpaid'];

// --- Sale lifecycle ---
const SALE_STATUS = {
  COMPLETED: 'completed',
  HELD: 'held',       // parked bill to retrieve later
  RETURNED: 'returned',
  REFUNDED: 'refunded',
};
const SALE_STATUS_VALUES = Object.values(SALE_STATUS);

// --- Purchase order lifecycle ---
const PURCHASE_STATUS = {
  DRAFT: 'draft',
  ORDERED: 'ordered',
  PARTIAL: 'partial',   // some items received
  RECEIVED: 'received',
  CANCELLED: 'cancelled',
};
const PURCHASE_STATUS_VALUES = Object.values(PURCHASE_STATUS);

// --- Discounts ---
const DISCOUNT_TYPES = ['percentage', 'flat'];

// --- GST slabs commonly used in India ---
const GST_RATES = [0, 5, 12, 18, 28];

// --- Customer segmentation ---
const CUSTOMER_SEGMENTS = ['new', 'regular', 'vip'];

// --- Expense categories ---
const EXPENSE_CATEGORIES = [
  'rent', 'electricity', 'salary', 'supplies',
  'maintenance', 'marketing', 'transport', 'misc',
];

// --- Staff attendance ---
const ATTENDANCE_STATUS = ['present', 'absent', 'half_day', 'leave', 'holiday'];
const ATTENDANCE_METHODS = ['manual', 'qr'];

// --- Notifications ---
const NOTIFICATION_TYPES = [
  'low_stock', 'out_of_stock', 'due_payment',
  'daily_summary', 'subscription_expiry', 'custom',
];
const NOTIFICATION_CHANNELS = ['in_app', 'whatsapp', 'sms', 'email'];
const NOTIFICATION_STATUS = ['pending', 'sent', 'failed', 'read'];

// --- Units of measure ---
const PRODUCT_UNITS = ['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'dozen'];

module.exports = {
  ROLES, ROLE_VALUES,
  PLANS, PLAN_VALUES, PLAN_LIMITS,
  SUBSCRIPTION_STATUS, SUBSCRIPTION_STATUS_VALUES, BILLING_CYCLES,
  PAYMENT_MODES, PAYMENT_MODE_VALUES, PAYMENT_STATUS,
  SALE_STATUS, SALE_STATUS_VALUES,
  PURCHASE_STATUS, PURCHASE_STATUS_VALUES,
  DISCOUNT_TYPES, GST_RATES,
  CUSTOMER_SEGMENTS, EXPENSE_CATEGORIES,
  ATTENDANCE_STATUS, ATTENDANCE_METHODS,
  NOTIFICATION_TYPES, NOTIFICATION_CHANNELS, NOTIFICATION_STATUS,
  PRODUCT_UNITS,
};

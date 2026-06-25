/**
 * Seed a demo shop you can log in to immediately, with enough data for the
 * dashboard to look alive (products, customers, a week of sales).
 *
 *   Login:  demo@martos.com  /  demo1234   (role: owner, plan: pro)
 *
 * Idempotent — it deletes any previous demo shop first, then recreates it.
 * Run:  npm run seed:demo
 */
require('dotenv').config();
const { connectDB, disconnectDB } = require('../src/config/db');
const {
  Tenant, User, Category, Product, Customer, Sale, Subscription, Counter,
} = require('../src/models');
const { formatNumber } = require('../src/utils/sequence');
const { PLANS, SUBSCRIPTION_STATUS, ROLES, PLAN_LIMITS } = require('../src/config/constants');

const DEMO_SLUG = 'demo-mart';
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function startOfDay(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }

async function wipeExisting() {
  const existing = await Tenant.findOne({ slug: DEMO_SLUG });
  if (!existing) return;
  const tenantId = existing._id;
  await Promise.all([
    User.deleteMany({ tenantId }),
    Category.deleteMany({ tenantId }),
    Product.deleteMany({ tenantId }),
    Customer.deleteMany({ tenantId }),
    Sale.deleteMany({ tenantId }),
    Subscription.deleteMany({ tenant: tenantId }),
    Counter.deleteMany({ tenantId }),
    Tenant.deleteOne({ _id: tenantId }),
  ]);
  console.log('🧹 Removed previous demo shop');
}

async function run() {
  await connectDB();
  await wipeExisting();

  // --- Tenant (Pro plan so every feature is unlocked for the demo) ---
  const tenant = await Tenant.create({
    name: 'Demo Mart',
    slug: DEMO_SLUG,
    businessType: 'mart',
    ownerName: 'Demo Owner',
    email: 'demo@martos.com',
    phone: '9000000000',
    gstin: '29ABCDE1234F1Z5',
    plan: PLANS.PRO,
    subscriptionStatus: SUBSCRIPTION_STATUS.TRIALING,
    trialEndsAt: addDays(new Date(), 14),
  });

  await User.create({
    tenantId: tenant._id,
    name: 'Demo Owner',
    email: 'demo@martos.com',
    phone: '9000000000',
    password: 'demo1234',
    role: ROLES.OWNER,
  });

  await Subscription.create({
    tenant: tenant._id,
    plan: PLANS.PRO,
    status: SUBSCRIPTION_STATUS.TRIALING,
    maxUsers: PLAN_LIMITS.pro.maxUsers,
    trialEndsAt: tenant.trialEndsAt,
    currentPeriodStart: new Date(),
    currentPeriodEnd: tenant.trialEndsAt,
  });

  // --- Categories ---
  const catNames = ['Beverages', 'Snacks', 'Grocery', 'Dairy', 'Personal Care'];
  const categories = await Category.create(catNames.map((name) => ({ tenantId: tenant._id, name })));
  const catByName = Object.fromEntries(categories.map((c) => [c.name, c._id]));

  // --- Products (a couple intentionally low on stock) ---
  const productDefs = [
    { name: 'Cola 500ml', cat: 'Beverages', cost: 25, sell: 40, mrp: 45, stock: 60, gst: 12 },
    { name: 'Potato Chips 50g', cat: 'Snacks', cost: 12, sell: 20, mrp: 20, stock: 4, gst: 12, low: 5 },
    { name: 'Basmati Rice 1kg', cat: 'Grocery', cost: 70, sell: 95, mrp: 110, stock: 30, gst: 5 },
    { name: 'Toor Dal 1kg', cat: 'Grocery', cost: 110, sell: 140, mrp: 150, stock: 22, gst: 5 },
    { name: 'Milk 1L', cat: 'Dairy', cost: 48, sell: 56, mrp: 58, stock: 3, gst: 0, low: 5 },
    { name: 'Butter 100g', cat: 'Dairy', cost: 48, sell: 60, mrp: 62, stock: 18, gst: 12 },
    { name: 'Biscuits Pack', cat: 'Snacks', cost: 18, sell: 30, mrp: 30, stock: 40, gst: 18 },
    { name: 'Shampoo Sachet', cat: 'Personal Care', cost: 2, sell: 4, mrp: 5, stock: 200, gst: 18 },
    { name: 'Soap Bar', cat: 'Personal Care', cost: 22, sell: 35, mrp: 38, stock: 50, gst: 18 },
    { name: 'Tea 250g', cat: 'Beverages', cost: 90, sell: 120, mrp: 130, stock: 16, gst: 5 },
  ];
  const products = await Product.create(
    productDefs.map((p, i) => ({
      tenantId: tenant._id,
      name: p.name,
      sku: `SKU-${String(i + 1).padStart(3, '0')}`,
      barcode: `89000000000${i}`,
      category: catByName[p.cat],
      unit: 'pcs',
      gstRate: p.gst,
      costPrice: p.cost,
      sellingPrice: p.sell,
      mrp: p.mrp,
      stock: p.stock,
      lowStockThreshold: p.low || 5,
    }))
  );

  // --- Customers (two with outstanding khata/dues) ---
  const customerDefs = [
    { name: 'Anita Verma', phone: '8800000001', segment: 'vip', loyalty: 120, due: 1500 },
    { name: 'Rahul Gupta', phone: '8800000002', segment: 'regular', loyalty: 45, due: 0 },
    { name: 'Sunita Devi', phone: '8800000003', segment: 'regular', loyalty: 30, due: 800 },
    { name: 'Imran Khan', phone: '8800000004', segment: 'new', loyalty: 0, due: 0 },
    { name: 'Priya Nair', phone: '8800000005', segment: 'vip', loyalty: 210, due: 0 },
  ];
  const customers = await Customer.create(
    customerDefs.map((c) => ({
      tenantId: tenant._id,
      name: c.name,
      phone: c.phone,
      segment: c.segment,
      loyaltyPoints: c.loyalty,
      creditBalance: c.due,
    }))
  );

  // --- Sales across the last 7 days (incl. today) ---
  const ownerUser = await User.findOne({ tenantId: tenant._id, role: ROLES.OWNER });
  let saleCount = 0;

  for (let dayOffset = 6; dayOffset >= 0; dayOffset -= 1) {
    const day = addDays(startOfDay(), -dayOffset);
    const numSales = dayOffset === 0 ? rand(3, 6) : rand(2, 5); // a few more today

    for (let s = 0; s < numSales; s += 1) {
      const numItems = rand(1, 3);
      const items = [];
      let subTotal = 0;

      for (let k = 0; k < numItems; k += 1) {
        const prod = pick(products);
        const qty = rand(1, 4);
        const lineTotal = qty * prod.sellingPrice;
        subTotal += lineTotal;
        items.push({
          product: prod._id,
          name: prod.name,
          sku: prod.sku,
          quantity: qty,
          unitPrice: prod.sellingPrice,
          costPrice: prod.costPrice,
          taxRate: prod.gstRate,
          lineTotal,
        });
      }

      const grandTotal = subTotal;
      const invoiceNumber = await formatNumber(tenant._id, 'invoice', 'INV');
      const useCustomer = Math.random() < 0.6 ? pick(customers) : null;
      const mode = pick(['cash', 'upi', 'card']);

      const sale = await Sale.create({
        tenantId: tenant._id,
        invoiceNumber,
        customer: useCustomer?._id,
        cashier: ownerUser._id,
        items,
        subTotal,
        grandTotal,
        payments: [{ mode, amount: grandTotal }],
        amountPaid: grandTotal,
        paymentStatus: 'paid',
        status: 'completed',
      });

      // Backdate createdAt to the target day. We go through the native driver
      // because Mongoose treats the timestamp `createdAt` as immutable, so a
      // normal Model.updateOne($set: { createdAt }) would be silently ignored.
      const when = new Date(day);
      when.setHours(rand(9, 20), rand(0, 59), 0, 0);
      await Sale.collection.updateOne({ _id: sale._id }, { $set: { createdAt: when, updatedAt: when } });
      saleCount += 1;
    }
  }

  console.log('\n✅ Demo shop seeded:');
  console.log(`   Shop      : ${tenant.name} (slug: ${tenant.slug}, plan: ${tenant.plan})`);
  console.log(`   Products  : ${products.length}  | Customers: ${customers.length}  | Sales: ${saleCount}`);
  console.log('\n   🔑 Login → email: demo@martos.com   password: demo1234\n');

  await disconnectDB();
}

run().catch(async (err) => {
  console.error('❌ Seed failed:', err);
  await disconnectDB();
  process.exitCode = 1;
});

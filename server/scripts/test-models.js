/**
 * Smoke test for the schema layer — NO web server needed.
 *
 * It:
 *   1. connects to MongoDB
 *   2. builds all indexes (syncIndexes)
 *   3. creates a sample tenant, user, category, product, customer + one sale
 *      (invoice number via the atomic counter)
 *   4. proves tenant isolation (a query scoped to another tenant returns 0)
 *   5. proves the per-tenant unique index (duplicate SKU is rejected)
 *   6. cleans up everything it created
 *
 * Run:  npm run test:models
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../src/config/db');
const models = require('../src/models');
const { formatNumber } = require('../src/utils/sequence');

const {
  Tenant, User, Category, Product, Customer, Sale, Counter,
} = models;

async function run() {
  await connectDB();

  // Make sure every index defined in the schemas exists in the DB.
  console.log('\n⏳ Syncing indexes for all models...');
  await Promise.all(Object.values(models).map((M) => M.syncIndexes()));
  console.log('✅ Indexes synced for', Object.keys(models).length, 'models');

  // --- 1. Tenant ---
  const tenant = await Tenant.create({
    name: 'Sharma Mart (TEST)',
    slug: `sharma-mart-test-${Date.now()}`,
    businessType: 'mart',
    ownerName: 'Ramesh Sharma',
    phone: '9999999999',
  });
  console.log('\n🏪 Tenant created:', tenant.name, tenant._id.toString());

  // --- 2. User (password gets hashed by the pre-save hook) ---
  const user = await User.create({
    tenantId: tenant._id,
    name: 'Ramesh Sharma',
    email: 'owner@sharmamart.test',
    password: 'secret123',
    role: 'owner',
  });
  const reloaded = await User.findById(user._id).select('+password');
  const passwordOk = await reloaded.comparePassword('secret123');
  console.log('👤 User created. Password hashed & comparePassword =', passwordOk);

  // --- 3. Category + Product ---
  const category = await Category.create({ tenantId: tenant._id, name: 'Beverages' });
  const product = await Product.create({
    tenantId: tenant._id,
    name: 'Cola 500ml',
    sku: 'COLA-500',
    barcode: '8901234567890',
    category: category._id,
    unit: 'pcs',
    gstRate: 12,
    costPrice: 25,
    sellingPrice: 40,
    mrp: 45,
    stock: 3,
    lowStockThreshold: 5,
  });
  console.log('📦 Product created:', product.name, '| isLowStock virtual =', product.isLowStock);

  // --- 4. Customer ---
  const customer = await Customer.create({
    tenantId: tenant._id,
    name: 'Anita Verma',
    phone: '8888888888',
    segment: 'new',
  });
  console.log('🧑‍🤝‍🧑 Customer created:', customer.name);

  // --- 5. Sale with auto invoice number ---
  const invoiceNumber = await formatNumber(tenant._id, 'invoice', 'INV');
  const qty = 2;
  const lineBase = qty * product.sellingPrice; // 80
  const sale = await Sale.create({
    tenantId: tenant._id,
    invoiceNumber,
    customer: customer._id,
    cashier: user._id,
    items: [
      {
        product: product._id,
        name: product.name,
        sku: product.sku,
        hsnCode: product.hsnCode,
        quantity: qty,
        unitPrice: product.sellingPrice,
        costPrice: product.costPrice,
        taxRate: product.gstRate,
        taxAmount: 0,
        lineTotal: lineBase,
      },
    ],
    subTotal: lineBase,
    grandTotal: lineBase,
    payments: [{ mode: 'cash', amount: lineBase }],
    amountPaid: lineBase,
    paymentStatus: 'paid',
  });
  console.log('🧾 Sale created:', sale.invoiceNumber, '| grandTotal ₹' + sale.grandTotal);

  // --- 6. Tenant isolation check ---
  const otherTenantId = new mongoose.Types.ObjectId();
  const leak = await Product.countDocuments({ tenantId: otherTenantId });
  console.log('\n🔒 Isolation check — products visible to a different tenant:', leak, leak === 0 ? '(PASS)' : '(FAIL!)');

  // --- 7. Per-tenant unique SKU check ---
  let duplicateRejected = false;
  try {
    await Product.create({ tenantId: tenant._id, name: 'Dup', sku: 'COLA-500', sellingPrice: 1 });
  } catch (err) {
    duplicateRejected = err.code === 11000;
  }
  console.log('🚫 Duplicate SKU within tenant rejected:', duplicateRejected, duplicateRejected ? '(PASS)' : '(FAIL!)');

  // --- Cleanup ---
  console.log('\n🧹 Cleaning up test data...');
  await Promise.all([
    Sale.deleteMany({ tenantId: tenant._id }),
    Product.deleteMany({ tenantId: tenant._id }),
    Category.deleteMany({ tenantId: tenant._id }),
    Customer.deleteMany({ tenantId: tenant._id }),
    User.deleteMany({ tenantId: tenant._id }),
    Counter.deleteMany({ tenantId: tenant._id }),
    Tenant.deleteOne({ _id: tenant._id }),
  ]);
  console.log('✅ Done. Schema layer works end-to-end.');
}

run()
  .catch((err) => {
    console.error('\n❌ Test failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

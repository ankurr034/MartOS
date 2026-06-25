/**
 * End-to-end auth test — starts the real Express app on an ephemeral port,
 * calls the HTTP endpoints with fetch, then cleans up.
 *
 * Covers: register (shop setup) -> /me -> login -> refresh + reuse rejection
 *         -> plan maxUsers gating -> RBAC rejection -> unauth rejection.
 *
 * Run:  npm run test:auth   (needs a working MONGO_URI in .env)
 */
require('dotenv').config();
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { Tenant, User, Subscription, Counter } = require('../src/models');

let pass = 0;
let fail = 0;
function check(label, cond) {
  if (cond) { pass += 1; console.log(`  ✅ ${label}`); }
  else { fail += 1; console.log(`  ❌ ${label}`); }
}

async function run() {
  await connectDB();
  const server = app.listen(0);            // OS picks a free port -> no conflicts
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  // tiny fetch helper
  const api = async (method, path, body, token) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, data: await res.json().catch(() => ({})) };
  };

  const stamp = Date.now();
  const ownerEmail = `owner_${stamp}@test.com`;
  let tenantId;

  try {
    console.log('\n1) Register (shop setup wizard)');
    const reg = await api('POST', '/api/auth/register', {
      shopName: `Test Mart ${stamp}`,
      ownerName: 'Test Owner',
      email: ownerEmail,
      password: 'secret123',
      phone: '9999999999',
      businessType: 'mart',
    });
    check('register returns 201', reg.status === 201);
    check('returns accessToken + refreshToken', !!reg.data.accessToken && !!reg.data.refreshToken);
    check('owner role assigned', reg.data.user?.role === 'owner');
    check('14-day trial set', reg.data.tenant?.subscriptionStatus === 'trialing');
    tenantId = reg.data.tenant?._id;
    let { accessToken, refreshToken } = reg.data;

    console.log('\n2) GET /me with access token');
    const me = await api('GET', '/api/auth/me', null, accessToken);
    check('/me returns 200', me.status === 200);
    check('/me returns the owner', me.data.user?.email === ownerEmail);

    console.log('\n3) GET /me WITHOUT token -> 401');
    const noAuth = await api('GET', '/api/auth/me');
    check('unauthenticated request rejected (401)', noAuth.status === 401);

    console.log('\n4) Login');
    const login = await api('POST', '/api/auth/login', { email: ownerEmail, password: 'secret123' });
    check('login returns 200', login.status === 200);
    check('login wrong password -> 401',
      (await api('POST', '/api/auth/login', { email: ownerEmail, password: 'wrong' })).status === 401);

    console.log('\n5) Refresh rotation');
    const refreshed = await api('POST', '/api/auth/refresh', { refreshToken });
    check('refresh returns new tokens', refreshed.status === 200 && !!refreshed.data.accessToken);
    const oldRefresh = refreshToken;
    refreshToken = refreshed.data.refreshToken;
    const reuse = await api('POST', '/api/auth/refresh', { refreshToken: oldRefresh });
    check('reusing the rotated (old) refresh token -> 401', reuse.status === 401);

    console.log('\n6) Plan gating — basic plan allows only 1 user');
    const addOnBasic = await api('POST', '/api/auth/users', {
      name: 'Cashier One', email: `cash_${stamp}@test.com`, password: 'secret123', role: 'cashier',
    }, accessToken);
    check('adding a 2nd user on BASIC plan -> 403 (plan limit)', addOnBasic.status === 403);

    console.log('\n7) Upgrade to PRO, then add cashier (RBAC allowed for owner)');
    await Tenant.updateOne({ _id: tenantId }, { plan: 'pro' });
    const addOnPro = await api('POST', '/api/auth/users', {
      name: 'Cashier One', email: `cash_${stamp}@test.com`, password: 'secret123', role: 'cashier',
    }, accessToken);
    check('owner adds cashier on PRO plan -> 201', addOnPro.status === 201);

    console.log('\n8) RBAC — cashier cannot create users');
    const cashierLogin = await api('POST', '/api/auth/login', { email: `cash_${stamp}@test.com`, password: 'secret123' });
    const cashierToken = cashierLogin.data.accessToken;
    const cashierAdd = await api('POST', '/api/auth/users', {
      name: 'X', email: `x_${stamp}@test.com`, password: 'secret123', role: 'staff',
    }, cashierToken);
    check('cashier creating a user -> 403 (RBAC)', cashierAdd.status === 403);

    console.log('\n9) List users (owner)');
    const list = await api('GET', '/api/auth/users', null, accessToken);
    check('owner lists users -> 200 with 2 users', list.status === 200 && list.data.count === 2);
  } finally {
    // Cleanup everything this run created.
    if (tenantId) {
      await Promise.all([
        User.deleteMany({ tenantId }),
        Subscription.deleteMany({ tenant: tenantId }),
        Counter.deleteMany({ tenantId }),
        Tenant.deleteOne({ _id: tenantId }),
      ]);
      console.log('\n🧹 Cleaned up test shop');
    }
    server.close();
  }

  console.log(`\n===== ${pass} passed, ${fail} failed =====`);
  if (fail > 0) process.exitCode = 1;
}

run()
  .catch((err) => { console.error('\n❌ Test crashed:', err); process.exitCode = 1; })
  .finally(disconnectDB);

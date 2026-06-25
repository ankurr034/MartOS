// Quick POS test
require('dotenv').config();
const http = require('http');
function r(m, p, b, t) {
  return new Promise((resolve, reject) => {
    const d = b ? JSON.stringify(b) : null;
    const o = { host: 'localhost', port: 5000, path: p, method: m, headers: { 'Content-Type': 'application/json' } };
    if (t) o.headers.Authorization = 'Bearer ' + t;
    if (d) o.headers['Content-Length'] = Buffer.byteLength(d);
    const req = http.request(o, (res) => {
      let x = '';
      res.on('data', (c) => x += c);
      res.on('end', () => resolve({ status: res.statusCode, body: x }));
    });
    req.on('error', reject);
    if (d) req.write(d);
    req.end();
  });
}
async function main() {
  const L = await r('POST', '/api/auth/login', { email: 'demo@martos.com', password: 'demo1234' });
  const T = JSON.parse(L.body).accessToken;
  console.log('Login: ' + L.status);

  const all = await r('GET', '/api/pos/search', null, T);
  const p1 = JSON.parse(all.body)[0];
  const p2 = JSON.parse(all.body)[1];
  console.log('Product: ' + p1.name + ' @₹' + p1.sellingPrice);

  const sale = await r('POST', '/api/pos/sale', {
    items: [{ product: p1._id, quantity: 2 }, { product: p2._id, quantity: 1, discountValue: 5, discountType: 'flat' }],
    billDiscount: { type: 'percentage', value: 10 },
    payments: [{ mode: 'cash', amount: 150 }, { mode: 'upi', amount: 50 }],
  }, T);
  const s = JSON.parse(sale.body);
  console.log('✅ Sale: ' + sale.status + ' ' + s.invoiceNumber + ' ₹' + s.grandTotal + ' payments:' + s.payments.length);

  const ret = await r('POST', '/api/pos/sale/' + s._id + '/return', null, T);
  console.log('Return: ' + ret.status + ' body: ' + ret.body);

  const ds = await r('GET', '/api/pos/daily-summary', null, T);
  const d = JSON.parse(ds.body);
  console.log('✅ Daily summary: ' + d.orderCount + ' orders ₹' + d.netCash + ' byMode: ' + JSON.stringify(d.byMode));
}
main().catch((e) => { console.error('FAIL: ' + e.message); process.exit(1); });

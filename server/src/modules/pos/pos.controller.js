const posService = require('./pos.service');

// GET /api/pos/search?q=
async function search(req, res) {
  const results = await posService.searchProducts(req.tenantId, req.query.q);
  res.json(results);
}

// POST /api/pos/hold
async function hold(req, res) {
  const bill = await posService.holdBill(req.tenantId, req.user._id, req.body);
  res.status(201).json(bill);
}

// GET /api/pos/held
async function heldList(req, res) {
  const bills = await posService.getHeldBills(req.tenantId);
  res.json(bills);
}

// DELETE /api/pos/held/:id
async function deleteHeld(req, res) {
  await posService.deleteHeldBill(req.tenantId, req.params.id);
  res.json({ message: 'Held bill removed' });
}

// POST /api/pos/sale
async function createSale(req, res) {
  const sale = await posService.createSale(req.tenantId, req.user._id, req.body);
  res.status(201).json(sale);
}

// POST /api/pos/sale/:id/return
async function returnSale(req, res) {
  const refund = await posService.returnSale(req.tenantId, req.params.id, req.user._id);
  res.json(refund);
}

// GET /api/pos/daily-summary
async function dailySummary(req, res) {
  const summary = await posService.getDailySummary(req.tenantId);
  res.json(summary);
}

module.exports = { search, hold, heldList, deleteHeld, createSale, returnSale, dailySummary };

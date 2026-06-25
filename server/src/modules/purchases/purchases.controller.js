const purchasesService = require('./purchases.service');

async function list(req, res) {
  res.json(await purchasesService.getPurchases(req.tenantId, req.query));
}
async function getOne(req, res) {
  res.json(await purchasesService.getPurchase(req.tenantId, req.params.id));
}
async function create(req, res) {
  res.status(201).json(await purchasesService.createPurchase(req.tenantId, req.user._id, req.body));
}
async function receive(req, res) {
  res.json(await purchasesService.receivePurchase(req.tenantId, req.params.id, req.body.receipts));
}
async function payment(req, res) {
  res.json(await purchasesService.recordPayment(req.tenantId, req.params.id, req.body));
}
async function cancel(req, res) {
  res.json(await purchasesService.cancelPurchase(req.tenantId, req.params.id));
}

module.exports = { list, getOne, create, receive, payment, cancel };

const customersService = require('./customers.service');

async function list(req, res) {
  const result = await customersService.getCustomers(req.tenantId, req.query);
  res.json(result);
}

async function getOne(req, res) {
  const customer = await customersService.getCustomer(req.tenantId, req.params.id);
  res.json(customer);
}

async function create(req, res) {
  const customer = await customersService.createCustomer(req.tenantId, req.body);
  res.status(201).json(customer);
}

async function update(req, res) {
  const customer = await customersService.updateCustomer(req.tenantId, req.params.id, req.body);
  res.json(customer);
}

async function remove(req, res) {
  await customersService.deleteCustomer(req.tenantId, req.params.id);
  res.json({ message: 'Customer deactivated' });
}

async function ledger(req, res) {
  const data = await customersService.getLedger(req.tenantId, req.params.id);
  res.json(data);
}

async function payment(req, res) {
  const customer = await customersService.recordPayment(req.tenantId, req.params.id, req.body);
  res.json(customer);
}

module.exports = { list, getOne, create, update, remove, ledger, payment };

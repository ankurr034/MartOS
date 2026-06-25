const suppliersService = require('./suppliers.service');

async function list(req, res) {
  res.json(await suppliersService.getSuppliers(req.tenantId, req.query));
}
async function getOne(req, res) {
  res.json(await suppliersService.getSupplier(req.tenantId, req.params.id));
}
async function create(req, res) {
  res.status(201).json(await suppliersService.createSupplier(req.tenantId, req.body));
}
async function update(req, res) {
  res.json(await suppliersService.updateSupplier(req.tenantId, req.params.id, req.body));
}
async function remove(req, res) {
  await suppliersService.deleteSupplier(req.tenantId, req.params.id);
  res.json({ message: 'Supplier deactivated' });
}

module.exports = { list, getOne, create, update, remove };

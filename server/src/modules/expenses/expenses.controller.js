const expensesService = require('./expenses.service');

async function list(req, res) {
  res.json(await expensesService.getExpenses(req.tenantId, req.query));
}
async function create(req, res) {
  res.status(201).json(await expensesService.createExpense(req.tenantId, req.user._id, req.body));
}
async function update(req, res) {
  res.json(await expensesService.updateExpense(req.tenantId, req.params.id, req.body));
}
async function remove(req, res) {
  await expensesService.deleteExpense(req.tenantId, req.params.id);
  res.json({ message: 'Expense deleted' });
}

module.exports = { list, create, update, remove };

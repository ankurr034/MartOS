const subscriptionService = require('./subscription.service');

async function current(req, res) {
  res.json(await subscriptionService.getCurrent(req.tenantId));
}
async function plans(req, res) {
  res.json(subscriptionService.listPlans());
}
async function changePlan(req, res) {
  res.json(await subscriptionService.changePlan(req.tenantId, req.body));
}

module.exports = { current, plans, changePlan };

const salesService = require('./sales.service');

async function list(req, res) {
  const result = await salesService.getSales(req.tenantId, req.query);
  res.json(result);
}

async function getOne(req, res) {
  const sale = await salesService.getSale(req.tenantId, req.params.id);
  res.json(sale);
}

async function summary(req, res) {
  const report = await salesService.getSummaryReport(req.tenantId, req.query);
  res.json(report);
}

async function gst(req, res) {
  const report = await salesService.getGstReport(req.tenantId, req.query);
  res.json(report);
}

module.exports = { list, getOne, summary, gst };

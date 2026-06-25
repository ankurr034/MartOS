const dashboardService = require('./dashboard.service');

// GET /api/dashboard/summary  (protected)
async function summary(req, res) {
  const data = await dashboardService.getSummary(req.tenantId);
  res.json(data);
}

module.exports = { summary };

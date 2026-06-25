const staffService = require('./staff.service');

async function list(req, res) {
  res.json(await staffService.getStaff(req.tenantId, req.query));
}
async function getOne(req, res) {
  res.json(await staffService.getOne(req.tenantId, req.params.id));
}
async function create(req, res) {
  res.status(201).json(await staffService.createStaff(req.tenantId, req.body));
}
async function update(req, res) {
  res.json(await staffService.updateStaff(req.tenantId, req.params.id, req.body));
}
async function remove(req, res) {
  await staffService.deleteStaff(req.tenantId, req.params.id);
  res.json({ message: 'Staff member deactivated' });
}
async function attendance(req, res) {
  res.json(await staffService.markAttendance(req.tenantId, req.params.id, req.body));
}
async function salary(req, res) {
  res.json(await staffService.paySalary(req.tenantId, req.params.id, req.body));
}

module.exports = { list, getOne, create, update, remove, attendance, salary };

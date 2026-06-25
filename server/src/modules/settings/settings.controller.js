const settingsService = require('./settings.service');

async function getProfile(req, res) {
  res.json(await settingsService.getProfile(req.tenantId));
}
async function updateProfile(req, res) {
  res.json(await settingsService.updateProfile(req.tenantId, req.body));
}
async function listUsers(req, res) {
  res.json(await settingsService.listUsers(req.tenantId));
}
async function createUser(req, res) {
  res.status(201).json(await settingsService.createUser(req.tenant, req.body));
}
async function updateUser(req, res) {
  res.json(await settingsService.updateUser(req.tenantId, req.params.id, req.body));
}
async function removeUser(req, res) {
  await settingsService.deleteUser(req.tenantId, req.params.id, req.user._id);
  res.json({ message: 'User removed' });
}

module.exports = { getProfile, updateProfile, listUsers, createUser, updateUser, removeUser };

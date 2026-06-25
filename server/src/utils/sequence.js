/**
 * Helpers to produce human-friendly, tenant-scoped document numbers.
 *
 *   await getNextSequence(tenantId, 'invoice')      -> 43      (raw number)
 *   await formatNumber(tenantId, 'invoice', 'INV')  -> 'INV-000043'
 *
 * Pass a Mongoose `session` when generating inside a transaction so the
 * counter increment commits/rolls back with the rest of the write.
 */
const Counter = require('../models/counter.model');

async function getNextSequence(tenantId, key, session = null) {
  const counter = await Counter.findOneAndUpdate(
    { tenantId, key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true, session }
  );
  return counter.seq;
}

async function formatNumber(tenantId, key, prefix, { pad = 6, session = null } = {}) {
  const seq = await getNextSequence(tenantId, key, session);
  return `${prefix}-${String(seq).padStart(pad, '0')}`;
}

module.exports = { getNextSequence, formatNumber };

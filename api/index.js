/**
 * Vercel Serverless Function entrypoint for the Express API.
 * Ensures a cached MongoDB connection before delegating to the Express app.
 */
const app = require('../server/src/app');
const { connectDB } = require('../server/src/config/db');

let connectPromise = null;

async function ensureDBConnection() {
  if (!connectPromise) {
    connectPromise = connectDB().catch((err) => {
      connectPromise = null;
      throw err;
    });
  }
  return connectPromise;
}

module.exports = async (req, res) => {
  try {
    await ensureDBConnection();
    return app(req, res);
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    return res.status(500).json({ message: 'Database connection failed' });
  }
};

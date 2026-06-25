/**
 * MongoDB connection helper.
 * Call connectDB() once on server startup (or in the test script).
 *
 * We keep it tiny on purpose: Mongoose 8 already buffers queries until the
 * connection is ready and auto-reconnects, so we just connect and log.
 */
const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
  }

  // Fail fast instead of hanging forever if Mongo is unreachable.
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

  conn.connection.on('error', (err) => console.error('❌ MongoDB error:', err.message));
  conn.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));

  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
  console.log('🔌 MongoDB disconnected');
}

module.exports = { connectDB, disconnectDB };

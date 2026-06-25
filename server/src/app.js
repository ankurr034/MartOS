/**
 * Express app (no listen here — that's server.js).
 * Keeping app and server separate makes the app importable in tests.
 */
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const app = express();

// Behind Render/Railway/any reverse proxy: trust the first proxy hop so
// express-rate-limit and req.ip read the real client IP from X-Forwarded-For.
app.set('trust proxy', 1);

// Allow-list of browser origins permitted to call the API. Set CLIENT_URL to
// your deployed frontend (comma-separate for multiple, e.g. apex + www). When
// it's unset (local dev) we allow any origin so the Vite dev server just works.
const ALLOWED_ORIGINS = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const corsOptions = ALLOWED_ORIGINS.length
  ? {
      origin(origin, cb) {
        // Non-browser clients (curl, server-to-server, health checks) send no
        // Origin header — allow those through.
        if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
        return cb(new Error(`Origin not allowed by CORS: ${origin}`));
      },
    }
  : {}; // dev / unconfigured → reflect any origin

// --- Security & global middleware ---
app.use(helmet());                 // secure HTTP headers
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Global rate limit (SaaS rule: rate-limit public APIs). 300 req / 15 min / IP.
app.use('/api', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down.' },
}));

// --- Health check ---
app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    service: 'martos-saas-server',
    db: states[mongoose.connection.readyState] || 'unknown',
    time: new Date().toISOString(),
  });
});

// --- Feature routers ---
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/dashboard', require('./modules/dashboard/dashboard.routes'));
app.use('/api/inventory', require('./modules/inventory/inventory.routes'));
app.use('/api/pos', require('./modules/pos/pos.routes'));
app.use('/api/customers', require('./modules/customers/customers.routes'));
app.use('/api/sales', require('./modules/sales/sales.routes'));
app.use('/api/suppliers', require('./modules/suppliers/suppliers.routes'));
app.use('/api/purchases', require('./modules/purchases/purchases.routes'));
app.use('/api/expenses', require('./modules/expenses/expenses.routes'));
app.use('/api/staff', require('./modules/staff/staff.routes'));
app.use('/api/subscription', require('./modules/subscription/subscription.routes'));
app.use('/api/settings', require('./modules/settings/settings.routes'));

// --- 404 ---
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// --- Central error handler (Express needs all 4 args) ---
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Translate common Mongoose errors into friendly responses.
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {}).join(', ');
    message = `Duplicate value for: ${field || 'unique field'}`;
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('; ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  if (status >= 500) console.error('💥', err);

  res.status(status).json({
    message,
    ...(process.env.NODE_ENV === 'development' && status >= 500 ? { stack: err.stack } : {}),
  });
});

module.exports = app;

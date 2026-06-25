/**
 * JWT helpers. Two separate secrets so a leaked access token can't be turned
 * into a refresh token and vice-versa.
 *
 * Token payload shape: { sub: <userId>, tenantId, role }
 *   - access token  : short-lived (e.g. 15m), sent on every API call
 *   - refresh token : long-lived (e.g. 7d), used only to get a new access token
 */
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

function signAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
  });
}

function verifyAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

// We never store raw refresh tokens — only their SHA-256 hash, so a DB leak
// can't be used to impersonate users.
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Issue a fresh access+refresh pair for a user.
function issueTokens(user) {
  const payload = { sub: user._id.toString(), tenantId: user.tenantId.toString(), role: user.role };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  issueTokens,
};

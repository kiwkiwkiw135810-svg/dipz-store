const { db } = require('../db/database');
const { verifyToken } = require('../utils/crypto');

const COOKIE_NAME = 'dipz_session';

function extractToken(req) {
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function attachUser(req, res, next) {
  req.user = null;
  const token = extractToken(req);
  if (!token) return next();

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return next();

  const user = db
    .prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?')
    .get(decoded.id);

  if (user) {
    req.user = user;
  }
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Silakan login terlebih dahulu untuk mengakses fitur ini.'
    });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Autentikasi admin diperlukan.'
    });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak. Halaman ini khusus untuk administrator DIPZ.STORE.'
    });
  }
  next();
}

module.exports = {
  COOKIE_NAME,
  attachUser,
  requireAuth,
  requireAdmin
};

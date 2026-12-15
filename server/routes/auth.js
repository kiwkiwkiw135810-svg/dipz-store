const express = require('express');
const { db } = require('../db/database');
const { hashPassword, verifyPassword, signToken } = require('../utils/crypto');
const { COOKIE_NAME, requireAuth } = require('../middleware/auth');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^(\+62|62|0)[0-9]{8,13}$/;

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

router.post('/register', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim().replace(/\s+/g, '');
  const password = String(req.body.password || '');

  if (name.length < 3 || name.length > 80) {
    return res.status(400).json({ success: false, message: 'Nama lengkap harus antara 3 sampai 80 karakter.' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ success: false, message: 'Format alamat email tidak valid.' });
  }
  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({ success: false, message: 'Format nomor WhatsApp tidak valid (contoh: 081234567890).' });
  }
  if (password.length < 8) {
    return res.status(400).json({ success: false, message: 'Kata sandi minimal terdiri dari 8 karakter.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ success: false, message: 'Alamat email tersebut sudah terdaftar.' });
  }

  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);

  const result = db.prepare(`
    INSERT INTO users (name, email, phone, password_hash, role, created_at, updated_at)
    VALUES (?, ?, ?, ?, 'customer', ?, ?)
  `).run(name, email, phone, passwordHash, now, now);

  const user = {
    id: Number(result.lastInsertRowid),
    name,
    email,
    phone,
    role: 'customer',
    created_at: now
  };

  const token = signToken({ id: user.id, role: user.role });
  setSessionCookie(res, token);

  return res.status(201).json({
    success: true,
    message: 'Pendaftaran akun berhasil. Selamat datang di DIPZ.STORE!',
    user
  });
});

router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!EMAIL_REGEX.test(email) || !password) {
    return res.status(400).json({ success: false, message: 'Masukkan email dan kata sandi dengan benar.' });
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ success: false, message: 'Email atau kata sandi salah.' });
  }

  const token = signToken({ id: userRow.id, role: userRow.role });
  setSessionCookie(res, token);

  return res.json({
    success: true,
    message: 'Login berhasil.',
    user: {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
      created_at: userRow.created_at
    }
  });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax' });
  return res.json({ success: true, message: 'Anda telah keluar dari akun.' });
});

router.get('/me', (req, res) => {
  if (!req.user) {
    return res.json({ success: true, user: null });
  }
  return res.json({ success: true, user: req.user });
});

router.put('/profile', requireAuth, (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim().replace(/\s+/g, '');

  if (name.length < 3 || name.length > 80) {
    return res.status(400).json({ success: false, message: 'Nama lengkap harus antara 3 sampai 80 karakter.' });
  }
  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({ success: false, message: 'Format nomor WhatsApp tidak valid.' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?').run(name, phone, now, req.user.id);

  const updated = db.prepare('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?').get(req.user.id);
  return res.json({
    success: true,
    message: 'Profil akun berhasil diperbarui.',
    user: updated
  });
});

router.put('/password', requireAuth, (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  if (newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'Kata sandi baru minimal 8 karakter.' });
  }

  const userRow = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!userRow || !verifyPassword(currentPassword, userRow.password_hash)) {
    return res.status(400).json({ success: false, message: 'Kata sandi saat ini tidak sesuai.' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(newPassword),
    now,
    req.user.id
  );

  return res.json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
});

module.exports = router;

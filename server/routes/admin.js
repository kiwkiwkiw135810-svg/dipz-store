const express = require('express');
const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');
const { db } = require('../db/database');
const { requireAdmin } = require('../middleware/auth');
const { getGatewayStatus } = require('../services/paymentGateway');

const router = express.Router();
router.use(requireAdmin);

// Konfigurasi unggah gambar untuk game dan banner
const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext) ? ext : '.png';
    cb(null, `dipz-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Format gambar harus PNG, JPG, WEBP, atau SVG.'));
  }
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'File gambar tidak ditemukan.' });
  }
  return res.json({
    success: true,
    url: `/uploads/${req.file.filename}`,
    message: 'Gambar berhasil diunggah.'
  });
});

// Ringkasan dashboard & laporan penjualan
router.get('/dashboard', (req, res) => {
  const totalGames = db.prepare('SELECT COUNT(*) as c FROM games').get().c;
  const totalProducts = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  const totalCustomers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'customer'").get().c;
  const totalTransactions = db.prepare('SELECT COUNT(*) as c FROM transactions').get().c;

  const revenueStats = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN status IN ('PEMBAYARAN_BERHASIL', 'SEDANG_DIPROSES', 'BERHASIL') THEN total_amount ELSE 0 END), 0) as total_revenue,
      COALESCE(SUM(CASE WHEN status = 'BERHASIL' THEN 1 ELSE 0 END), 0) as completed_count,
      COALESCE(SUM(CASE WHEN status = 'MENUNGGU_PEMBAYARAN' THEN 1 ELSE 0 END), 0) as pending_count,
      COALESCE(SUM(CASE WHEN status = 'SEDANG_DIPROSES' THEN 1 ELSE 0 END), 0) as processing_count,
      COALESCE(SUM(CASE WHEN status = 'GAGAL' THEN 1 ELSE 0 END), 0) as failed_count
    FROM transactions
  `).get();

  const salesByGame = db.prepare(`
    SELECT
      game_name,
      COUNT(*) as total_orders,
      COALESCE(SUM(CASE WHEN status IN ('PEMBAYARAN_BERHASIL', 'SEDANG_DIPROSES', 'BERHASIL') THEN total_amount ELSE 0 END), 0) as revenue
    FROM transactions
    GROUP BY game_name
    ORDER BY revenue DESC, total_orders DESC
    LIMIT 10
  `).all();

  const recentOrders = db.prepare(`
    SELECT order_code, game_name, product_name, total_amount, payment_method, status, is_demo, created_at
    FROM transactions
    ORDER BY created_at DESC
    LIMIT 10
  `).all();

  const recentWebhooks = db.prepare(`
    SELECT id, gateway, order_code, event_type, signature_valid, created_at
    FROM webhook_logs
    ORDER BY id DESC
    LIMIT 15
  `).all();

  res.json({
    success: true,
    gateway: getGatewayStatus(),
    stats: {
      totalGames,
      totalProducts,
      totalCustomers,
      totalTransactions,
      ...revenueStats
    },
    salesByGame,
    recentOrders,
    recentWebhooks
  });
});

// Ekspor laporan penjualan CSV
router.get('/reports/export', (req, res) => {
  const rows = db.prepare(`
    SELECT order_code, created_at, game_name, product_name, target_user_id, target_zone_id,
           payment_method, subtotal, discount_amount, admin_fee, total_amount, status, is_demo
    FROM transactions
    ORDER BY created_at DESC
  `).all();

  const header = [
    'Kode Pesanan', 'Tanggal', 'Game', 'Produk', 'User ID', 'Zone/Server',
    'Metode Pembayaran', 'Subtotal', 'Diskon', 'Biaya Admin', 'Total', 'Status', 'Mode'
  ];

  const lines = [header.join(',')];
  for (const r of rows) {
    const vals = [
      r.order_code, r.created_at, r.game_name, r.product_name, r.target_user_id, r.target_zone_id || '',
      r.payment_method, r.subtotal, r.discount_amount, r.admin_fee, r.total_amount, r.status,
      r.is_demo ? 'DEMO' : 'GATEWAY'
    ].map((v) => `"${String(v).replace(/"/g, '""')}"`);
    lines.push(vals.join(','));
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="laporan-penjualan-dipz-store.csv"');
  res.send(lines.join('\n'));
});

// === KELOLA GAME ===
router.get('/games', (req, res) => {
  const games = db.prepare(`
    SELECT g.*, (SELECT COUNT(*) FROM products p WHERE p.game_id = g.id) as product_count
    FROM games g
    ORDER BY g.sort_order ASC, g.id ASC
  `).all();
  res.json({ success: true, data: games });
});

router.post('/games', (req, res) => {
  const name = String(req.body.name || '').trim();
  const slug = String(req.body.slug || name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const publisher = String(req.body.publisher || '').trim();
  const category = String(req.body.category || 'MOBA').trim();
  const description = String(req.body.description || '').trim();
  const imageUrl = String(req.body.image_url || '').trim();
  const currencyName = String(req.body.currency_name || 'Diamond').trim();

  if (!name || !slug || !publisher || !imageUrl) {
    return res.status(400).json({ success: false, message: 'Nama game, publisher, dan gambar wajib diisi.' });
  }

  const dup = db.prepare('SELECT id FROM games WHERE slug = ?').get(slug);
  if (dup) {
    return res.status(409).json({ success: false, message: 'Slug game sudah digunakan.' });
  }

  const now = new Date().toISOString();
  const result = db.prepare(`
    INSERT INTO games (
      slug, name, publisher, category, description, image_url,
      user_id_label, user_id_placeholder, needs_zone, zone_label, zone_placeholder,
      zone_type, zone_options, instruction, currency_name,
      is_popular, is_new, is_active, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    name,
    publisher,
    category,
    description || `Top up ${currencyName} ${name} cepat dan aman di DIPZ.STORE.`,
    imageUrl,
    String(req.body.user_id_label || 'User ID').trim(),
    String(req.body.user_id_placeholder || 'Masukkan User ID').trim(),
    req.body.needs_zone ? 1 : 0,
    req.body.zone_label ? String(req.body.zone_label).trim() : null,
    req.body.zone_placeholder ? String(req.body.zone_placeholder).trim() : null,
    req.body.zone_type === 'select' ? 'select' : 'text',
    req.body.zone_options ? JSON.stringify(req.body.zone_options) : null,
    String(req.body.instruction || 'Buka profil akun di dalam game untuk melihat User ID Anda.').trim(),
    currencyName,
    req.body.is_popular ? 1 : 0,
    req.body.is_new ? 1 : 0,
    req.body.is_active === false ? 0 : 1,
    Number(req.body.sort_order || 99),
    now,
    now
  );

  const created = db.prepare('SELECT * FROM games WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ success: true, message: 'Game baru berhasil ditambahkan.', data: created });
});

router.put('/games/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM games WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Game tidak ditemukan.' });
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE games SET
      name = ?, publisher = ?, category = ?, description = ?, image_url = ?,
      user_id_label = ?, needs_zone = ?, zone_label = ?, currency_name = ?,
      instruction = ?, is_popular = ?, is_new = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    String(req.body.name ?? existing.name).trim(),
    String(req.body.publisher ?? existing.publisher).trim(),
    String(req.body.category ?? existing.category).trim(),
    String(req.body.description ?? existing.description).trim(),
    String(req.body.image_url ?? existing.image_url).trim(),
    String(req.body.user_id_label ?? existing.user_id_label).trim(),
    req.body.needs_zone !== undefined ? (req.body.needs_zone ? 1 : 0) : existing.needs_zone,
    req.body.zone_label !== undefined ? req.body.zone_label : existing.zone_label,
    String(req.body.currency_name ?? existing.currency_name).trim(),
    String(req.body.instruction ?? existing.instruction).trim(),
    req.body.is_popular !== undefined ? (req.body.is_popular ? 1 : 0) : existing.is_popular,
    req.body.is_new !== undefined ? (req.body.is_new ? 1 : 0) : existing.is_new,
    req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM games WHERE id = ?').get(id);
  res.json({ success: true, message: 'Data game berhasil diperbarui.', data: updated });
});

router.delete('/games/:id', (req, res) => {
  const id = Number(req.params.id);
  const hasTx = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE game_id = ?').get(id).c;
  if (hasTx > 0) {
    db.prepare('UPDATE games SET is_active = 0 WHERE id = ?').run(id);
    return res.json({
      success: true,
      message: 'Game memiliki riwayat transaksi sehingga dinonaktifkan agar arsip transaksi tetap terjaga.'
    });
  }
  db.prepare('DELETE FROM games WHERE id = ?').run(id);
  res.json({ success: true, message: 'Game berhasil dihapus.' });
});

// === KELOLA PRODUK & HARGA ===
router.get('/products', (req, res) => {
  const gameId = req.query.game_id ? Number(req.query.game_id) : null;
  const sql = gameId
    ? `SELECT p.*, g.name as game_name FROM products p JOIN games g ON g.id = p.game_id WHERE p.game_id = ? ORDER BY p.sort_order ASC, p.price ASC`
    : `SELECT p.*, g.name as game_name FROM products p JOIN games g ON g.id = p.game_id ORDER BY g.sort_order ASC, p.sort_order ASC, p.price ASC`;
  const rows = gameId ? db.prepare(sql).all(gameId) : db.prepare(sql).all();
  res.json({ success: true, data: rows });
});

router.post('/products', (req, res) => {
  const gameId = Number(req.body.game_id);
  const name = String(req.body.name || '').trim();
  const price = Number(req.body.price);
  const originalPrice = req.body.original_price ? Number(req.body.original_price) : null;

  if (!gameId || !name || !Number.isFinite(price) || price < 500) {
    return res.status(400).json({ success: false, message: 'Game, nama produk, dan harga (minimal Rp 500) wajib diisi.' });
  }

  const now = new Date().toISOString();
  const resInsert = db.prepare(`
    INSERT INTO products (
      game_id, name, category_group, nominal_amount, price, original_price,
      is_bestseller, is_new, is_active, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    gameId,
    name,
    String(req.body.category_group || 'Top Up Instan').trim(),
    String(req.body.nominal_amount || name).trim(),
    Math.round(price),
    originalPrice && originalPrice > price ? Math.round(originalPrice) : null,
    req.body.is_bestseller ? 1 : 0,
    req.body.is_new ? 1 : 0,
    req.body.is_active === false ? 0 : 1,
    Number(req.body.sort_order || 50),
    now,
    now
  );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(resInsert.lastInsertRowid));
  res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan.', data: created });
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
  }

  const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
  if (!Number.isFinite(price) || price < 500) {
    return res.status(400).json({ success: false, message: 'Harga produk tidak valid (minimal Rp 500).' });
  }

  const originalPrice =
    req.body.original_price !== undefined
      ? (req.body.original_price ? Number(req.body.original_price) : null)
      : existing.original_price;

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE products SET
      name = ?, category_group = ?, nominal_amount = ?, price = ?, original_price = ?,
      is_bestseller = ?, is_new = ?, is_active = ?, updated_at = ?
    WHERE id = ?
  `).run(
    String(req.body.name ?? existing.name).trim(),
    String(req.body.category_group ?? existing.category_group).trim(),
    String(req.body.nominal_amount ?? existing.nominal_amount).trim(),
    Math.round(price),
    originalPrice && originalPrice > price ? Math.round(originalPrice) : null,
    req.body.is_bestseller !== undefined ? (req.body.is_bestseller ? 1 : 0) : existing.is_bestseller,
    req.body.is_new !== undefined ? (req.body.is_new ? 1 : 0) : existing.is_new,
    req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
    now,
    id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ success: true, message: 'Produk dan harga berhasil diperbarui.', data: updated });
});

router.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const hasTx = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE product_id = ?').get(id).c;
  if (hasTx > 0) {
    db.prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(id);
    return res.json({ success: true, message: 'Produk dinonaktifkan karena sudah memiliki riwayat transaksi.' });
  }
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ success: true, message: 'Produk berhasil dihapus.' });
});

// === KELOLA PESANAN & PEMBAYARAN ===
router.get('/transactions', (req, res) => {
  const status = String(req.query.status || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();

  let sql = 'SELECT * FROM transactions WHERE 1=1';
  const params = [];
  if (status && status !== 'SEMUA') {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (q) {
    sql += ' AND (LOWER(order_code) LIKE ? OR LOWER(game_name) LIKE ? OR LOWER(target_user_id) LIKE ? OR LOWER(customer_phone) LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  sql += ' ORDER BY created_at DESC LIMIT 200';

  const rows = db.prepare(sql).all(...params);
  res.json({ success: true, data: rows });
});

router.put('/transactions/:orderCode/status', (req, res) => {
  const orderCode = String(req.params.orderCode || '').trim().toUpperCase();
  const nextStatus = String(req.body.status || '').trim().toUpperCase();
  const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : null;

  const allowed = ['MENUNGGU_PEMBAYARAN', 'PEMBAYARAN_BERHASIL', 'SEDANG_DIPROSES', 'BERHASIL', 'GAGAL'];
  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({ success: false, message: 'Status transaksi tidak valid.' });
  }

  const tx = db.prepare('SELECT * FROM transactions WHERE UPPER(order_code) = ?').get(orderCode);
  if (!tx) {
    return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
  }

  const now = new Date().toISOString();
  const paidAt =
    ['PEMBAYARAN_BERHASIL', 'SEDANG_DIPROSES', 'BERHASIL'].includes(nextStatus)
      ? (tx.paid_at || now)
      : tx.paid_at;
  const completedAt = nextStatus === 'BERHASIL' ? now : tx.completed_at;

  db.prepare(`
    UPDATE transactions
    SET status = ?, paid_at = ?, completed_at = ?, notes = COALESCE(?, notes), updated_at = ?
    WHERE id = ?
  `).run(nextStatus, paidAt, completedAt, notes, now, tx.id);

  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(tx.id);
  res.json({ success: true, message: 'Status pesanan berhasil diperbarui oleh admin.', data: updated });
});

// === DATA PELANGGAN ===
router.get('/customers', (req, res) => {
  const customers = db.prepare(`
    SELECT
      u.id, u.name, u.email, u.phone, u.role, u.created_at,
      COUNT(t.id) as total_orders,
      COALESCE(SUM(CASE WHEN t.status IN ('PEMBAYARAN_BERHASIL', 'SEDANG_DIPROSES', 'BERHASIL') THEN t.total_amount ELSE 0 END), 0) as total_spent
    FROM users u
    LEFT JOIN transactions t ON t.user_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `).all();

  res.json({ success: true, data: customers });
});

// === KELOLA PROMO ===
router.get('/promos', (req, res) => {
  const promos = db.prepare('SELECT * FROM promos ORDER BY id DESC').all();
  res.json({ success: true, data: promos });
});

router.post('/promos', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase().replace(/\s+/g, '');
  const title = String(req.body.title || '').trim();
  const discountType = req.body.discount_type === 'fixed' ? 'fixed' : 'percent';
  const discountValue = Number(req.body.discount_value || 0);

  if (!code || !title || discountValue <= 0) {
    return res.status(400).json({ success: false, message: 'Kode promo, judul, dan nilai diskon wajib diisi.' });
  }

  const dup = db.prepare('SELECT id FROM promos WHERE UPPER(code) = ?').get(code);
  if (dup) {
    return res.status(409).json({ success: false, message: 'Kode promo sudah terdaftar.' });
  }

  const now = new Date().toISOString();
  const resInsert = db.prepare(`
    INSERT INTO promos (code, title, description, discount_type, discount_value, max_discount, min_purchase, usage_limit, used_count, valid_until, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?)
  `).run(
    code,
    title,
    String(req.body.description || '').trim(),
    discountType,
    Math.round(discountValue),
    Math.round(Number(req.body.max_discount || 0)),
    Math.round(Number(req.body.min_purchase || 0)),
    Math.max(1, Math.round(Number(req.body.usage_limit || 100))),
    req.body.valid_until || null,
    now
  );

  const created = db.prepare('SELECT * FROM promos WHERE id = ?').get(Number(resInsert.lastInsertRowid));
  res.status(201).json({ success: true, message: 'Promo berhasil ditambahkan.', data: created });
});

router.put('/promos/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM promos WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Promo tidak ditemukan.' });

  db.prepare(`
    UPDATE promos SET title = ?, description = ?, discount_type = ?, discount_value = ?, max_discount = ?, min_purchase = ?, usage_limit = ?, valid_until = ?, is_active = ?
    WHERE id = ?
  `).run(
    String(req.body.title ?? existing.title).trim(),
    String(req.body.description ?? existing.description).trim(),
    req.body.discount_type === 'fixed' ? 'fixed' : (req.body.discount_type === 'percent' ? 'percent' : existing.discount_type),
    Math.round(Number(req.body.discount_value ?? existing.discount_value)),
    Math.round(Number(req.body.max_discount ?? existing.max_discount)),
    Math.round(Number(req.body.min_purchase ?? existing.min_purchase)),
    Math.max(1, Math.round(Number(req.body.usage_limit ?? existing.usage_limit))),
    req.body.valid_until !== undefined ? req.body.valid_until : existing.valid_until,
    req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
    id
  );

  const updated = db.prepare('SELECT * FROM promos WHERE id = ?').get(id);
  res.json({ success: true, message: 'Promo berhasil diperbarui.', data: updated });
});

router.delete('/promos/:id', (req, res) => {
  db.prepare('DELETE FROM promos WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Promo berhasil dihapus.' });
});

// === KELOLA BANNER ===
router.get('/banners', (req, res) => {
  const banners = db.prepare('SELECT * FROM banners ORDER BY sort_order ASC, id DESC').all();
  res.json({ success: true, data: banners });
});

router.post('/banners', (req, res) => {
  const title = String(req.body.title || '').trim();
  const subtitle = String(req.body.subtitle || '').trim();
  const imageUrl = String(req.body.image_url || '').trim();
  if (!title || !imageUrl) {
    return res.status(400).json({ success: false, message: 'Judul banner dan gambar wajib diisi.' });
  }

  const now = new Date().toISOString();
  const resInsert = db.prepare(`
    INSERT INTO banners (title, subtitle, badge, cta_text, cta_link, image_url, is_active, sort_order, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    title,
    subtitle,
    String(req.body.badge || 'PROMO').trim(),
    String(req.body.cta_text || 'Top Up Sekarang').trim(),
    String(req.body.cta_link || '/semua-game').trim(),
    imageUrl,
    req.body.is_active === false ? 0 : 1,
    Number(req.body.sort_order || 1),
    now
  );

  const created = db.prepare('SELECT * FROM banners WHERE id = ?').get(Number(resInsert.lastInsertRowid));
  res.status(201).json({ success: true, message: 'Banner berhasil ditambahkan.', data: created });
});

router.put('/banners/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ success: false, message: 'Banner tidak ditemukan.' });

  db.prepare(`
    UPDATE banners SET title = ?, subtitle = ?, badge = ?, cta_text = ?, cta_link = ?, image_url = ?, is_active = ?, sort_order = ?
    WHERE id = ?
  `).run(
    String(req.body.title ?? existing.title).trim(),
    String(req.body.subtitle ?? existing.subtitle).trim(),
    String(req.body.badge ?? existing.badge).trim(),
    String(req.body.cta_text ?? existing.cta_text).trim(),
    String(req.body.cta_link ?? existing.cta_link).trim(),
    String(req.body.image_url ?? existing.image_url).trim(),
    req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
    Number(req.body.sort_order ?? existing.sort_order),
    id
  );

  const updated = db.prepare('SELECT * FROM banners WHERE id = ?').get(id);
  res.json({ success: true, message: 'Banner berhasil diperbarui.', data: updated });
});

router.delete('/banners/:id', (req, res) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(Number(req.params.id));
  res.json({ success: true, message: 'Banner berhasil dihapus.' });
});

module.exports = router;

const express = require('express');
const { db } = require('../db/database');
const { PAYMENT_METHODS, getGatewayStatus } = require('../services/paymentGateway');

const router = express.Router();

router.get('/config', (req, res) => {
  res.json({
    success: true,
    storeName: 'DIPZ.STORE',
    whatsappNumber: process.env.CS_WHATSAPP_NUMBER || '6281234567890',
    gateway: getGatewayStatus(),
    paymentMethods: PAYMENT_METHODS
  });
});

router.get('/banners', (req, res) => {
  const banners = db
    .prepare('SELECT * FROM banners WHERE is_active = 1 ORDER BY sort_order ASC, id DESC')
    .all();
  res.json({ success: true, data: banners });
});

router.get('/games', (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const popular = req.query.popular === '1';

  let sql = `
    SELECT g.*,
      (SELECT COUNT(*) FROM products p WHERE p.game_id = g.id AND p.is_active = 1) as product_count,
      (SELECT MIN(p.price) FROM products p WHERE p.game_id = g.id AND p.is_active = 1) as min_price
    FROM games g
    WHERE g.is_active = 1
  `;
  const params = [];

  if (search) {
    sql += ' AND (LOWER(g.name) LIKE ? OR LOWER(g.publisher) LIKE ? OR LOWER(g.category) LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (category && category !== 'Semua') {
    sql += ' AND g.category = ?';
    params.push(category);
  }
  if (popular) {
    sql += ' AND g.is_popular = 1';
  }

  sql += ' ORDER BY g.sort_order ASC, g.id ASC';
  const games = db.prepare(sql).all(...params);

  const categories = db
    .prepare('SELECT DISTINCT category FROM games WHERE is_active = 1 ORDER BY category ASC')
    .all()
    .map((r) => r.category);

  res.json({ success: true, data: games, categories });
});

router.get('/games/:slug', (req, res) => {
  const game = db
    .prepare('SELECT * FROM games WHERE slug = ? AND is_active = 1')
    .get(req.params.slug);

  if (!game) {
    return res.status(404).json({
      success: false,
      message: 'Game tidak ditemukan atau sedang tidak tersedia.'
    });
  }

  const products = db
    .prepare('SELECT * FROM products WHERE game_id = ? AND is_active = 1 ORDER BY sort_order ASC, price ASC')
    .all(game.id);

  let zoneOptions = [];
  if (game.zone_options) {
    try {
      zoneOptions = JSON.parse(game.zone_options);
    } catch {
      zoneOptions = [];
    }
  }

  res.json({
    success: true,
    data: {
      ...game,
      zone_options: zoneOptions,
      products
    }
  });
});

router.get('/featured-products', (req, res) => {
  const bestsellers = db.prepare(`
    SELECT p.*, g.name as game_name, g.slug as game_slug, g.image_url as game_image, g.publisher as game_publisher
    FROM products p
    JOIN games g ON g.id = p.game_id
    WHERE p.is_active = 1 AND g.is_active = 1 AND p.is_bestseller = 1
    ORDER BY p.sort_order ASC, p.price ASC
    LIMIT 8
  `).all();

  const newest = db.prepare(`
    SELECT p.*, g.name as game_name, g.slug as game_slug, g.image_url as game_image, g.publisher as game_publisher
    FROM products p
    JOIN games g ON g.id = p.game_id
    WHERE p.is_active = 1 AND g.is_active = 1 AND p.is_new = 1
    ORDER BY p.id DESC
    LIMIT 8
  `).all();

  res.json({
    success: true,
    bestsellers,
    newest
  });
});

router.get('/promos', (req, res) => {
  const now = new Date().toISOString();
  const promos = db.prepare(`
    SELECT id, code, title, description, discount_type, discount_value, max_discount, min_purchase, usage_limit, used_count, valid_until
    FROM promos
    WHERE is_active = 1
      AND (valid_until IS NULL OR valid_until >= ?)
      AND used_count < usage_limit
    ORDER BY id DESC
  `).all(now);

  res.json({ success: true, data: promos });
});

router.post('/promos/validate', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal || 0);

  if (!code) {
    return res.status(400).json({ success: false, message: 'Masukkan kode promo terlebih dahulu.' });
  }

  const promo = db.prepare('SELECT * FROM promos WHERE UPPER(code) = ? AND is_active = 1').get(code);
  if (!promo) {
    return res.status(404).json({ success: false, message: 'Kode promo tidak ditemukan atau tidak aktif.' });
  }

  if (promo.valid_until && new Date(promo.valid_until) < new Date()) {
    return res.status(400).json({ success: false, message: 'Masa berlaku kode promo sudah berakhir.' });
  }

  if (promo.used_count >= promo.usage_limit) {
    return res.status(400).json({ success: false, message: 'Kuota penggunaan kode promo sudah habis.' });
  }

  if (subtotal < promo.min_purchase) {
    return res.status(400).json({
      success: false,
      message: `Minimal pembelian untuk promo ini adalah Rp ${promo.min_purchase.toLocaleString('id-ID')}.`
    });
  }

  let discount = 0;
  if (promo.discount_type === 'percent') {
    discount = Math.floor((subtotal * promo.discount_value) / 100);
    if (promo.max_discount > 0 && discount > promo.max_discount) {
      discount = promo.max_discount;
    }
  } else {
    discount = promo.discount_value;
  }
  if (discount > subtotal) discount = subtotal;

  res.json({
    success: true,
    message: `Kode promo ${promo.code} berhasil diterapkan!`,
    data: {
      code: promo.code,
      title: promo.title,
      discount_amount: discount
    }
  });
});

module.exports = router;

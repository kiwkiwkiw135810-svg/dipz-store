const express = require('express');
const { db } = require('../db/database');
const { generateOrderCode, maskSensitiveId } = require('../utils/crypto');
const { requireAuth } = require('../middleware/auth');
const {
  PAYMENT_METHODS,
  calculateAdminFee,
  createGatewayCharge,
  checkGatewayTransactionStatus
} = require('../services/paymentGateway');

const router = express.Router();

const PHONE_REGEX = /^(\+62|62|0)[0-9]{8,13}$/;
const VALID_METHODS = new Set(PAYMENT_METHODS.map((m) => m.code));

const STATUS_LABELS = {
  MENUNGGU_PEMBAYARAN: 'Menunggu Pembayaran',
  PEMBAYARAN_BERHASIL: 'Pembayaran Berhasil',
  SEDANG_DIPROSES: 'Sedang Diproses',
  BERHASIL: 'Berhasil',
  GAGAL: 'Gagal'
};

function formatTransactionPublic(tx, includePrivate = false) {
  let instructions = [];
  if (tx.payment_instructions) {
    try {
      instructions = JSON.parse(tx.payment_instructions);
    } catch {
      instructions = [];
    }
  }

  const methodInfo = PAYMENT_METHODS.find((m) => m.code === tx.payment_method);

  return {
    order_code: tx.order_code,
    game_id: tx.game_id,
    game_name: tx.game_name,
    product_id: tx.product_id,
    product_name: tx.product_name,
    target_user_id: includePrivate ? tx.target_user_id : maskSensitiveId(tx.target_user_id),
    target_zone_id: tx.target_zone_id ? (includePrivate ? tx.target_zone_id : maskSensitiveId(tx.target_zone_id)) : null,
    customer_name: includePrivate ? tx.customer_name : null,
    customer_email: includePrivate ? tx.customer_email : null,
    customer_phone: includePrivate ? tx.customer_phone : null,
    payment_method: tx.payment_method,
    payment_method_name: methodInfo ? methodInfo.name : tx.payment_method,
    payment_gateway: tx.payment_gateway,
    is_demo: Boolean(tx.is_demo),
    subtotal: tx.subtotal,
    discount_amount: tx.discount_amount,
    admin_fee: tx.admin_fee,
    total_amount: tx.total_amount,
    promo_code: tx.promo_code,
    status: tx.status,
    status_label: STATUS_LABELS[tx.status] || tx.status,
    payment_qr_url: tx.payment_qr_url,
    payment_va_number: tx.payment_va_number,
    payment_redirect_url: tx.payment_redirect_url,
    payment_instructions: instructions,
    paid_at: tx.paid_at,
    completed_at: tx.completed_at,
    expired_at: tx.expired_at,
    notes: tx.notes,
    created_at: tx.created_at,
    updated_at: tx.updated_at,
    privacy_masked: !includePrivate
  };
}

// Buat pesanan baru (checkout)
router.post('/', async (req, res) => {
  try {
    const gameId = Number(req.body.game_id);
    const productId = Number(req.body.product_id);
    const targetUserId = String(req.body.target_user_id || '').trim();
    const targetZoneId = String(req.body.target_zone_id || '').trim();
    const paymentMethod = String(req.body.payment_method || '').trim().toUpperCase();
    const promoCode = String(req.body.promo_code || '').trim().toUpperCase();
    const customerPhone = String(req.body.customer_phone || req.user?.phone || '').trim().replace(/\s+/g, '');
    const customerEmail = String(req.body.customer_email || req.user?.email || '').trim().toLowerCase();
    const customerName = String(req.body.customer_name || req.user?.name || 'Pelanggan DIPZ.STORE').trim();

    if (!gameId || !productId) {
      return res.status(400).json({ success: false, message: 'Game dan produk nominal wajib dipilih.' });
    }
    if (targetUserId.length < 2 || targetUserId.length > 64) {
      return res.status(400).json({ success: false, message: 'User ID akun game tidak valid.' });
    }
    if (!VALID_METHODS.has(paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Metode pembayaran tidak valid.' });
    }
    if (!PHONE_REGEX.test(customerPhone)) {
      return res.status(400).json({ success: false, message: 'Nomor WhatsApp wajib diisi dengan format yang benar (contoh: 081234567890).' });
    }

    const game = db.prepare('SELECT * FROM games WHERE id = ? AND is_active = 1').get(gameId);
    if (!game) {
      return res.status(404).json({ success: false, message: 'Game tidak ditemukan atau tidak aktif.' });
    }
    if (game.needs_zone && !targetZoneId) {
      return res.status(400).json({
        success: false,
        message: `${game.zone_label || 'Zone ID / Server ID'} wajib diisi untuk ${game.name}.`
      });
    }

    const product = db
      .prepare('SELECT * FROM products WHERE id = ? AND game_id = ? AND is_active = 1')
      .get(productId, gameId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Produk top up tidak ditemukan atau tidak aktif.' });
    }

    const subtotal = product.price;
    let discountAmount = 0;
    let appliedPromo = null;

    if (promoCode) {
      const promo = db.prepare('SELECT * FROM promos WHERE UPPER(code) = ? AND is_active = 1').get(promoCode);
      if (!promo) {
        return res.status(400).json({ success: false, message: 'Kode promo tidak ditemukan atau tidak aktif.' });
      }
      if (promo.valid_until && new Date(promo.valid_until) < new Date()) {
        return res.status(400).json({ success: false, message: 'Masa berlaku kode promo telah berakhir.' });
      }
      if (promo.used_count >= promo.usage_limit) {
        return res.status(400).json({ success: false, message: 'Kuota kode promo telah habis.' });
      }
      if (subtotal < promo.min_purchase) {
        return res.status(400).json({
          success: false,
          message: `Minimal belanja untuk promo ${promo.code} adalah Rp ${promo.min_purchase.toLocaleString('id-ID')}.`
        });
      }
      if (promo.discount_type === 'percent') {
        discountAmount = Math.floor((subtotal * promo.discount_value) / 100);
        if (promo.max_discount > 0 && discountAmount > promo.max_discount) {
          discountAmount = promo.max_discount;
        }
      } else {
        discountAmount = promo.discount_value;
      }
      if (discountAmount > subtotal) discountAmount = subtotal;
      appliedPromo = promo;
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const methodObj = PAYMENT_METHODS.find((m) => m.code === paymentMethod);
    if (methodObj && afterDiscount < methodObj.min_amount) {
      return res.status(400).json({
        success: false,
        message: `Minimal transaksi untuk ${methodObj.name} adalah Rp ${methodObj.min_amount.toLocaleString('id-ID')}.`
      });
    }

    const adminFee = calculateAdminFee(paymentMethod, afterDiscount);
    const totalAmount = afterDiscount + adminFee;
    const orderCode = generateOrderCode();
    const now = new Date().toISOString();
    const expiredAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const chargeResult = await createGatewayCharge({
      order_code: orderCode,
      product_id: product.id,
      game_name: game.name,
      product_name: product.name,
      payment_method: paymentMethod,
      total_amount: totalAmount,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone
    });

    db.prepare(`
      INSERT INTO transactions (
        order_code, user_id, game_id, product_id, game_name, product_name,
        target_user_id, target_zone_id, customer_name, customer_email, customer_phone,
        payment_method, payment_gateway, is_demo, subtotal, discount_amount, admin_fee, total_amount,
        promo_code, status, gateway_transaction_id, payment_qr_url, payment_qr_string,
        payment_va_number, payment_redirect_url, payment_instructions, gateway_raw_response,
        expired_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'MENUNGGU_PEMBAYARAN', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orderCode,
      req.user ? req.user.id : null,
      game.id,
      product.id,
      game.name,
      product.name,
      targetUserId,
      targetZoneId || null,
      customerName,
      customerEmail || null,
      customerPhone,
      paymentMethod,
      chargeResult.gateway,
      chargeResult.isDemo ? 1 : 0,
      subtotal,
      discountAmount,
      adminFee,
      totalAmount,
      appliedPromo ? appliedPromo.code : null,
      chargeResult.gatewayTransactionId,
      chargeResult.qrUrl,
      chargeResult.qrString,
      chargeResult.vaNumber,
      chargeResult.redirectUrl,
      JSON.stringify(chargeResult.instructions || []),
      JSON.stringify(chargeResult.raw || {}),
      expiredAt,
      now,
      now
    );

    if (appliedPromo) {
      db.prepare('UPDATE promos SET used_count = used_count + 1 WHERE id = ?').run(appliedPromo.id);
    }

    // Simpan cookie kepemilikan sementara agar pembeli tamu dapat melihat detail pesanannya sendiri pada peramban ini
    const ownedCodes = String(req.cookies?.dipz_recent_orders || '')
      .split(',')
      .filter(Boolean)
      .slice(0, 14);
    ownedCodes.unshift(orderCode);
    res.cookie('dipz_recent_orders', ownedCodes.join(','), {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    const created = db.prepare('SELECT * FROM transactions WHERE order_code = ?').get(orderCode);
    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat. Silakan selesaikan pembayaran sesuai instruksi.',
      data: formatTransactionPublic(created, true)
    });
  } catch (err) {
    console.error('Checkout error:', err);
    return res.status(502).json({
      success: false,
      message: err.message || 'Terjadi kendala saat membuat transaksi dengan payment gateway.'
    });
  }
});

// Riwayat transaksi milik pelanggan yang sedang login
router.get('/my', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT * FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
    .all(req.user.id);

  res.json({
    success: true,
    data: rows.map((tx) => formatTransactionPublic(tx, true))
  });
});

// Cek detail transaksi berdasarkan nomor pesanan (privasi terlindungi untuk publik)
router.get('/:orderCode', (req, res) => {
  const orderCode = String(req.params.orderCode || '').trim().toUpperCase();
  if (!orderCode) {
    return res.status(400).json({ success: false, message: 'Nomor pesanan wajib diisi.' });
  }

  const tx = db.prepare('SELECT * FROM transactions WHERE UPPER(order_code) = ?').get(orderCode);
  if (!tx) {
    return res.status(404).json({
      success: false,
      message: `Nomor pesanan ${orderCode} tidak ditemukan. Periksa kembali kode transaksi Anda.`
    });
  }

  const ownedCodes = String(req.cookies?.dipz_recent_orders || '').split(',');
  const isOwner =
    (req.user && req.user.role === 'admin') ||
    (req.user && tx.user_id && req.user.id === tx.user_id) ||
    ownedCodes.includes(tx.order_code);

  res.json({
    success: true,
    data: formatTransactionPublic(tx, Boolean(isOwner))
  });
});

// Sinkronisasi status transaksi langsung ke payment gateway (BUKAN tombol konfirmasi palsu)
router.post('/:orderCode/sync', async (req, res) => {
  const orderCode = String(req.params.orderCode || '').trim().toUpperCase();
  const tx = db.prepare('SELECT * FROM transactions WHERE UPPER(order_code) = ?').get(orderCode);
  if (!tx) {
    return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
  }

  if (tx.is_demo) {
    return res.json({
      success: true,
      message: 'Transaksi berjalan pada Mode Demo (payment gateway belum dikonfigurasi). Status tidak diubah otomatis; pembayaran nyata hanya terverifikasi melalui webhook Midtrans/Xendit.',
      data: formatTransactionPublic(tx, true)
    });
  }

  try {
    const gwResult = await checkGatewayTransactionStatus(tx);
    if (gwResult && gwResult.mappedStatus && gwResult.mappedStatus !== tx.status) {
      const now = new Date().toISOString();
      const paidAt = gwResult.mappedStatus === 'PEMBAYARAN_BERHASIL' ? (tx.paid_at || now) : tx.paid_at;
      db.prepare('UPDATE transactions SET status = ?, paid_at = ?, updated_at = ? WHERE id = ?').run(
        gwResult.mappedStatus,
        paidAt,
        now,
        tx.id
      );
    }
    const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(tx.id);
    return res.json({
      success: true,
      message: 'Status pembayaran berhasil diperiksa dari payment gateway.',
      data: formatTransactionPublic(updated, true)
    });
  } catch (err) {
    return res.status(502).json({
      success: false,
      message: 'Gagal memeriksa status ke payment gateway saat ini.'
    });
  }
});

module.exports = router;

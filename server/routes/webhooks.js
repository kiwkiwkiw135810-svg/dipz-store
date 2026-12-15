const express = require('express');
const { db } = require('../db/database');
const { verifyMidtransSignature, verifyXenditToken } = require('../services/paymentGateway');

const router = express.Router();

// Webhook resmi Midtrans (verifikasi SHA-512 signature_key)
router.post('/midtrans', (req, res) => {
  const body = req.body || {};
  const orderCode = String(body.order_id || '').trim();
  const isValid = verifyMidtransSignature(body);
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO webhook_logs (gateway, order_code, event_type, signature_valid, payload, created_at)
    VALUES ('midtrans', ?, ?, ?, ?, ?)
  `).run(orderCode || null, body.transaction_status || 'unknown', isValid ? 1 : 0, JSON.stringify(body), now);

  if (!isValid) {
    return res.status(401).json({
      success: false,
      message: 'Signature webhook Midtrans tidak valid.'
    });
  }

  const tx = db.prepare('SELECT * FROM transactions WHERE order_code = ?').get(orderCode);
  if (!tx) {
    return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
  }

  const ts = String(body.transaction_status || '');
  const fraud = String(body.fraud_status || 'accept');
  let nextStatus = tx.status;
  let paidAt = tx.paid_at;

  if (ts === 'settlement' || (ts === 'capture' && fraud === 'accept')) {
    nextStatus = 'PEMBAYARAN_BERHASIL';
    paidAt = paidAt || now;
  } else if (['deny', 'cancel', 'expire', 'failure'].includes(ts)) {
    nextStatus = 'GAGAL';
  } else if (ts === 'pending') {
    nextStatus = 'MENUNGGU_PEMBAYARAN';
  }

  db.prepare(`
    UPDATE transactions
    SET status = ?, paid_at = ?, gateway_transaction_id = COALESCE(?, gateway_transaction_id), updated_at = ?
    WHERE id = ?
  `).run(nextStatus, paidAt, body.transaction_id || null, now, tx.id);

  return res.json({ success: true, message: 'Webhook Midtrans diproses.' });
});

// Webhook resmi Xendit (verifikasi x-callback-token)
router.post('/xendit', (req, res) => {
  const token = req.headers['x-callback-token'];
  const body = req.body || {};
  const isValid = verifyXenditToken(token);
  const now = new Date().toISOString();

  const orderCode =
    body.data?.reference_id ||
    body.external_id ||
    body.reference_id ||
    '';

  const eventType = body.event || body.status || 'unknown';

  db.prepare(`
    INSERT INTO webhook_logs (gateway, order_code, event_type, signature_valid, payload, created_at)
    VALUES ('xendit', ?, ?, ?, ?, ?)
  `).run(orderCode || null, eventType, isValid ? 1 : 0, JSON.stringify(body), now);

  if (!isValid) {
    return res.status(401).json({
      success: false,
      message: 'Token verifikasi webhook Xendit tidak valid.'
    });
  }

  if (!orderCode) {
    return res.status(400).json({ success: false, message: 'Order ID tidak ditemukan pada payload.' });
  }

  const tx = db.prepare('SELECT * FROM transactions WHERE order_code = ?').get(orderCode);
  if (!tx) {
    return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
  }

  const statusVal = String(body.data?.status || body.status || '').toUpperCase();
  let nextStatus = tx.status;
  let paidAt = tx.paid_at;

  if (['SUCCEEDED', 'COMPLETED', 'PAID', 'SETTLED'].includes(statusVal) || eventType === 'qr.payment') {
    nextStatus = 'PEMBAYARAN_BERHASIL';
    paidAt = paidAt || now;
  } else if (['FAILED', 'EXPIRED', 'VOIDED'].includes(statusVal)) {
    nextStatus = 'GAGAL';
  }

  db.prepare('UPDATE transactions SET status = ?, paid_at = ?, updated_at = ? WHERE id = ?').run(
    nextStatus,
    paidAt,
    now,
    tx.id
  );

  return res.json({ success: true, message: 'Webhook Xendit diproses.' });
});

module.exports = router;

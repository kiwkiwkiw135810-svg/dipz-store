import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const PORT = 3456;
const BASE = `http://localhost:${PORT}`;

const server = spawn(process.execPath, ['server/index.js'], {
  cwd: rootDir,
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe']
});

server.stdout.on('data', (d) => process.stdout.write(`[server] ${d}`));
server.stderr.on('data', (d) => process.stderr.write(d));

async function waitReady() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Server gagal aktif');
}

try {
  await waitReady();
  console.log('1. Server aktif & /api/health OK');

  // Homepage HTML
  const homeRes = await fetch(`${BASE}/`);
  assert.equal(homeRes.status, 200);
  const html = await homeRes.text();
  assert.ok(html.includes('DIPZ.STORE'), 'HTML harus memuat DIPZ.STORE');
  console.log('2. Frontend React dist/ tersaji OK');

  // 14 Games & verify every game icon loads HTTP 200
  const gamesRes = await (await fetch(`${BASE}/api/store/games`)).json();
  assert.equal(gamesRes.data.length, 14, 'Harus ada 14 game populer');
  for (const g of gamesRes.data) {
    const imgRes = await fetch(`${BASE}${g.image_url}`);
    assert.equal(imgRes.status, 200, `Gambar game ${g.name} (${g.image_url}) gagal dimuat`);
  }
  console.log('3. Semua 14 game & ikon resminya HTTP 200 OK');

  // Game detail Mobile Legends
  const mlRes = await (await fetch(`${BASE}/api/store/games/mobile-legends`)).json();
  assert.equal(mlRes.data.needs_zone, 1);
  assert.ok(mlRes.data.products.length >= 9);
  console.log('4. Halaman detail Mobile Legends & nominal OK');

  // Promo validate
  const promoRes = await (await fetch(`${BASE}/api/store/promos/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'DIPZHEMAT10', subtotal: 50000 })
  })).json();
  assert.equal(promoRes.success, true);
  assert.equal(promoRes.data.discount_amount, 5000);
  console.log('5. Validasi promo DIPZHEMAT10 OK');

  // Create transaction
  const txRes = await (await fetch(`${BASE}/api/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      game_id: mlRes.data.id,
      product_id: mlRes.data.products[4].id,
      target_user_id: '123456789',
      target_zone_id: '1234',
      payment_method: 'QRIS',
      customer_phone: '081234567890'
    })
  })).json();
  assert.equal(txRes.success, true);
  assert.equal(txRes.data.status, 'MENUNGGU_PEMBAYARAN');
  assert.equal(txRes.data.payment_qr_url, null, 'Mode demo tidak boleh menghasilkan QRIS palsu');
  const orderCode = txRes.data.order_code;
  console.log(`6. Pembuatan transaksi (${orderCode}) & transparansi Mode Demo OK`);

  // Public lookup masks sensitive info
  const pubRes = await (await fetch(`${BASE}/api/transactions/${orderCode}`)).json();
  assert.equal(pubRes.data.privacy_masked, true);
  assert.equal(pubRes.data.customer_phone, null);
  assert.notEqual(pubRes.data.target_user_id, '123456789');
  console.log('7. Privasi cek transaksi publik (data disamarkan) OK');

  // Forged webhook rejected with 401
  const whRes = await fetch(`${BASE}/api/webhooks/midtrans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_id: orderCode, status_code: '200', gross_amount: '24000.00', signature_key: 'palsu', transaction_status: 'settlement' })
  });
  assert.equal(whRes.status, 401);
  console.log('8. Penolakan webhook Midtrans dengan signature palsu (401) OK');

  // Admin auth protection
  const unauthAdmin = await fetch(`${BASE}/api/admin/dashboard`);
  assert.equal(unauthAdmin.status, 401);

  const loginRes = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@dipz.store', password: 'AdminDipz2026!' })
  });
  assert.equal(loginRes.status, 200);
  const cookie = loginRes.headers.get('set-cookie');
  const dashRes = await (await fetch(`${BASE}/api/admin/dashboard`, {
    headers: { Cookie: cookie }
  })).json();
  assert.equal(dashRes.success, true);
  assert.equal(dashRes.stats.totalGames, 14);
  console.log('9. Autentikasi & proteksi Dashboard Admin OK');

  // Cleanup test transaction & webhook log so DB remains clean with 0 fake transactions
  const db = new DatabaseSync(path.join(rootDir, 'server', 'data', 'dipz_store.db'));
  db.prepare('DELETE FROM transactions WHERE order_code = ?').run(orderCode);
  db.prepare('DELETE FROM webhook_logs WHERE order_code = ?').run(orderCode);
  db.close();
  console.log('10. Pembersihan data uji selesai — database bersih tanpa transaksi palsu!');
} finally {
  server.kill();
}

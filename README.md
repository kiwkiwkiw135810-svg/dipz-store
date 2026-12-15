# DIPZ.STORE — Aplikasi Website Toko Game Digital Profesional

**DIPZ.STORE** adalah aplikasi website toko game digital lengkap berbasis **React + Tailwind CSS** dan **Node.js + Express + SQLite** untuk penjualan top up Diamond, UC, Koin, Token, Membership, dan Voucher Game.

## Fitur Utama
- **Desain Futuristik & Responsif**: Tema hitam, ungu neon, dan biru elektrik yang responsif untuk HP, tablet, dan komputer.
- **14 Game Populer dengan Aset Resmi**: Mobile Legends: Bang Bang, Free Fire, PUBG Mobile, Genshin Impact, Honkai: Star Rail, Call of Duty Mobile, eFootball Mobile, Roblox, Valorant, Arena Breakout, Clash of Clans, Honor of Kings, Wuthering Waves, dan FC Mobile.
- **Halaman Pembelian Lengkap**: Input User ID & Zone/Server ID sesuai kebutuhan masing-masing game, pilihan nominal & harga dalam Rupiah, validasi kode promo, serta metode pembayaran QRIS, DANA, OVO, GoPay, ShopeePay, dan Transfer Bank Virtual Account (BCA, BNI, BRI, Mandiri).
- **Integrasi Payment Gateway Sandbox (Midtrans & Xendit)**:
  - Mendukung QRIS resmi yang dapat dipindai dari Midtrans/Xendit Sandbox.
  - Verifikasi pembayaran otomatis melalui webhook (`/api/webhooks/midtrans` dengan SHA-512 signature & `/api/webhooks/xendit` dengan `x-callback-token`).
  - Apabila kunci API Sandbox belum diisi di `.env`, sistem menampilkan **Mode Demo** secara transparan tanpa QRIS palsu dan tanpa tombol konfirmasi palsu.
- **Akun Pelanggan & Keamanan**: Daftar akun, Login, Logout, Profil, Ubah Sandi (`scrypt` salted hash), Riwayat Transaksi pribadi, serta penyamaran data sensitif di halaman Cek Transaksi publik.
- **Dashboard Admin Terproteksi**: Kelola Game (termasuk unggah gambar), Kelola Produk & Harga, Kelola Pesanan & Log Webhook, Data Pelanggan, Promo & Diskon, Banner Halaman Utama, dan Ekspor Laporan Penjualan CSV.

## Cara Menjalankan
```bash
npm install
npm run build
npm start
```
Buka peramban di `http://localhost:3000`.

Untuk mode pengembangan (hot reload):
```bash
npm run dev
```

## Akun Admin Default
- **Email**: `admin@dipz.store`
- **Kata Sandi**: `AdminDipz2026!`
*(Segera ubah kata sandi melalui menu Profil > Keamanan & Sandi setelah login).*

## Mengaktifkan Payment Gateway Sandbox (Midtrans / Xendit)
Edit file `.env`:
- **Midtrans Sandbox**: isi `PAYMENT_GATEWAY=midtrans`, `MIDTRANS_SERVER_KEY`, dan `MIDTRANS_CLIENT_KEY` dari https://dashboard.sandbox.midtrans.com, lalu atur Payment Notification URL ke `https://domain-anda/api/webhooks/midtrans`.
- **Xendit Sandbox**: isi `PAYMENT_GATEWAY=xendit`, `XENDIT_SECRET_KEY`, dan `XENDIT_WEBHOOK_TOKEN` dari https://dashboard.xendit.co, lalu atur Webhook URL ke `https://domain-anda/api/webhooks/xendit`.

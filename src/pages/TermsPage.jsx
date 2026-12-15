import React from 'react';
import { FileText } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-400/35 flex items-center justify-center">
          <FileText className="w-6 h-6 text-cyan-300" />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Syarat dan Ketentuan</h1>
          <p className="text-xs text-slate-400">Berlaku untuk seluruh layanan di DIPZ.STORE</p>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">1. Ketentuan Umum</h2>
          <p>
            Dengan mengakses dan melakukan transaksi di <strong>DIPZ.STORE</strong>, Anda menyetujui seluruh syarat dan ketentuan yang berlaku. Layanan kami menyediakan produk digital berupa top up mata uang game, membership, dan voucher resmi.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">2. Keakuratan Data Akun Game</h2>
          <p>
            Pelanggan bertanggung jawab penuh atas kebenaran User ID, Zone ID, Server ID, atau Username yang dimasukkan saat pemesanan. Kesalahan pengisian data akun yang menyebabkan item terkirim ke akun lain bukan merupakan tanggung jawab DIPZ.STORE.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">3. Pembayaran dan Verifikasi</h2>
          <p>
            Pembayaran wajib dilakukan sesuai nominal tagihan dan metode pembayaran yang dipilih. Status pembayaran hanya dinyatakan berhasil setelah terverifikasi oleh sistem payment gateway resmi melalui webhook.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">4. Pengembalian Dana</h2>
          <p>
            Produk digital yang sudah berhasil terkirim tidak dapat dikembalikan atau ditukar. Apabila terjadi kegagalan sistem pengiriman setelah pembayaran terverifikasi, DIPZ.STORE akan memproses pengiriman ulang atau pengembalian dana sesuai kebijakan yang berlaku.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">5. Harga dan Perubahan Layanan</h2>
          <p>
            Harga produk dalam Rupiah dapat berubah sewaktu-waktu mengikuti kebijakan penerbit game maupun penyesuaian dari administrator DIPZ.STORE tanpa pemberitahuan sebelumnya.
          </p>
        </section>
      </div>
    </div>
  );
}

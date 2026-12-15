import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-cyan-300" />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">Kebijakan Privasi</h1>
          <p className="text-xs text-slate-400">Komitmen perlindungan data pelanggan DIPZ.STORE</p>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">1. Data yang Kami Kumpulkan</h2>
          <p>
            DIPZ.STORE hanya mengumpulkan informasi yang diperlukan untuk memproses pesanan dan mengelola akun Anda, yaitu nama lengkap, alamat email, nomor WhatsApp, serta ID akun game tujuan top up.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">2. Keamanan Kata Sandi dan Data</h2>
          <p>
            Kata sandi akun pelanggan tidak pernah disimpan dalam bentuk teks biasa, melainkan dienkripsi menggunakan algoritma hashing kriptografi dengan salt acak. Kami juga menerapkan pembatasan akses agar data pribadi pelanggan tidak pernah ditampilkan kepada pengguna lain.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">3. Penggunaan Informasi</h2>
          <p>
            Data Anda digunakan semata-mata untuk memproses transaksi, menerbitkan bukti transaksi, verifikasi pembayaran dengan penyedia payment gateway, dan memberikan dukungan pelanggan.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-white">4. Perlindungan di Halaman Cek Transaksi</h2>
          <p>
            Saat seseorang mencari transaksi menggunakan nomor pesanan tanpa login sebagai pemilik akun, informasi sensitif seperti nomor WhatsApp dan email disembunyikan, serta sebagian ID akun disamarkan demi menjaga privasi Anda.
          </p>
        </section>
      </div>
    </div>
  );
}

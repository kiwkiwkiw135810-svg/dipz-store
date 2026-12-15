import React, { useState } from 'react';
import { ChevronDown, HelpCircle, MessageCircle, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FAQ_ITEMS = [
  {
    q: 'Bagaimana cara melakukan top up game di DIPZ.STORE?',
    a: 'Pilih game yang ingin Anda isi ulang di halaman Beranda atau Semua Game, masukkan User ID (serta Zone ID / Server jika diminta), pilih nominal produk, pilih metode pembayaran yang diinginkan, masukkan nomor WhatsApp, lalu klik tombol Beli Sekarang.'
  },
  {
    q: 'Metode pembayaran apa saja yang tersedia di DIPZ.STORE?',
    a: 'DIPZ.STORE mendukung QRIS (dapat dipindai dari semua e-wallet dan mobile banking), dompet digital DANA, OVO, GoPay, ShopeePay, serta Transfer Bank Virtual Account (BCA, BNI, BRI, dan Mandiri).'
  },
  {
    q: 'Apakah QRIS yang ditampilkan aman dan resmi?',
    a: 'Ya. Saat payment gateway Midtrans atau Xendit terhubung, QRIS diterbitkan langsung oleh penyedia pembayaran resmi tersebut dan diverifikasi otomatis melalui webhook. Jika gateway belum dikonfigurasi, sistem menampilkan Mode Demo secara transparan tanpa kode QR palsu.'
  },
  {
    q: 'Bagaimana cara mengecek status pesanan saya?',
    a: 'Buka menu Cek Transaksi pada navigasi utama, lalu masukkan nomor pesanan (contoh: DIPZ-20261215-XXXXXX). Jika Anda sudah login, seluruh riwayat pembelian juga otomatis tersimpan di halaman Profil Akun.'
  },
  {
    q: 'Berapa lama proses pengiriman Diamond, UC, atau Koin?',
    a: 'Setelah pembayaran terverifikasi otomatis oleh payment gateway, pesanan akan masuk ke antrean proses dan dikirimkan dalam hitungan detik hingga beberapa menit sesuai kondisi server game.'
  },
  {
    q: 'Apa yang harus saya lakukan jika salah memasukkan User ID?',
    a: 'Pastikan selalu memeriksa ulang User ID dan Zone/Server ID sebelum menyelesaikan pembayaran. Transaksi yang sudah berhasil terkirim ke ID yang salah tidak dapat dibatalkan. Jika pembayaran belum dilakukan, cukup buat pesanan baru dengan ID yang benar.'
  }
];

export default function HelpFaqPage() {
  const [openIdx, setOpenIdx] = useState(0);
  const [search, setSearch] = useState('');
  const { storeConfig } = useAuth();
  const waNum = storeConfig?.whatsappNumber || '6281234567890';
  const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent('Halo Customer Service DIPZ.STORE, saya membutuhkan bantuan.')}`;

  const filtered = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-3">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-600/20 border border-purple-400/35 flex items-center justify-center">
          <HelpCircle className="w-8 h-8 text-cyan-300" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
          Pusat Bantuan & FAQ
        </h1>
        <p className="text-sm text-slate-400 max-w-xl mx-auto">
          Temukan jawaban cepat seputar top up, metode pembayaran, dan pelacakan transaksi di DIPZ.STORE.
        </p>
      </div>

      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari pertanyaan Anda..."
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-slate-950 border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-white"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="glass-panel rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
              >
                <span className="font-bold text-sm sm:text-base text-white">{item.q}</span>
                <ChevronDown className={`w-5 h-5 text-cyan-300 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 text-sm text-slate-300 leading-relaxed border-t border-slate-800/80 pt-3">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8 text-center space-y-4">
        <h2 className="text-lg font-bold text-white">Masih Membutuhkan Bantuan?</h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Tim Customer Service DIPZ.STORE siap membantu Anda setiap hari pukul 08.00 – 23.00 WIB.
        </p>
        <a
          href={waUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors"
        >
          <MessageCircle className="w-5 h-5" /> Hubungi CS WhatsApp DIPZ.STORE
        </a>
      </div>
    </div>
  );
}

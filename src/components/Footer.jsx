import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Zap, Headphones, Instagram, Youtube, MessageCircle, Globe } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { storeConfig } = useAuth();
  const waNum = storeConfig?.whatsappNumber || '6281234567890';
  const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent('Halo Customer Service DIPZ.STORE, saya membutuhkan bantuan terkait transaksi top up.')}`;

  return (
    <footer className="no-print mt-20 border-t border-purple-500/20 bg-[#060711]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Tentang Toko */}
          <div className="space-y-4">
            <Logo />
            <p className="text-sm text-slate-400 leading-relaxed">
              <strong className="text-slate-200">DIPZ.STORE</strong> adalah platform toko game digital profesional di Indonesia untuk top up Diamond, UC, Koin, Voucher Game, dan item digital secara aman, transparan, dan otomatis.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/25">
                <Zap className="w-3.5 h-3.5 text-cyan-400" /> Proses Cepat
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                <ShieldCheck className="w-3.5 h-3.5" /> Transaksi Aman
              </span>
            </div>
          </div>

          {/* Menu Utama */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Peta Situs</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/" className="hover:text-cyan-300 transition-colors">Beranda</Link></li>
              <li><Link to="/semua-game" className="hover:text-cyan-300 transition-colors">Semua Game</Link></li>
              <li><Link to="/cek-transaksi" className="hover:text-cyan-300 transition-colors">Cek Transaksi</Link></li>
              <li><Link to="/bantuan" className="hover:text-cyan-300 transition-colors">Bantuan & FAQ</Link></li>
              <li><Link to="/login" className="hover:text-cyan-300 transition-colors">Login / Akun Pelanggan</Link></li>
            </ul>
          </div>

          {/* Informasi & Legal */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Informasi & Legal</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link to="/syarat-ketentuan" className="hover:text-cyan-300 transition-colors">Syarat dan Ketentuan</Link></li>
              <li><Link to="/kebijakan-privasi" className="hover:text-cyan-300 transition-colors">Kebijakan Privasi</Link></li>
              <li>
                <a href={waUrl} target="_blank" rel="noreferrer" className="hover:text-cyan-300 transition-colors inline-flex items-center gap-1.5">
                  <Headphones className="w-4 h-4 text-purple-400" /> Customer Service WhatsApp
                </a>
              </li>
            </ul>
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Metode Pembayaran</p>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                {['QRIS', 'DANA', 'OVO', 'GoPay', 'ShopeePay', 'BCA', 'BNI', 'BRI', 'Mandiri'].map((m) => (
                  <span key={m} className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Media Sosial & Jam Layanan */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white mb-4">Terhubung Bersama Kami</h3>
            <p className="text-sm text-slate-400 mb-4">
              Layanan otomatis aktif 24 jam setiap hari. Customer Service aktif pukul 08.00 – 23.00 WIB.
            </p>
            <div className="flex items-center gap-2.5">
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp DIPZ.STORE"
                className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-400/60 hover:text-emerald-400 flex items-center justify-center text-slate-300 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram DIPZ.STORE"
                className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-400/60 hover:text-purple-300 flex items-center justify-center text-slate-300 transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube DIPZ.STORE"
                className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-400/60 hover:text-rose-400 flex items-center justify-center text-slate-300 transition-colors"
              >
                <Youtube className="w-5 h-5" />
              </a>
              <Link
                to="/semua-game"
                aria-label="Katalog DIPZ.STORE"
                className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-400/60 hover:text-cyan-300 flex items-center justify-center text-slate-300 transition-colors"
              >
                <Globe className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} <strong className="text-slate-300">DIPZ.STORE</strong>. Seluruh hak cipta dilindungi.</p>
          <p>Seluruh merek dagang dan logo game merupakan milik penerbit resmi masing-masing.</p>
        </div>
      </div>
    </footer>
  );
}

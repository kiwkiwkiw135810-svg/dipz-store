import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ChevronLeft, ChevronRight, Flame, Sparkles, Tag, Copy,
  ArrowRight, ShieldCheck, Zap, CreditCard, Headphones
} from 'lucide-react';
import { apiFetch, formatRupiah } from '../utils/api';
import GameCard from '../components/GameCard';
import { GameGridSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { useToast } from '../context/ToastContext';

export default function HomePage() {
  const [banners, setBanners] = useState([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [games, setGames] = useState([]);
  const [featured, setFeatured] = useState({ bestsellers: [], newest: [] });
  const [promos, setPromos] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [productTab, setProductTab] = useState('terlaris');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [bRes, gRes, fRes, pRes] = await Promise.all([
          apiFetch('/api/store/banners'),
          apiFetch('/api/store/games'),
          apiFetch('/api/store/featured-products'),
          apiFetch('/api/store/promos')
        ]);
        if (!mounted) return;
        setBanners(bRes.data || []);
        setGames(gRes.data || []);
        setFeatured({ bestsellers: fRes.bestsellers || [], newest: fRes.newest || [] });
        setPromos(pRes.data || []);
      } catch (err) {
        showToast(err.message || 'Gagal memuat data toko.', 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [showToast]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  const filteredGames = searchQuery.trim()
    ? games.filter((g) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          g.name.toLowerCase().includes(q) ||
          g.publisher.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
        );
      })
    : games.filter((g) => g.is_popular === 1);

  const displayedGames = searchQuery.trim() ? filteredGames : (filteredGames.length > 0 ? filteredGames : games.slice(0, 10));

  function handleCopyPromo(code) {
    navigator.clipboard?.writeText(code);
    showToast(`Kode promo ${code} disalin ke papan klip.`, 'success');
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/semua-game?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  }

  const currentBanner = banners[activeSlide];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-14">
      {/* Banner Promosi Carousel */}
      <section aria-label="Banner Promosi DIPZ.STORE">
        {loading && banners.length === 0 ? (
          <div className="h-[260px] sm:h-[340px] rounded-3xl skeleton-shimmer" />
        ) : currentBanner ? (
          <div className="relative rounded-3xl overflow-hidden border border-purple-500/30 shadow-[0_20px_60px_-20px_rgba(147,51,234,0.45)] min-h-[270px] sm:min-h-[340px] flex items-center">
            <img
              src={currentBanner.image_url}
              alt={currentBanner.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#05060d]/95 via-[#080a18]/75 to-transparent" />

            <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tracking-wider bg-purple-600/30 text-cyan-300 border border-cyan-400/35">
                <Sparkles className="w-3.5 h-3.5" />
                {currentBanner.badge}
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                {currentBanner.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {currentBanner.subtitle}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to={currentBanner.cta_link || '/semua-game'}
                  className="btn-neon inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white"
                >
                  {currentBanner.cta_text || 'Top Up Sekarang'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/cek-transaksi"
                  className="px-5 py-3 rounded-xl text-sm font-semibold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/15 transition-colors"
                >
                  Cek Transaksi
                </Link>
              </div>
            </div>

            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev - 1 + banners.length) % banners.length)}
                  aria-label="Banner sebelumnya"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/70 hover:bg-purple-600/80 border border-white/15 flex items-center justify-center text-white transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % banners.length)}
                  aria-label="Banner berikutnya"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/70 hover:bg-purple-600/80 border border-white/15 flex items-center justify-center text-white transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                  {banners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Pilih banner ${idx + 1}`}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeSlide ? 'w-8 bg-cyan-400' : 'w-2 bg-slate-500/70 hover:bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>

      {/* Kolom Pencarian Game */}
      <section className="glass-panel rounded-2xl p-4 sm:p-5">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari game favorit Anda... (contoh: Mobile Legends, Free Fire, Valorant, Genshin Impact)"
              className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>
          <button type="submit" className="btn-neon px-6 py-3.5 rounded-xl text-sm font-bold text-white shrink-0">
            Cari Game
          </button>
        </form>
      </section>

      {/* Daftar Game Populer */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-purple-300 mb-1">
              <Flame className="w-4 h-4 text-amber-400" />
              {searchQuery.trim() ? 'Hasil Pencarian Game' : 'Pilihan Gamer Indonesia'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              {searchQuery.trim() ? `Pencarian: "${searchQuery}"` : 'Game Populer'}
            </h2>
          </div>
          <Link
            to="/semua-game"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200 transition-colors"
          >
            Lihat Semua 14+ Game <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <GameGridSkeleton count={10} />
        ) : displayedGames.length === 0 ? (
          <EmptyState
            title="Game Tidak Ditemukan"
            description={`Tidak ada game yang cocok dengan kata kunci "${searchQuery}". Coba kata kunci lain atau lihat seluruh katalog kami.`}
            action={
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="btn-neon px-5 py-2.5 rounded-xl text-sm font-bold text-white"
              >
                Tampilkan Semua Game Populer
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {displayedGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </section>

      {/* Produk Terlaris & Produk Terbaru */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-1">Katalog Unggulan</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              Produk Terlaris & Terbaru
            </h2>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-900/90 border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setProductTab('terlaris')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                productTab === 'terlaris'
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Produk Terlaris
            </button>
            <button
              type="button"
              onClick={() => setProductTab('terbaru')}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                productTab === 'terbaru'
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Produk Terbaru
            </button>
          </div>
        </div>

        {(() => {
          const list = productTab === 'terlaris' ? featured.bestsellers : featured.newest;
          if (!loading && list.length === 0) {
            return (
              <EmptyState
                title="Belum Ada Produk Unggulan"
                description="Admin belum menandai produk pada kategori ini. Jelajahi semua game untuk melihat seluruh pilihan top up."
              />
            );
          }
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {list.map((prod) => (
                <Link
                  key={prod.id}
                  to={`/game/${prod.game_slug}?produk=${prod.id}`}
                  className="neon-card rounded-2xl p-4 flex items-center gap-3.5"
                >
                  <img
                    src={prod.game_image}
                    alt={prod.game_name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-slate-700/70"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-semibold text-purple-300 truncate block">
                      {prod.game_name}
                    </span>
                    <h3 className="text-sm font-bold text-white truncate mt-0.5">{prod.name}</h3>
                    <div className="flex items-baseline gap-2 mt-1.5">
                      <span className="text-sm font-extrabold text-cyan-300">{formatRupiah(prod.price)}</span>
                      {prod.original_price && prod.original_price > prod.price && (
                        <span className="text-xs text-slate-500 line-through">
                          {formatRupiah(prod.original_price)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          );
        })()}
      </section>

      {/* Informasi Promo dan Diskon */}
      {promos.length > 0 && (
        <section className="space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-purple-300 mb-1">
              <Tag className="w-4 h-4 text-cyan-400" />
              Hemat Lebih Banyak
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              Promo & Diskon Aktif
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border-purple-500/30"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                      {promo.discount_type === 'percent'
                        ? `DISKON ${promo.discount_value}%`
                        : `HEMAT ${formatRupiah(promo.discount_value)}`}
                    </span>
                    <span className="text-xs text-slate-400">
                      Min. {formatRupiah(promo.min_purchase)}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{promo.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{promo.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                  <code className="px-3 py-1.5 rounded-lg bg-slate-950 border border-purple-500/35 text-sm font-mono font-bold text-purple-200 tracking-wider">
                    {promo.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyPromo(promo.code)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600/25 hover:bg-purple-600/40 text-purple-100 border border-purple-400/35 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" /> Salin Kode
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Keunggulan DIPZ.STORE */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            icon: Zap,
            title: 'Proses Instan & Otomatis',
            desc: 'Sistem terhubung otomatis setelah pembayaran terverifikasi oleh payment gateway.'
          },
          {
            icon: CreditCard,
            title: 'Pembayaran Lengkap',
            desc: 'Mendukung QRIS resmi, DANA, OVO, GoPay, ShopeePay, dan Virtual Account Bank.'
          },
          {
            icon: ShieldCheck,
            title: 'Keamanan Terjamin',
            desc: 'Data akun pelanggan terlindungi dan verifikasi pembayaran menggunakan webhook resmi.'
          },
          {
            icon: Headphones,
            title: 'Dukungan Pelanggan',
            desc: 'Tim Customer Service DIPZ.STORE siap membantu kendala transaksi melalui WhatsApp.'
          }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="glass-panel rounded-2xl p-5 space-y-2.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-600/30 to-cyan-500/25 border border-purple-400/30 flex items-center justify-center">
                <Icon className="w-5 h-5 text-cyan-300" />
              </div>
              <h3 className="text-sm font-bold text-white">{item.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}

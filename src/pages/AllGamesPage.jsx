import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../utils/api';
import GameCard from '../components/GameCard';
import { GameGridSkeleton } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function AllGamesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [games, setGames] = useState([]);
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [activeCategory, setActiveCategory] = useState(searchParams.get('kategori') || 'Semua');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (activeCategory && activeCategory !== 'Semua') params.set('category', activeCategory);
        const res = await apiFetch(`/api/store/games?${params.toString()}`);
        if (!mounted) return;
        setGames(res.data || []);
        setCategories(['Semua', ...(res.categories || [])]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [query, activeCategory]);

  function handleCategoryChange(cat) {
    setActiveCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'Semua') next.delete('kategori');
    else next.set('kategori', cat);
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-cyan-400">Katalog Lengkap</span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
          Semua Game di DIPZ.STORE
        </h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Pilih game favorit Anda di bawah ini untuk melakukan top up Diamond, UC, Koin, Token, atau Voucher resmi.
        </p>
      </div>

      {/* Pencarian & Filter Kategori */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama game, penerbit, atau genre..."
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Kategori:
          </span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow'
                  : 'bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-purple-500/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Game */}
      {loading ? (
        <GameGridSkeleton count={10} />
      ) : games.length === 0 ? (
        <EmptyState
          title="Tidak Ada Game yang Cocok"
          description="Belum ada produk game yang sesuai dengan filter atau pencarian Anda. Coba ubah kata kunci atau pilih kategori Semua."
          action={
            <button
              type="button"
              onClick={() => { setQuery(''); handleCategoryChange('Semua'); }}
              className="btn-neon px-5 py-2.5 rounded-xl text-sm font-bold text-white"
            >
              Reset Pencarian
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {games.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}

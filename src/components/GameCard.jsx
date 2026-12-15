import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Flame } from 'lucide-react';
import { formatRupiah } from '../utils/api';

export default function GameCard({ game }) {
  return (
    <Link
      to={`/game/${game.slug}`}
      className="neon-card group rounded-2xl overflow-hidden flex flex-col relative focus:outline-none focus:ring-2 focus:ring-cyan-400"
    >
      <div className="relative aspect-square w-full overflow-hidden bg-slate-950">
        <img
          src={game.image_url}
          alt={`Logo ${game.name}`}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080a16] via-transparent to-transparent opacity-80" />
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {game.is_popular === 1 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-600/90 text-white shadow-lg backdrop-blur-sm">
              <Flame className="w-3 h-3 text-amber-300" /> Populer
            </span>
          )}
          {game.is_new === 1 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/90 text-slate-950 shadow-lg">
              <Sparkles className="w-3 h-3" /> Baru
            </span>
          )}
        </div>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400/90">
            {game.category}
          </span>
          <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-cyan-200 transition-colors line-clamp-2 mt-0.5">
            {game.name}
          </h3>
          <p className="text-xs text-slate-400 truncate mt-0.5">{game.publisher}</p>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-slate-400">Mulai dari</span>
          <span className="font-bold text-purple-300">
            {game.min_price ? formatRupiah(game.min_price) : 'Lihat Harga'}
          </span>
        </div>
      </div>
    </Link>
  );
}

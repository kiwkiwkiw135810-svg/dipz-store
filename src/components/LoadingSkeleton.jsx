import React from 'react';

export function GameGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-900/60">
          <div className="aspect-square skeleton-shimmer" />
          <div className="p-3.5 space-y-2">
            <div className="h-3 w-16 rounded skeleton-shimmer" />
            <div className="h-4 w-3/4 rounded skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageLoader({ text = 'Memuat data DIPZ.STORE...' }) {
  return (
    <div className="min-h-[55vh] flex flex-col items-center justify-center gap-4 px-4">
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 rounded-full border-2 border-purple-500/25" />
        <div className="absolute inset-0 rounded-full border-2 border-t-cyan-400 border-r-purple-500 animate-spin" />
      </div>
      <p className="text-sm font-medium text-slate-400">{text}</p>
    </div>
  );
}

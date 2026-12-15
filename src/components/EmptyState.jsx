import React from 'react';
import { PackageX } from 'lucide-react';

export default function EmptyState({
  title = 'Produk Tidak Ditemukan',
  description = 'Maaf, belum ada produk atau game yang sesuai dengan pencarian Anda saat ini.',
  action
}) {
  return (
    <div className="glass-panel rounded-2xl p-10 text-center max-w-lg mx-auto my-8">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-4">
        <PackageX className="w-8 h-8 text-purple-300" />
      </div>
      <h3 className="text-lg font-bold text-white">{title}</h3>
      <p className="text-sm text-slate-400 mt-2 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

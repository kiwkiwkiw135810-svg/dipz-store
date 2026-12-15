import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function WhatsAppFloat() {
  const { storeConfig } = useAuth();
  const waNum = storeConfig?.whatsappNumber || '6281234567890';
  const waUrl = `https://wa.me/${waNum}?text=${encodeURIComponent('Halo Customer Service DIPZ.STORE, saya ingin bertanya mengenai top up game.')}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noreferrer"
      aria-label="Hubungi Customer Service WhatsApp DIPZ.STORE"
      className="no-print fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-3 shadow-[0_8px_28px_rgba(16,185,129,0.45)] transition-all hover:scale-105"
    >
      <MessageCircle className="w-5 h-5 fill-slate-950/15" />
      <span className="hidden sm:inline text-sm">CS WhatsApp</span>
    </a>
  );
}

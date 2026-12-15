import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ReceiptText, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useToast } from '../context/ToastContext';

export default function CheckTransactionPage() {
  const [orderCode, setOrderCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  async function handleCheck(e) {
    e.preventDefault();
    const cleaned = orderCode.trim().toUpperCase();
    if (!cleaned) {
      showToast('Masukkan nomor pesanan Anda terlebih dahulu.', 'error');
      return;
    }
    setLoading(true);
    try {
      await apiFetch(`/api/transactions/${encodeURIComponent(cleaned)}`);
      navigate(`/transaksi/${cleaned}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="text-center space-y-3">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-purple-600/30 to-cyan-500/25 border border-purple-400/35 flex items-center justify-center">
          <ReceiptText className="w-8 h-8 text-cyan-300" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
          Cek Status Transaksi
        </h1>
        <p className="text-sm text-slate-400 max-w-lg mx-auto">
          Lacak status pembayaran dan pengiriman item digital Anda di DIPZ.STORE menggunakan nomor pesanan.
        </p>
      </div>

      <form onSubmit={handleCheck} className="glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Nomor Pesanan / Kode Transaksi
          </label>
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="Contoh: DIPZ-20261215-A1B2C3"
              className="w-full pl-12 pr-4 py-4 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none font-mono text-sm text-white uppercase placeholder:text-slate-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-neon w-full py-3.5 rounded-xl text-sm font-extrabold text-white"
        >
          {loading ? 'Mencari Transaksi...' : 'Cek Transaksi Sekarang'}
        </button>

        <div className="flex items-start gap-2.5 text-xs text-slate-400 pt-2 border-t border-slate-800/80">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p>
            Privasi pelanggan dilindungi: informasi pribadi seperti nomor WhatsApp dan email tidak ditampilkan pada pencarian transaksi publik.
          </p>
        </div>
      </form>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Copy, RefreshCw, Printer, CheckCircle2, Clock, Loader2, XCircle,
  ExternalLink, ShieldAlert, QrCode, Receipt, ArrowLeft, Info
} from 'lucide-react';
import { apiFetch, formatRupiah, formatTanggal, STATUS_CONFIG } from '../utils/api';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

const STEPS = [
  { key: 'MENUNGGU_PEMBAYARAN', label: 'Menunggu Pembayaran' },
  { key: 'PEMBAYARAN_BERHASIL', label: 'Pembayaran Berhasil' },
  { key: 'SEDANG_DIPROSES', label: 'Sedang Diproses' },
  { key: 'BERHASIL', label: 'Berhasil' }
];

export default function TransactionDetailPage() {
  const { orderCode } = useParams();
  const { showToast } = useToast();
  const [tx, setTx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const loadTx = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/transactions/${encodeURIComponent(orderCode)}`);
      setTx(res.data);
      setError('');
    } catch (err) {
      setError(err.message || 'Transaksi tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  }, [orderCode]);

  useEffect(() => {
    setLoading(true);
    loadTx();
  }, [loadTx]);

  async function handleSyncStatus() {
    setSyncing(true);
    try {
      const res = await apiFetch(`/api/transactions/${encodeURIComponent(orderCode)}/sync`, {
        method: 'POST'
      });
      setTx(res.data);
      showToast(res.message, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  }

  function handleCopy(text, label) {
    navigator.clipboard?.writeText(text);
    showToast(`${label} berhasil disalin.`, 'success');
  }

  if (loading) return <PageLoader text="Memuat bukti & status transaksi..." />;
  if (error || !tx) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <EmptyState
          title="Transaksi Tidak Ditemukan"
          description={error || 'Kode pesanan tidak valid atau tidak terdaftar di DIPZ.STORE.'}
          action={
            <Link to="/cek-transaksi" className="btn-neon inline-block px-5 py-2.5 rounded-xl text-sm font-bold text-white">
              Cari Transaksi Lain
            </Link>
          }
        />
      </div>
    );
  }

  const statusMeta = STATUS_CONFIG[tx.status] || STATUS_CONFIG.MENUNGGU_PEMBAYARAN;
  const currentStepIndex = STEPS.findIndex((s) => s.key === tx.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/cek-transaksi"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-cyan-300"
        >
          <ArrowLeft className="w-4 h-4" /> Cek Transaksi Lain
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleSyncStatus}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            Periksa Status Pembayaran
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-purple-600/25 hover:bg-purple-600/40 border border-purple-400/40 text-purple-100 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak Bukti Transaksi
          </button>
        </div>
      </div>

      {/* Header Bukti Transaksi */}
      <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-400">
              <Receipt className="w-4 h-4" /> Bukti Transaksi DIPZ.STORE
            </div>
            <div className="flex items-center gap-2.5 mt-1.5 flex-wrap">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                {tx.order_code}
              </h1>
              <button
                type="button"
                onClick={() => handleCopy(tx.order_code, 'Kode transaksi')}
                className="no-print p-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-300"
                title="Salin kode transaksi"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-1">Dibuat pada {formatTanggal(tx.created_at)}</p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold border ${statusMeta.badgeClass}`}>
              {tx.status === 'BERHASIL' ? <CheckCircle2 className="w-4 h-4" /> :
                tx.status === 'GAGAL' ? <XCircle className="w-4 h-4" /> :
                  tx.status === 'SEDANG_DIPROSES' ? <Loader2 className="w-4 h-4 animate-spin" /> :
                    <Clock className="w-4 h-4" />}
              {statusMeta.label}
            </span>
            {tx.is_demo && (
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35">
                MODE DEMO SANDBOX
              </span>
            )}
          </div>
        </div>

        {/* Timeline Status Transaksi */}
        {tx.status !== 'GAGAL' ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STEPS.map((step, idx) => {
              const reached = currentStepIndex >= idx;
              return (
                <div
                  key={step.key}
                  className={`rounded-xl p-3 border text-center transition-all ${
                    reached
                      ? 'bg-purple-600/20 border-cyan-400/50 text-white'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                  }`}
                >
                  <div className={`w-6 h-6 mx-auto rounded-full text-xs font-extrabold flex items-center justify-center mb-1.5 ${
                    reached ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {idx + 1}
                  </div>
                  <p className="text-xs font-bold leading-tight">{step.label}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200 flex items-center gap-3">
            <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>Transaksi ini dibatalkan, kedaluwarsa, atau gagal diproses. Silakan buat pesanan baru atau hubungi Customer Service DIPZ.STORE.</span>
          </div>
        )}

        {/* Konten Pembayaran + Rincian Pesanan */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          {/* Kolom Kiri: Metode & QRIS / VA / Instruksi */}
          <div className="lg:col-span-7 space-y-5">
            {tx.status === 'MENUNGGU_PEMBAYARAN' && (
              <div className="rounded-2xl bg-slate-950/90 border border-purple-500/30 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-white">Pembayaran — {tx.payment_method_name}</h2>
                  <span className="text-xs font-bold text-cyan-300">{formatRupiah(tx.total_amount)}</span>
                </div>

                {/* Jika gateway aktif dan mengembalikan QRIS asli */}
                {tx.payment_qr_url ? (
                  <div className="text-center space-y-3 py-2">
                    <div className="inline-block p-4 rounded-2xl bg-white shadow-xl">
                      <img
                        src={tx.payment_qr_url}
                        alt="Kode QRIS Resmi Payment Gateway"
                        className="w-56 h-56 object-contain mx-auto"
                      />
                    </div>
                    <p className="text-xs text-emerald-300 font-semibold">
                      QRIS resmi diterbitkan oleh {tx.payment_gateway}. Silakan pindai melalui aplikasi e-wallet atau mobile banking Anda.
                    </p>
                  </div>
                ) : tx.payment_va_number ? (
                  <div className="rounded-xl bg-slate-900 border border-cyan-500/35 p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-400">Nomor Virtual Account</p>
                      <p className="font-mono text-xl font-extrabold text-cyan-300 tracking-wider mt-0.5">
                        {tx.payment_va_number}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(tx.payment_va_number, 'Nomor Virtual Account')}
                      className="px-3 py-2 rounded-lg text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/35"
                    >
                      Salin VA
                    </button>
                  </div>
                ) : tx.payment_redirect_url ? (
                  <div className="space-y-3">
                    <a
                      href={tx.payment_redirect_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-neon w-full py-3.5 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2"
                    >
                      Lanjutkan Pembayaran ke Penyedia Gateway <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ) : (
                  /* Mode Demo Transparan: TIDAK menampilkan QRIS palsu */
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-2.5 text-sm text-amber-100">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <ShieldAlert className="w-5 h-5 shrink-0" />
                      <span>Mode Demo — Payment Gateway Belum Terhubung</span>
                    </div>
                    {tx.payment_method === 'QRIS' ? (
                      <div className="flex items-start gap-3 text-xs text-amber-100/90 leading-relaxed">
                        <QrCode className="w-8 h-8 text-amber-300 shrink-0 mt-0.5" />
                        <p>
                          Demi keamanan, <strong>DIPZ.STORE tidak menampilkan gambar QRIS palsu atau kode dekoratif</strong>. Gambar QRIS asli yang dapat dipindai akan otomatis diterbitkan oleh <strong>Midtrans Sandbox</strong> atau <strong>Xendit Sandbox</strong> setelah API Key dimasukkan pada file <code className="px-1 py-0.5 rounded bg-black/30">.env</code>.
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs text-amber-100/90 leading-relaxed">
                        Nomor Virtual Account atau tautan pembayaran e-wallet asli akan diterbitkan otomatis oleh Midtrans/Xendit Sandbox setelah kredensial gateway diisi di file <code className="px-1 py-0.5 rounded bg-black/30">.env</code>.
                      </p>
                    )}
                    <p className="text-xs text-amber-200/80 leading-relaxed pt-1 border-t border-amber-500/20">
                      Status pembayaran <strong>tidak</strong> dianggap berhasil secara sepihak oleh tombol pelanggan; verifikasi dilakukan melalui webhook payment gateway (<code className="px-1 rounded bg-black/30">/api/webhooks/midtrans</code> atau <code className="px-1 rounded bg-black/30">/api/webhooks/xendit</code>) atau pengelolaan resmi oleh admin.
                    </p>
                  </div>
                )}

                {/* Instruksi Pembayaran */}
                <div className="space-y-2 pt-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300">
                    Instruksi Pembayaran
                  </h3>
                  <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
                    {(tx.payment_instructions || []).map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {tx.status !== 'MENUNGGU_PEMBAYARAN' && (
              <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Info className="w-4 h-4 text-cyan-400" /> Informasi Status Pesanan
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {tx.status === 'PEMBAYARAN_BERHASIL' && 'Pembayaran Anda telah terverifikasi. Pesanan sedang dalam antrean pengiriman item ke akun game Anda.'}
                  {tx.status === 'SEDANG_DIPROSES' && 'Tim/sistem otomatis DIPZ.STORE sedang memproses pengiriman item ke akun game tujuan Anda.'}
                  {tx.status === 'BERHASIL' && 'Top up telah berhasil dikirimkan ke akun game Anda. Terima kasih telah berbelanja di DIPZ.STORE!'}
                  {tx.status === 'GAGAL' && 'Pesanan ini berstatus gagal atau dibatalkan.'}
                </p>
                {tx.notes && (
                  <p className="text-xs text-cyan-300 pt-1">Catatan: {tx.notes}</p>
                )}
              </div>
            )}
          </div>

          {/* Kolom Kanan: Rincian Pesanan */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-950/90 border border-slate-800 p-5 space-y-4">
            <h2 className="text-base font-bold text-white border-b border-slate-800 pb-3">
              Rincian Transaksi
            </h2>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Game</dt>
                <dd className="font-semibold text-white text-right">{tx.game_name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Produk</dt>
                <dd className="font-semibold text-cyan-300 text-right">{tx.product_name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">ID Akun Tujuan</dt>
                <dd className="font-mono font-semibold text-white text-right">
                  {tx.target_user_id}
                  {tx.target_zone_id ? ` (${tx.target_zone_id})` : ''}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Metode Bayar</dt>
                <dd className="font-semibold text-white text-right">{tx.payment_method_name}</dd>
              </div>
              {tx.paid_at && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Waktu Bayar</dt>
                  <dd className="text-slate-200 text-right text-xs">{formatTanggal(tx.paid_at)}</dd>
                </div>
              )}
              {tx.privacy_masked && (
                <p className="text-[11px] text-slate-500 bg-slate-900/90 rounded-lg p-2.5 border border-slate-800">
                  Demi melindungi privasi pelanggan, sebagian ID akun dan data kontak disamarkan untuk tampilan publik.
                </p>
              )}
            </dl>

            <div className="pt-3 border-t border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>{formatRupiah(tx.subtotal)}</span>
              </div>
              {tx.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Diskon ({tx.promo_code})</span>
                  <span>- {formatRupiah(tx.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-400">
                <span>Biaya Layanan</span>
                <span>{formatRupiah(tx.admin_fee)}</span>
              </div>
              <div className="pt-2.5 border-t border-slate-800 flex justify-between items-center font-extrabold text-base">
                <span className="text-white">Total Pembayaran</span>
                <span className="text-lg text-cyan-300">{formatRupiah(tx.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

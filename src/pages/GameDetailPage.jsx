import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft, HelpCircle, CheckCircle2, Tag, ShieldCheck,
  Wallet, QrCode, Building2, ShoppingBag, AlertTriangle
} from 'lucide-react';
import { apiFetch, formatRupiah } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageLoader } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function GameDetailPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, storeConfig } = useAuth();
  const { showToast } = useToast();

  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Form pembelian
  const [targetUserId, setTargetUserId] = useState('');
  const [targetZoneId, setTargetZoneId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState('QRIS');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerPhone((prev) => prev || user.phone || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    apiFetch(`/api/store/games/${slug}`)
      .then((res) => {
        if (!mounted) return;
        const g = res.data;
        setGame(g);
        const preselect = Number(searchParams.get('produk'));
        if (preselect && g.products?.some((p) => p.id === preselect)) {
          setSelectedProductId(preselect);
        } else if (g.products?.length > 0) {
          setSelectedProductId(g.products[0].id);
        }
        if (g.needs_zone && g.zone_type === 'select' && g.zone_options?.length > 0) {
          setTargetZoneId(g.zone_options[0]);
        }
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Game tidak ditemukan.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [slug, searchParams]);

  const selectedProduct = useMemo(
    () => game?.products?.find((p) => p.id === selectedProductId) || null,
    [game, selectedProductId]
  );

  // Reset promo jika produk berubah agar diskon dihitung ulang akurat
  useEffect(() => {
    setAppliedPromo(null);
  }, [selectedProductId]);

  const paymentMethods = storeConfig?.paymentMethods || [];

  const groupedProducts = useMemo(() => {
    if (!game?.products) return {};
    return game.products.reduce((acc, p) => {
      const grp = p.category_group || 'Top Up Instan';
      if (!acc[grp]) acc[grp] = [];
      acc[grp].push(p);
      return acc;
    }, {});
  }, [game]);

  const groupedPayments = useMemo(() => {
    return paymentMethods.reduce((acc, m) => {
      if (!acc[m.group]) acc[m.group] = [];
      acc[m.group].push(m);
      return acc;
    }, {});
  }, [paymentMethods]);

  const subtotal = selectedProduct ? selectedProduct.price : 0;
  const discount = appliedPromo ? appliedPromo.discount_amount : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const selectedMethodObj = paymentMethods.find((m) => m.code === selectedPayment);
  const adminFee = selectedMethodObj
    ? selectedMethodObj.fee_type === 'fixed'
      ? selectedMethodObj.fee_value
      : Math.ceil((afterDiscount * selectedMethodObj.fee_value) / 100)
    : 0;
  const totalAmount = afterDiscount + adminFee;

  async function handleApplyPromo() {
    if (!promoInput.trim()) {
      showToast('Masukkan kode promo terlebih dahulu.', 'error');
      return;
    }
    if (!selectedProduct) {
      showToast('Pilih nominal top up terlebih dahulu.', 'error');
      return;
    }
    setPromoLoading(true);
    try {
      const res = await apiFetch('/api/store/promos/validate', {
        method: 'POST',
        body: JSON.stringify({ code: promoInput.trim(), subtotal })
      });
      setAppliedPromo(res.data);
      showToast(res.message, 'success');
    } catch (err) {
      setAppliedPromo(null);
      showToast(err.message, 'error');
    } finally {
      setPromoLoading(false);
    }
  }

  async function handleCheckout(e) {
    e.preventDefault();
    if (!selectedProduct) {
      showToast('Silakan pilih nominal top up terlebih dahulu.', 'error');
      return;
    }
    if (!targetUserId.trim()) {
      showToast(`Kolom ${game.user_id_label} wajib diisi.`, 'error');
      return;
    }
    if (game.needs_zone && !targetZoneId.trim()) {
      showToast(`Kolom ${game.zone_label || 'Zone ID'} wajib diisi.`, 'error');
      return;
    }
    if (!customerPhone.trim()) {
      showToast('Nomor WhatsApp wajib diisi untuk notifikasi pesanan.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch('/api/transactions', {
        method: 'POST',
        body: JSON.stringify({
          game_id: game.id,
          product_id: selectedProduct.id,
          target_user_id: targetUserId.trim(),
          target_zone_id: game.needs_zone ? targetZoneId.trim() : '',
          payment_method: selectedPayment,
          promo_code: appliedPromo ? appliedPromo.code : '',
          customer_phone: customerPhone.trim(),
          customer_email: customerEmail.trim(),
          customer_name: user?.name || 'Pelanggan DIPZ.STORE'
        })
      });
      showToast('Pesanan berhasil dibuat! Silakan selesaikan pembayaran.', 'success');
      navigate(`/transaksi/${res.data.order_code}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <PageLoader text="Memuat halaman pembelian game..." />;
  if (error || !game) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <EmptyState
          title="Game Tidak Ditemukan"
          description={error || 'Game yang Anda cari tidak tersedia saat ini.'}
          action={
            <Link to="/semua-game" className="btn-neon inline-block px-5 py-2.5 rounded-xl text-sm font-bold text-white">
              Kembali ke Semua Game
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/semua-game"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-cyan-300 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" /> Kembali ke Daftar Game
      </Link>

      {/* Banner Informasi Gateway jika Mode Demo */}
      {!storeConfig?.gateway?.configured && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 text-sm text-amber-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <p className="font-bold">Mode Demo Aktif (Payment Gateway Sandbox Belum Dihubungkan)</p>
            <p className="text-xs text-amber-200/85 mt-0.5 leading-relaxed">
              Anda tetap dapat mencoba seluruh alur pemesanan di DIPZ.STORE. Untuk menerbitkan QRIS asli yang dapat dipindai dan verifikasi webhook otomatis, masukkan kunci API Midtrans Sandbox atau Xendit Sandbox pada file <code className="px-1 py-0.5 rounded bg-black/30">.env</code>.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Info Game */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={game.image_url}
                alt={`Logo ${game.name}`}
                className="w-20 h-20 rounded-2xl object-cover border border-purple-400/35 shadow-lg shrink-0"
              />
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-600/25 text-purple-200 border border-purple-400/30">
                  {game.category}
                </span>
                <h1 className="font-display text-xl font-extrabold text-white mt-1 leading-tight">
                  {game.name}
                </h1>
                <p className="text-xs text-cyan-300 font-semibold mt-0.5">{game.publisher}</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{game.description}</p>

            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                <HelpCircle className="w-4 h-4" /> Cara Menemukan ID Akun
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{game.instruction}</p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Harga produk diatur langsung oleh admin DIPZ.STORE dalam mata uang Rupiah.</span>
            </div>
          </div>
        </aside>

        {/* Kolom Kanan: Form Pembelian 4 Langkah */}
        <form onSubmit={handleCheckout} className="lg:col-span-8 space-y-6">
          {/* Langkah 1: Data Akun Game */}
          <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-sm font-extrabold text-white">
                1
              </span>
              <h2 className="text-lg font-bold text-white">Masukkan Data Akun {game.name}</h2>
            </div>

            <div className={`grid grid-cols-1 ${game.needs_zone ? 'sm:grid-cols-2' : ''} gap-4`}>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {game.user_id_label} <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={targetUserId}
                  onChange={(e) => setTargetUserId(e.target.value)}
                  placeholder={game.user_id_placeholder}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                />
              </div>

              {game.needs_zone === 1 && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    {game.zone_label || 'Zone ID'} <span className="text-rose-400">*</span>
                  </label>
                  {game.zone_type === 'select' && game.zone_options?.length > 0 ? (
                    <select
                      required
                      value={targetZoneId}
                      onChange={(e) => setTargetZoneId(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white"
                    >
                      {game.zone_options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={targetZoneId}
                      onChange={(e) => setTargetZoneId(e.target.value)}
                      placeholder={game.zone_placeholder || 'Masukkan Zone ID'}
                      className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                    />
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Langkah 2: Pilihan Nominal Top Up */}
          <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-sm font-extrabold text-white">
                2
              </span>
              <h2 className="text-lg font-bold text-white">Pilih Nominal {game.currency_name}</h2>
            </div>

            {game.products?.length === 0 ? (
              <EmptyState
                title="Belum Ada Produk Nominal"
                description="Admin belum menambahkan daftar nominal untuk game ini."
              />
            ) : (
              Object.entries(groupedProducts).map(([groupName, items]) => (
                <div key={groupName} className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300">{groupName}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {items.map((item) => {
                      const active = selectedProductId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedProductId(item.id)}
                          className={`relative text-left p-3.5 rounded-xl border transition-all ${
                            active
                              ? 'bg-purple-600/20 border-cyan-400 shadow-[0_0_20px_rgba(0,212,255,0.2)]'
                              : 'bg-slate-950/80 border-slate-800 hover:border-purple-500/50'
                          }`}
                        >
                          {active && (
                            <CheckCircle2 className="w-4 h-4 text-cyan-400 absolute top-2.5 right-2.5" />
                          )}
                          <p className="text-sm font-bold text-white pr-5 leading-snug">{item.name}</p>
                          <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-sm font-extrabold text-cyan-300">
                              {formatRupiah(item.price)}
                            </span>
                            {item.original_price && item.original_price > item.price && (
                              <span className="text-[11px] text-slate-500 line-through">
                                {formatRupiah(item.original_price)}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </section>

          {/* Langkah 3: Metode Pembayaran */}
          <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-sm font-extrabold text-white">
                3
              </span>
              <h2 className="text-lg font-bold text-white">Pilih Metode Pembayaran</h2>
            </div>

            {Object.entries(groupedPayments).map(([group, methods]) => {
              const GroupIcon = group === 'QRIS' ? QrCode : group === 'Dompet Digital' ? Wallet : Building2;
              return (
                <div key={group} className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-300">
                    <GroupIcon className="w-4 h-4 text-cyan-400" />
                    {group}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {methods.map((m) => {
                      const active = selectedPayment === m.code;
                      const fee = m.fee_type === 'fixed'
                        ? m.fee_value
                        : Math.ceil((afterDiscount * m.fee_value) / 100);
                      const disabled = selectedProduct && afterDiscount < m.min_amount;
                      return (
                        <button
                          key={m.code}
                          type="button"
                          disabled={disabled}
                          onClick={() => setSelectedPayment(m.code)}
                          className={`text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                            disabled
                              ? 'opacity-45 cursor-not-allowed bg-slate-950/40 border-slate-800/60'
                              : active
                                ? 'bg-purple-600/20 border-cyan-400 shadow-[0_0_18px_rgba(0,212,255,0.18)]'
                                : 'bg-slate-950/80 border-slate-800 hover:border-purple-500/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{m.name}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {disabled
                                ? `Minimal transaksi ${formatRupiah(m.min_amount)}`
                                : `Biaya layanan: ${formatRupiah(fee)}`}
                            </p>
                          </div>
                          <span className="text-xs font-extrabold text-cyan-300 shrink-0">
                            {selectedProduct ? formatRupiah(afterDiscount + fee) : '-'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Langkah 4: Kode Promo, Kontak & Konfirmasi */}
          <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-sm font-extrabold text-white">
                4
              </span>
              <h2 className="text-lg font-bold text-white">Kontak & Ringkasan Pembelian</h2>
            </div>

            {/* Kode Promo */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">Kode Promo (Opsional)</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="Contoh: DIPZHEMAT10"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  disabled={promoLoading}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold bg-purple-600/30 hover:bg-purple-600/45 text-purple-100 border border-purple-400/40 transition-colors"
                >
                  {promoLoading ? 'Memeriksa...' : 'Gunakan'}
                </button>
              </div>
              {appliedPromo && (
                <p className="text-xs text-emerald-300 font-semibold">
                  Promo {appliedPromo.code} aktif — hemat {formatRupiah(appliedPromo.discount_amount)}!
                </p>
              )}
            </div>

            {/* Kontak Pelanggan */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Nomor WhatsApp <span className="text-rose-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Email (Opsional untuk bukti transaksi)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Ringkasan Harga */}
            <div className="rounded-xl bg-slate-950/90 border border-purple-500/25 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Produk Dipilih</span>
                <span className="font-semibold text-white">{selectedProduct ? selectedProduct.name : '-'}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Harga Produk</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Diskon Promo ({appliedPromo?.code})</span>
                  <span>- {formatRupiah(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-300">
                <span>Biaya Layanan ({selectedMethodObj?.code || selectedPayment})</span>
                <span>{formatRupiah(adminFee)}</span>
              </div>
              <div className="pt-2.5 border-t border-slate-800 flex justify-between items-center text-base font-extrabold">
                <span className="text-white">Total Pembayaran</span>
                <span className="text-xl text-cyan-300">{formatRupiah(totalAmount)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedProduct}
              className="btn-neon w-full py-4 rounded-xl text-base font-extrabold text-white flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-5 h-5" />
              {submitting ? 'Memproses Pesanan...' : 'Beli Sekarang'}
            </button>
          </section>
        </form>
      </div>
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  BarChart3, Gamepad2, Package, ReceiptText, Users, Tag, Image as ImageIcon,
  Plus, Trash2, Edit3, Download, Upload, ShieldCheck, Check, X, ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, formatRupiah, formatTanggal, STATUS_CONFIG } from '../utils/api';
import { PageLoader } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

const TABS = [
  { id: 'ringkasan', label: 'Ringkasan & Laporan', icon: BarChart3 },
  { id: 'pesanan', label: 'Pesanan & Pembayaran', icon: ReceiptText },
  { id: 'game', label: 'Kelola Game', icon: Gamepad2 },
  { id: 'produk', label: 'Produk & Harga', icon: Package },
  { id: 'pelanggan', label: 'Pelanggan', icon: Users },
  { id: 'promo', label: 'Promo & Diskon', icon: Tag },
  { id: 'banner', label: 'Banner Utama', icon: ImageIcon }
];

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('ringkasan');

  const [dashboard, setDashboard] = useState(null);
  const [games, setGames] = useState([]);
  const [products, setProducts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [promos, setPromos] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [txStatusFilter, setTxStatusFilter] = useState('SEMUA');
  const [txSearch, setTxSearch] = useState('');
  const [selectedGameFilter, setSelectedGameFilter] = useState('');

  // Form states: Game
  const [editingGameId, setEditingGameId] = useState(null);
  const [gameForm, setGameForm] = useState({
    name: '', publisher: '', category: 'MOBA', currency_name: 'Diamond',
    image_url: '', description: '', user_id_label: 'User ID',
    needs_zone: false, zone_label: 'Zone ID', is_popular: false, is_new: true, is_active: true
  });

  // Form states: Product
  const [editingProdId, setEditingProdId] = useState(null);
  const [prodForm, setProdForm] = useState({
    game_id: '', name: '', category_group: 'Top Up Instan', nominal_amount: '',
    price: '', original_price: '', is_bestseller: false, is_new: false, is_active: true
  });

  // Form states: Promo
  const [promoForm, setPromoForm] = useState({
    code: '', title: '', description: '', discount_type: 'percent',
    discount_value: 10, max_discount: 15000, min_purchase: 20000, usage_limit: 100
  });

  // Form states: Banner
  const [bannerForm, setBannerForm] = useState({
    title: '', subtitle: '', badge: 'PROMO', cta_text: 'Top Up Sekarang',
    cta_link: '/semua-game', image_url: '/images/banners/banner-promo-1.svg', sort_order: 1
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, gRes, pRes, tRes, cRes, prRes, bRes] = await Promise.all([
        apiFetch('/api/admin/dashboard'),
        apiFetch('/api/admin/games'),
        apiFetch('/api/admin/products'),
        apiFetch('/api/admin/transactions'),
        apiFetch('/api/admin/customers'),
        apiFetch('/api/admin/promos'),
        apiFetch('/api/admin/banners')
      ]);
      setDashboard(dRes);
      setGames(gRes.data || []);
      setProducts(pRes.data || []);
      setTransactions(tRes.data || []);
      setCustomers(cRes.data || []);
      setPromos(prRes.data || []);
      setBanners(bRes.data || []);
      if (!prodForm.game_id && gRes.data?.[0]) {
        setProdForm((prev) => ({ ...prev, game_id: String(gRes.data[0].id) }));
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user, loadAll]);

  if (authLoading) return <PageLoader text="Memeriksa otorisasi admin..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <EmptyState
          title="Akses Ditolak"
          description="Halaman Dashboard Admin hanya dapat diakses oleh akun Administrator DIPZ.STORE."
          action={<Link to="/" className="btn-neon inline-block px-5 py-2.5 rounded-xl text-sm font-bold text-white">Kembali ke Beranda</Link>}
        />
      </div>
    );
  }

  async function handleImageUpload(file, onSuccess) {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiFetch('/api/admin/upload', { method: 'POST', body: fd });
      onSuccess(res.url);
      showToast('Gambar berhasil diunggah.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Handlers Game
  async function handleSaveGame(e) {
    e.preventDefault();
    try {
      if (editingGameId) {
        const res = await apiFetch(`/api/admin/games/${editingGameId}`, {
          method: 'PUT',
          body: JSON.stringify(gameForm)
        });
        showToast(res.message, 'success');
      } else {
        const res = await apiFetch('/api/admin/games', {
          method: 'POST',
          body: JSON.stringify(gameForm)
        });
        showToast(res.message, 'success');
      }
      setEditingGameId(null);
      setGameForm({
        name: '', publisher: '', category: 'MOBA', currency_name: 'Diamond',
        image_url: '', description: '', user_id_label: 'User ID',
        needs_zone: false, zone_label: 'Zone ID', is_popular: false, is_new: true, is_active: true
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function startEditGame(g) {
    setEditingGameId(g.id);
    setGameForm({
      name: g.name,
      publisher: g.publisher,
      category: g.category,
      currency_name: g.currency_name,
      image_url: g.image_url,
      description: g.description,
      user_id_label: g.user_id_label,
      needs_zone: Boolean(g.needs_zone),
      zone_label: g.zone_label || 'Zone ID',
      is_popular: Boolean(g.is_popular),
      is_new: Boolean(g.is_new),
      is_active: Boolean(g.is_active)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeleteGame(id) {
    if (!window.confirm('Yakin ingin menghapus/menonaktifkan game ini?')) return;
    try {
      const res = await apiFetch(`/api/admin/games/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Handlers Product
  async function handleSaveProduct(e) {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        game_id: Number(prodForm.game_id),
        price: Number(prodForm.price),
        original_price: prodForm.original_price ? Number(prodForm.original_price) : null
      };
      if (editingProdId) {
        const res = await apiFetch(`/api/admin/products/${editingProdId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        showToast(res.message, 'success');
      } else {
        const res = await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        showToast(res.message, 'success');
      }
      setEditingProdId(null);
      setProdForm((prev) => ({
        ...prev, name: '', nominal_amount: '', price: '', original_price: '', is_bestseller: false, is_new: false, is_active: true
      }));
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function startEditProduct(p) {
    setEditingProdId(p.id);
    setProdForm({
      game_id: String(p.game_id),
      name: p.name,
      category_group: p.category_group,
      nominal_amount: p.nominal_amount,
      price: String(p.price),
      original_price: p.original_price ? String(p.original_price) : '',
      is_bestseller: Boolean(p.is_bestseller),
      is_new: Boolean(p.is_new),
      is_active: Boolean(p.is_active)
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDeleteProduct(id) {
    if (!window.confirm('Yakin ingin menghapus produk ini?')) return;
    try {
      const res = await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Handlers Transaction Status
  async function handleUpdateTxStatus(orderCode, status) {
    try {
      const res = await apiFetch(`/api/admin/transactions/${encodeURIComponent(orderCode)}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Handlers Promo
  async function handleCreatePromo(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/promos', {
        method: 'POST',
        body: JSON.stringify(promoForm)
      });
      showToast(res.message, 'success');
      setPromoForm({
        code: '', title: '', description: '', discount_type: 'percent',
        discount_value: 10, max_discount: 15000, min_purchase: 20000, usage_limit: 100
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleTogglePromo(promo) {
    try {
      await apiFetch(`/api/admin/promos/${promo.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !promo.is_active })
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeletePromo(id) {
    if (!window.confirm('Hapus kode promo ini?')) return;
    try {
      const res = await apiFetch(`/api/admin/promos/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // Handlers Banner
  async function handleCreateBanner(e) {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/banners', {
        method: 'POST',
        body: JSON.stringify(bannerForm)
      });
      showToast(res.message, 'success');
      setBannerForm({
        title: '', subtitle: '', badge: 'PROMO', cta_text: 'Top Up Sekarang',
        cta_link: '/semua-game', image_url: '/images/banners/banner-promo-1.svg', sort_order: 1
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleToggleBanner(b) {
    try {
      await apiFetch(`/api/admin/banners/${b.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !b.is_active })
      });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleDeleteBanner(id) {
    if (!window.confirm('Hapus banner ini?')) return;
    try {
      const res = await apiFetch(`/api/admin/banners/${id}`, { method: 'DELETE' });
      showToast(res.message, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const filteredTx = transactions.filter((t) => {
    const statusOk = txStatusFilter === 'SEMUA' || t.status === txStatusFilter;
    const q = txSearch.trim().toLowerCase();
    const qOk = !q || t.order_code.toLowerCase().includes(q) || t.game_name.toLowerCase().includes(q) || t.target_user_id.toLowerCase().includes(q);
    return statusOk && qOk;
  });

  const filteredProducts = selectedGameFilter
    ? products.filter((p) => String(p.game_id) === selectedGameFilter)
    : products;

  if (loading && !dashboard) return <PageLoader text="Memuat Dashboard Admin DIPZ.STORE..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Admin */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-400">
            <ShieldCheck className="w-4 h-4" /> Panel Administrator
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Dashboard Admin DIPZ.STORE
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Status Payment Gateway: <strong className="text-purple-200">{dashboard?.gateway?.label}</strong>
          </p>
        </div>

        <a
          href="/api/admin/reports/export"
          className="btn-neon inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white self-start sm:self-center"
        >
          <Download className="w-4 h-4" /> Unduh Laporan CSV
        </a>
      </div>

      {/* Tab Menu Admin */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                tab === t.id
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow'
                  : 'bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-purple-500/40'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: RINGKASAN & LAPORAN */}
      {tab === 'ringkasan' && dashboard && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Pendapatan', value: formatRupiah(dashboard.stats.total_revenue), accent: 'text-cyan-300' },
              { label: 'Total Pesanan', value: dashboard.stats.totalTransactions, accent: 'text-white' },
              { label: 'Pesanan Berhasil', value: dashboard.stats.completed_count, accent: 'text-emerald-300' },
              { label: 'Total Pelanggan', value: dashboard.stats.totalCustomers, accent: 'text-purple-300' }
            ].map((card) => (
              <div key={card.label} className="glass-panel rounded-2xl p-5">
                <p className="text-xs font-semibold text-slate-400">{card.label}</p>
                <p className={`font-display text-xl sm:text-2xl font-extrabold mt-2 ${card.accent}`}>
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-panel rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white">Laporan Penjualan per Game</h2>
              {dashboard.salesByGame?.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">Belum ada data transaksi penjualan. Transaksi nyata akan tercatat otomatis di sini.</p>
              ) : (
                <div className="space-y-2.5">
                  {dashboard.salesByGame.map((row) => (
                    <div key={row.game_name} className="flex items-center justify-between text-sm bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-3">
                      <div>
                        <p className="font-bold text-white">{row.game_name}</p>
                        <p className="text-xs text-slate-400">{row.total_orders} pesanan</p>
                      </div>
                      <span className="font-bold text-cyan-300">{formatRupiah(row.revenue)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white">Log Verifikasi Webhook Payment Gateway</h2>
              {dashboard.recentWebhooks?.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  Belum ada notifikasi webhook masuk dari Midtrans atau Xendit. Endpoint webhook aktif di <code className="text-cyan-300">/api/webhooks/midtrans</code> dan <code className="text-cyan-300">/api/webhooks/xendit</code>.
                </p>
              ) : (
                <div className="space-y-2">
                  {dashboard.recentWebhooks.map((w) => (
                    <div key={w.id} className="flex items-center justify-between text-xs bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5">
                      <div>
                        <span className="font-bold uppercase text-purple-300">{w.gateway}</span> • <span className="font-mono text-white">{w.order_code || '-'}</span>
                        <p className="text-slate-400">{w.event_type} — {formatTanggal(w.created_at)}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded font-bold ${w.signature_valid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                        {w.signature_valid ? 'Valid' : 'Tidak Valid'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: KELOLA PESANAN & PEMBAYARAN */}
      {tab === 'pesanan' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <input
              type="text"
              value={txSearch}
              onChange={(e) => setTxSearch(e.target.value)}
              placeholder="Cari kode pesanan, game, atau User ID..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <select
              value={txStatusFilter}
              onChange={(e) => setTxStatusFilter(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value="SEMUA">Semua Status</option>
              <option value="MENUNGGU_PEMBAYARAN">Menunggu Pembayaran</option>
              <option value="PEMBAYARAN_BERHASIL">Pembayaran Berhasil</option>
              <option value="SEDANG_DIPROSES">Sedang Diproses</option>
              <option value="BERHASIL">Berhasil</option>
              <option value="GAGAL">Gagal</option>
            </select>
          </div>

          {filteredTx.length === 0 ? (
            <EmptyState
              title="Belum Ada Pesanan"
              description="Belum ada transaksi pelanggan yang tercatat di database."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-3 pr-3">Kode Pesanan</th>
                    <th className="py-3 pr-3">Game & Produk</th>
                    <th className="py-3 pr-3">Target ID</th>
                    <th className="py-3 pr-3">Total & Metode</th>
                    <th className="py-3 pr-3">Ubah Status</th>
                    <th className="py-3 text-right">Bukti</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredTx.map((tx) => (
                    <tr key={tx.order_code} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3">
                        <p className="font-mono font-bold text-cyan-300">{tx.order_code}</p>
                        <p className="text-[11px] text-slate-400">{formatTanggal(tx.created_at)}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-white">{tx.game_name}</p>
                        <p className="text-xs text-slate-400">{tx.product_name}</p>
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-slate-200">
                        {tx.target_user_id}{tx.target_zone_id ? ` (${tx.target_zone_id})` : ''}
                        <p className="text-[11px] text-slate-500">{tx.customer_phone}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-bold text-white">{formatRupiah(tx.total_amount)}</p>
                        <p className="text-[11px] text-purple-300">{tx.payment_method} {tx.is_demo ? '(Demo)' : ''}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={tx.status}
                          onChange={(e) => handleUpdateTxStatus(tx.order_code, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        >
                          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <Link to={`/transaksi/${tx.order_code}`} className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:underline">
                          Lihat <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KELOLA GAME */}
      {tab === 'game' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveGame} className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                {editingGameId ? 'Edit Data Game' : 'Tambah Game Baru'}
              </h2>
              {editingGameId && (
                <button
                  type="button"
                  onClick={() => setEditingGameId(null)}
                  className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1"
                >
                  <X className="w-4 h-4" /> Batal Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <input
                type="text" required placeholder="Nama Game"
                value={gameForm.name} onChange={(e) => setGameForm({ ...gameForm, name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="text" required placeholder="Publisher / Penerbit"
                value={gameForm.publisher} onChange={(e) => setGameForm({ ...gameForm, publisher: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <select
                value={gameForm.category} onChange={(e) => setGameForm({ ...gameForm, category: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                {['MOBA', 'Battle Royale', 'RPG', 'FPS', 'Olahraga', 'Strategi', 'Sandbox', 'Voucher'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="text" required placeholder="Nama Mata Uang (mis: Diamond)"
                value={gameForm.currency_name} onChange={(e) => setGameForm({ ...gameForm, currency_name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex gap-2">
                <input
                  type="text" required placeholder="URL Gambar Game atau unggah file"
                  value={gameForm.image_url} onChange={(e) => setGameForm({ ...gameForm, image_url: e.target.value })}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
                <label className="cursor-pointer px-3.5 py-2.5 rounded-xl bg-purple-600/25 border border-purple-400/40 text-xs font-bold text-purple-100 inline-flex items-center gap-1.5 hover:bg-purple-600/40">
                  <Upload className="w-4 h-4" /> Unggah
                  <input
                    type="file" accept="image/*" className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setGameForm((prev) => ({ ...prev, image_url: url })))}
                  />
                </label>
              </div>
              <input
                type="text" placeholder="Deskripsi singkat game"
                value={gameForm.description} onChange={(e) => setGameForm({ ...gameForm, description: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={gameForm.needs_zone} onChange={(e) => setGameForm({ ...gameForm, needs_zone: e.target.checked })} />
                Memerlukan Zone ID / Server
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={gameForm.is_popular} onChange={(e) => setGameForm({ ...gameForm, is_popular: e.target.checked })} />
                Tandai Game Populer
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={gameForm.is_active} onChange={(e) => setGameForm({ ...gameForm, is_active: e.target.checked })} />
                Aktif di Katalog
              </label>
            </div>

            <button type="submit" className="btn-neon px-5 py-2.5 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2">
              {editingGameId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingGameId ? 'Simpan Perubahan Game' : 'Tambah Game'}
            </button>
          </form>

          <div className="glass-panel rounded-3xl p-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="py-3 pr-3">Game</th>
                  <th className="py-3 pr-3">Kategori</th>
                  <th className="py-3 pr-3">Produk</th>
                  <th className="py-3 pr-3">Status</th>
                  <th className="py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {games.map((g) => (
                  <tr key={g.id}>
                    <td className="py-3 pr-3 flex items-center gap-3">
                      <img src={g.image_url} alt={g.name} className="w-11 h-11 rounded-xl object-cover border border-slate-700" />
                      <div>
                        <p className="font-bold text-white">{g.name}</p>
                        <p className="text-xs text-slate-400">{g.publisher}</p>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-cyan-300 font-semibold">{g.category}</td>
                    <td className="py-3 pr-3 text-xs text-slate-300">{g.product_count} nominal</td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${g.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                        {g.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <button type="button" onClick={() => startEditGame(g)} className="p-2 rounded-lg bg-slate-900 hover:bg-purple-600/30 text-cyan-300" title="Edit">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDeleteGame(g.id)} className="p-2 rounded-lg bg-slate-900 hover:bg-rose-600/30 text-rose-300" title="Hapus">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: KELOLA PRODUK & HARGA */}
      {tab === 'produk' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveProduct} className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                {editingProdId ? 'Edit Produk & Harga' : 'Tambah Nominal Produk Baru'}
              </h2>
              {editingProdId && (
                <button type="button" onClick={() => setEditingProdId(null)} className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1">
                  <X className="w-4 h-4" /> Batal
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <select
                required value={prodForm.game_id} onChange={(e) => setProdForm({ ...prodForm, game_id: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <input
                type="text" required placeholder="Nama Produk (mis: 86 Diamond)"
                value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="number" required min={500} placeholder="Harga Jual (Rp)"
                value={prodForm.price} onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="number" placeholder="Harga Coret (Opsional, Rp)"
                value={prodForm.original_price} onChange={(e) => setProdForm({ ...prodForm, original_price: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-slate-300">
              <select
                value={prodForm.category_group} onChange={(e) => setProdForm({ ...prodForm, category_group: e.target.value })}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="Top Up Instan">Top Up Instan</option>
                <option value="Membership & Pass">Membership & Pass</option>
                <option value="Voucher">Voucher</option>
              </select>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prodForm.is_bestseller} onChange={(e) => setProdForm({ ...prodForm, is_bestseller: e.target.checked })} />
                Produk Terlaris
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prodForm.is_new} onChange={(e) => setProdForm({ ...prodForm, is_new: e.target.checked })} />
                Produk Terbaru
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={prodForm.is_active} onChange={(e) => setProdForm({ ...prodForm, is_active: e.target.checked })} />
                Aktif
              </label>
            </div>

            <button type="submit" className="btn-neon px-5 py-2.5 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2">
              {editingProdId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingProdId ? 'Simpan Harga & Produk' : 'Tambah Produk'}
            </button>
          </form>

          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">Daftar Produk ({filteredProducts.length})</h3>
              <select
                value={selectedGameFilter}
                onChange={(e) => setSelectedGameFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="">Semua Game</option>
                {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-2.5 pr-3">Game</th>
                    <th className="py-2.5 pr-3">Produk</th>
                    <th className="py-2.5 pr-3">Harga (Rp)</th>
                    <th className="py-2.5 pr-3">Label</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3 text-slate-300">{p.game_name}</td>
                      <td className="py-2.5 pr-3 font-bold text-white">{p.name}</td>
                      <td className="py-2.5 pr-3 font-bold text-cyan-300">
                        {formatRupiah(p.price)}
                        {p.original_price && <span className="ml-2 text-xs text-slate-500 line-through">{formatRupiah(p.original_price)}</span>}
                      </td>
                      <td className="py-2.5 pr-3 space-x-1">
                        {p.is_bestseller === 1 && <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 text-[10px] font-bold">Terlaris</span>}
                        {p.is_new === 1 && <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold">Terbaru</span>}
                      </td>
                      <td className="py-2.5 text-right space-x-1.5">
                        <button type="button" onClick={() => startEditProduct(p)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-purple-600/30 text-cyan-300">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleDeleteProduct(p.id)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-600/30 text-rose-300">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: DATA PELANGGAN */}
      {tab === 'pelanggan' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="text-base font-bold text-white mb-4">Daftar Pelanggan Terdaftar ({customers.length})</h2>
          {customers.length === 0 ? (
            <EmptyState title="Belum Ada Pelanggan Terdaftar" description="Akun pelanggan yang mendaftar akan muncul di sini." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-3 pr-3">Nama</th>
                    <th className="py-3 pr-3">Email & WhatsApp</th>
                    <th className="py-3 pr-3">Total Pesanan</th>
                    <th className="py-3 pr-3">Total Belanja</th>
                    <th className="py-3">Bergabung</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-3 font-bold text-white">{c.name}</td>
                      <td className="py-3 pr-3 text-xs text-slate-300">
                        {c.email}<br /><span className="text-slate-400">{c.phone}</span>
                      </td>
                      <td className="py-3 pr-3 text-slate-200">{c.total_orders}</td>
                      <td className="py-3 pr-3 font-bold text-cyan-300">{formatRupiah(c.total_spent)}</td>
                      <td className="py-3 text-xs text-slate-400">{formatTanggal(c.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: PROMO & DISKON */}
      {tab === 'promo' && (
        <div className="space-y-6">
          <form onSubmit={handleCreatePromo} className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Buat Kode Promo Baru</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <input
                type="text" required placeholder="Kode Promo (mis: HEMAT15)"
                value={promoForm.code} onChange={(e) => setPromoForm({ ...promoForm, code: e.target.value.toUpperCase() })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white uppercase"
              />
              <input
                type="text" required placeholder="Judul Promo"
                value={promoForm.title} onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <select
                value={promoForm.discount_type} onChange={(e) => setPromoForm({ ...promoForm, discount_type: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="percent">Persentase (%)</option>
                <option value="fixed">Potongan Tetap (Rp)</option>
              </select>
              <input
                type="number" required min={1} placeholder="Nilai Diskon"
                value={promoForm.discount_value} onChange={(e) => setPromoForm({ ...promoForm, discount_value: Number(e.target.value) })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <input
                type="number" placeholder="Minimal Belanja (Rp)"
                value={promoForm.min_purchase} onChange={(e) => setPromoForm({ ...promoForm, min_purchase: Number(e.target.value) })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="number" placeholder="Maksimal Diskon (Rp)"
                value={promoForm.max_discount} onChange={(e) => setPromoForm({ ...promoForm, max_discount: Number(e.target.value) })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="text" placeholder="Deskripsi singkat promo"
                value={promoForm.description} onChange={(e) => setPromoForm({ ...promoForm, description: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
            </div>
            <button type="submit" className="btn-neon px-5 py-2.5 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2">
              <Plus className="w-4 h-4" /> Tambah Promo
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {promos.map((p) => (
              <div key={p.id} className="glass-panel rounded-2xl p-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <code className="px-2.5 py-1 rounded bg-slate-950 border border-purple-500/40 text-sm font-bold text-cyan-300">{p.code}</code>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
                      {p.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p className="font-bold text-white text-sm">{p.title}</p>
                  <p className="text-xs text-slate-400">{p.description}</p>
                  <p className="text-[11px] text-slate-500">Digunakan {p.used_count} / {p.usage_limit} kali</p>
                </div>
                <div className="flex flex-col gap-2">
                  <button type="button" onClick={() => handleTogglePromo(p)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 border border-slate-700 text-slate-200 hover:border-cyan-400">
                    {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button type="button" onClick={() => handleDeletePromo(p.id)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                    Hapus
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: KELOLA BANNER */}
      {tab === 'banner' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateBanner} className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Tambah Banner Halaman Utama</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <input
                type="text" required placeholder="Judul Banner"
                value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="text" placeholder="Label Badge (mis: PROMO SPESIAL)"
                value={bannerForm.badge} onChange={(e) => setBannerForm({ ...bannerForm, badge: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <input
                type="text" placeholder="Subjudul / Keterangan Promo"
                value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text" required placeholder="URL Gambar Banner"
                  value={bannerForm.image_url} onChange={(e) => setBannerForm({ ...bannerForm, image_url: e.target.value })}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                />
                <label className="cursor-pointer px-3.5 py-2.5 rounded-xl bg-purple-600/25 border border-purple-400/40 text-xs font-bold text-purple-100 inline-flex items-center gap-1.5">
                  <Upload className="w-4 h-4" /> Unggah
                  <input
                    type="file" accept="image/*" className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setBannerForm((prev) => ({ ...prev, image_url: url })))}
                  />
                </label>
              </div>
            </div>
            <button type="submit" className="btn-neon px-5 py-2.5 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2">
              <Plus className="w-4 h-4" /> Tambah Banner
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((b) => (
              <div key={b.id} className="glass-panel rounded-2xl overflow-hidden">
                <img src={b.image_url} alt={b.title} className="w-full h-36 object-cover" />
                <div className="p-4 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-cyan-300">{b.badge}</span>
                    <h3 className="font-bold text-white text-sm">{b.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">{b.subtitle}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button type="button" onClick={() => handleToggleBanner(b)} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-900 border border-slate-700 text-slate-200">
                      {b.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button type="button" onClick={() => handleDeleteBanner(b.id)} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-300">
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

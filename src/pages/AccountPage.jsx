import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { User, Receipt, Lock, Save, ShieldCheck, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch, formatRupiah, formatTanggal, STATUS_CONFIG } from '../utils/api';
import { PageLoader } from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';

export default function AccountPage() {
  const { user, setUser, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('riwayat');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfileForm({ name: user.name || '', phone: user.phone || '' });
    apiFetch('/api/transactions/my')
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]))
      .finally(() => setOrdersLoading(false));
  }, [user]);

  if (authLoading) return <PageLoader text="Memuat akun Anda..." />;
  if (!user) return <Navigate to="/login" replace />;

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileForm)
      });
      setUser(res.user);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (passForm.newPassword !== passForm.confirmPassword) {
      showToast('Konfirmasi kata sandi baru tidak cocok.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passForm.currentPassword,
          newPassword: passForm.newPassword
        })
      });
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {/* Header Akun */}
      <div className="glass-panel rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center text-xl font-extrabold text-white">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white">{user.name}</h1>
            <p className="text-xs text-slate-400">{user.email} • {user.phone}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-600/25 text-purple-200 border border-purple-400/30">
              {user.role === 'admin' ? 'Administrator DIPZ.STORE' : 'Pelanggan Terdaftar'}
            </span>
          </div>
        </div>
        {user.role === 'admin' && (
          <Link
            to="/admin"
            className="btn-neon inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white self-start sm:self-center"
          >
            <ShieldCheck className="w-4 h-4" /> Buka Dashboard Admin
          </Link>
        )}
      </div>

      {/* Tab Navigasi */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'riwayat', label: 'Riwayat Transaksi', icon: Receipt },
          { id: 'profil', label: 'Informasi Akun', icon: User },
          { id: 'keamanan', label: 'Keamanan & Sandi', icon: Lock }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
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

      {/* Konten Tab */}
      {tab === 'riwayat' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <h2 className="text-lg font-bold text-white mb-4">Riwayat Transaksi Anda</h2>
          {ordersLoading ? (
            <PageLoader text="Memuat riwayat transaksi..." />
          ) : orders.length === 0 ? (
            <EmptyState
              title="Belum Ada Riwayat Transaksi"
              description="Anda belum pernah melakukan pembelian di DIPZ.STORE. Mulai top up game favorit Anda sekarang!"
              action={
                <Link to="/semua-game" className="btn-neon inline-block px-5 py-2.5 rounded-xl text-sm font-bold text-white">
                  Jelajahi Semua Game
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-3 pr-4">Kode Pesanan</th>
                    <th className="py-3 pr-4">Game & Produk</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Tanggal</th>
                    <th className="py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {orders.map((tx) => {
                    const meta = STATUS_CONFIG[tx.status] || STATUS_CONFIG.MENUNGGU_PEMBAYARAN;
                    return (
                      <tr key={tx.order_code} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 pr-4 font-mono font-bold text-cyan-300">{tx.order_code}</td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-white">{tx.game_name}</p>
                          <p className="text-xs text-slate-400">{tx.product_name}</p>
                        </td>
                        <td className="py-3.5 pr-4 font-bold text-white">{formatRupiah(tx.total_amount)}</td>
                        <td className="py-3.5 pr-4">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-400">{formatTanggal(tx.created_at)}</td>
                        <td className="py-3.5 text-right">
                          <Link
                            to={`/transaksi/${tx.order_code}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:underline"
                          >
                            Bukti <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'profil' && (
        <form onSubmit={handleSaveProfile} className="glass-panel rounded-3xl p-6 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-white">Informasi Akun Pelanggan</h2>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Alamat Email</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-4 py-3 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-slate-400 cursor-not-allowed"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Nama Lengkap</label>
            <input
              type="text"
              required
              minLength={3}
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Nomor WhatsApp</label>
            <input
              type="tel"
              required
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-neon px-6 py-3 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </form>
      )}

      {tab === 'keamanan' && (
        <form onSubmit={handleChangePassword} className="glass-panel rounded-3xl p-6 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-white">Ubah Kata Sandi</h2>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Kata Sandi Saat Ini</label>
            <input
              type="password"
              required
              value={passForm.currentPassword}
              onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Kata Sandi Baru (Min. 8 karakter)</label>
            <input
              type="password"
              required
              minLength={8}
              value={passForm.newPassword}
              onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Konfirmasi Kata Sandi Baru</label>
            <input
              type="password"
              required
              minLength={8}
              value={passForm.confirmPassword}
              onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-neon px-6 py-3 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2"
          >
            <Lock className="w-4 h-4" /> {saving ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
          </button>
        </form>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, User, ShieldCheck, LogOut, ReceiptText, Gamepad2, HelpCircle, Home } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Beranda', icon: Home },
    { to: '/semua-game', label: 'Semua Game', icon: Gamepad2 },
    { to: '/cek-transaksi', label: 'Cek Transaksi', icon: ReceiptText },
    { to: '/bantuan', label: 'Bantuan', icon: HelpCircle }
  ];

  async function handleLogout() {
    try {
      await logout();
      showToast('Anda berhasil keluar dari akun.', 'info');
      setOpen(false);
      navigate('/');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-purple-500/20 bg-[#05060d]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Beranda DIPZ.STORE">
          <Logo />
        </Link>

        {/* Menu Desktop */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-purple-600/20 text-cyan-300 border border-purple-500/35'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Aksi Akun Desktop */}
        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-purple-600/25 text-purple-200 border border-purple-400/40 hover:bg-purple-600/35 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-300" />
                  Dashboard Admin
                </Link>
              )}
              <Link
                to="/akun"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-slate-900/90 border border-slate-700/70 hover:border-cyan-400/50 text-slate-100 transition-colors"
              >
                <User className="w-4 h-4 text-cyan-400" />
                <span className="max-w-[120px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30 transition-colors"
                title="Keluar"
                aria-label="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-200 hover:text-white border border-slate-700/80 hover:border-purple-400/60 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/daftar"
                className="btn-neon px-4 py-2 rounded-lg text-sm font-bold text-white"
              >
                Daftar
              </Link>
            </>
          )}
        </div>

        {/* Tombol Menu HP */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          aria-label="Buka menu navigasi"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Menu Mobile */}
      {open && (
        <div className="md:hidden border-t border-purple-500/20 bg-[#090b16] px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-purple-600/25 text-cyan-300 border border-purple-500/35'
                      : 'text-slate-300 hover:bg-white/5'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold bg-purple-600/25 text-purple-200 border border-purple-400/35"
                  >
                    <ShieldCheck className="w-4 h-4 text-cyan-300" />
                    Dashboard Admin
                  </Link>
                )}
                <Link
                  to="/akun"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-slate-900 text-slate-100"
                >
                  <User className="w-4 h-4 text-cyan-400" />
                  Profil & Riwayat ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-300 bg-rose-500/10"
                >
                  <LogOut className="w-4 h-4" />
                  Keluar
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="text-center py-2.5 rounded-xl text-sm font-semibold border border-slate-700 text-slate-200"
                >
                  Login
                </Link>
                <Link
                  to="/daftar"
                  onClick={() => setOpen(false)}
                  className="btn-neon text-center py-2.5 rounded-xl text-sm font-bold text-white"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

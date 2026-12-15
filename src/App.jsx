import React from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppFloat from './components/WhatsAppFloat';

import HomePage from './pages/HomePage';
import AllGamesPage from './pages/AllGamesPage';
import GameDetailPage from './pages/GameDetailPage';
import TransactionDetailPage from './pages/TransactionDetailPage';
import CheckTransactionPage from './pages/CheckTransactionPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AccountPage from './pages/AccountPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import HelpFaqPage from './pages/HelpFaqPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';

const Router = import.meta.env.VITE_STATIC_MODE === 'true' ? HashRouter : BrowserRouter;

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/semua-game" element={<AllGamesPage />} />
                <Route path="/game/:slug" element={<GameDetailPage />} />
                <Route path="/transaksi/:orderCode" element={<TransactionDetailPage />} />
                <Route path="/cek-transaksi" element={<CheckTransactionPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/daftar" element={<RegisterPage />} />
                <Route path="/akun" element={<AccountPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/bantuan" element={<HelpFaqPage />} />
                <Route path="/faq" element={<HelpFaqPage />} />
                <Route path="/syarat-ketentuan" element={<TermsPage />} />
                <Route path="/kebijakan-privasi" element={<PrivacyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
            <WhatsAppFloat />
          </div>
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}

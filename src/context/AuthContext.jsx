import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [storeConfig, setStoreConfig] = useState({
    storeName: 'DIPZ.STORE',
    whatsappNumber: '6281234567890',
    gateway: { configured: false, mode: 'demo', label: 'Mode Demo' },
    paymentMethods: []
  });
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    try {
      const [meRes, cfgRes] = await Promise.all([
        apiFetch('/api/auth/me'),
        apiFetch('/api/store/config')
      ]);
      setUser(meRes.user || null);
      if (cfgRes.success) setStoreConfig(cfgRes);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  async function login(email, password) {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setUser(res.user);
    return res;
  }

  async function register(payload) {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    setUser(res.user);
    return res;
  }

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, storeConfig, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

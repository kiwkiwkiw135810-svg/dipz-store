import { staticApiFetch } from './staticApi';

const IS_STATIC = import.meta.env.VITE_STATIC_MODE === 'true';

export async function apiFetch(path, options = {}) {
  if (IS_STATIC) {
    return staticApiFetch(path, options);
  }

  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(path, {
    credentials: 'include',
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({
    success: false,
    message: 'Respon server tidak valid.'
  }));

  if (!res.ok) {
    throw new Error(data.message || `Permintaan gagal (${res.status}).`);
  }
  return data;
}

export function formatRupiah(amount) {
  const num = Number(amount || 0);
  return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
}

export function formatTanggal(isoString) {
  if (!isoString) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export const STATUS_CONFIG = {
  MENUNGGU_PEMBAYARAN: {
    label: 'Menunggu Pembayaran',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35'
  },
  PEMBAYARAN_BERHASIL: {
    label: 'Pembayaran Berhasil',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
  },
  SEDANG_DIPROSES: {
    label: 'Sedang Diproses',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35'
  },
  BERHASIL: {
    label: 'Berhasil',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
  },
  GAGAL: {
    label: 'Gagal',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35'
  }
};

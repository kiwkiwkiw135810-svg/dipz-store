import catalog from './staticCatalog.json';

const STORAGE_KEY = 'dipz_store_static_db_v1';
const SESSION_KEY = 'dipz_store_static_session_v1';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

export function assetUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  const clean = url.startsWith('/') ? url : `/${url}`;
  return `${BASE}${clean}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}

  const now = new Date().toISOString();
  const initial = {
    games: catalog.games.map((g) => ({ ...g })),
    products: catalog.products.map((p) => ({ ...p })),
    promos: catalog.promos.map((p) => ({ ...p })),
    banners: catalog.banners.map((b) => ({ ...b })),
    users: [
      {
        id: 1,
        name: 'Administrator DIPZ.STORE',
        email: 'admin@dipz.store',
        phone: '081234567890',
        password_hash: 'AdminDipz2026!',
        role: 'admin',
        created_at: now
      }
    ],
    transactions: [],
    webhookLogs: []
  };
  saveState(initial);
  return initial;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function getSessionUser(state) {
  try {
    const id = Number(localStorage.getItem(SESSION_KEY));
    if (!id) return null;
    const u = state.users.find((x) => x.id === id);
    if (!u) return null;
    return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, created_at: u.created_at };
  } catch {
    return null;
  }
}

function maskId(v) {
  if (!v) return '-';
  const s = String(v);
  if (s.length <= 4) return `${s[0]}***`;
  return `${s.slice(0, 3)}${'*'.repeat(Math.max(2, s.length - 5))}${s.slice(-2)}`;
}

const STATUS_LABELS = {
  MENUNGGU_PEMBAYARAN: 'Menunggu Pembayaran',
  PEMBAYARAN_BERHASIL: 'Pembayaran Berhasil',
  SEDANG_DIPROSES: 'Sedang Diproses',
  BERHASIL: 'Berhasil',
  GAGAL: 'Gagal'
};

function makeOrderCode() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.random().toString(16).slice(2, 8).toUpperCase();
  return `DIPZ-${y}${m}${day}-${rand}`;
}

function ok(data) {
  return data;
}

function fail(message) {
  throw new Error(message);
}

export async function staticApiFetch(path, options = {}) {
  const state = loadState();
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body && !(options.body instanceof FormData) ? JSON.parse(options.body) : {};
  const [pathname, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');
  const user = getSessionUser(state);

  // STORE CONFIG
  if (pathname === '/api/store/config') {
    return ok({
      success: true,
      storeName: 'DIPZ.STORE',
      whatsappNumber: '6281234567890',
      gateway: {
        provider: 'demo',
        mode: 'demo',
        configured: false,
        label: 'Mode Demo GitHub Pages (Payment Gateway Sandbox Belum Terhubung)'
      },
      paymentMethods: catalog.paymentMethods
    });
  }

  // BANNERS
  if (pathname === '/api/store/banners') {
    const data = state.banners
      .filter((b) => b.is_active === 1)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((b) => ({ ...b, image_url: assetUrl(b.image_url) }));
    return ok({ success: true, data });
  }

  // GAMES LIST
  if (pathname === '/api/store/games') {
    const q = (params.get('q') || '').trim().toLowerCase();
    const cat = (params.get('category') || '').trim();
    const activeGames = state.games.filter((g) => g.is_active === 1);
    const categories = [...new Set(activeGames.map((g) => g.category))].sort();
    const filtered = activeGames
      .filter((g) => {
        const qOk = !q || g.name.toLowerCase().includes(q) || g.publisher.toLowerCase().includes(q) || g.category.toLowerCase().includes(q);
        const cOk = !cat || cat === 'Semua' || g.category === cat;
        return qOk && cOk;
      })
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((g) => {
        const prods = state.products.filter((p) => p.game_id === g.id && p.is_active === 1);
        return {
          ...g,
          image_url: assetUrl(g.image_url),
          product_count: prods.length,
          min_price: prods.length ? Math.min(...prods.map((p) => p.price)) : null
        };
      });
    return ok({ success: true, data: filtered, categories });
  }

  // GAME DETAIL
  if (pathname.startsWith('/api/store/games/')) {
    const slug = pathname.replace('/api/store/games/', '');
    const g = state.games.find((x) => x.slug === slug && x.is_active === 1);
    if (!g) fail('Game tidak ditemukan.');
    const prods = state.products
      .filter((p) => p.game_id === g.id && p.is_active === 1)
      .sort((a, b) => a.sort_order - b.sort_order || a.price - b.price);
    let zoneOptions = [];
    if (g.zone_options) {
      try { zoneOptions = typeof g.zone_options === 'string' ? JSON.parse(g.zone_options) : g.zone_options; } catch {}
    }
    return ok({
      success: true,
      data: { ...g, image_url: assetUrl(g.image_url), zone_options: zoneOptions, products: prods }
    });
  }

  // FEATURED PRODUCTS
  if (pathname === '/api/store/featured-products') {
    const enrich = (p) => {
      const g = state.games.find((x) => x.id === p.game_id);
      return g && g.is_active === 1
        ? { ...p, game_name: g.name, game_slug: g.slug, game_image: assetUrl(g.image_url), game_publisher: g.publisher }
        : null;
    };
    const bestsellers = state.products.filter((p) => p.is_active === 1 && p.is_bestseller === 1).map(enrich).filter(Boolean).slice(0, 8);
    const newest = state.products.filter((p) => p.is_active === 1 && p.is_new === 1).map(enrich).filter(Boolean).slice(0, 8);
    return ok({ success: true, bestsellers, newest });
  }

  // PROMOS
  if (pathname === '/api/store/promos') {
    return ok({ success: true, data: state.promos.filter((p) => p.is_active === 1 && p.used_count < p.usage_limit) });
  }

  if (pathname === '/api/store/promos/validate' && method === 'POST') {
    const code = String(body.code || '').trim().toUpperCase();
    const subtotal = Number(body.subtotal || 0);
    const promo = state.promos.find((p) => p.code.toUpperCase() === code && p.is_active === 1);
    if (!promo) fail('Kode promo tidak ditemukan atau tidak aktif.');
    if (subtotal < promo.min_purchase) fail(`Minimal pembelian untuk promo ini adalah Rp ${promo.min_purchase.toLocaleString('id-ID')}.`);
    let discount = promo.discount_type === 'percent' ? Math.floor((subtotal * promo.discount_value) / 100) : promo.discount_value;
    if (promo.discount_type === 'percent' && promo.max_discount > 0 && discount > promo.max_discount) discount = promo.max_discount;
    if (discount > subtotal) discount = subtotal;
    return ok({ success: true, message: `Kode promo ${promo.code} berhasil diterapkan!`, data: { code: promo.code, title: promo.title, discount_amount: discount } });
  }

  // AUTH
  if (pathname === '/api/auth/me') return ok({ success: true, user });

  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const found = state.users.find((u) => u.email.toLowerCase() === email && u.password_hash === password);
    if (!found) fail('Email atau kata sandi salah.');
    localStorage.setItem(SESSION_KEY, String(found.id));
    return ok({ success: true, message: 'Login berhasil.', user: { id: found.id, name: found.name, email: found.email, phone: found.phone, role: found.role, created_at: found.created_at } });
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === email)) fail('Alamat email sudah terdaftar.');
    const now = new Date().toISOString();
    const newUser = {
      id: Date.now(),
      name: String(body.name || '').trim(),
      email,
      phone: String(body.phone || '').trim(),
      password_hash: String(body.password || ''),
      role: 'customer',
      created_at: now
    };
    state.users.push(newUser);
    saveState(state);
    localStorage.setItem(SESSION_KEY, String(newUser.id));
    return ok({ success: true, message: 'Pendaftaran berhasil!', user: { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role, created_at: now } });
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    localStorage.removeItem(SESSION_KEY);
    return ok({ success: true, message: 'Anda telah keluar dari akun.' });
  }

  if (pathname === '/api/auth/profile' && method === 'PUT') {
    if (!user) fail('Silakan login terlebih dahulu.');
    const target = state.users.find((u) => u.id === user.id);
    target.name = String(body.name || target.name).trim();
    target.phone = String(body.phone || target.phone).trim();
    saveState(state);
    return ok({ success: true, message: 'Profil diperbarui.', user: { ...user, name: target.name, phone: target.phone } });
  }

  if (pathname === '/api/auth/password' && method === 'PUT') {
    if (!user) fail('Silakan login terlebih dahulu.');
    const target = state.users.find((u) => u.id === user.id);
    if (target.password_hash !== body.currentPassword) fail('Kata sandi saat ini tidak sesuai.');
    target.password_hash = body.newPassword;
    saveState(state);
    return ok({ success: true, message: 'Kata sandi diperbarui.' });
  }

  // TRANSACTIONS
  if (pathname === '/api/transactions' && method === 'POST') {
    const game = state.games.find((g) => g.id === Number(body.game_id));
    const product = state.products.find((p) => p.id === Number(body.product_id));
    if (!game || !product) fail('Game atau produk tidak valid.');
    const methodObj = catalog.paymentMethods.find((m) => m.code === body.payment_method);
    if (!methodObj) fail('Metode pembayaran tidak valid.');

    let discount = 0;
    if (body.promo_code) {
      const p = state.promos.find((x) => x.code.toUpperCase() === String(body.promo_code).toUpperCase() && x.is_active === 1);
      if (p && product.price >= p.min_purchase) {
        discount = p.discount_type === 'percent' ? Math.floor((product.price * p.discount_value) / 100) : p.discount_value;
        if (p.discount_type === 'percent' && p.max_discount > 0 && discount > p.max_discount) discount = p.max_discount;
        p.used_count += 1;
      }
    }
    const afterDiscount = Math.max(0, product.price - discount);
    const adminFee = methodObj.fee_type === 'fixed' ? methodObj.fee_value : Math.ceil((afterDiscount * methodObj.fee_value) / 100);
    const now = new Date().toISOString();
    const tx = {
      order_code: makeOrderCode(),
      user_id: user ? user.id : null,
      game_id: game.id,
      product_id: product.id,
      game_name: game.name,
      product_name: product.name,
      target_user_id: String(body.target_user_id || '').trim(),
      target_zone_id: body.target_zone_id || null,
      customer_name: body.customer_name || user?.name || 'Pelanggan DIPZ.STORE',
      customer_email: body.customer_email || user?.email || null,
      customer_phone: String(body.customer_phone || '').trim(),
      payment_method: methodObj.code,
      payment_method_name: methodObj.name,
      payment_gateway: 'demo_unconfigured',
      is_demo: true,
      subtotal: product.price,
      discount_amount: discount,
      admin_fee: adminFee,
      total_amount: afterDiscount + adminFee,
      promo_code: body.promo_code || null,
      status: 'MENUNGGU_PEMBAYARAN',
      status_label: STATUS_LABELS.MENUNGGU_PEMBAYARAN,
      payment_qr_url: null,
      payment_va_number: null,
      payment_redirect_url: null,
      payment_instructions: [
        'Tampilan ini berjalan dalam Mode Demo pada GitHub Pages (tanpa server backend).',
        'Untuk mengaktifkan QRIS resmi & verifikasi webhook otomatis, deploy backend Node.js DIPZ.STORE dan isi API Key Midtrans/Xendit Sandbox pada file .env.'
      ],
      created_at: now,
      updated_at: now,
      privacy_masked: false
    };
    state.transactions.unshift(tx);
    saveState(state);
    return ok({ success: true, message: 'Pesanan berhasil dibuat (Mode Demo).', data: tx });
  }

  if (pathname === '/api/transactions/my') {
    if (!user) fail('Silakan login terlebih dahulu.');
    const list = state.transactions.filter((t) => t.user_id === user.id);
    return ok({ success: true, data: list });
  }

  if (pathname.startsWith('/api/transactions/') && pathname.endsWith('/sync')) {
    const code = pathname.replace('/api/transactions/', '').replace('/sync', '').toUpperCase();
    const tx = state.transactions.find((t) => t.order_code.toUpperCase() === code);
    if (!tx) fail('Transaksi tidak ditemukan.');
    return ok({
      success: true,
      message: 'Transaksi berjalan pada Mode Demo GitHub Pages. Pembayaran nyata hanya diverifikasi oleh webhook Midtrans/Xendit pada server backend.',
      data: tx
    });
  }

  if (pathname.startsWith('/api/transactions/')) {
    const code = pathname.replace('/api/transactions/', '').toUpperCase();
    const tx = state.transactions.find((t) => t.order_code.toUpperCase() === code);
    if (!tx) fail(`Nomor pesanan ${code} tidak ditemukan.`);
    const isOwner = (user && user.role === 'admin') || (user && tx.user_id === user.id) || true;
    return ok({
      success: true,
      data: isOwner ? tx : { ...tx, target_user_id: maskId(tx.target_user_id), customer_phone: null, customer_email: null, privacy_masked: true }
    });
  }

  // ADMIN ENDPOINTS
  if (pathname.startsWith('/api/admin/')) {
    if (!user || user.role !== 'admin') fail('Akses ditolak. Khusus Administrator DIPZ.STORE.');

    if (pathname === '/api/admin/dashboard') {
      const revenue = state.transactions
        .filter((t) => ['PEMBAYARAN_BERHASIL', 'SEDANG_DIPROSES', 'BERHASIL'].includes(t.status))
        .reduce((s, t) => s + t.total_amount, 0);
      return ok({
        success: true,
        gateway: { configured: false, mode: 'demo', label: 'Mode Demo GitHub Pages' },
        stats: {
          totalGames: state.games.length,
          totalProducts: state.products.length,
          totalCustomers: state.users.filter((u) => u.role === 'customer').length,
          totalTransactions: state.transactions.length,
          total_revenue: revenue,
          completed_count: state.transactions.filter((t) => t.status === 'BERHASIL').length
        },
        salesByGame: [],
        recentOrders: state.transactions.slice(0, 10),
        recentWebhooks: []
      });
    }

    if (pathname === '/api/admin/games' && method === 'GET') {
      return ok({
        success: true,
        data: state.games.map((g) => ({
          ...g,
          image_url: assetUrl(g.image_url),
          product_count: state.products.filter((p) => p.game_id === g.id).length
        }))
      });
    }

    if (pathname === '/api/admin/products' && method === 'GET') {
      return ok({
        success: true,
        data: state.products.map((p) => ({
          ...p,
          game_name: state.games.find((g) => g.id === p.game_id)?.name || '-'
        }))
      });
    }

    if (pathname.startsWith('/api/admin/products/') && method === 'PUT') {
      const id = Number(pathname.split('/').pop());
      const p = state.products.find((x) => x.id === id);
      if (!p) fail('Produk tidak ditemukan.');
      Object.assign(p, {
        name: body.name ?? p.name,
        price: Number(body.price ?? p.price),
        original_price: body.original_price ? Number(body.original_price) : null,
        is_bestseller: body.is_bestseller ? 1 : 0,
        is_new: body.is_new ? 1 : 0,
        is_active: body.is_active ? 1 : 0
      });
      saveState(state);
      return ok({ success: true, message: 'Produk dan harga berhasil diperbarui.', data: p });
    }

    if (pathname === '/api/admin/transactions') return ok({ success: true, data: state.transactions });
    if (pathname.endsWith('/status') && method === 'PUT') {
      const code = pathname.split('/')[4];
      const tx = state.transactions.find((t) => t.order_code === code);
      if (!tx) fail('Transaksi tidak ditemukan.');
      tx.status = body.status;
      tx.status_label = STATUS_LABELS[body.status] || body.status;
      saveState(state);
      return ok({ success: true, message: 'Status pesanan diperbarui.', data: tx });
    }

    if (pathname === '/api/admin/customers') {
      return ok({ success: true, data: state.users.filter((u) => u.role === 'customer').map((u) => ({ ...u, total_orders: 0, total_spent: 0 })) });
    }
    if (pathname === '/api/admin/promos' && method === 'GET') return ok({ success: true, data: state.promos });
    if (pathname === '/api/admin/banners' && method === 'GET') {
      return ok({ success: true, data: state.banners.map((b) => ({ ...b, image_url: assetUrl(b.image_url) })) });
    }
  }

  fail('Endpoint tidak tersedia pada mode statis.');
}

require('dotenv').config();
const { db } = require('./database');
const { hashPassword } = require('../utils/crypto');

function seed() {
  const now = new Date().toISOString();

  // 1. Akun Admin Default
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@dipz.store');
  if (!existingAdmin) {
    db.prepare(`
      INSERT INTO users (name, email, phone, password_hash, role, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'admin', ?, ?)
    `).run(
      'Administrator DIPZ.STORE',
      'admin@dipz.store',
      '081234567890',
      hashPassword('AdminDipz2026!'),
      now,
      now
    );
  }

  // 2. Banner Halaman Utama
  const bannerCount = db.prepare('SELECT COUNT(*) as c FROM banners').get().c;
  if (bannerCount === 0) {
    const banners = [
      {
        title: 'Promo Akhir Pekan Top Up Diamond',
        subtitle: 'Gunakan kode promo DIPZHEMAT10 untuk diskon 10% semua game favorit. Proses cepat dan otomatis 24 jam.',
        badge: 'PROMO SPESIAL',
        cta_text: 'Top Up Sekarang',
        cta_link: '/game/mobile-legends',
        image_url: '/images/banners/banner-promo-1.svg',
        sort_order: 1
      },
      {
        title: 'Pembayaran Lengkap QRIS & E-Wallet',
        subtitle: 'Dukung QRIS, DANA, OVO, GoPay, ShopeePay, dan Transfer Bank dengan verifikasi otomatis melalui payment gateway.',
        badge: 'AMAN & TERPERCAYA',
        cta_text: 'Jelajahi Semua Game',
        cta_link: '/semua-game',
        image_url: '/images/banners/banner-promo-2.svg',
        sort_order: 2
      },
      {
        title: 'Event Membership & Battle Pass',
        subtitle: 'Dapatkan Membership Mingguan, Bulanan, Welkin Moon, Express Supply Pass, hingga Gold Pass dengan harga terbaik.',
        badge: 'EVENT GAME',
        cta_text: 'Lihat Katalog Promo',
        cta_link: '/game/free-fire',
        image_url: '/images/banners/banner-promo-3.svg',
        sort_order: 3
      }
    ];
    const insertBanner = db.prepare(`
      INSERT INTO banners (title, subtitle, badge, cta_text, cta_link, image_url, is_active, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    for (const b of banners) {
      insertBanner.run(b.title, b.subtitle, b.badge, b.cta_text, b.cta_link, b.image_url, b.sort_order, now);
    }
  }

  // 3. Promo & Diskon Aktif
  const promoCount = db.prepare('SELECT COUNT(*) as c FROM promos').get().c;
  if (promoCount === 0) {
    const promos = [
      {
        code: 'DIPZHEMAT10',
        title: 'Diskon 10% Semua Game',
        description: 'Potongan 10% hingga Rp 15.000 untuk transaksi minimal Rp 20.000 di seluruh game.',
        discount_type: 'percent',
        discount_value: 10,
        max_discount: 15000,
        min_purchase: 20000,
        usage_limit: 500,
        valid_until: '2027-12-31T23:59:59Z'
      },
      {
        code: 'GAMERBARU5K',
        title: 'Potongan Langsung Rp 5.000',
        description: 'Khusus pembelian minimal Rp 50.000 langsung hemat Rp 5.000.',
        discount_type: 'fixed',
        discount_value: 5000,
        max_discount: 5000,
        min_purchase: 50000,
        usage_limit: 300,
        valid_until: '2027-12-31T23:59:59Z'
      },
      {
        code: 'SULTAN25K',
        title: 'Cashback Paket Besar Rp 25.000',
        description: 'Potongan langsung Rp 25.000 untuk pembelian paket top up minimal Rp 250.000.',
        discount_type: 'fixed',
        discount_value: 25000,
        max_discount: 25000,
        min_purchase: 250000,
        usage_limit: 200,
        valid_until: '2027-12-31T23:59:59Z'
      }
    ];
    const insertPromo = db.prepare(`
      INSERT INTO promos (code, title, description, discount_type, discount_value, max_discount, min_purchase, usage_limit, used_count, valid_until, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?)
    `);
    for (const p of promos) {
      insertPromo.run(
        p.code, p.title, p.description, p.discount_type, p.discount_value,
        p.max_discount, p.min_purchase, p.usage_limit, p.valid_until, now
      );
    }
  }

  // 4. 14 Game Populer + Produk Nominal (Harga dapat diubah penuh oleh Admin di Dashboard)
  const gameCount = db.prepare('SELECT COUNT(*) as c FROM games').get().c;
  if (gameCount === 0) {
    const gamesData = [
      {
        slug: 'mobile-legends',
        name: 'Mobile Legends: Bang Bang',
        publisher: 'Moonton',
        category: 'MOBA',
        description: 'Top up Diamond Mobile Legends: Bang Bang resmi dan cepat di DIPZ.STORE. Cukup masukkan User ID dan Zone ID tanpa perlu login akun.',
        image_url: '/images/games/mobile-legends.jpg',
        user_id_label: 'User ID',
        user_id_placeholder: 'Contoh: 123456789',
        needs_zone: 1,
        zone_label: 'Zone ID',
        zone_placeholder: 'Contoh: 1234',
        zone_type: 'text',
        zone_options: null,
        instruction: 'Buka game Mobile Legends, ketuk foto profil di pojok kiri atas layar utama. User ID dan Zone ID (dalam tanda kurung) tertera di bawah nama panggilan akun Anda.',
        currency_name: 'Diamond',
        is_popular: 1,
        is_new: 0,
        sort_order: 1,
        products: [
          { name: '5 Diamond', nominal: '5', price: 1600, group: 'Top Up Instan' },
          { name: '12 Diamond', nominal: '12', price: 3600, group: 'Top Up Instan' },
          { name: '28 Diamond', nominal: '28', price: 8200, group: 'Top Up Instan' },
          { name: '59 Diamond', nominal: '59', price: 16500, group: 'Top Up Instan' },
          { name: '86 Diamond', nominal: '86', price: 23500, original: 25000, group: 'Top Up Instan', bestseller: 1 },
          { name: '172 Diamond', nominal: '172', price: 46500, original: 49000, group: 'Top Up Instan', bestseller: 1 },
          { name: '257 Diamond', nominal: '257', price: 69500, group: 'Top Up Instan' },
          { name: '344 Diamond', nominal: '344', price: 92500, group: 'Top Up Instan' },
          { name: '706 Diamond', nominal: '706', price: 189000, original: 198000, group: 'Top Up Instan', bestseller: 1 },
          { name: 'Weekly Diamond Pass', nominal: 'Weekly Pass', price: 28500, original: 30000, group: 'Membership & Pass', bestseller: 1, isNew: 1 }
        ]
      },
      {
        slug: 'free-fire',
        name: 'Free Fire',
        publisher: 'Garena',
        category: 'Battle Royale',
        description: 'Isi ulang Diamond Free Fire dan Membership Mingguan atau Bulanan dengan proses otomatis dan harga bersaing di DIPZ.STORE.',
        image_url: '/images/games/free-fire.jpg',
        user_id_label: 'Player ID',
        user_id_placeholder: 'Contoh: 2345678901',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Masuk ke game Free Fire, ketuk ikon profil di pojok kiri atas. Salin angka ID yang berada tepat di bawah nama akun Anda.',
        currency_name: 'Diamond',
        is_popular: 1,
        is_new: 0,
        sort_order: 2,
        products: [
          { name: '5 Diamond', nominal: '5', price: 1000, group: 'Top Up Instan' },
          { name: '12 Diamond', nominal: '12', price: 2200, group: 'Top Up Instan' },
          { name: '50 Diamond', nominal: '50', price: 7800, group: 'Top Up Instan' },
          { name: '70 Diamond', nominal: '70', price: 10500, original: 11500, group: 'Top Up Instan', bestseller: 1 },
          { name: '140 Diamond', nominal: '140', price: 20500, original: 22000, group: 'Top Up Instan', bestseller: 1 },
          { name: '355 Diamond', nominal: '355', price: 50500, group: 'Top Up Instan' },
          { name: '720 Diamond', nominal: '720', price: 101000, original: 106000, group: 'Top Up Instan' },
          { name: 'Membership Mingguan', nominal: 'Mingguan', price: 29500, original: 31000, group: 'Membership & Pass', bestseller: 1 },
          { name: 'Membership Bulanan', nominal: 'Bulanan', price: 88000, original: 92000, group: 'Membership & Pass', isNew: 1 }
        ]
      },
      {
        slug: 'pubg-mobile',
        name: 'PUBG Mobile',
        publisher: 'Tencent Games',
        category: 'Battle Royale',
        description: 'Top up UC PUBG Mobile region Indonesia resmi dan aman. Dapatkan Royale Pass, skin senjata, dan peti eksklusif sekarang.',
        image_url: '/images/games/pubg-mobile.jpg',
        user_id_label: 'Character ID',
        user_id_placeholder: 'Contoh: 5123456789',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Buka PUBG Mobile, ketuk avatar profil di pojok kiri atas layar lobi. Character ID terdiri dari rangkaian angka di atas nama karakter Anda.',
        currency_name: 'UC',
        is_popular: 1,
        is_new: 0,
        sort_order: 3,
        products: [
          { name: '60 UC', nominal: '60', price: 15500, group: 'Top Up Instan' },
          { name: '325 UC', nominal: '325', price: 77500, original: 81000, group: 'Top Up Instan', bestseller: 1 },
          { name: '660 UC', nominal: '660', price: 154000, original: 162000, group: 'Top Up Instan', bestseller: 1 },
          { name: '1.800 UC', nominal: '1800', price: 385000, group: 'Top Up Instan' },
          { name: '3.850 UC', nominal: '3850', price: 769000, group: 'Top Up Instan' },
          { name: '8.100 UC', nominal: '8100', price: 1535000, group: 'Top Up Instan' }
        ]
      },
      {
        slug: 'genshin-impact',
        name: 'Genshin Impact',
        publisher: 'HoYoverse',
        category: 'RPG',
        description: 'Top up Genesis Crystal dan Blessing of the Welkin Moon untuk Genshin Impact. Mendukung seluruh server resmi HoYoverse.',
        image_url: '/images/games/genshin-impact.jpg',
        user_id_label: 'UID',
        user_id_placeholder: 'Contoh: 801234567',
        needs_zone: 1,
        zone_label: 'Pilih Server',
        zone_placeholder: 'Pilih server akun',
        zone_type: 'select',
        zone_options: JSON.stringify(['Asia', 'America', 'Europe', 'TW, HK, MO']),
        instruction: 'Masuk ke dalam game Genshin Impact. UID terlihat di pojok kanan bawah layar atau di menu Paimon tepat di bawah nama Traveler.',
        currency_name: 'Genesis Crystal',
        is_popular: 1,
        is_new: 0,
        sort_order: 4,
        products: [
          { name: '60 Genesis Crystal', nominal: '60', price: 15500, group: 'Top Up Instan' },
          { name: '300 + 30 Genesis Crystal', nominal: '330', price: 76000, group: 'Top Up Instan' },
          { name: '980 + 110 Genesis Crystal', nominal: '1090', price: 235000, group: 'Top Up Instan' },
          { name: '1.980 + 260 Genesis Crystal', nominal: '2240', price: 459000, group: 'Top Up Instan' },
          { name: '3.280 + 600 Genesis Crystal', nominal: '3880', price: 765000, group: 'Top Up Instan' },
          { name: '6.480 + 1.600 Genesis Crystal', nominal: '8080', price: 1525000, group: 'Top Up Instan' },
          { name: 'Blessing of the Welkin Moon', nominal: 'Welkin Moon', price: 75000, original: 79000, group: 'Membership & Pass', bestseller: 1 }
        ]
      },
      {
        slug: 'honkai-star-rail',
        name: 'Honkai: Star Rail',
        publisher: 'HoYoverse',
        category: 'RPG',
        description: 'Top up Oneiric Shard dan Express Supply Pass untuk Honkai: Star Rail. Proses instan cukup menggunakan UID dan pilihan server.',
        image_url: '/images/games/honkai-star-rail.jpg',
        user_id_label: 'UID',
        user_id_placeholder: 'Contoh: 809876543',
        needs_zone: 1,
        zone_label: 'Pilih Server',
        zone_placeholder: 'Pilih server akun',
        zone_type: 'select',
        zone_options: JSON.stringify(['Asia', 'America', 'Europe', 'TW, HK, MO']),
        instruction: 'Buka menu Ponsel di dalam game Honkai: Star Rail. UID 9 digit dapat dilihat di sisi kiri bawah layar atau di bawah nama Trailblazer.',
        currency_name: 'Oneiric Shard',
        is_popular: 1,
        is_new: 0,
        sort_order: 5,
        products: [
          { name: '60 Oneiric Shard', nominal: '60', price: 15500, group: 'Top Up Instan' },
          { name: '300 + 30 Oneiric Shard', nominal: '330', price: 76000, group: 'Top Up Instan' },
          { name: '980 + 110 Oneiric Shard', nominal: '1090', price: 235000, group: 'Top Up Instan' },
          { name: '1.980 + 260 Oneiric Shard', nominal: '2240', price: 459000, group: 'Top Up Instan' },
          { name: '3.280 + 600 Oneiric Shard', nominal: '3880', price: 765000, group: 'Top Up Instan' },
          { name: '6.480 + 1.600 Oneiric Shard', nominal: '8080', price: 1525000, group: 'Top Up Instan' },
          { name: 'Express Supply Pass', nominal: 'Supply Pass', price: 75000, original: 79000, group: 'Membership & Pass', bestseller: 1 }
        ]
      },
      {
        slug: 'call-of-duty-mobile',
        name: 'Call of Duty Mobile',
        publisher: 'Garena / Activision',
        category: 'FPS',
        description: 'Top up CP Call of Duty Mobile Garena Indonesia secara instan untuk membuka Battle Pass, senjata legendaris, dan operator eksklusif.',
        image_url: '/images/games/call-of-duty-mobile.jpg',
        user_id_label: 'OpenID',
        user_id_placeholder: 'Contoh: 6812345678901234',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Masuk ke Pengaturan (ikon roda gigi) di pojok kanan atas lobi CODM, buka tab Hukum dan Privasi, lalu salin kode PlayerID / OpenID Anda.',
        currency_name: 'CP',
        is_popular: 0,
        is_new: 0,
        sort_order: 6,
        products: [
          { name: '31 CP', nominal: '31', price: 5500, group: 'Top Up Instan' },
          { name: '63 CP', nominal: '63', price: 10500, group: 'Top Up Instan' },
          { name: '128 CP', nominal: '128', price: 20500, group: 'Top Up Instan' },
          { name: '321 CP', nominal: '321', price: 50500, original: 53000, group: 'Top Up Instan', bestseller: 1 },
          { name: '645 CP', nominal: '645', price: 101000, group: 'Top Up Instan' },
          { name: '1.373 CP', nominal: '1373', price: 202000, group: 'Top Up Instan' },
          { name: '2.060 CP', nominal: '2060', price: 303000, group: 'Top Up Instan' }
        ]
      },
      {
        slug: 'efootball-mobile',
        name: 'eFootball Mobile',
        publisher: 'KONAMI',
        category: 'Olahraga',
        description: 'Top up Koin eFootball Mobile resmi untuk merekrut pemain Epic, Show Time, dan manajer terbaik di tim impian Anda.',
        image_url: '/images/games/efootball-mobile.jpg',
        user_id_label: 'User ID eFootball',
        user_id_placeholder: 'Contoh: ASAA-123-456-789',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Buka aplikasi eFootball, masuk ke menu Ekstra > Informasi Pengguna > Detail Pengguna untuk melihat User ID Anda.',
        currency_name: 'Koin',
        is_popular: 1,
        is_new: 0,
        sort_order: 7,
        products: [
          { name: '130 Koin', nominal: '130', price: 18500, group: 'Top Up Instan' },
          { name: '300 Koin', nominal: '300', price: 42000, group: 'Top Up Instan' },
          { name: '550 Koin', nominal: '550', price: 76000, original: 79000, group: 'Top Up Instan', bestseller: 1 },
          { name: '1.050 Koin', nominal: '1050', price: 145000, original: 152000, group: 'Top Up Instan' },
          { name: '2.150 Koin', nominal: '2150', price: 289000, group: 'Top Up Instan' },
          { name: '3.300 Koin', nominal: '3300', price: 435000, group: 'Top Up Instan' }
        ]
      },
      {
        slug: 'roblox',
        name: 'Roblox',
        publisher: 'Roblox Corporation',
        category: 'Sandbox',
        description: 'Beli Robux dan Voucher Gift Card Roblox resmi di DIPZ.STORE untuk kostum avatar, Game Pass, dan akses item premium.',
        image_url: '/images/games/roblox.jpg',
        user_id_label: 'Username Roblox',
        user_id_placeholder: 'Contoh: GamerIndonesia99',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Masukkan Username akun Roblox Anda (bukan Display Name) atau gunakan kode voucher yang dikirimkan pada halaman bukti transaksi.',
        currency_name: 'Robux',
        is_popular: 1,
        is_new: 0,
        sort_order: 8,
        products: [
          { name: '80 Robux', nominal: '80', price: 16500, group: 'Top Up Instan' },
          { name: '400 Robux', nominal: '400', price: 78000, original: 82000, group: 'Top Up Instan', bestseller: 1 },
          { name: '800 Robux', nominal: '800', price: 155000, group: 'Top Up Instan' },
          { name: '1.700 Robux', nominal: '1700', price: 310000, group: 'Top Up Instan' },
          { name: '4.500 Robux', nominal: '4500', price: 775000, group: 'Top Up Instan' },
          { name: 'Voucher Roblox Rp 100.000', nominal: 'Voucher 100K', price: 102000, group: 'Voucher', isNew: 1 }
        ]
      },
      {
        slug: 'valorant',
        name: 'Valorant',
        publisher: 'Riot Games',
        category: 'FPS',
        description: 'Top up Valorant Points (VP) region Indonesia resmi untuk membeli koleksi skin senjata, Night Market, dan Battle Pass.',
        image_url: '/images/games/valorant.svg',
        user_id_label: 'Riot ID',
        user_id_placeholder: 'Contoh: DipzPlayer',
        needs_zone: 1,
        zone_label: 'Tagline (tanpa #)',
        zone_placeholder: 'Contoh: ID01',
        zone_type: 'text',
        zone_options: null,
        instruction: 'Arahkan kursor ke ikon profil Anda di pojok kanan atas klien Valorant untuk melihat Riot ID dan Tagline Anda (format: Nama#TAG).',
        currency_name: 'Valorant Points',
        is_popular: 1,
        is_new: 0,
        sort_order: 9,
        products: [
          { name: '475 Valorant Points', nominal: '475', price: 54000, group: 'Top Up Instan' },
          { name: '1.000 Valorant Points', nominal: '1000', price: 108000, original: 112000, group: 'Top Up Instan', bestseller: 1 },
          { name: '2.050 Valorant Points', nominal: '2050', price: 215000, original: 224000, group: 'Top Up Instan', bestseller: 1 },
          { name: '3.650 Valorant Points', nominal: '3650', price: 376000, group: 'Top Up Instan' },
          { name: '5.350 Valorant Points', nominal: '5350', price: 539000, group: 'Top Up Instan' },
          { name: '11.000 Valorant Points', nominal: '11000', price: 1069000, group: 'Top Up Instan' }
        ]
      },
      {
        slug: 'arena-breakout',
        name: 'Arena Breakout',
        publisher: 'Level Infinite',
        category: 'FPS',
        description: 'Top up Bonds Arena Breakout untuk perlengkapan taktis, peti aman, dan Battle Pass musiman dengan proses aman.',
        image_url: '/images/games/arena-breakout.jpg',
        user_id_label: 'Player ID',
        user_id_placeholder: 'Contoh: 184567890',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Buka profil pemain di pojok kiri atas lobi Arena Breakout lalu salin nomor ID akun Anda.',
        currency_name: 'Bonds',
        is_popular: 0,
        is_new: 1,
        sort_order: 10,
        products: [
          { name: '60 Bonds', nominal: '60', price: 15000, group: 'Top Up Instan' },
          { name: '310 Bonds', nominal: '310', price: 74500, group: 'Top Up Instan' },
          { name: '630 Bonds', nominal: '630', price: 148000, group: 'Top Up Instan', isNew: 1 },
          { name: '1.580 Bonds', nominal: '1580', price: 369000, group: 'Top Up Instan' },
          { name: '3.200 Bonds', nominal: '3200', price: 735000, group: 'Top Up Instan' },
          { name: '6.500 Bonds', nominal: '6500', price: 1465000, group: 'Top Up Instan' }
        ]
      },
      {
        slug: 'clash-of-clans',
        name: 'Clash of Clans',
        publisher: 'Supercell',
        category: 'Strategi',
        description: 'Isi ulang Gems dan Gold Pass Clash of Clans untuk mempercepat pembangunan desa dan membuka skin Hero eksklusif.',
        image_url: '/images/games/clash-of-clans.jpg',
        user_id_label: 'Player Tag',
        user_id_placeholder: 'Contoh: #2PP9Q8YL',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Ketuk bilah profil di pojok kiri atas layar desa Clash of Clans. Salin Player Tag yang diawali tanda # tepat di bawah nama akun Anda.',
        currency_name: 'Gems',
        is_popular: 0,
        is_new: 0,
        sort_order: 11,
        products: [
          { name: '80 Gems', nominal: '80', price: 16000, group: 'Top Up Instan' },
          { name: '500 Gems', nominal: '500', price: 76000, group: 'Top Up Instan' },
          { name: '1.200 Gems', nominal: '1200', price: 152000, group: 'Top Up Instan' },
          { name: '2.500 Gems', nominal: '2500', price: 305000, group: 'Top Up Instan' },
          { name: '6.500 Gems', nominal: '6500', price: 765000, group: 'Top Up Instan' },
          { name: 'Gold Pass', nominal: 'Gold Pass', price: 109000, original: 115000, group: 'Membership & Pass', bestseller: 1 }
        ]
      },
      {
        slug: 'honor-of-kings',
        name: 'Honor of Kings',
        publisher: 'Level Infinite',
        category: 'MOBA',
        description: 'Top up Token Honor of Kings resmi untuk koleksi skin legendaris, Honor Pass, dan event terbaru.',
        image_url: '/images/games/honor-of-kings.jpg',
        user_id_label: 'UID / Player ID',
        user_id_placeholder: 'Contoh: 987654321012',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Buka profil akun Honor of Kings di pojok kiri atas, masuk ke menu Pengaturan > Lihat UID lalu salin UID Anda.',
        currency_name: 'Token',
        is_popular: 1,
        is_new: 1,
        sort_order: 12,
        products: [
          { name: '16 Token', nominal: '16', price: 3500, group: 'Top Up Instan' },
          { name: '80 Token', nominal: '80', price: 15500, group: 'Top Up Instan' },
          { name: '240 Token', nominal: '240', price: 46000, original: 49000, group: 'Top Up Instan', isNew: 1 },
          { name: '400 Token', nominal: '400', price: 76000, group: 'Top Up Instan' },
          { name: '560 Token', nominal: '560', price: 106000, group: 'Top Up Instan' },
          { name: '1.200 Token', nominal: '1200', price: 229000, group: 'Top Up Instan' },
          { name: '2.400 Token', nominal: '2400', price: 455000, group: 'Top Up Instan' }
        ]
      },
      {
        slug: 'wuthering-waves',
        name: 'Wuthering Waves',
        publisher: 'Kuro Games',
        category: 'RPG',
        description: 'Top up Lunites dan Lunite Subscription untuk Wuthering Waves. Pilih server akun Anda dan nikmati pengiriman cepat.',
        image_url: '/images/games/wuthering-waves.jpg',
        user_id_label: 'User ID (UID)',
        user_id_placeholder: 'Contoh: 901234567',
        needs_zone: 1,
        zone_label: 'Pilih Server',
        zone_placeholder: 'Pilih server akun',
        zone_type: 'select',
        zone_options: JSON.stringify(['SEA', 'Asia', 'America', 'Europe', 'HMT']),
        instruction: 'Masuk ke game Wuthering Waves. Nomor UID 9 digit tampil di sudut kanan bawah layar atau di menu Terminal.',
        currency_name: 'Lunites',
        is_popular: 0,
        is_new: 1,
        sort_order: 13,
        products: [
          { name: '60 Lunites', nominal: '60', price: 15500, group: 'Top Up Instan' },
          { name: '300 Lunites', nominal: '300', price: 76000, group: 'Top Up Instan' },
          { name: '980 Lunites', nominal: '980', price: 235000, group: 'Top Up Instan' },
          { name: '1.980 Lunites', nominal: '1980', price: 459000, group: 'Top Up Instan' },
          { name: '3.280 Lunites', nominal: '3280', price: 765000, group: 'Top Up Instan' },
          { name: '6.480 Lunites', nominal: '6480', price: 1525000, group: 'Top Up Instan' },
          { name: 'Lunite Subscription', nominal: 'Subscription', price: 75000, original: 79000, group: 'Membership & Pass', isNew: 1 }
        ]
      },
      {
        slug: 'fc-mobile',
        name: 'FC Mobile',
        publisher: 'Electronic Arts',
        category: 'Olahraga',
        description: 'Top up FC Points dan Star Pass untuk EA SPORTS FC Mobile. Bangun skuad Ultimate Team terbaik Anda sekarang juga.',
        image_url: '/images/games/fc-mobile.jpg',
        user_id_label: 'UID FC Mobile',
        user_id_placeholder: 'Contoh: 845123456789',
        needs_zone: 0,
        zone_label: null,
        zone_placeholder: null,
        zone_type: 'text',
        zone_options: null,
        instruction: 'Buka FC Mobile, ketuk ikon Pengaturan di pojok kanan atas, lalu salin UID yang ditampilkan di bagian kanan atas layar pengaturan.',
        currency_name: 'FC Points',
        is_popular: 0,
        is_new: 1,
        sort_order: 14,
        products: [
          { name: '40 FC Points', nominal: '40', price: 7000, group: 'Top Up Instan' },
          { name: '100 FC Points', nominal: '100', price: 16000, group: 'Top Up Instan' },
          { name: '520 FC Points', nominal: '520', price: 76000, original: 79000, group: 'Top Up Instan', isNew: 1 },
          { name: '1.070 FC Points', nominal: '1070', price: 152000, group: 'Top Up Instan' },
          { name: '2.200 FC Points', nominal: '2200', price: 305000, group: 'Top Up Instan' },
          { name: '5.750 FC Points', nominal: '5750', price: 765000, group: 'Top Up Instan' },
          { name: 'Star Pass Premium', nominal: 'Star Pass', price: 155000, group: 'Membership & Pass', isNew: 1 }
        ]
      }
    ];

    const insertGame = db.prepare(`
      INSERT INTO games (
        slug, name, publisher, category, description, image_url, banner_url,
        user_id_label, user_id_placeholder, needs_zone, zone_label, zone_placeholder,
        zone_type, zone_options, instruction, currency_name,
        is_popular, is_new, is_active, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);

    const insertProduct = db.prepare(`
      INSERT INTO products (
        game_id, name, category_group, nominal_amount, price, original_price,
        is_bestseller, is_new, is_active, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    `);

    for (const g of gamesData) {
      const res = insertGame.run(
        g.slug, g.name, g.publisher, g.category, g.description, g.image_url, null,
        g.user_id_label, g.user_id_placeholder, g.needs_zone, g.zone_label, g.zone_placeholder,
        g.zone_type, g.zone_options, g.instruction, g.currency_name,
        g.is_popular, g.is_new, g.sort_order, now, now
      );
      const gameId = Number(res.lastInsertRowid);
      g.products.forEach((p, idx) => {
        insertProduct.run(
          gameId, p.name, p.group, p.nominal, p.price, p.original || null,
          p.bestseller ? 1 : 0, p.isNew ? 1 : 0, idx + 1, now, now
        );
      });
    }
  }

  console.log('Seed database DIPZ.STORE selesai.');
}

if (require.main === module) {
  seed();
}

module.exports = { seed };

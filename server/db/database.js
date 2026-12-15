const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'dipz_store.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      publisher TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      banner_url TEXT,
      user_id_label TEXT NOT NULL DEFAULT 'User ID',
      user_id_placeholder TEXT NOT NULL DEFAULT 'Masukkan User ID',
      needs_zone INTEGER NOT NULL DEFAULT 0,
      zone_label TEXT DEFAULT 'Zone ID',
      zone_placeholder TEXT DEFAULT 'Masukkan Zone ID',
      zone_type TEXT DEFAULT 'text',
      zone_options TEXT,
      instruction TEXT NOT NULL,
      currency_name TEXT NOT NULL,
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id INTEGER NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category_group TEXT NOT NULL DEFAULT 'Top Up Instan',
      nominal_amount TEXT NOT NULL,
      price INTEGER NOT NULL,
      original_price INTEGER,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL,
      discount_value INTEGER NOT NULL,
      max_discount INTEGER DEFAULT 0,
      min_purchase INTEGER NOT NULL DEFAULT 0,
      usage_limit INTEGER NOT NULL DEFAULT 100,
      used_count INTEGER NOT NULL DEFAULT 0,
      valid_until TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      badge TEXT NOT NULL,
      cta_text TEXT NOT NULL DEFAULT 'Top Up Sekarang',
      cta_link TEXT NOT NULL DEFAULT '/semua-game',
      image_url TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      game_id INTEGER NOT NULL REFERENCES games(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      game_name TEXT NOT NULL,
      product_name TEXT NOT NULL,
      target_user_id TEXT NOT NULL,
      target_zone_id TEXT,
      customer_name TEXT,
      customer_email TEXT,
      customer_phone TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_gateway TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 0,
      subtotal INTEGER NOT NULL,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      admin_fee INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      promo_code TEXT,
      status TEXT NOT NULL DEFAULT 'MENUNGGU_PEMBAYARAN',
      gateway_transaction_id TEXT,
      payment_qr_url TEXT,
      payment_qr_string TEXT,
      payment_va_number TEXT,
      payment_redirect_url TEXT,
      payment_instructions TEXT,
      gateway_raw_response TEXT,
      paid_at TEXT,
      completed_at TEXT,
      expired_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gateway TEXT NOT NULL,
      order_code TEXT,
      event_type TEXT,
      signature_valid INTEGER NOT NULL DEFAULT 0,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_game_id ON products(game_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_order_code ON transactions(order_code);
    CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
  `);
}

initSchema();

module.exports = { db, initSchema, dbPath };

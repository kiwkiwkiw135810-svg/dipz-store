require('dotenv').config();
const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { seed } = require('./db/seed');
const { attachUser } = require('./middleware/auth');

const authRoutes = require('./routes/auth');
const storeRoutes = require('./routes/store');
const transactionRoutes = require('./routes/transactions');
const webhookRoutes = require('./routes/webhooks');
const adminRoutes = require('./routes/admin');

// Pastikan database terinisialisasi & data katalog awal tersedia
seed();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://api.sandbox.midtrans.com',
          'https://api.midtrans.com',
          'https://*.xendit.co'
        ],
        connectSrc: ["'self'"]
      }
    }
  })
);

app.use(
  cors({
    origin: true,
    credentials: true
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(attachUser);

// Rate limiting pada endpoint sensitif
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi.' }
});

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Batas permintaan transaksi tercapai. Silakan coba beberapa saat lagi.' }
});

// File statis gambar & unggahan
app.use('/uploads', express.static(path.join(__dirname, '..', 'public', 'uploads')));
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));

// API Routes
app.get('/api/health', (req, res) => {
  res.json({ success: true, app: 'DIPZ.STORE', status: 'aktif' });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/transactions', orderLimiter, transactionRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/admin', adminRoutes);

// Sajikan hasil build frontend React (dist/)
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Penangan error global
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan pada server DIPZ.STORE.'
  });
});

app.listen(PORT, () => {
  console.log(`Server DIPZ.STORE berjalan di http://localhost:${PORT}`);
});

// Memuat variabel environment dari file .env saat dijalankan secara lokal
require('dotenv').config();
// Mengimpor framework Express untuk membangun server HTTP
const express = require('express');
// Mengimpor middleware CORS agar frontend dapat mengakses API
const cors = require('cors');
// Mengimpor inisialisasi skema & seed database otomatis
const { ensureDatabaseInitialized } = require('./data/initDb');
// Mengimpor pool database untuk pengecekan koneksi healthcheck
const pool = require('./data/config/db');
// Mengimpor rute autentikasi dari lapisan Presentation API
const authRoutes = require('./presentation/api/routes/authRoutes');
// Mengimpor rute soal dari lapisan Presentation API
const questionRoutes = require('./presentation/api/routes/questionRoutes');

// Membuat instance aplikasi server Express
const app = express();
// Mengaktifkan izin akses lintas domain (CORS)
const corsOptions = process.env.CORS_ORIGIN
  ? { origin: process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) }
  : {};
app.use(cors(corsOptions));
// Mengizinkan server membaca request body berformat JSON
app.use(express.json());

// Memastikan tabel dan data soal awal tersedia pada cold start pertama
app.use('/api', async (req, res, next) => {
  if (process.env.AUTO_INIT_DB === 'false') {
    return next();
  }
  try {
    await ensureDatabaseInitialized();
    return next();
  } catch (err) {
    console.error('Database initialization error:', err.message);
    return res.status(500).json({
      message: 'Koneksi atau inisialisasi database gagal',
      detail: err.message
    });
  }
});

// Endpoint pengecekan status server dan database
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Mendaftarkan seluruh rute login di bawah awalan URL /api
app.use('/api', authRoutes);
// Mendaftarkan seluruh rute soal di bawah awalan URL /api
app.use('/api', questionRoutes);

// Menjalankan app.listen hanya saat dijalankan langsung (bukan di Vercel Serverless)
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server 3-Layer berjalan di http://localhost:${PORT}`);
  });
}

// Mengekspor instance app untuk Vercel Serverless Function (/api/index.js)
module.exports = app;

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
// Membaca daftar domain CORS dari env jika diset, atau izinkan semua origin
const corsOptions = process.env.CORS_ORIGIN
  ? { origin: process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) }
  : {};
// Mengaktifkan izin akses lintas domain (CORS) dengan opsi di atas
app.use(cors(corsOptions));
// Mengizinkan server membaca request body berformat JSON
app.use(express.json());

// Memastikan tabel dan data soal awal tersedia pada cold start pertama di Vercel
app.use('/api', async (req, res, next) => {
  // Melewati auto-init bila env AUTO_INIT_DB dimatikan secara eksplisit
  if (process.env.AUTO_INIT_DB === 'false') {
    // Lanjut langsung ke handler route berikutnya
    return next();
  }
  // Memulai proses pengecekan dan pembuatan skema database
  try {
    // Menjalankan inisialisasi tabel dan seed satu kali per instance
    await ensureDatabaseInitialized();
    // Melanjutkan request ke endpoint API yang dituju
    return next();
  } catch (err) {
    // Mencatat pesan error inisialisasi database ke log server
    console.error('Database initialization error:', err.message);
    // Mengembalikan respons error 500 jika koneksi database gagal
    return res.status(500).json({
      message: 'Koneksi atau inisialisasi database gagal',
      detail: err.message
    });
  }
});

// Endpoint pengecekan status server dan koneksi database Railway
app.get('/api/health', async (req, res) => {
  // Menguji koneksi database dengan query ringan
  try {
    // Menjalankan query SELECT 1 ke MySQL
    await pool.query('SELECT 1');
    // Mengirim status sehat jika database terhubung
    res.status(200).json({ status: 'ok', database: 'connected' });
  } catch (err) {
    // Mengirim status error 500 beserta detail pesan jika gagal
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Mendaftarkan seluruh rute login di bawah awalan URL /api
app.use('/api', authRoutes);
// Mendaftarkan seluruh rute soal di bawah awalan URL /api
app.use('/api', questionRoutes);

// Menjalankan app.listen hanya saat dijalankan langsung di lokal (bukan Vercel Serverless)
if (require.main === module) {
  // Membaca port dari environment Railway/Vercel atau default 5000
  const PORT = process.env.PORT || 5000;
  // Menjalankan server HTTP pada port yang ditentukan
  app.listen(PORT, () => {
    // Menampilkan alamat server aktif di terminal
    console.log(`Server 3-Layer berjalan di http://localhost:${PORT}`);
  });
}

// Mengekspor instance app untuk Vercel Serverless Function (/api/index.js)
module.exports = app;

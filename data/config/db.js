// Mengimpor modul path bawaan Node.js untuk membaca lokasi file .env
const path = require('path');
// Mengimpor driver mysql2 berbasis Promise untuk koneksi database
const mysql = require('mysql2/promise');
// Memuat variabel konfigurasi dari file .env di folder utama proyek
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Membangun konfigurasi pool MySQL dari URL Railway atau variabel env lokal
function buildDbConfig() {
  // Mengambil URL koneksi database publik/internal dari environment variable
  const connectionUrl =
    process.env.MYSQL_PUBLIC_URL ||
    process.env.MYSQL_URL ||
    process.env.DATABASE_URL;
  // Menyiapkan opsi dasar pool koneksi agar aman di lingkungan serverless
  const baseConfig = {
    // Menunggu giliran jika seluruh slot koneksi pool sedang dipakai
    waitForConnections: true,
    // Membatasi maksimal 5 koneksi paralel per instance serverless
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 5,
    // Tidak membatasi antrean request yang menunggu koneksi
    queueLimit: 0,
    // Menjaga koneksi TCP tetap hidup untuk mencegah putus mendadak
    enableKeepAlive: true,
    // Memulai keep-alive langsung tanpa jeda awal
    keepAliveInitialDelay: 0
  };

  // Mengaktifkan SSL jika variabel DB_SSL bernilai true
  if (process.env.DB_SSL === 'true') {
    // Mengizinkan sertifikat SSL dari provider cloud database
    baseConfig.ssl = { rejectUnauthorized: false };
  }

  // Memakai parsing URL jika connectionUrl dari Railway tersedia
  if (connectionUrl) {
    // Mengurai string URL koneksi menjadi bagian host, user, password, port, database
    const parsed = new URL(connectionUrl);
    // Mengembalikan objek konfigurasi lengkap hasil parsing URL
    return {
      ...baseConfig,
      // Mengambil nama host server database dari URL
      host: parsed.hostname,
      // Mengambil dan men-decode username database dari URL
      user: decodeURIComponent(parsed.username),
      // Mengambil dan men-decode password database dari URL
      password: decodeURIComponent(parsed.password),
      // Mengambil nama database dengan menghapus tanda slash di awal
      database: parsed.pathname.replace(/^\//, ''),
      // Mengambil nomor port dari URL atau default 3306
      port: Number(parsed.port) || 3306
    };
  }

  // Menggunakan variabel env terpisah jika URL koneksi tidak diset
  return {
    ...baseConfig,
    // Mengambil host dari env lokal/Railway atau default localhost
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    // Mengambil username dari env lokal/Railway atau default root
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    // Mengambil password dari env lokal/Railway atau default kosong
    password: process.env.DB_PASS ?? process.env.MYSQLPASSWORD ?? '',
    // Mengambil nama database dari env lokal/Railway atau default monsakun_db
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'monsakun_db',
    // Mengambil port MySQL dari env atau default 3306
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306
  };
}

// Membuat connection pool agar koneksi ke MySQL stabil dan cepat
const pool = mysql.createPool(buildDbConfig());

// Mengekspor objek pool agar dapat digunakan oleh folder repositories
module.exports = pool;

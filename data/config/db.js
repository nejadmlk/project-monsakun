// Mengimpor modul path bawaan Node.js untuk membaca lokasi file .env
const path = require('path');
// Mengimpor driver mysql2 berbasis Promise untuk koneksi database
const mysql = require('mysql2/promise');
// Memuat variabel konfigurasi dari file .env di folder utama proyek
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Membangun konfigurasi pool MySQL dari MYSQL_URL / DATABASE_URL (Railway)
 * atau variabel DB_* / MYSQL* individual.
 */
function buildDbConfig() {
  const connectionUrl =
    process.env.MYSQL_PUBLIC_URL ||
    process.env.MYSQL_URL ||
    process.env.DATABASE_URL;
  const baseConfig = {
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 5,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
  };

  if (process.env.DB_SSL === 'true') {
    baseConfig.ssl = { rejectUnauthorized: false };
  }

  if (connectionUrl) {
    const parsed = new URL(connectionUrl);
    return {
      ...baseConfig,
      host: parsed.hostname,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      port: Number(parsed.port) || 3306
    };
  }

  return {
    ...baseConfig,
    host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASS ?? process.env.MYSQLPASSWORD ?? '',
    database: process.env.DB_NAME || process.env.MYSQLDATABASE || 'monsakun_db',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306
  };
}

// Membuat connection pool agar koneksi ke MySQL stabil dan cepat
const pool = mysql.createPool(buildDbConfig());

// Mengekspor objek pool agar dapat digunakan oleh folder repositories
module.exports = pool;

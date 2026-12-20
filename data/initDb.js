// Mengimpor pool koneksi MySQL dari konfigurasi database
const pool = require('./config/db');
// Mengimpor data seed awal hasil ekstraksi dari monsakun_db.sql
const {
  seedQuestions,
  seedStudentRankings,
  seedTeachers
} = require('./seedQuestions');

// Menyimpan cache promise inisialisasi agar tidak dijalankan berulang kali
let initPromise = null;

// Membuat tabel jika belum ada dan mengisi data awal bila tabel masih kosong
async function runInitialization({ forceQuestions = false } = {}) {
  // Membuat tabel questions untuk menyimpan daftar soal dan kunci kombinasi
  await pool.query(`
    CREATE TABLE IF NOT EXISTS questions (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      grade TINYINT NOT NULL DEFAULT 4,
      level TINYINT NOT NULL,
      prompt TEXT NOT NULL,
      cards LONGTEXT NOT NULL,
      valid_combinations LONGTEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  // Membuat tabel student_rankings untuk menyimpan skor dan peringkat murid
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_rankings (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      nama_murid VARCHAR(100) NOT NULL,
      level TINYINT NOT NULL DEFAULT 1,
      soal_benar INT NOT NULL DEFAULT 0,
      skor INT NOT NULL DEFAULT 0,
      waktu_update TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY idx_unique_nama_murid (nama_murid)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  // Membuat tabel teachers untuk mencatat nama guru yang login
  await pool.query(`
    CREATE TABLE IF NOT EXISTS teachers (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      UNIQUE KEY idx_unique_teacher_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  // Mengosongkan tabel questions jika dipanggil dari CLI dengan flag --force
  if (forceQuestions) {
    // Menghapus semua baris soal lama sebelum diisi ulang
    await pool.query('TRUNCATE TABLE questions');
  }

  // Mengecek jumlah baris saat ini pada tabel questions
  const [qRows] = await pool.query('SELECT COUNT(*) AS total FROM questions');
  // Mengisi 39 soal awal jika tabel questions masih kosong
  if (Number(qRows[0]?.total || 0) === 0 && seedQuestions.length > 0) {
    // Memetakan setiap objek soal menjadi array kolom untuk bulk insert
    const values = seedQuestions.map((q) => [
      q.id,
      q.grade,
      q.level,
      q.prompt,
      JSON.stringify(q.cards),
      JSON.stringify(q.valid_combinations)
    ]);

    // Menyisipkan seluruh data soal awal ke tabel questions
    await pool.query(
      'INSERT IGNORE INTO questions (id, grade, level, prompt, cards, valid_combinations) VALUES ?',
      [values]
    );
  }

  // Mengecek jumlah baris saat ini pada tabel student_rankings
  const [rRows] = await pool.query('SELECT COUNT(*) AS total FROM student_rankings');
  // Mengisi data ranking awal jika tabel student_rankings masih kosong
  if (Number(rRows[0]?.total || 0) === 0 && seedStudentRankings.length > 0) {
    // Memetakan setiap objek ranking menjadi array kolom untuk bulk insert
    const rankingValues = seedStudentRankings.map((r) => [
      r.id,
      r.nama_murid,
      r.level,
      r.soal_benar,
      r.skor,
      r.waktu_update
    ]);

    // Menyisipkan seluruh data ranking awal ke tabel student_rankings
    await pool.query(
      'INSERT IGNORE INTO student_rankings (id, nama_murid, level, soal_benar, skor, waktu_update) VALUES ?',
      [rankingValues]
    );
  }

  // Mengecek jumlah baris saat ini pada tabel teachers
  const [tRows] = await pool.query('SELECT COUNT(*) AS total FROM teachers');
  // Mengisi data guru awal jika tabel teachers masih kosong
  if (Number(tRows[0]?.total || 0) === 0 && seedTeachers.length > 0) {
    // Memetakan setiap objek guru menjadi array kolom untuk bulk insert
    const teacherValues = seedTeachers.map((t) => [t.id, t.name]);

    // Menyisipkan seluruh data guru awal ke tabel teachers
    await pool.query(
      'INSERT IGNORE INTO teachers (id, name) VALUES ?',
      [teacherValues]
    );
  }
}

// Menjamin inisialisasi skema & seed hanya berjalan sekali per proses/instance
function ensureDatabaseInitialized() {
  // Membuat promise inisialisasi baru hanya jika belum ada yang berjalan
  if (!initPromise) {
    // Mereset cache promise jika gagal agar request berikutnya bisa mencoba ulang
    initPromise = runInitialization().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  // Mengembalikan promise inisialisasi yang aktif
  return initPromise;
}

// Menjalankan inisialisasi langsung saat file dipanggil lewat CLI (npm run db:init)
if (require.main === module) {
  // Mengecek apakah pengguna menambahkan argumen --force di terminal
  const forceQuestions = process.argv.includes('--force');
  // Menjalankan proses pembuatan tabel dan pengisian data seed
  runInitialization({ forceQuestions })
    .then(() => {
      // Menampilkan pesan sukses setelah proses selesai
      console.log('Inisialisasi tabel dan seed data berhasil.');
      // Menutup seluruh koneksi pool agar proses Node.js berhenti bersih
      return pool.end();
    })
    .catch((err) => {
      // Menampilkan pesan kesalahan ke terminal bila gagal
      console.error('Gagal menginisialisasi database:', err.message);
      // Menghentikan proses dengan kode exit error 1
      process.exit(1);
    });
}

// Mengekspor fungsi ensureDatabaseInitialized untuk dipakai oleh middleware server.js
module.exports = { ensureDatabaseInitialized };

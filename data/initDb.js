const pool = require('./config/db');
const seedQuestions = require('./seedQuestions');

let initPromise = null;

/**
 * Membuat tabel MySQL jika belum ada dan mengisi 30 soal awal bila tabel questions masih kosong.
 */
async function runInitialization() {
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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS teachers (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      UNIQUE KEY idx_unique_teacher_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  const [rows] = await pool.query('SELECT COUNT(*) AS total FROM questions');
  const totalQuestions = Number(rows[0]?.total || 0);

  if (totalQuestions === 0) {
    const values = seedQuestions.map((q) => [
      q.id,
      q.grade,
      q.level,
      q.prompt,
      JSON.stringify(q.cards),
      JSON.stringify(q.valid_combinations)
    ]);

    await pool.query(
      'INSERT IGNORE INTO questions (id, grade, level, prompt, cards, valid_combinations) VALUES ?',
      [values]
    );
  }
}

/**
 * Menjamin inisialisasi skema & seed hanya berjalan sekali per proses/instance.
 * Jika terjadi kegagalan koneksi sementara, cache promise di-reset agar request berikutnya bisa mencoba ulang.
 */
function ensureDatabaseInitialized() {
  if (!initPromise) {
    initPromise = runInitialization().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

if (require.main === module) {
  ensureDatabaseInitialized()
    .then(() => {
      console.log('Inisialisasi tabel dan seed soal berhasil.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Gagal menginisialisasi database:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseInitialized };

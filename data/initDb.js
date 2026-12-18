const pool = require('./config/db');
const {
  seedQuestions,
  seedStudentRankings,
  seedTeachers
} = require('./seedQuestions');

let initPromise = null;

/**
 * Membuat tabel MySQL jika belum ada dan mengisi data awal dari data/monsakun_db.sql
 * bila tabel masih kosong (atau mengganti soal saat dipaksa via CLI --force).
 */
async function runInitialization({ forceQuestions = false } = {}) {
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

  if (forceQuestions) {
    await pool.query('TRUNCATE TABLE questions');
  }

  const [qRows] = await pool.query('SELECT COUNT(*) AS total FROM questions');
  if (Number(qRows[0]?.total || 0) === 0 && seedQuestions.length > 0) {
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

  const [rRows] = await pool.query('SELECT COUNT(*) AS total FROM student_rankings');
  if (Number(rRows[0]?.total || 0) === 0 && seedStudentRankings.length > 0) {
    const rankingValues = seedStudentRankings.map((r) => [
      r.id,
      r.nama_murid,
      r.level,
      r.soal_benar,
      r.skor,
      r.waktu_update
    ]);

    await pool.query(
      'INSERT IGNORE INTO student_rankings (id, nama_murid, level, soal_benar, skor, waktu_update) VALUES ?',
      [rankingValues]
    );
  }

  const [tRows] = await pool.query('SELECT COUNT(*) AS total FROM teachers');
  if (Number(tRows[0]?.total || 0) === 0 && seedTeachers.length > 0) {
    const teacherValues = seedTeachers.map((t) => [t.id, t.name]);

    await pool.query(
      'INSERT IGNORE INTO teachers (id, name) VALUES ?',
      [teacherValues]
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
  const forceQuestions = process.argv.includes('--force');
  runInitialization({ forceQuestions })
    .then(() => {
      console.log('Inisialisasi tabel dan seed data berhasil.');
      return pool.end();
    })
    .catch((err) => {
      console.error('Gagal menginisialisasi database:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseInitialized };

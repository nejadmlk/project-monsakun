# Panduan Lengkap Deploy Online (Railway MySQL + Vercel)

Proyek **Monsakun** ini sudah dikonfigurasi untuk berjalan secara full-stack:
- **Frontend**: React + Vite (`presentation/ui`) -> dibuild menjadi file statis di `presentation/ui/dist`
- **Backend API**: Express (`server.js` + `api/index.js`) -> berjalan sebagai Serverless Function di `/api/*`
- **Database**: MySQL di **Railway**

---

## Ringkasan Alur Deploy
1. Buat database **MySQL** di Railway dan ambil **`MYSQL_PUBLIC_URL`**.
2. *(Opsional)* Tes koneksi database Railway dan seed tabel dari komputer lokal.
3. Push proyek `project-monsakun` ke **GitHub**.
4. Import repo GitHub ke **Vercel**, isi Environment Variable `MYSQL_URL`, lalu **Deploy**.
5. Uji endpoint `/api/health` dan seluruh fitur aplikasi.

---

## Bagian 1: Siapkan Database MySQL di Railway

1. Buka [https://railway.com](https://railway.com) dan login (disarankan menggunakan akun GitHub).
2. Di dashboard Railway, klik **New Project** -> pilih **Database** -> pilih **Add MySQL**.
3. Tunggu beberapa detik sampai status service MySQL berubah menjadi **Online** (hijau).
4. Klik service **MySQL** tersebut -> buka tab **Settings** -> scroll ke bagian **Networking**.
5. Karena database Railway bersifat private secara default, aktifkan akses publiknya:
   - Klik **Public Networking** / **TCP Proxy** -> masukkan port **`3306`** (atau klik **Add Public Access**).
   - Railway akan membuat domain publik & port eksternal (misalnya `autorack.proxy.rlwy.net:41234`).
6. Setelah itu buka tab **Variables** (refresh halaman jika belum muncul), lalu salin nilai **`MYSQL_PUBLIC_URL`**:
   - Bentuknya seperti ini:
     ```text
     mysql://root:AbCdEfGhIjKlMnOp@autorack.proxy.rlwy.net:41234/railway
     ```
   - Jika `MYSQL_PUBLIC_URL` tetap belum muncul, Anda bisa menyusunnya sendiri dari **TCP Proxy** (di tab Settings -> Networking) dan **Variables**:
     `mysql://root:<MYSQL_ROOT_PASSWORD>@<HOST_PROXY>:<PORT_PROXY>/<MYSQL_DATABASE>`
   - **PENTING**: Pastikan host-nya berakhiran **`.proxy.rlwy.net`** (publik), **BUKAN** `mysql.railway.internal`.
   - Kenapa? Karena Vercel berjalan di luar jaringan internal Railway, sehingga tidak bisa mengakses domain `.railway.internal`.

> **Bagaimana dengan tabel dan 39 soal dari `data/monsakun_db.sql`?**
> Anda **tidak wajib** meng-import file `.sql` secara manual. Saat API di Vercel (atau backend lokal) pertama kali menerima request ke `/api/*`, `data/initDb.js` akan otomatis:
> 1. Membuat tabel `questions`, `student_rankings`, dan `teachers` jika belum ada.
> 2. Mengisi 39 soal awal ke tabel `questions` (beserta data awal `student_rankings` dan `teachers`) jika tabel masih kosong.

---

## Bagian 2: Tes Koneksi ke Railway dari Komputer Lokal (Opsional)

Langkah ini sangat disarankan untuk memastikan URL database Railway valid sebelum deploy ke Vercel.

1. Buka PowerShell atau Command Prompt di folder proyek:
   ```powershell
   cd c:\Users\VICTUS\Downloads\project-monsakun
   ```
2. Buka file `.env` (atau salin dari `.env.example`), lalu isi `MYSQL_URL` dengan nilai `MYSQL_PUBLIC_URL` dari Railway:
   ```env
   MYSQL_URL=mysql://root:PASSWORD_ANDA@HOST.proxy.rlwy.net:PORT/railway
   ```
   *(Jangan lupa kembalikan `.env` ke setting lokal jika masih ingin pakai MySQL XAMPP nanti, dan jangan pernah commit `.env` ke GitHub.)*
3. Jalankan script inisialisasi tabel & seed 39 soal:
   - Jika di PowerShell muncul error `npm.ps1 cannot be loaded`, gunakan `npm.cmd`:
   ```powershell
   npm.cmd run db:init
   ```
   Jika berhasil, muncul pesan:
   ```text
   Inisialisasi tabel dan seed soal berhasil.
   ```
4. Anda juga bisa cek datanya langsung di dashboard Railway: klik service **MySQL** -> tab **Database** -> **Data**, lalu lihat tabel `questions` sudah berisi 39 baris soal.

---

## Bagian 3: Upload Proyek ke GitHub

> **Catatan Penting**: Pastikan Anda menjalankan `git init` **di dalam folder `project-monsakun`**, bukan di folder `C:\Users\VICTUS`.

1. Buat repository baru (kosong, tanpa README/gitignore) di [GitHub](https://github.com/new), misalnya bernama `project-monsakun`.
2. Di terminal, pastikan posisi folder benar lalu inisialisasi Git:
   ```powershell
   cd c:\Users\VICTUS\Downloads\project-monsakun
   git init
   git branch -M main
   ```
3. Cek file yang akan di-commit:
   ```powershell
   git status
   ```
   Pastikan **TIDAK ADA** `node_modules/`, `presentation/ui/node_modules/`, `presentation/ui/dist/`, atau `.env` di daftar file yang akan di-commit (file `.gitignore` sudah memfilternya otomatis).
4. Commit dan push ke GitHub:
   ```powershell
   git add .
   git commit -m "Setup project for Vercel and Railway MySQL deployment"
   git remote add origin https://github.com/USERNAME_GITHUB_ANDA/project-monsakun.git
   git push -u origin main
   ```

---

## Bagian 4: Deploy ke Vercel (Frontend + Backend Sekaligus)

1. Buka [https://vercel.com](https://vercel.com) dan login menggunakan akun GitHub.
2. Klik **Add New...** -> **Project**.
3. Pilih repository `project-monsakun` lalu klik **Import**.
4. Pada halaman konfigurasi **Configure Project**:
   - **Framework Preset**: biarkan default (konfigurasi build sudah diatur di `vercel.json`).
   - **Root Directory**: biarkan `./` (root folder proyek, **jangan** diubah ke `presentation/ui`).
   - **Build and Output Settings**: biarkan default karena `vercel.json` sudah mengatur:
     - Install Command: `npm install && npm --prefix presentation/ui install --include=dev`
     - Build Command: `npm --prefix presentation/ui run build`
     - Output Directory: `presentation/ui/dist`
5. Buka bagian **Environment Variables**, lalu tambahkan:
   - **Name**: `MYSQL_URL`
   - **Value**: tempel `MYSQL_PUBLIC_URL` dari Railway (yang formatnya `mysql://root:...@...proxy.rlwy.net:PORT/railway`)
   - **Environments**: pastikan tercentang `Production`, `Preview`, dan `Development`.
   - Klik **Add**.
6. Klik tombol **Deploy** dan tunggu proses install & build selesai (sekitar 1–2 menit).

---

## Bagian 5: Verifikasi & Uji Coba Aplikasi Online

Setelah Vercel menampilkan status **Ready** dan memberikan domain (misalnya `https://project-monsakun.vercel.app`):

1. **Cek API & Koneksi Database**:
   Buka di browser:
   ```text
   https://project-monsakun.vercel.app/api/health
   ```
   Jika sukses, akan tampil:
   ```json
   {"status":"ok","database":"connected"}
   ```
   *(Mengakses `/api/health` juga otomatis memicu pembuatan tabel dan seeding 39 soal jika belum dijalankan di Bagian 2.)*

2. **Cek Halaman Aplikasi**:
   Buka `https://project-monsakun.vercel.app`:
   - **Login Murid**: masukkan nama bebas + password bebas -> pilih Level 1/2/3 -> pastikan soal muncul dan saat benar skor bertambah.
   - **Ranking**: buka halaman ranking -> pastikan nama murid dan skor tampil dari database Railway.
   - **Login Guru (Admin)**: masukkan nama guru + password `admin123` -> coba tambah soal baru -> pastikan soal tersimpan di Railway MySQL.

---

## Bagian 6: Troubleshooting Error yang Sering Terjadi

1. **`getaddrinfo ENOTFOUND mysql.railway.internal`**
   - **Penyebab**: Anda mengisi `MYSQL_URL` di Vercel dengan URL internal Railway (`mysql.railway.internal`), bukan URL publik.
   - **Solusi**: Ambil **`MYSQL_PUBLIC_URL`** dari Railway (host berakhiran `.proxy.rlwy.net`), update `MYSQL_URL` di **Vercel -> Settings -> Environment Variables**, lalu wajib klik **Deployments -> titik tiga (...) -> Redeploy**.

2. **Perubahan Environment Variable di Vercel tidak langsung berefek**
   - **Penyebab**: Vercel tidak otomatis me-rebuild/restart deployment lama ketika Env Var diubah.
   - **Solusi**: Setelah menambah atau mengubah Environment Variable di Vercel, selalu lakukan **Redeploy** dari tab **Deployments**.

3. **Error `404: NOT_FOUND` saat memanggil `/api/login` atau `/api/health`**
   - **Penyebab**: **Root Directory** di Vercel terpasang ke `presentation/ui`, bukan `./`.
   - **Solusi**: Di **Vercel -> Settings -> Build and Deployment -> Root Directory**, kosongkan / set ke `./`, lalu Redeploy.

4. **Database timeout / `Access denied for user`**
   - **Penyebab**: Password, host, atau port pada `MYSQL_URL` salah copy (ada spasi di awal/akhir), atau database MySQL di Railway sedang sleep/paused.
   - **Solusi**: Pastikan service MySQL di Railway berstatus **Online**, copy ulang `MYSQL_PUBLIC_URL` tanpa spasi, update di Vercel, lalu Redeploy.

5. **Error di PowerShell lokal: `npm.ps1 cannot be loaded because running scripts is disabled`**
   - **Solusi**: Gunakan `npm.cmd` (contoh: `npm.cmd run build`, `npm.cmd run db:init`, `npm.cmd start`) atau jalankan perintah lewat Command Prompt (`cmd`).

---

## Bagian 7 (Opsional): Alternatif Jika Backend Ingin Di-host di Railway (Terpisah dari Vercel)

Konfigurasi utama di atas sudah menaruh Frontend + Backend di Vercel agar cukup 1 deploy. Namun, jika suatu saat Anda ingin memisah **Backend Express di Railway** dan **Frontend React saja di Vercel**:

1. **Di Railway (Backend Express)**:
   - Tambahkan service baru dari repo GitHub `project-monsakun` di project yang sama dengan MySQL.
   - Set **Start Command**: `npm start`
   - Di tab **Variables** service backend, tambahkan reference variable dari service MySQL Railway:
     - `MYSQL_URL=${{MySQL.MYSQL_URL}}` (boleh pakai internal URL karena sesama Railway)
   - Generate domain publik di tab **Settings -> Networking -> Generate Domain** (misalnya `https://monsakun-api.up.railway.app`).
2. **Di Vercel (Frontend saja)**:
   - Set **Root Directory** ke `presentation/ui`.
   - Tambahkan Environment Variable:
     - `VITE_API_URL=https://monsakun-api.up.railway.app/api`
   - Deploy ulang Vercel.

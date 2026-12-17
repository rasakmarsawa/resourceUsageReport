# AGENTS.md
**Panduan & Aturan Pengerjaan Proyek — Rekap Pemakaian Bahan Mingguan per Mesin**

Dokumen ini adalah acuan wajib bagi AI Agent dalam mengimplementasikan sistem sesuai spesifikasi pada `fsd.md`. Agent **wajib** bekerja secara bertahap (per fase), memverifikasi setiap langkah, dan melakukan *push* ke GitHub sebelum melanjutkan secara otomatis (*autorun*) ke fase berikutnya.

---

## 1. Aturan Utama & Guardrail Anti-Slop (Mandatory Rules)

1. **Kerjakan Per Fase Secara Berurutan (Autorun):**
   * Agent dilarang melompati fase atau menggabungkan dua fase sekaligus dalam satu siklus kerja.
   * Agent diperbolehkan lanjut **secara otomatis (*autorun*)** ke fase berikutnya segera setelah fase saat ini selesai, lulus verifikasi, dan berhasil di-*push* ke GitHub.

2. **Orientasi Git di Awal Fase & Pembacaan File Selektif:**
   * Di awal setiap fase (terutama saat memulai sesi baru), jalankan:
     ```bash
     git status
     git log -n 5 --oneline
     ```
     untuk memastikan posisi fase terakhir dan tidak ada perubahan yang tertinggal.
   * Saat mengerjakan fase, baca file langsung **hanya** untuk file yang relevan dengan fase tersebut (jangan membaca seluruh repository).

3. **Wajib Periksa & Update `.gitignore` Sebelum Push:**
   * Sebelum menjalankan `git add` / `git commit` / `git push`, Agent **wajib** memeriksa dan memperbarui `.gitignore` agar file sementara, hasil build, dependency, atau file sensitif tidak ikut masuk ke repository (misalnya: `node_modules/`, `dist/`, `.env`, `*.log`, serta file database lokal sementara bila tidak diminta untuk di-commit).
   * Jalankan `git status` dan `git diff --stat` untuk memastikan hanya file yang relevan dengan fase saat ini yang akan di-commit.

4. **Wajib Commit & Push ke GitHub di Setiap Akhir Fase (HANYA Branch `/dev`):**
   * Semua `git push` **hanya boleh dilakukan ke branch `dev`** (atau branch dengan awalan `dev/...` jika diminta). **Dilarang keras** melakukan *push* langsung ke branch `main` atau `master`.
   * Sebelum commit & push, pastikan branch aktif sudah benar dengan `git branch --show-current` (jika belum di branch `dev`, pindah atau buat branch terlebih dahulu dengan `git checkout -b dev` atau `git checkout dev`).
   * **Standar Pesan Commit (Wajib Jelas & Detail):**
     * Dilarang menulis pesan commit satu baris yang terlalu singkat atau umum (seperti `"update"`, `"fix"`, atau `"done phase 1"`).
     * Gunakan format *Conventional Commits* dengan **judul yang deskriptif** dan **body commit berisi poin-poin detail** mengenai file yang dibuat/diubah, logika yang ditambahkan, serta hasil verifikasi:
       ```bash
       git commit -m "<type>(phase-X): <ringkasan jelas>" -m "- <detail perubahan 1>
       - <detail perubahan 2>
       - Verifikasi: <perintah yang dijalankan & hasilnya>"
       ```
   * Setelah seluruh tugas dalam satu fase selesai, lulus verifikasi, dan `.gitignore` sudah dipastikan rapi, Agent **wajib** menjalankan:
     ```bash
     git add .
     git commit -m "<judul>" -m "<detail perubahan>"
     git push origin dev
     ```
   * Jika *push* gagal (misalnya belum ada *remote* atau perlu autentikasi), Agent harus **berhenti** dan melaporkannya kepada user.

5. **Verifikasi Wajib Sebelum Commit (Auto-Check):**
   * Sebelum melakukan *commit & push*, Agent wajib menjalankan pengecekan otomatis sesuai fase (misalnya `npx tsc --noEmit`, `npm run build`, atau uji skrip CLI/API).
   * Jika ada error, Agent wajib memperbaiki error tersebut terlebih dahulu sampai bersih—dilarang lanjut ke fase berikutnya dengan build/tipe yang rusak.

6. **Larangan Over-Engineering & Dead Code:**
   * Tulis kode seminimal mungkin yang bersih dan langsung memenuhi spesifikasi `fsd.md`.
   * Dilarang menambahkan library tambahan, abstraksi berlapis, helper yang tidak terpakai, file konfigurasi ekstra, atau komentar panjang yang tidak perlu.

7. **Kepatuhan Ketat pada TypeScript:**
   * Dilarang menggunakan tipe `any` sembarangan atau membungkam error menggunakan `@ts-ignore` / `@ts-nocheck` / `// eslint-disable`. Definisikan interface/type yang jelas dan akurat.

8. **Batasan Edit & Stabilitas Antar Fase:**
   * Sentuh hanya file yang relevan dengan fase saat ini.
   * Jangan menulis ulang atau merombak file yang sudah stabil dari fase sebelumnya kecuali memang diperlukan oleh kebutuhan fase berjalan.

9. **Format Laporan Singkat di Akhir Setiap Fase:**
   * Sebelum melanjutkan *autorun* ke fase berikutnya, cetak ringkasan 3–5 baris berisi:
     * **Fase selesai:** nomor & nama fase.
     * **File diubah/dibuat:** daftar singkat path file.
     * **Verifikasi:** perintah yang dijalankan & hasilnya.
     * **Git:** branch aktif (`dev`), status `.gitignore`, pesan commit & status `git push origin dev` (beserta commit hash jika tersedia).

10. **Kepatuhan Penuh Terhadap `fsd.md`:**
    * **Stack Wajib:** TypeScript, `danfojs-node`, `better-sqlite3`, Express.js, React, AdminLTE, DataTables.
    * **Kebijakan Data:**
      * `TRIAL` tetap disimpan di database (`raw_data`) dengan kolom `is_trial = 1`, dan **di-*exclude*** (`WHERE is_trial = 0`) saat agregasi.
      * `M4` dihitung apa adanya (*as-is*), tanpa pembagian `1000`.
      * `RETUR` mengurangi total pemakaian (`-jumlah`), `AMBIL` menambah (`+jumlah`).
      * Shift 3 (`23:00–06:59`) yang lewat tengah malam mundur 1 hari (`shift_business_date = tanggal - 1`).
      * CLI melakukan *append* tanpa duplikasi (`INSERT OR IGNORE` dengan `no_bukti` sebagai `PRIMARY KEY`), lalu menghitung ulang dari seluruh isi tabel `raw_data`.

11. **Jangan Sentuh File Non-Teknis / Uji Coba Mandiri:**
    * Jangan membuat `CATATAN.md`, transkrip video, atau skenario uji coba akhir yang akan dikerjakan mandiri oleh user, kecuali diminta secara eksplisit.

---

## 2. Rencana Pengerjaan Per Fase

### Fase 1: Inisialisasi Proyek & Struktur Direktori
**Tujuan:** Menyiapkan pondasi proyek TypeScript dan dependensi dasar.
* Inisialisasi `package.json`, `tsconfig.json`, dan `.gitignore` (abaikan `node_modules/`, `dist/`, `.env`, `*.log`, dan file hasil generate sementara).
* Install dependensi utama (`better-sqlite3`, `danfojs-node`, `express`, `cors`, serta `@types/*` terkait).
* Buat kerangka direktori sesuai `fsd.md`: `data/`, `src/db/`, `src/services/`, `src/server/`, `src/cli/`, `src/client/`.
* **Verifikasi:** `npx tsc --noEmit` berjalan tanpa error.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`chore(phase-1): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.

### Fase 2: Database Layer (SQLite)
**Tujuan:** Membangun koneksi database, skema tabel, dan *seed* master shift.
* Buat `src/db/connection.ts` untuk inisialisasi koneksi `better-sqlite3` ke `data/database.sqlite`.
* Buat `src/db/schema.ts` untuk membuat tabel `shift_period` dan `raw_data` (lengkap dengan kolom `is_trial` dan `no_bukti` sebagai `PRIMARY KEY`).
* Lakukan *seed* otomatis data `shift_period` (`Shift 1`, `Shift 2`, `Shift 3`) jika tabel masih kosong.
* **Verifikasi:** Jalankan skrip inisialisasi DB dan pastikan kedua tabel beserta *seed* data `shift_period` terbentuk.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`feat(phase-2): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.

### Fase 3: Modul Impor DataFrame (`danfojs-node`) & Agregasi
**Tujuan:** Membangun logika inti pengolahan CSV dan perhitungan rekap mingguan.
* Buat `src/services/importer.ts`:
  * Baca CSV dengan `danfojs-node`.
  * Validasi keberadaan file, header 7 kolom wajib, serta format dasar `tanggal`, `jam`, dan `jumlah`.
  * Deduplikasi `no_bukti` di DataFrame.
  * Hitung kolom `is_trial` (`1` jika `keterangan` mengandung `trial` secara *case-insensitive*, selain itu `0`).
  * Mapping `shift_name`, `shift_start_time`, `shift_end_time`, dan `shift_business_date` dari `shift_period`.
  * Simpan ke SQLite dengan transaksi `INSERT OR IGNORE` (*append* tanpa duplikasi).
* Buat `src/services/aggregator.ts`:
  * Query seluruh baris di `raw_data` dengan filter `WHERE is_trial = 0`.
  * Hitung nilai efektif (`AMBIL` positif, `RETUR` negatif).
  * Konversi `shift_business_date` ke `minggu_mulai` (hari Senin, `YYYY-MM-DD`).
  * *Group by* `(minggu_mulai, mesin)` dan urutkan secara `ASC`.
  * Format `pemakaian_ton` menjadi tepat 3 angka di belakang titik desimal (`.toFixed(3)`).
* **Verifikasi:** `npx tsc --noEmit` bersih dan impor `data/pemakaian_bahan.csv` berhasil memasukkan baris ke `raw_data` (termasuk `is_trial = 1`) tanpa error.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`feat(phase-3): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.

### Fase 4: CLI Script (`npm run laporan`)
**Tujuan:** Menyediakan perintah terminal untuk impor + ekspor CSV otomatis.
* Buat `src/cli/laporan.ts` yang menerima argumen `input.csv output.csv`.
* Panggil `importer` (*append* tanpa duplikasi) lalu `aggregator` (hitung seluruh baris di SQLite).
* Pastikan direktori tujuan `output.csv` dibuat jika belum ada.
* Tulis output CSV dengan format persis:
  ```csv
  minggu_mulai, mesin, pemakaian_ton
  ```
* Daftarkan skrip `"laporan"` di `package.json`.
* **Verifikasi:** Jalankan `npm run laporan data/pemakaian_bahan.csv output.csv` dan cek format serta urutan file hasilnya.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`feat(phase-4): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.

### Fase 5: Backend REST API (Express.js)
**Tujuan:** Menghubungkan frontend React langsung dengan database SQLite.
* Buat `src/server/index.ts` menggunakan Express.js + CORS.
* Implementasikan *endpoint* `GET /api/rekap` yang memanggil `aggregator.ts` dan mengembalikan JSON array berisi `minggu_mulai`, `mesin`, dan `pemakaian_ton`.
* Tambahkan skrip `"server"` di `package.json`.
* **Verifikasi:** `npx tsc --noEmit` bersih dan uji `GET /api/rekap` mengembalikan JSON sesuai format di `fsd.md`.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`feat(phase-5): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.

### Fase 6: Frontend React (AdminLTE + DataTables)
**Tujuan:** Membangun halaman web tunggal untuk menampilkan rekap mingguan per mesin.
* Setup React + Vite (atau bundler TypeScript ringan) dan integrasikan aset **AdminLTE** serta **DataTables**.
* Buat `src/client/App.tsx`:
  * Gunakan kerangka AdminLTE (`content-wrapper` → `card` → `card-header` & `card-body`).
  * Judul card: **Rekap Pemakaian Bahan Mingguan per Mesin**.
  * Ambil data dari `GET /api/rekap`.
  * Render tabel **DataTables** dengan 3 kolom: `minggu_mulai`, `mesin`, dan `pemakaian_ton` (rata kanan, 3 angka desimal).
  * Aktifkan *default order* (`minggu_mulai` ASC, `mesin` ASC), *Search*, *Pagination*, dan *Sorting*.
* **Verifikasi:** Pastikan `npm run build` / build frontend berhasil tanpa error TypeScript maupun console.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`feat(phase-6): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.

### Fase 7: Integrasi Akhir & Rapikan README.md Teknis
**Tujuan:** Memastikan seluruh komponen berjalan mulus dari *clone* baru.
* Periksa `package.json` agar semua perintah (`npm run laporan`, `npm run server`, `npm run dev` / `build`) mudah dijalankan.
* Buat/perbarui `README.md` khusus cara instalasi dan menjalankan proyek dari awal (*clone* baru).
* **Verifikasi:** Pastikan `npx tsc --noEmit` dan `npm run build` bersih serta seluruh fase sudah ter-*push*.
* **Git:** pastikan di branch `dev`, periksa `.gitignore`, `git status`, `git diff --stat` → commit dengan pesan jelas & detail (`docs(phase-7): ...`) beserta daftar perubahan & hasil verifikasi → `git push origin dev`.
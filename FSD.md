# Functional Specification Document (FSD)
**Sistem Rekapitulasi Pemakaian Bahan Mingguan per Mesin — PT Prima Copper Industri**

---

## 1. Tujuan & Ruang Lingkup
Membangun alat bantu otomatis bagi Supervisor Produksi (Pak Dedi) untuk merekap pemakaian bahan baku per mesin setiap minggu (Senin–Minggu) dari file CSV `pemakaian_bahan.csv` yang sebelumnya dihitung secara manual dan memakan waktu setengah hari.

### A. Komponen yang Dibangun (In-Scope)
* **Modul Impor CSV ke SQLite:** Dibangun menggunakan TypeScript dengan pendekatan DataFrame (`danfojs-node`) dan database `better-sqlite3`.
* **Backend API (Express.js):** Menyediakan *endpoint* REST API untuk menghubungkan frontend React langsung dengan database SQLite.
* **Halaman Web React (Single Page):** Menggunakan template **AdminLTE** dan tabel **DataTables** untuk menampilkan rekap mingguan per mesin.
* **CLI Script:** Perintah `npm run laporan input.csv output.csv` yang melakukan *append* data baru ke SQLite (tanpa duplikasi), lalu menghasilkan file CSV rekap dari seluruh data yang ada di database.

### B. Di Luar Ruang Lingkup (Out-of-Scope)
* Sistem autentikasi/login pengguna.
* Deployment ke server produksi.
* Fitur pelaporan historis terkunci (cukup dijelaskan secara konseptual/lisan pada video demo ke-4).

---

## 2. Arsitektur & Stack Teknologi

| Lapisan | Teknologi | Keterangan |
| :--- | :--- | :--- |
| Bahasa | TypeScript | Digunakan pada CLI, modul impor, backend API, dan frontend React |
| Pemrosesan Data | `danfojs-node` | Library DataFrame bergaya `pandas` (alternatif: `nodejs-polars` / `arquero`) |
| Database | SQLite (`better-sqlite3`) | Penyimpanan lokal sinkron dan cepat |
| Backend API | Express.js | Menghubungkan React langsung ke SQLite via REST API |
| Frontend Framework | React | Satu halaman (*single page*) untuk menampilkan rekap |
| UI Template | AdminLTE | Kerangka dashboard sederhana (`content-wrapper`, `card`) |
| Komponen Tabel | DataTables | Fitur *search*, *sorting*, dan *pagination* otomatis |

### Contoh Struktur Direktori Proyek
```text
├── data/
│   ├── database.sqlite          # File database SQLite lokal
│   └── pemakaian_bahan.csv      # Data input awal
├── src/
│   ├── db/
│   │   ├── connection.ts        # Inisialisasi koneksi better-sqlite3
│   │   └── schema.ts            # Pembuatan tabel shift_period & raw_data + seed
│   ├── services/
│   │   ├── importer.ts          # Logika DataFrame (danfojs-node) -> append SQLite
│   │   └── aggregator.ts        # Query agregasi mingguan (minggu_mulai, mesin, pemakaian_ton)
│   ├── server/
│   │   └── index.ts             # Server Express.js (endpoint GET /api/rekap)
│   ├── cli/
│   │   └── laporan.ts           # Entry point untuk `npm run laporan input.csv output.csv`
│   └── client/
│       ├── App.tsx              # Halaman tunggal React + AdminLTE + DataTables
│       └── main.tsx             # Entry point React
├── package.json
└── tsconfig.json
```

---

## 3. Daftar Asumsi Bisnis & Penanganan Data

Berikut adalah rangkuman asumsi berdasarkan analisis awal dan keputusan bisnis yang ditetapkan:

| No | Pertanyaan untuk Pak Dedi | Asumsi / Keputusan | Dasar Asumsi | Dampak Jika Asumsi Salah |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Apakah ada file output dari perhitungan manual sebelumnya? | **Ada**, Pak Dedi akan memberikan file tersebut sebagai pembanding (*baseline*). | Beliau menyatakan sudah biasa menghitung manual sebelumnya. | Tidak mengubah kode, hanya menghilangkan referensi validasi akhir. |
| 2 | Pengambilan bahan tanggal 02 Jan jam 02.00 dihitung ke 01 Jan atau 02 Jan? | Dihitung ke **01 Jan** (mengikuti tanggal mulai Shift 3). | Shift 3 (`23:00` sampai sebelum `07:00`) yang lewat tengah malam tetap masuk ke tanggal mulai shift. | Total pemakaian pada tanggal tersebut dan H-1 akan bergeser (termasuk potensi pindah minggu jika terjadi Senin dini hari). |
| 3 | Mengapa angka pemakaian mesin `M4` jauh melampaui mesin lain? | **Dihitung apa adanya (*as-is*)**, tidak ada pembagian `1000`. | Diasumsikan data input sudah benar dan mesin `M4` memang mengonsumsi jumlah tersebut. | Jika ternyata `M4` dicatat dalam satuan kg (bukan ton), hasil akhir `M4` akan selisih 1.000× lipat. |
| 4 | Apakah keterangan `lembur` memengaruhi tanggal perhitungan? | **Tidak berpengaruh**, tetap mengikuti aturan jam shift. | Pesan Pak Dedi tidak menyebutkan perlakuan khusus untuk `lembur`. | Terjadi selisih tanggal untuk baris berketerangan `lembur`. |
| 5 | Jam kerja Shift 1 dan Shift 2 dari jam berapa ke jam berapa? | Shift 1: `07:00–15:00`, Shift 2: `15:00–23:00`, Shift 3: `23:00–07:00`. | Shift 3 berdurasi 8 jam (`23:00–07:00`), sehingga 24 jam dibagi rata menjadi 3 shift @ 8 jam. | Mapping nama shift di database tidak sesuai jam operasional riil (tidak memengaruhi tanggal selama batas `07:00` benar). |

### Catatan Penanganan Data Khusus
1. **Data `TRIAL`:** Baris yang kolom `keterangan`-nya mengandung kata `TRIAL` (*case-insensitive*, termasuk `TRIAL dies baru`) **tetap disimpan ke dalam database (`raw_data`)** dengan penanda kolom `is_trial = 1` (sedangkan non-trial bernilai `0`) untuk keperluan jejak audit data mentah, tetapi **di-*exclude* (dikecualikan)** pada saat proses perhitungan/agregasi laporan mingguan.
2. **Data Duplikat:** Terdapat baris duplikat persis berdasarkan `no_bukti` di `pemakaian_bahan.csv`. Proses deduplikasi diterapkan baik di level DataFrame sebelum *insert* maupun di level database (`no_bukti` sebagai `UNIQUE`/`PRIMARY KEY` dengan `INSERT OR IGNORE`).
3. **Data `M4`:** Nilai `jumlah` disimpan dan dihitung sesuai angka asli yang tertulis di CSV tanpa konversi satuan.
4. **Transaksi `RETUR`:** Nilai bahan dengan `jenis === 'RETUR'` mengurangi total pemakaian (`-jumlah`), sedangkan `AMBIL` menambah pemakaian (`+jumlah`).

---

## 4. Desain Database (SQLite)

### A. Tabel `shift_period` (Master Data Shift)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `shift_name` | `TEXT PRIMARY KEY` | Nama shift (`Shift 1`, `Shift 2`, `Shift 3`) |
| `start_time` | `TEXT NOT NULL` | Jam mulai shift (format `HH:MM`) |
| `end_time` | `TEXT NOT NULL` | Jam selesai shift (format `HH:MM`) |
| `is_yesterday` | `INTEGER NOT NULL` | `0` = tanggal sama, `1` = kurangi 1 hari jika lewat tengah malam |

**Seed Data Awal:**
* `Shift 1`, `07:00`, `15:00`, `0`
* `Shift 2`, `15:00`, `23:00`, `0`
* `Shift 3`, `23:00`, `07:00`, `1` *(berlaku untuk jam `23:00–23:59` dengan tanggal tetap, dan `00:00–06:59` dengan tanggal dikurangi 1 hari)*

### B. Tabel `raw_data` (Transaksi Pemakaian Bahan)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `no_bukti` | `TEXT PRIMARY KEY` | Nomor bukti dari CSV (mencegah duplikasi saat *append*) |
| `tanggal` | `TEXT NOT NULL` | Tanggal transaksi asli (`YYYY-MM-DD`) |
| `jam` | `TEXT NOT NULL` | Waktu transaksi asli (`HH:MM`) |
| `mesin` | `TEXT NOT NULL` | Kode mesin (`M1`–`M5`) |
| `jenis` | `TEXT NOT NULL` | `AMBIL` atau `RETUR` |
| `jumlah` | `REAL NOT NULL` | Jumlah bahan asli dari CSV (tanpa konversi) |
| `keterangan` | `TEXT` | Keterangan tambahan (`lembur`, `ganti dies`, `TRIAL`, dll.) |
| `is_trial` | `INTEGER NOT NULL` | `1` jika `keterangan` mengandung kata `TRIAL` (*case-insensitive*), `0` jika tidak |
| `shift_name` | `TEXT NOT NULL` | Hasil mapping dari tabel `shift_period` |
| `shift_start_time` | `TEXT NOT NULL` | Jam mulai shift terpilih |
| `shift_end_time` | `TEXT NOT NULL` | Jam selesai shift terpilih |
| `shift_business_date` | `TEXT NOT NULL` | Tanggal bisnis shift (`YYYY-MM-DD`) hasil penyesuaian `is_yesterday` |

---

## 5. Logika Bisnis, Alur CLI & Penanganan Error

### A. Alur Impor Data (`danfojs-node` → SQLite)
1. **Load CSV ke DataFrame:**
   Membaca file CSV input menggunakan `dfd.readCSV(inputCsvPath)` dengan kolom wajib: `no_bukti`, `tanggal`, `jam`, `mesin`, `jenis`, `jumlah`, `keterangan`.
2. **Deduplikasi DataFrame:**
   Menghapus baris duplikat berdasarkan `no_bukti`.
3. **Transformasi Kolom `is_trial`:**
   * Tambahkan kolom baru `is_trial` pada DataFrame dengan memeriksa kolom `keterangan` secara *case-insensitive*:
     * Jika mengandung kata `trial` → `is_trial = 1`.
     * Selain itu (termasuk kosong/`null`) → `is_trial = 0`.
4. **Transformasi Kolom Shift & Tanggal Bisnis:**
   * Ambil aturan shift dari tabel `shift_period` di SQLite.
   * Bandingkan kolom `jam` dengan `start_time` dan `end_time`:
     * `Shift 1` (`07:00 <= jam < 15:00`): `shift_business_date = tanggal`.
     * `Shift 2` (`15:00 <= jam < 23:00`): `shift_business_date = tanggal`.
     * `Shift 3` (`jam >= 23:00`): `shift_business_date = tanggal`.
     * `Shift 3` (`jam < 07:00`): `shift_business_date = tanggal - 1 hari` (`is_yesterday = 1`).
   * Tambahkan kolom `shift_name`, `shift_start_time`, `shift_end_time`, dan `shift_business_date` ke DataFrame.
5. **Append ke SQLite (`raw_data`) Tanpa Duplikasi:**
   * Data dari file CSV baru akan **di-*append*** ke tabel `raw_data` yang sudah ada (tidak me-*reset* tabel).
   * Gunakan transaksi `better-sqlite3` dengan perintah `INSERT OR IGNORE INTO raw_data (...)` sehingga jika `no_bukti` sudah ada di database, baris tersebut dilewati tanpa menimbulkan duplikasi maupun error.
   * Seluruh baris baru (termasuk baris dengan `is_trial = 1`) tetap disimpan.

### B. Alur Agregasi Mingguan (`minggu_mulai`)
* **Sumber Data:** Dihitung dari **seluruh baris** yang tersimpan di tabel `raw_data` SQLite (hasil akumulasi impor sebelumnya dan impor terbaru).
* **Filter `TRIAL`:** Kecualikan data uji coba menggunakan kondisi `WHERE is_trial = 0`.
* **Hitung Nilai Efektif (`net_jumlah`):** `+jumlah` untuk `AMBIL`, `-jumlah` untuk `RETUR`.
* **Normalisasi Minggu (`minggu_mulai`):** Konversi `shift_business_date` ke tanggal hari Senin pada minggu yang sama (siklus Senin–Minggu, format `YYYY-MM-DD`).
* **Grouping & Sorting:** Kelompokkan berdasarkan `minggu_mulai` dan `mesin`, jumlahkan `net_jumlah` menjadi `pemakaian_ton`, lalu urutkan secara menaik (`ASC`) berdasarkan `minggu_mulai`, kemudian `mesin`.

### C. Penanganan Error & Edge Cases pada CLI
* **File Input Tidak Ditemukan:** Validasi path file sebelum diproses; jika tidak ada, tampilkan pesan error yang jelas dan hentikan proses dengan *exit code* non-zero (`process.exit(1)`).
* **Validasi Header/Kolom:** Pastikan ke-7 kolom wajib tersedia di file CSV. Jika ada kolom yang hilang, hentikan proses dengan pesan error yang spesifik.
* **Validasi Nilai Baris:**
  * Jika `jumlah` kosong atau bukan angka valid (*NaN*), hentikan proses atau lewati baris tersebut disertai log peringatan agar tidak merusak agregasi.
  * Validasi format `tanggal` (`YYYY-MM-DD`) dan `jam` (`HH:MM`) sebelum perhitungan `shift_business_date`.
* **Penanganan Path Output:** Pastikan direktori tujuan untuk `output.csv` dibuat otomatis jika belum tersedia sebelum menulis file hasil.

---

## 6. Spesifikasi Antarmuka & Output

### A. Output CLI (`npm run laporan input.csv output.csv`)
Menjalankan proses *append* `input.csv` ke SQLite tanpa duplikasi, lalu menghitung ulang seluruh data di `raw_data` dan menulis hasilnya ke `output.csv` dengan format persis sebagai berikut:
```csv
minggu_mulai, mesin, pemakaian_ton
2026-01-05, M1, 12.450
```
* `minggu_mulai`: tanggal hari Senin (`YYYY-MM-DD`).
* `pemakaian_ton`: menggunakan titik desimal dengan tepat **3 angka di belakang koma** (`.toFixed(3)`).
* Urutan: `minggu_mulai` ASC, lalu `mesin` ASC.
* Dapat dijalankan ulang untuk file CSV lain dengan struktur kolom yang sama.

### B. REST API (Express.js → SQLite)
* **Endpoint:** `GET /api/rekap`
* **Fungsi:** Menjalankan query agregasi yang sama dengan modul `aggregator.ts` langsung ke database SQLite (`raw_data` dengan filter `WHERE is_trial = 0`).
* **Format Response (JSON):**
  ```json
  [
    {
      "minggu_mulai": "2026-01-05",
      "mesin": "M1",
      "pemakaian_ton": "12.450"
    }
  ]
  ```

### C. Halaman Web React (AdminLTE + DataTables)
* **Sumber Data:** Mengambil data langsung dari backend Express.js melalui *endpoint* `GET /api/rekap`.
* **Layout:** Menggunakan kerangka **AdminLTE** (`content-wrapper` → `card` → `card-header` & `card-body`) dengan judul **Rekap Pemakaian Bahan Mingguan per Mesin**.
* **Tabel DataTables:**
  * Menampilkan tepat 3 kolom utama: `minggu_mulai`, `mesin`, dan `pemakaian_ton`.
  * Pengurutan default (*default order*): `minggu_mulai` ASC, lalu `mesin` ASC.
  * Kolom `pemakaian_ton`: rata kanan (*text-right*) dengan format 3 angka di belakang titik desimal.
  * Fitur aktif: *Search*, *Pagination*, dan *Sorting* per kolom.
# resourceUsageReport

Sistem Rekapitulasi Pemakaian Bahan Mingguan per Mesin — PT Prima Copper Industri.

Stack: TypeScript, better-sqlite3, danfojs-node (stack referensi), Express.js, React, AdminLTE, DataTables.

## Struktur Direktori

```
data/                  database.sqlite dan file CSV input (tidak di-commit)
src/db/                koneksi & skema SQLite + seed shift_period
src/services/          importer CSV & agregasi mingguan
src/server/            Express.js API (GET /api/rekap)
src/cli/               skrip laporan (npm run laporan)
src/client/            frontend React (AdminLTE + DataTables)
dist/                  hasil build (tidak di-commit)
```

## Instalasi

```bash
git clone https://github.com/rasakmarsawa/resourceUsageReport.git
cd resourceUsageReport
git checkout dev
npm install
```

## Menjalankan

### 1. CLI (impor CSV + ekspor rekap)

```bash
npm run laporan data/pemakaian_bahan.csv output.csv
```

- Mengimpor `input.csv` ke SQLite (`raw_data`) dengan `INSERT OR IGNORE` (tanpa duplikasi berdasarkan `no_bukti`).
- Menghitung ulang seluruh data dan menulis `output.csv`:
  ```
  minggu_mulai, mesin, pemakaian_ton
  2026-01-05, M1, 22.000
  ```

### 2. Backend API

```bash
npm run server
```

Endpoint: `GET http://localhost:3000/api/rekap` mengembalikan JSON array rekap mingguan.

### 3. Frontend React

```bash
npm run build          # build backend (tsc) + frontend (vite)
npm run server         # jalankan backend di :3000
npm run client         # jalankan vite dev server di :5173 (proxy /api ke :3000)
```

Buka `http://localhost:5173/` untuk melihat halaman rekap dengan AdminLTE dan DataTables.

## Verifikasi

```bash
npm run typecheck      # tsc --noEmit (backend & CLI)
npm run build          # tsc + vite build (frontend)
```

## Aturan Data (per fsd.md)

- `TRIAL` disimpan di `raw_data` (`is_trial = 1`) tetapi dikecualikan agregasi (`WHERE is_trial = 0`).
- `M4` dihitung apa adanya (tanpa pembagian 1000).
- `RETUR` mengurangi (`-jumlah`), `AMBIL` menambah (`+jumlah`).
- Shift 3 (`23:00–06:59`) lewat tengah malam mundur 1 hari (`shift_business_date = tanggal - 1`).
- `no_bukti` sebagai PRIMARY KEY mencegah duplikasi saat impor berulang.

## Git

Semua perubahan dikerjakan dan di-push ke branch `dev` (tidak langsung ke `main`).

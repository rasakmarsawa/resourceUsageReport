# CATATAN.md
**Analisis, Asumsi, & Keputusan Teknis — Rekap Pemakaian Bahan Mingguan per Mesin**  
*PT Prima Copper Industri*

---

## 1. Lima Pertanyaan Terpenting untuk Pak Dedi

1. **Apakah ada file output dari perhitungan manual sebelumnya?**
   * **Jawaban yang paling mungkin:** Ada, Pak Dedi bisa memberikan contoh hasil rekap manual yang sebelumnya pernah dikerjakan.
   * **Dasar:** Di pesan awalnya, beliau menyebutkan bahwa selama ini proses rekap dihitung secara manual dan memakan waktu setengah hari.
   * **Apa yang berubah jika jawaban ini salah:** Tidak ada perubahan pada kode atau logika perhitungan, namun kita tidak memiliki data pembanding (*baseline*) untuk memvalidasi apakah angka yang dihasilkan sistem sudah 100% cocok dengan kebiasaan pelaporan Pak Dedi.

2. **Kalau ada pengambilan bahan tanggal 02 Januari jam 02.00 pagi, apakah masuk ke pemakaian 01 Januari atau 02 Januari?**
   * **Jawaban yang paling mungkin:** Masuk ke tanggal **01 Januari** (mengikuti tanggal mulai Shift 3).
   * **Dasar:** Sesuai instruksi Pak Dedi bahwa Shift 3 berjalan dari jam `23:00` sampai sebelum jam `07:00`, dan transaksi yang lewat tengah malam tetap dihitung ke tanggal mulai shift-nya.
   * **Apa yang berubah jika jawaban ini salah:** Logika pengurangan tanggal (`is_yesterday = 1` / `shift_business_date = tanggal - 1 hari`) harus dihapus. Akibatnya, total pemakaian per hari—dan per minggu jika terjadi pada Senin dini hari—akan bergeser ke hari/minggu berikutnya.

3. **Pak, angka pemakaian mesin M4 jauh lebih besar dibanding mesin lain. Apakah ini memang pemakaian aslinya atau ada salah input/beda satuan?**
   * **Jawaban yang paling mungkin:** Tidak ada salah input; mesin M4 memang mengonsumsi bahan dalam jumlah tersebut sesuai catatan yang diberikan.
   * **Dasar:** Mengacu pada asumsi awal bahwa data `pemakaian_bahan.csv` yang dikirimkan supervisor adalah data produksi valid, sementara tidak ada informasi perbedaan satuan di pesan awal Pak Dedi.
   * **Apa yang berubah jika jawaban ini salah:** Jika ternyata angka M4 dicatat dalam satuan kilogram (kg) alih-alih ton, maka kode harus ditambahkan normalisasi pembagian `1000` khusus untuk mesin M4 agar angka akhirnya tidak selisih 1.000× lipat.

4. **Di data ada keterangan "lembur". Apakah keterangan ini memengaruhi tanggal perhitungan pemakaian bahan?**
   * **Jawaban yang paling mungkin:** Tidak berpengaruh. Perhitungan tetap murni mengikuti tanggal dan jam shift.
   * **Dasar:** Pesan Pak Dedi tidak menyebutkan aturan pengecualian apa pun untuk data lembur, hanya aturan untuk Shift 3, `RETUR`, dan `TRIAL`.
   * **Apa yang berubah jika jawaban ini salah:** Harus ditambahkan aturan pemetaan tanggal khusus untuk baris dengan keterangan `lembur` apabila pengambilan bahan di jam lembur punya batas hari yang berbeda dari shift reguler.

5. **Shift 1 dan Shift 2 mulainya dari jam berapa sampai jam berapa, Pak?**
   * **Jawaban yang paling mungkin:** Shift 1 jam `07:00–15:00` dan Shift 2 jam `15:00–23:00`.
   * **Dasar:** Shift 3 berlangsung selama 8 jam (`23:00–07:00`). Dalam operasi 24 jam penuh, sisanya dibagi rata menjadi 2 shift masing-masing 8 jam.
   * **Apa yang berubah jika jawaban ini salah:** Data master pada tabel `shift_period` perlu disesuaikan agar label `shift_name` di database akurat (namun total angka mingguan tidak berubah selama batas pergantian hari di jam `07:00` tetap benar).

---

## 2. Tiga Prompt Paling Menentukan

1. **Prompt 1 — Menyusun FSD dari Analisis Awal**
   > *"Hey buatkan saya fsd dari case ini. Saya sudah membuat analisa awal dalam file Notes dari data, asumsi, design database dan logic yang menurut saya cocok untuk menyelesaikan case ini."*
   * **Tujuan:** Mengubah catatan mentah dan instruksi soal menjadi dokumen spesifikasi teknis (*Functional Specification Document*) yang terstruktur sebelum mulai coding.
   * **Yang dipakai / diubah / ditolak:** Saya **memakai** struktur desain tabel (`shift_period` & `raw_data`) serta logika `shift_business_date`. Namun saya **menolak** saran AI untuk langsung membagi nilai `M4` dengan `1000` dan tetap memakai asumsi awal saya bahwa data input `M4` sudah benar.

2. **Prompt 2 — Penentuan Stack Teknis (DataFrame & AdminLTE)**
   > *"Tampilan UI gunakan saja adminlte dan datatable. Dalam pembuatan modul insert ke database, gunakan library typescript yang berfungsi seperti dataframe pandas di phyton"*
   * **Tujuan:** Memilih stack yang familiar dan memudahkan pengolahan data tabular maupun tampilan tabel di web.
   * **Yang dipakai / diubah / ditolak:** Saya **memakai** rekomendasi `danfojs-node` (pendekatan DataFrame mirip `pandas`), `better-sqlite3`, serta React + AdminLTE + DataTables untuk halaman rekap.

3. **Prompt 3 — Penanganan `TRIAL` dan Kolom Penanda**
   > *"Data TRIAL tetap dimasukkan ke database, tetapi untuk perhitungan nantinya di exclude. M4 biarkan jumlahnya sesuai yang tertulis karena kita berasumsi data inputnya benar. ... Tambahkan kolom is_trial ketika pengolahan dataframe dan di database."*
   * **Tujuan:** Memastikan data mentah tetap tersimpan utuh di database sebagai jejak audit, namun tidak tercampur dalam hasil perhitungan laporan.
   * **Yang dipakai / diubah / ditolak:** Saya **mengubah** rancangan awal AI yang membuang baris `TRIAL` saat impor menjadi tetap menyimpannya ke SQLite dengan penanda `is_trial = 1`, lalu memfilternya dengan `WHERE is_trial = 0` saat agregasi mingguan.

---

## 3. Hal Janggal pada Data & Cara Menanganinya

1. **Transaksi Lewat Tengah Malam (Shift 3, jam `00:00–06:59`):**
   * *Masalah:* Tanggal di CSV menunjukkan hari berikutnya, padahal masuk ke jadwal Shift 3 hari sebelumnya.
   * *Penanganan:* Menggunakan tabel master `shift_period` dan menghitung kolom `shift_business_date` (`tanggal - 1 hari` untuk jam `< 07:00`).
2. **Data Duplikat Persis:**
   * *Masalah:* Terdapat beberapa baris dengan `no_bukti` dan seluruh kolom yang sama persis.
   * *Penanganan:* Melakukan deduplikasi berdasarkan `no_bukti` di tahap DataFrame (`danfojs-node`) dan menetapkan `no_bukti` sebagai `PRIMARY KEY` dengan perintah `INSERT OR IGNORE` agar perintah CLI bersifat *append* tanpa duplikasi.
3. **Variasi Penulisan `TRIAL`:**
   * *Masalah:* Keterangan tidak hanya berisi kata `TRIAL`, tetapi juga variasi kalimat seperti `TRIAL dies baru`.
   * *Penanganan:* Pengecekan dilakukan secara *case-insensitive* (`includes('trial')`) untuk mengisi kolom `is_trial = 1`, tetap disimpan di database, lalu dikecualikan saat agregasi.
4. **Lonjakan Angka pada Mesin `M4`:**
   * *Masalah:* Nilai `jumlah` pada `M4` jauh lebih besar dibanding `M1`, `M2`, `M3`, dan `M5`.
   * *Penanganan:* Sesuai asumsi bahwa data input sudah benar, angka `M4` disimpan dan dihitung apa adanya (*as-is*), sambil dicatat sebagai pertanyaan risiko utama untuk dikonfirmasi ke Pak Dedi.

---

## 4. Apa yang Sengaja Tidak Dibangun & Kenapa

* **Login / Autentikasi Pengguna:** Tidak diminta dalam kebutuhan tes dan aplikasi ini ditujukan sebagai alat bantu internal sederhana untuk satu supervisor produksi.
* **Deployment ke Server / Cloud:** Tidak diminta; aplikasi cukup dijalankan secara lokal dari hasil *clone* repository.
* **Tampilan Dashboard Kompleks (Grafik, Multi-halaman, Form Edit):** Pak Dedi hanya membutuhkan satu halaman rekap mingguan per mesin yang jelas, sehingga cukup menggunakan 1 tabel DataTables di dalam kerangka AdminLTE.
* **Penguncian Laporan Minggu Lama (Snapshot Historis):** Sesuai instruksi tugas, mekanisme agar laporan lama tidak ikut berubah saat aturan jam Shift 3 bergeser cukup dijelaskan secara konsep/lisan pada video ke-4, tidak perlu diimplementasikan di kode.
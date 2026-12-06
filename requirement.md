# Requirement Specification — AmorLogic v2.0

**Nama Aplikasi**: AmorLogic — Relationship System & Simulation Lab  
**Versi**: 2.0  
**URL Produksi**: https://amorlogic.vercel.app  
**Repositori**: https://github.com/sles1401/AmorLogic  

---

## 1. Tujuan & Prinsip Desain
AmorLogic adalah aplikasi web *single-page* (SPA) untuk memetakan, mensimulasikan, dan mengevaluasi dinamika hubungan romantis secara objektif, reflektif, dan terstruktur layaknya menguji sebuah sistem.

- **Gaya Visual**: Clean-Tech / Minimalist Dashboard dengan font `Poppins`, aksen *indigo* dan *rose-slate*, kartu *glassmorphism* halus, serta dukungan **Mode Terang** & **Mode Gelap**.
- **Gaya Bahasa**: Natural, jernih, objektif, dan tidak menggurui, tersedia dalam **Bahasa Indonesia (`ID`)** dan **English (`EN`)**.
- **Responsivitas**: Nyaman digunakan di desktop (sidebar terkelompok) maupun mobile (header ringkas + navigasi tab horizontal).

---

## 2. Kebutuhan Fungsional (8 Modul Utama)

### Kelompok 1: Kalibrasi Diri
1. **Modul 01 — Self-Audit & Boundary Configurator**
   - 4 slider parameter personal (*Kebutuhan Me-Time*, *Prioritas Karier*, *Gaya Komunikasi*, *Toleransi Konflik*) dan 3 toggle kebiasaan harian.
   - Checklist *Non-Negotiables & Dealbreakers* (opsi bawaan + tambah/hapus item custom).
   - **System Profile Card** dinamis beserta tombol *Salin Ringkasan Profil*.
   - **Submodul Compatibility Gap Analyzer**: Input estimasi parameter pasangan untuk menghitung `% Match`, titik selaras, dan area friksi potensial.

2. **Modul 02 — State Transition & Phase Map**
   - Visualisasi alur 4 fase (*Fase 01: Kenalan & Observasi Awal* → *Fase 02: Kedekatan Emosional & Komunikasi* → *Fase 03: Penyelarasan Nilai & Batasan* → *Fase 04: Komitmen Jangka Panjang*).
   - Menampilkan fokus utama, checklist pertanyaan evaluasi mandiri, *Mismatch Signals*, serta tombol *Catat ke Reflection Log*.

3. **Modul 03 — Boundary & Energy Cost Calculator**
   - Kalkulator berbasis 4 slider mingguan (*Waktu Luang Tersedia*, *Istirahat & Pemulihan*, *Ruang Pribadi & Fokus Target*, *Porsi Waktu Relasi*).
   - Menampilkan bar proporsi alokasi, indikator status (**Aman / Terkelola**, **Perlu Penyesuaian**, atau **Berisiko Kelelahan**), catatan *trade-off* objektif, serta tombol **Sinkron dari Self-Audit**.

### Kelompok 2: Simulasi & Pola
4. **Modul 04 — Assumption vs. Reality Check**
   - Form untuk menulis *Asumsi Awal*, *Perspektif Realistis / Alternatif*, dan *Status Evaluasi* (*Masih Diuji*, *Terkoreksi*, *Perlu Observasi Lanjut*).
   - Dilengkapi 3 contoh awal netral, filter status, pengubah status langsung, dan tombol **Ke Log**.

5. **Modul 05 — Relationship Scenario Simulator**
   - 6 skenario studi kasus nyata dengan percabangan dialog (*Opsi Asertif*, *Opsi Menghindar*, *Opsi Reaktif*).
   - *Real-time Metrics Bar* (`Emotional Safety Score`, `Trust Level`, `Energy Drain`) beserta indikator perubahan (`delta`).
   - *Post-Mortem Analysis* yang terkalibrasi dengan profil Self-Audit, tombol simpan ke Reflection Log, serta **Riwayat Simulasi Selesai**.

6. **Modul 06 — Red Flag vs. Green Flag Analyzer**
   - Input deskripsi perilaku bebas + 12 preset studi kasus siap klik.
   - Klasifikasi **Green Flag**, **Yellow Flag**, atau **Red Flag** lengkap dengan alasan psikologis/logis, *Recommended Action*, tombol catat ke Reflection Log, dan **Behavior Log Tracker**.

### Kelompok 3: Protokol & Refleksi
7. **Modul 07 — Conflict De-escalation Playbook**
   - Protokol 4 langkah (*Jeda & Regulasi Diri* → *Identifikasi Akar Masalah* → *Penyampaian Kebutuhan Secara Asertif* → *Kesepakatan & Tindak Lanjut*).
   - Pilihan gaya kalimat (*Direct & Logis* / *Empatik & Lembut*) serta kolom penyesuaian kalimat pribadi.

8. **Modul 08 — Versioned Reflection Log**
   - Pencatatan studi kasus dengan penanda versi (`v1.0`, `v1.1`, `v2.0`), tanggal/waktu, topik utama, sumber, tag, *Ringkasan Perubahan Cara Pandang*, kesimpulan logis, dan rating kesehatan (1–5).
   - Dilengkapi **Pattern Insights**, pencarian, filter tag & versi, edit/hapus, serta **Impor / Ekspor JSON** dan **Ekspor Markdown**.

---

## 3. Kebutuhan Non-Fungsional & Teknis
- **Zero-Bundler SPA**: Seluruh aplikasi berada di [index.html](index.html) agar mudah dijalankan langsung maupun di-deploy sebagai situs statis.
- **Persistensi & Migrasi Aman**: Seluruh data disimpan di `localStorage` (`amorlogic_lab_state_v1`) dengan migrasi otomatis agar data v1 tetap aman saat dibuka di v2.0.
- **Backup, Restore & Reset**: Mendukung *Full Backup / Restore* seluruh state ke file JSON serta *Reset All Data* dengan dialog konfirmasi.
- **Navigasi & Ringkasan**: *Overview Bar* interaktif di bagian atas menampilkan *Compatibility Match*, *Fase Aktif*, *Keseimbangan Energi*, dan jumlah *Reflection Log*.
- **Panduan Pengguna**: Tersedia modal **Panduan Pengguna** di dalam aplikasi dan dokumentasi di [USER_GUIDE.md](USER_GUIDE.md).

---

## 4. Pengujian & Deployment
- **Automated Test Suite**: Menggunakan `node:test` di [tests/amorlogic.test.js](tests/amorlogic.test.js) yang dijalankan via `npm test` (validasi integritas HTML/JS/i18n, migrasi state, seluruh 8 modul, dan integrasi lintas modul).
- **Deployment**: Hosting statis di **Vercel** yang terhubung ke branch `main` pada GitHub.

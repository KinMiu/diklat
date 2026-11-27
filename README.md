# SIPPLP — Sistem Informasi Penyelenggaraan & Pengawasan Lemdik Penerbangan

Aplikasi web frontend-only berbasis **React + TypeScript + Vite + Chakra UI v3** untuk pengelolaan penyelenggaraan diklat penerbangan, verifikasi berkas peserta, pelaporan ujian komprehensif, dan verifikasi keabsahan sertifikat kompetensi personel penerbangan.

## Fitur Utama

- **Publik (Tanpa Login)**:
  - **Login Multi-Role** (`/login`): Redirect otomatis sesuai peran (**Inspektor Direktorat** vs **Admin Lembaga Diklat**).
  - **Registrasi Lembaga Diklat** (`/register`): Formulir 3 tahap tanpa input password (Data Lemdik, Sertifikat & Kewenangan, Berkas Permohonan Akun).
  - **Cek Keabsahan Sertifikat** (`/cek-sertifikat`): Verifikasi berdasarkan Nomor Sertifikat maupun Scan QR Code (kamera perangkat + fallback upload gambar QR Code).
- **Panel Admin Lembaga Diklat (`/lemdik/*`)** — isolasi data per `lemdikId`:
  - **Penyelenggaraan Diklat**: Daftar kelas, filter status, catatan inspektor, form pengajuan dengan dropdown program otomatis difilter sesuai kewenangan Lemdik, daftar peserta (Primary Key: NIK 16 digit), dan 8 berkas persyaratan terpisah (`PHOTO`, `KTP`, `IJZH`, `SKSJR`, `SKCK`, `SKBA`, `BRFT`, `BRCT`).
  - **Pelaporan Ujian Komprehensif**: Otomatis memuat kelas terverifikasi dan daftar pesertanya, input instruktur, multi-foto dokumentasi, 10 kriteria penilaian, eviden PDF, nomor & PDF sertifikat, simpan draft, dan kirim ke Direktorat.
  - **Data Personel Lemdik**: Daftar personel lulus & terverifikasi milik Lemdik, modal detail lengkap, pratinjau PDF, dan unduh QR Code JPEG.
- **Panel Inspektor Direktorat (`/direktorat/*`)**:
  - **Penyelenggara Diklat**: List Lembaga Diklat & Matriks Kewenangan Lembaga + pratinjau PDF sertifikat lembaga.
  - **Verifikasi Data** (3 tingkat drill-down): Per periode bulan/tahun → daftar kelas Lemdik → halaman detail verifikasi berkas & 8 kolom pratinjau berkas peserta.
  - **Permohonan Akun**: Status pengembangan + daftar read-only pengajuan dari `/register` dengan pratinjau 3 PDF.
  - **Ujian Komprehensif** (3 tingkat drill-down): Pemeriksaan galeri dokumentasi, rincian 10 kriteria nilai, status kelulusan, eviden PDF, dan sertifikat PDF. Saat disetujui (`Terverifikasi`), peserta lulus otomatis masuk ke Data Personel, Daftar Personil, dan valid di Cek Sertifikat.
  - **Daftar Personil**: Seluruh personel terverifikasi lintas lembaga, filter Lemdik & Program, export CSV aman, serta pratinjau PDF & QR Code.

## Penyimpanan Data Lokal

- **Data terstruktur**: `localStorage` dengan prefix versi `diklat_app_v1_*` + fitur **Reset Data Demo** pada sidebar.
- **Berkas biner (PDF & Foto)**: `IndexedDB` (`diklat_app_files_v1`) sehingga tidak terkena batas 5 MB `localStorage`, dilengkapi generator PDF nyata (`jsPDF`) dan gambar untuk data demo.

## Cara Menjalankan Secara Lokal

```bash
pnpm install
pnpm run dev
```

### Validasi & Build Produksi

```bash
pnpm run typecheck
pnpm run lint
pnpm run build
```

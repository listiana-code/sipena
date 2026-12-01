# Sistem Manajemen Konseling Pegawai BASARNAS
### (Badan Nasional Pencarian dan Pertolongan)
*Avignam Jagat Samagram — Menjaga Kesehatan Mental dan Resiliensi Personel Penyelamat*

Aplikasi web full-stack terintegrasi untuk layanan konseling psikologis internal pegawai dan rescuer BASARNAS (termasuk personel SAR pascaoperasi musibah darurat). Didesain dengan prinsip **Semua Dinamis (No-Code)**, perlindungan kerahasiaan data tingkat tinggi (*high confidentiality*), penyimpanan berkas privat Google Drive dengan watermark otomatis, gateway WhatsApp resmi Fonnte, serta kalender interaktif menyerupai Google Calendar.

---

## 1. Fitur Utama & Keunggulan Arsitektur

1. **Prinsip Semua Dinamis (No-Code Core):**
   - Tidak ada nilai pilihan, teks, nama instansi, aturan, template pesan, atau warna tema yang di-hardcode.
   - Semua tersimpan di database dan dapat dikelola admin lewat menu **Pengaturan** secara *real-time*.
   - **Form Builder Dinamis:** Menambah field khusus pada permohonan konseling dan profil pegawai/psikolog tanpa ubah kode.

2. **Penyimpanan Dokumen Privat di Google Drive:**
   - Semua dokumen (surat rujukan, laporan psikologi, berkas pendukung) disimpan di folder privat Google Drive instansi via Google Drive API (scope `drive.file`).
   - Berkas **TIDAK PERNAH** dibagikan publik. Pengguna tidak memerlukan akun Google pribadi.
   - **In-App File Viewer:** Pratinjau dokumen langsung di dalam aplikasi dengan watermark dinamis (`RAHASIA BASARNAS - {nama_user} ({role}) - {tanggal_jam}`), pencegahan klik kanan, dan pencatatan audit log pembukaan berkas.
   - **Tab Riwayat Akses:** Mencatat kronologis berkas masuk (diunggah) dan keluar (dilihat/diunduh) lengkap dengan alamat IP dan *user-agent*.

3. **Integrasi WhatsApp Resmi Fonnte (docs.fonnte.com):**
   - Otomatisasi pengiriman jadwal sesi resmi, pembatalan, perubahan waktu, dan konfirmasi.
   - Template dinamis dengan placeholder `{{nama_pegawai}}`, `{{tanggal}}`, `{{jam_mulai}}`, `{{metode}}`, dan blok kondisional `{{#online}}...{{/online}}` serta `{{#offline}}...{{/offline}}`.
   - **Keamanan Pesan:** Terkunci sistem untuk tidak menyertakan diagnosa klinis atau catatan rahasia di dalam pesan WhatsApp.
   - Uji coba mode sandbox, delay antar pesan, antrean pesan (`wa_queue`), dan log pengiriman (`wa_logs`).

4. **Kalender Scheduler Menyerupai Google Calendar:**
   - Tampilan: **Hari**, **Minggu**, **4 Hari**, **Bulan**, **Tahun**, dan **Jadwal/Agenda**.
   - Penanda waktu saat ini (*red current time indicator*), mini-calendar bulan, filter psikolog berkotak centang warna, chip event pastel, dan ekspor format iCalendar (`.ics`).
   - Validasi bentrok jadwal real-time (*conflict detector*) memperhitungkan jam operasional, hari kerja, cuti psikolog, dan jeda minimal antar sesi.

5. **Aksesibilitas & Tampilan Lembut (Anti-Oranye):**
   - Palet warna lembut dan tenang (Biru-Teal `#3F7F93`, Hijau Sage `#7FA89A`, Abu Bersih `#F7F9FB`).
   - Mode Terang dan Mode Gelap (*Dark Mode*) konsisten tanpa kedip saat muat (*no flash of wrong theme*).
   - Menghormati preferensi *prefers-reduced-motion*.

---

## 2. Struktur Folder Proyek

```
├── lib/ & src/lib/              # Pustaka Logika & Helper Backend/Client
│   ├── types.ts                 # Definisi Tipe Data Domain Lengkap
│   ├── encryption.ts            # Enkripsi Kredensial AES-256-GCM
│   ├── template.ts              # Template Engine Dinamis & Conditional Blocks
│   ├── fonnte.ts                # Integrasi Klien WhatsApp Fonnte (docs.fonnte.com)
│   ├── googleDrive.ts           # Integrasi Google Drive API Folder Privat
│   ├── notify.ts                # Central Notification Dispatcher (Lonceng & WA)
│   ├── scheduleConflict.ts      # Validator Bentrok Jadwal & Aturan Kantor
│   ├── ics.ts                   # Generator Kalender Standar RFC 5545 (.ics)
│   ├── pagination.ts            # Standar Helper Pagination Sisi Server
│   ├── settings.ts              # Loader Pengaturan Dinamis dengan Cache TTL
│   ├── storage.ts               # Repository State & Data Store Persistent
│   └── mockData.ts              # Seed Awal Realistis Personel BASARNAS
├── src/
│   ├── components/
│   │   ├── common/              # Komponen Reusable
│   │   │   ├── Navbar.tsx       # Header dengan Sakelar 3 Peran & Tema
│   │   │   ├── Sidebar.tsx      # Sidebar Navigasi Responsif
│   │   │   ├── DataTable.tsx    # Tabel Generik dengan Search, Sort, Filter
│   │   │   ├── Pagination.tsx   # Kontrol Halaman Lengkap dengan Elipsis
│   │   │   ├── Skeleton.tsx     # Efek Loading Berkilau (Shimmer)
│   │   │   ├── EmptyState.tsx   # Ilustrasi Status Kosong Interaktif
│   │   │   ├── PageTransition.tsx # Animasi Transisi Halaman Halus
│   │   │   └── NotificationBell.tsx # Lonceng Real-Time & Dropdown Notifikasi
│   │   ├── calendar/            # Google Calendar Suite
│   │   │   ├── SchedulerCalendar.tsx # Kalender Utama Multi-Tampilan
│   │   │   ├── MiniCalendar.tsx # Kalender Mini Navigasi Cepat
│   │   │   ├── CalendarSidebar.tsx # Sidebar Kalender & Filter Psikolog
│   │   │   ├── EventPopover.tsx # Popover Rincian Sesi & Tautan Meet
│   │   │   └── QuickCreatePopover.tsx # Penjadwalan Cepat dengan Cek Bentrok
│   │   ├── file/
│   │   │   └── FileViewer.tsx   # Modal Pratinjau Dokumen & Watermark Dinamis
│   │   ├── form/
│   │   │   └── DynamicFormRenderer.tsx # Form Builder Renderer Dinamis
│   │   ├── profile/
│   │   │   └── ProfileSettings.tsx # Pengaturan Profil, Keamanan & Cuti
│   │   ├── admin/               # Modul Administrator
│   │   │   ├── AdminDashboard.tsx
│   │   │   ├── AdminPengajuan.tsx
│   │   │   ├── AdminSesiLanjutan.tsx (dan AdminRujukan)
│   │   │   ├── AdminAktivitasFile.tsx
│   │   │   ├── AdminAkun.tsx
│   │   │   └── AdminPengaturan.tsx (Pusat No-Code 3a-3i)
│   │   ├── psikolog/            # Modul Psikolog Klinis
│   │   │   └── PsikologSesi.tsx # Penugasan Sesi & Catatan Selesai
│   │   └── pegawai/             # Modul Pegawai / Rescuer SAR
│   │       └── PegawaiPengajuan.tsx # Permohonan Mandiri & Berkas Saya
│   ├── context/
│   │   └── AppContext.tsx       # Global State Provider & Theme Controller
│   ├── App.tsx                  # Root Routing & View Controller
│   ├── main.tsx                 # Entry Point React
│   └── index.css                # Tailwind CSS v4 & Variabel Tema
├── supabase/
│   └── migrations/
│       └── 20261020000000_init_basarnas_counseling.sql # SQL Migration & RLS
├── server.ts                    # Backend Express & Route Handlers API
├── vercel.json                  # Konfigurasi Vercel Cron
├── .env.example                 # Template Environment Variables
└── README.md                    # Dokumentasi Setup & Panduan Operasional
```

---

## 3. Menjalankan Aplikasi Secara Lokal

### Prasyarat:
- Node.js versi 18+ atau 20+
- npm atau pnpm

### Langkah Instalasi:
1. Clone repositori atau buka direktori proyek:
   ```bash
   npm install
   ```

2. Siapkan file konfigurasi environment:
   ```bash
   cp .env.example .env
   ```

3. Jalankan server development:
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan pada port **3000** (`http://localhost:3000`).

---

## 4. Setup Database Supabase

1. Buka [dashboard.supabase.com](https://dashboard.supabase.com) dan buat proyek baru (misal: `basarnas-counseling`).
2. Masuk ke menu **SQL Editor**.
3. Buka file `supabase/migrations/20261020000000_init_basarnas_counseling.sql` pada proyek ini, salin seluruh kodenya, lalu klik **Run**.
4. Skema lengkap tabel, indeks performa, aturan keamanan RLS (*Row Level Security*), serta data benih (*seed data*) awal untuk admin pertama, master data, dan template WhatsApp akan otomatis terpasang.
5. Salin URL dan Kunci API dari menu **Project Settings > API**, lalu masukkan ke file `.env`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJh......
   SUPABASE_SERVICE_ROLE_KEY=eyJh......
   ```

---

## 5. Konfigurasi Google Drive (Penyimpanan Berkas Privat)

1. Buka [Google Cloud Console](https://console.cloud.google.com).
2. Buat proyek baru (misal: `BASARNAS-Konseling-Drive`).
3. Masuk ke **APIs & Services > Library**, aktifkan:
   - **Google Drive API**
   - **Google Calendar API** (opsional untuk Google Meet otomatis)
4. Masuk ke **OAuth consent screen**:
   - Pilih *Internal* (jika menggunakan Google Workspace instansi) atau *External*.
   - Tambahkan scope: `https://www.googleapis.com/auth/drive.file`.
5. Masuk ke **Credentials > Create Credentials > OAuth client ID**:
   - Application type: *Web application*.
   - Authorized redirect URIs: masukkan URL aplikasi Anda (misal `https://konseling.basarnas.go.id/api/auth/google/callback`).
6. Buat sebuah folder privat di Google Drive akun resmi instansi, lalu salin Folder ID dari URL browser.
7. Masukkan Client ID, Client Secret, Refresh Token, dan Folder ID ke dalam form di menu **Pengaturan > 3f. Integrasi > Google Drive** di dalam aplikasi.

---

## 6. Konfigurasi WhatsApp Fonnte (Gateway Notifikasi)

1. Buka [dashboard.fonnte.com](https://dashboard.fonnte.com).
2. Hubungkan nomor WhatsApp resmi instansi dengan memindai kode QR.
3. Salin **Device Token** dari dashboard Fonnte.
4. Pada menu webhook di dashboard Fonnte, masukkan URL webhook aplikasi Anda:
   ```
   https://domain-anda.com/api/webhooks/fonnte
   ```
5. Buka aplikasi pada menu **Pengaturan > 3f. Integrasi > WhatsApp Gateway (Fonnte)**, masukkan token perangkat dan klik **Tes Koneksi**.

---

## 7. Deploy ke Vercel

1. Hubungkan repositori GitHub ke Vercel.
2. Tambahkan environment variables pada dashboard Vercel (**Settings > Environment Variables**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ENCRYPTION_KEY` (string acak minimal 32 karakter)
   - `CRON_SECRET` (token acak untuk mengamankan cron pengingat)
   - `NEXT_PUBLIC_APP_URL`
3. Konfigurasi `vercel.json` yang telah disertakan akan otomatis mendaftarkan jadwal cron:
   - `/api/cron/reminders` setiap 15 menit (untuk pengingat H-24 jam dan H-1 jam).
   - `/api/cron/queue` setiap 5 menit (untuk memproses antrean pesan WhatsApp).
4. Klik **Deploy**.

---

## 8. Panduan Penggunaan Berdasarkan Peran

### Administrator:
- **Dashboard:** Memantau metrik permohonan yang perlu tindakan darurat, sesi aktif hari ini, dan aktivitas dokumen.
- **Kalender Scheduler:** Menjadwalkan sesi dengan drag-and-drop atau klik slot kosong, memfilter jadwal per psikolog klinis, dan ekspor ke `.ics`.
- **Pengajuan Masuk:** Menyetujui atau menolak permohonan konseling; saat disetujui, tentukan metode (online dengan link Google Meet atau offline dengan pemilihan ruang konseling) serta tugaskan psikolog.
- **Aktivitas File:** Mengawasi jejak audit pengunggahan dan pembukaan dokumen rahasia serta memeriksa peringatan jika ada pola akses mencurigakan.
- **Pengaturan No-Code:** Mengubah nama aplikasi, logo, palet warna, master data, form builder, dan template WhatsApp secara dinamis.

### Psikolog Klinis:
- **Penugasan Sesi:** Melihat data personel yang ditugaskan, riwayat tugas SAR, serta keluhan.
- **Catatan Konseling:** Mengisi ringkasan evaluasi psikologis pasca-sesi dan menentukan apakah rekomendasi boleh dibaca oleh pegawai bersangkutan.
- **Usul Sesi Lanjutan & Rujukan:** Mengajukan perpanjangan sesi atau pembuatan surat rujukan rumah sakit ke admin.
- **Profil & Ketersediaan:** Mengatur slot jam kerja rutin dan mencatat cuti/waktu berhalangan agar kalender tidak dibenturkan oleh admin.

### Pegawai / Rescuer SAR:
- **Ajukan Konseling:** Mengisi formulir permohonan (dengan field dinamis yang disesuaikan jenis operasi SAR terakhir dan keluhan fisik/mental).
- **Status & Kalender:** Memantau status persetujuan jadwal dan tautan Google Meet langsung dari portal.
- **Berkas & Catatan:** Membaca rekomendasi kesiapan mental dari psikolog serta membuka surat rujukan ber-watermark resmi.

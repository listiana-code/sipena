-- ====================================================================
-- SISTEM MANAJEMEN KONSELING PEGAWAI BASARNAS
-- PostgreSQL Database Migration + Row Level Security (RLS) + Seeds
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. TABEL PROFIL PENGGUNA (ADMIN, PEGAWAI, PSIKOLOG)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nip VARCHAR(50) UNIQUE,
    nama_lengkap VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    no_wa VARCHAR(30),
    no_wa_terverifikasi BOOLEAN DEFAULT FALSE,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'pegawai', 'psikolog')),
    unit_kerja VARCHAR(150),
    pangkat_golongan VARCHAR(100),
    jabatan VARCHAR(150),
    spesialisasi VARCHAR(255),
    bio TEXT,
    str_sip VARCHAR(100),
    pengalaman_tahun INT DEFAULT 0,
    foto_file_id UUID,
    status_akun VARCHAR(20) DEFAULT 'aktif' CHECK (status_akun IN ('menunggu_persetujuan', 'aktif', 'ditolak', 'dinonaktifkan')),
    custom_data JSONB DEFAULT '{}'::jsonb,
    preferensi_tampilan JSONB DEFAULT '{"tema": "terang", "kurangi_animasi": false, "kepadatan": "nyaman", "baris_per_halaman": 10, "format_tanggal": "DD/MM/YYYY", "format_jam": "24", "zona_waktu": "Asia/Jakarta"}'::jsonb,
    preferensi_konseling JSONB DEFAULT '{"metode_favorit": "online", "jam_nyaman": "pagi"}'::jsonb,
    kontak_darurat JSONB DEFAULT '{"nama": "", "hubungan": "", "no_telepon": ""}'::jsonb,
    wajib_ganti_password BOOLEAN DEFAULT FALSE,
    password_diubah_pada TIMESTAMPTZ DEFAULT NOW(),
    terkunci_sampai TIMESTAMPTZ,
    ics_token VARCHAR(64) UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABEL MASTER DATA (DINAMIS - CRUD OLEH ADMIN)
CREATE TABLE IF NOT EXISTS master_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipe VARCHAR(50) NOT NULL, -- 'kategori_keluhan', 'urgensi', 'unit_kerja', 'pangkat', 'jabatan', 'spesialisasi', 'metode', 'jenis_riwayat', 'jenis_rujukan', 'jenis_laporan', 'status_label'
    kode VARCHAR(50) NOT NULL,
    label VARCHAR(255) NOT NULL,
    warna VARCHAR(50) DEFAULT '#3F7F93',
    deskripsi TEXT,
    urutan INT DEFAULT 0,
    aktif BOOLEAN DEFAULT TRUE,
    meta JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_master_data UNIQUE (tipe, kode)
);

-- 3. TABEL MASTER LOKASI (UNTUK KONSELING OFFLINE)
CREATE TABLE IF NOT EXISTS master_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama VARCHAR(255) NOT NULL,
    gedung VARCHAR(100),
    lantai VARCHAR(50),
    ruangan VARCHAR(100) NOT NULL,
    kapasitas INT DEFAULT 2,
    fasilitas TEXT,
    aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABEL FORM BUILDER (FIELD KUSTOM DINAMIS)
CREATE TABLE IF NOT EXISTS field_definitions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_form VARCHAR(50) NOT NULL, -- 'pengajuan_konseling', 'profil_pegawai', 'profil_psikolog'
    nama_field VARCHAR(100) NOT NULL,
    label VARCHAR(255) NOT NULL,
    tipe_input VARCHAR(30) NOT NULL, -- 'text', 'textarea', 'number', 'date', 'select', 'multiselect', 'checkbox', 'file'
    placeholder VARCHAR(255),
    wajib BOOLEAN DEFAULT FALSE,
    opsi JSONB DEFAULT '[]'::jsonb, -- Array string pilihan jika select/multiselect
    role_visibility JSONB DEFAULT '["admin", "psikolog", "pegawai"]'::jsonb,
    editable_by_user BOOLEAN DEFAULT TRUE,
    urutan INT DEFAULT 0,
    aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABEL PENGAJUAN KONSELING (COUNSELING REQUESTS)
CREATE TABLE IF NOT EXISTS counseling_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_pengajuan VARCHAR(30) UNIQUE NOT NULL,
    pegawai_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    tanggal_diinginkan DATE NOT NULL,
    jam_diinginkan VARCHAR(10) NOT NULL,
    metode VARCHAR(20) NOT NULL DEFAULT 'online' CHECK (metode IN ('online', 'offline')),
    kategori_keluhan_id UUID REFERENCES master_data(id),
    tingkat_urgensi_id UUID REFERENCES master_data(id),
    deskripsi_keluhan TEXT NOT NULL,
    custom_data JSONB DEFAULT '{}'::jsonb,
    status VARCHAR(20) DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'dikonfirmasi', 'ditolak', 'dibatalkan', 'selesai')),
    alasan_penolakan TEXT,
    disetujui_oleh UUID REFERENCES profiles(id),
    disetujui_pada TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABEL SESI KONSELING (SESSIONS)
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_sesi VARCHAR(30) UNIQUE NOT NULL,
    request_id UUID REFERENCES counseling_requests(id) ON DELETE SET NULL,
    pegawai_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    psikolog_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    tanggal DATE NOT NULL,
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL,
    durasi_menit INT DEFAULT 60,
    metode VARCHAR(20) NOT NULL DEFAULT 'online' CHECK (metode IN ('online', 'offline')),
    platform_online VARCHAR(50) DEFAULT 'Google Meet',
    link_meeting TEXT,
    meeting_id VARCHAR(100),
    lokasi_offline VARCHAR(255),
    gedung VARCHAR(100),
    lantai VARCHAR(50),
    ruangan VARCHAR(100),
    status VARCHAR(20) DEFAULT 'dikonfirmasi' CHECK (status IN ('menunggu_konfirmasi', 'dikonfirmasi', 'selesai', 'dibatalkan')),
    catatan_admin TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6b. TABEL KALENDER KEGIATAN & AGENDA (CALENDAR EVENTS)
CREATE TABLE IF NOT EXISTS calendar_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
    request_id UUID REFERENCES counseling_requests(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    start_at TIMESTAMPTZ,
    end_at TIMESTAMPTZ,
    metode VARCHAR(20) NOT NULL DEFAULT 'online' CHECK (metode IN ('online', 'offline')),
    lokasi VARCHAR(255),
    pegawai_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    psikolog_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    status VARCHAR(30) DEFAULT 'menunggu_konfirmasi' CHECK (status IN ('menunggu_konfirmasi', 'dikonfirmasi', 'selesai', 'dibatalkan')),
    color VARCHAR(30) DEFAULT '#f59e0b',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TABEL CATATAN PSIKOLOG (SESSION NOTES - RAHASIA)
CREATE TABLE IF NOT EXISTS session_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES sessions(id) ON DELETE CASCADE,
    psikolog_id UUID NOT NULL REFERENCES profiles(id),
    ringkasan_konseling TEXT NOT NULL,
    evaluasi_psikologis TEXT,
    rekomendasi TEXT,
    tindakan_lanjutan TEXT,
    visible_to_pegawai BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. TABEL USULAN SESI LANJUTAN (FOLLOWUP REQUESTS)
CREATE TABLE IF NOT EXISTS followup_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    pegawai_id UUID NOT NULL REFERENCES profiles(id),
    psikolog_id UUID NOT NULL REFERENCES profiles(id),
    diusulkan_oleh UUID NOT NULL REFERENCES profiles(id),
    alasan_lanjutan TEXT NOT NULL,
    jumlah_sesi_disarankan INT DEFAULT 1,
    prioritas VARCHAR(20) DEFAULT 'biasa',
    status VARCHAR(20) DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'dijadwalkan')),
    catatan_admin TEXT,
    disetujui_pada TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. TABEL FILES (METADATA GOOGLE DRIVE PRIVAT)
CREATE TABLE IF NOT EXISTS files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drive_file_id VARCHAR(255) NOT NULL,
    nama_file VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    ukuran_bytes BIGINT NOT NULL,
    jenis VARCHAR(50) NOT NULL CHECK (jenis IN ('rujukan', 'laporan', 'avatar', 'lampiran_custom', 'arsip')),
    diunggah_oleh UUID NOT NULL REFERENCES profiles(id),
    terkait_tipe VARCHAR(50), -- 'session', 'referral', 'report', 'profile'
    terkait_id UUID,
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. TABEL SURAT RUJUKAN (REFERRALS)
CREATE TABLE IF NOT EXISTS referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_surat VARCHAR(100) UNIQUE NOT NULL,
    pegawai_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    psikolog_id UUID REFERENCES profiles(id),
    diusulkan_oleh UUID NOT NULL REFERENCES profiles(id),
    jenis_rujukan VARCHAR(100) NOT NULL,
    tujuan_rujukan VARCHAR(255) NOT NULL,
    indikasi_klinis TEXT,
    diagnosa_awal TEXT,
    file_id UUID REFERENCES files(id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'menunggu_persetujuan' CHECK (status IN ('menunggu_persetujuan', 'diterbitkan', 'ditolak')),
    catatan_admin TEXT,
    diterbitkan_oleh UUID REFERENCES profiles(id),
    diterbitkan_pada TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. TABEL LAPORAN PSIKOLOG (REPORTS)
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    judul VARCHAR(255) NOT NULL,
    jenis_laporan VARCHAR(100) NOT NULL,
    deskripsi TEXT,
    psikolog_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    file_id UUID REFERENCES files(id) ON DELETE SET NULL,
    periode_mulai DATE,
    periode_selesai DATE,
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'diunggah', 'ditinjau', 'diarsipkan')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. TABEL RIWAYAT PEGAWAI (EMPLOYEE HISTORIES)
CREATE TABLE IF NOT EXISTS employee_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pegawai_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    jenis_riwayat VARCHAR(100) NOT NULL, -- e.g. Operasi SAR Berat, Insiden Trauma, Konseling Sebelumnya
    judul VARCHAR(255) NOT NULL,
    keterangan TEXT,
    tanggal_kejadian DATE NOT NULL,
    tercatat_oleh UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. TABEL AUDIT LOG AKSES FILE (FILE ACCESS LOGS)
CREATE TABLE IF NOT EXISTS file_access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID NOT NULL REFERENCES files(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id),
    role VARCHAR(20) NOT NULL,
    aksi VARCHAR(30) NOT NULL CHECK (aksi IN ('unggah', 'lihat', 'unduh', 'ganti', 'arsip', 'hapus', 'ditolak')),
    ip_address VARCHAR(50),
    user_agent TEXT,
    detail JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. TABEL NOTIFIKASI LONCENG IN-APP
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    judul VARCHAR(255) NOT NULL,
    pesan TEXT NOT NULL,
    tipe VARCHAR(50) DEFAULT 'info',
    tautan VARCHAR(255),
    is_read BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. TABEL PENGATURAN APLIKASI (APP SETTINGS)
CREATE TABLE IF NOT EXISTS app_settings (
    key VARCHAR(100) PRIMARY KEY,
    value_json JSONB NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    deskripsi TEXT,
    updated_by UUID REFERENCES profiles(id),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. TABEL TEKS APLIKASI (APP TEXTS)
CREATE TABLE IF NOT EXISTS app_texts (
    key VARCHAR(100) PRIMARY KEY,
    value_text TEXT NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    deskripsi TEXT
);

-- 17. TABEL EVENT NOTIFIKASI & TEMPLATE
CREATE TABLE IF NOT EXISTS notification_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_key VARCHAR(100) UNIQUE NOT NULL,
    nama_event VARCHAR(255) NOT NULL,
    deskripsi TEXT,
    lonceng_aktif BOOLEAN DEFAULT TRUE,
    wa_aktif BOOLEAN DEFAULT TRUE,
    email_aktif BOOLEAN DEFAULT FALSE,
    penerima JSONB DEFAULT '["pegawai"]'::jsonb,
    is_mandatory BOOLEAN DEFAULT FALSE,
    template_lonceng TEXT,
    template_wa TEXT,
    template_email TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. TABEL ATURAN PENGINGAT (REMINDER RULES)
CREATE TABLE IF NOT EXISTS reminder_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nama VARCHAR(150) NOT NULL,
    offset_nilai INT NOT NULL,
    offset_satuan VARCHAR(20) NOT NULL CHECK (offset_satuan IN ('menit', 'jam', 'hari')),
    tipe_offset VARCHAR(20) DEFAULT 'sebelum' CHECK (tipe_offset IN ('sebelum', 'sesudah')),
    penerima JSONB DEFAULT '["pegawai", "psikolog"]'::jsonb,
    template_wa TEXT NOT NULL,
    aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. TABEL LOG PENGINGAT (REMINDER LOGS - MENCEGAH PENGIRIMAN GANDA)
CREATE TABLE IF NOT EXISTS reminder_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    rule_id UUID NOT NULL REFERENCES reminder_rules(id) ON DELETE CASCADE,
    penerima_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    waktu_kirim TIMESTAMPTZ DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'terkirim',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_session_rule_user UNIQUE (session_id, rule_id, penerima_user_id)
);

-- 20. TABEL LOG WHATSAPP (WA LOGS)
CREATE TABLE IF NOT EXISTS wa_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES sessions(id) ON DELETE SET NULL,
    event_key VARCHAR(100),
    target_nomor VARCHAR(30) NOT NULL,
    pesan TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'terkirim', 'gagal')),
    respon_api JSONB,
    attempt_count INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 21. TABEL ANTREAN WHATSAPP (WA QUEUE)
CREATE TABLE IF NOT EXISTS wa_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_nomor VARCHAR(30) NOT NULL,
    pesan TEXT NOT NULL,
    priority INT DEFAULT 5, -- 1 tertinggi (urgent), 5 normal
    status VARCHAR(20) DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    attempt_count INT DEFAULT 0,
    scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    sent_at TIMESTAMPTZ,
    last_error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. TABEL OTP WHATSAPP (UNTUK VERIFIKASI NO HP BARU)
CREATE TABLE IF NOT EXISTS wa_otp (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    no_wa VARCHAR(30) NOT NULL,
    kode_hash VARCHAR(255) NOT NULL,
    attempts INT DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 23. TABEL PREFERENSI NOTIFIKASI PENGGUNA
CREATE TABLE IF NOT EXISTS user_notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    event_key VARCHAR(100) NOT NULL,
    lonceng_aktif BOOLEAN DEFAULT TRUE,
    wa_aktif BOOLEAN DEFAULT TRUE,
    email_aktif BOOLEAN DEFAULT FALSE,
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    CONSTRAINT uq_user_event_pref UNIQUE (user_id, event_key)
);

-- 24. TABEL JADWAL KETERSEDIAAN PSIKOLOG (PSIKOLOG AVAILABILITY)
CREATE TABLE IF NOT EXISTS psikolog_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    psikolog_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    hari_indeks INT NOT NULL CHECK (hari_indeks BETWEEN 0 AND 6), -- 0=Minggu, 1=Senin, ..., 6=Sabtu
    jam_mulai TIME NOT NULL,
    jam_selesai TIME NOT NULL,
    metode VARCHAR(20) DEFAULT 'semua' CHECK (metode IN ('online', 'offline', 'semua')),
    aktif BOOLEAN DEFAULT TRUE
);

-- 25. TABEL CUTI/BLOKIR WAKTU PSIKOLOG (TIME OFF)
CREATE TABLE IF NOT EXISTS psikolog_time_off (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    psikolog_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    alasan TEXT,
    status VARCHAR(20) DEFAULT 'disetujui' CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
    disetujui_oleh UUID REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 26. TABEL HARI LIBUR & TANGGAL BLOKIR SISTEM (BLOCKED DATES)
CREATE TABLE IF NOT EXISTS blocked_dates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tanggal DATE UNIQUE NOT NULL,
    keterangan VARCHAR(255) NOT NULL,
    tipe VARCHAR(50) DEFAULT 'hari_libur' -- 'hari_libur', 'cuti_bersama', 'siaga_sar_nasional'
);

-- 27. TABEL HAK AKSES PERAN (ROLE PERMISSIONS)
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role VARCHAR(20) NOT NULL,
    menu_key VARCHAR(100) NOT NULL,
    can_view BOOLEAN DEFAULT TRUE,
    can_create BOOLEAN DEFAULT FALSE,
    can_edit BOOLEAN DEFAULT FALSE,
    can_delete BOOLEAN DEFAULT FALSE,
    file_access_rules JSONB DEFAULT '{"rujukan": "lihat", "laporan": "lihat", "akses_log": false}'::jsonb,
    CONSTRAINT uq_role_menu UNIQUE (role, menu_key)
);

-- 28. TABEL INTEGRASI KREDENSIAL TERENKRIPSI (INTEGRATION SECRETS)
CREATE TABLE IF NOT EXISTS integration_secrets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL, -- 'fonnte', 'google_drive', 'zoom', 'email_smtp'
    key_name VARCHAR(100) NOT NULL,
    value_encrypted TEXT NOT NULL,
    updated_by UUID REFERENCES profiles(id),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_provider_key UNIQUE (provider, key_name)
);

-- 29. TABEL STATUS & KONFIGURASI INTEGRASI (NON-SECRET)
CREATE TABLE IF NOT EXISTS integration_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) UNIQUE NOT NULL,
    config_json JSONB DEFAULT '{}'::jsonb,
    aktif BOOLEAN DEFAULT FALSE,
    status_terakhir VARCHAR(30) DEFAULT 'belum_dikonfigurasi',
    pesan_error_terakhir TEXT,
    dicek_pada TIMESTAMPTZ
);

-- 30. TABEL LOG CRON
CREATE TABLE IF NOT EXISTS cron_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL,
    summary JSONB DEFAULT '{}'::jsonb,
    duration_ms INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 31. TABEL AUDIT LOG PENGATURAN
CREATE TABLE IF NOT EXISTS settings_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id),
    section VARCHAR(100) NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_value JSONB,
    new_value JSONB,
    ip_address VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 32. TABEL LOG PERUBAHAN PROFIL
CREATE TABLE IF NOT EXISTS profile_change_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL,
    nilai_lama TEXT,
    nilai_baru TEXT,
    diubah_oleh UUID NOT NULL REFERENCES profiles(id),
    ip_address VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 33. TABEL PERMINTAAN PERUBAHAN DATA RESMI (PEGAWAI KE ADMIN)
CREATE TABLE IF NOT EXISTS profile_change_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    data_lama JSONB NOT NULL,
    data_baru JSONB NOT NULL,
    alasan TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'menunggu' CHECK (status IN ('menunggu', 'disetujui', 'ditolak')),
    diproses_oleh UUID REFERENCES profiles(id),
    diproses_pada TIMESTAMPTZ,
    catatan_admin TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 34. TABEL RIWAYAT LOGIN
CREATE TABLE IF NOT EXISTS login_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    ip_address VARCHAR(50),
    user_agent TEXT,
    status VARCHAR(20) NOT NULL CHECK (status IN ('berhasil', 'gagal', 'terkunci')),
    device_info VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 35. TABEL SESI AKTIF PENGGUNA
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address VARCHAR(50),
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ====================================================================
-- INDEKS PERFORMA UNTUK PAGINATION & QUERY CEPAT
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_sessions_search ON sessions(psikolog_id, pegawai_id, tanggal, status);
CREATE INDEX IF NOT EXISTS idx_calendar_events_search ON calendar_events(pegawai_id, psikolog_id, event_date, status);
CREATE INDEX IF NOT EXISTS idx_counseling_requests_search ON counseling_requests(pegawai_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_files_lookup ON files(drive_file_id, jenis, is_archived);
CREATE INDEX IF NOT EXISTS idx_file_access_logs ON file_access_logs(file_id, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wa_logs_search ON wa_logs(target_nomor, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id, created_at DESC);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE counseling_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE calendar_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE files ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wa_queue ENABLE ROW LEVEL SECURITY;

-- Helper Function untuk cek Role
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS VARCHAR AS $$
    SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE;

-- Profiles: Pegawai/Psikolog lihat diri sendiri & psikolog publik; Admin semua
CREATE POLICY "Profiles view policy" ON profiles
    FOR SELECT USING (
        auth.uid() = id OR
        get_current_user_role() = 'admin' OR
        (get_current_user_role() = 'pegawai' AND role = 'psikolog') OR
        (get_current_user_role() = 'psikolog' AND role = 'pegawai')
    );

CREATE POLICY "Profiles update own policy" ON profiles
    FOR UPDATE USING (auth.uid() = id OR get_current_user_role() = 'admin');

-- Counseling Requests
CREATE POLICY "Requests view policy" ON counseling_requests
    FOR SELECT USING (
        get_current_user_role() = 'admin' OR
        pegawai_id = auth.uid() OR
        EXISTS (SELECT 1 FROM sessions WHERE sessions.request_id = counseling_requests.id AND sessions.psikolog_id = auth.uid())
    );

CREATE POLICY "Requests insert policy" ON counseling_requests
    FOR INSERT WITH CHECK (pegawai_id = auth.uid() OR get_current_user_role() = 'admin');

-- Sessions
CREATE POLICY "Sessions view policy" ON sessions
    FOR SELECT USING (
        get_current_user_role() = 'admin' OR
        pegawai_id = auth.uid() OR
        psikolog_id = auth.uid()
    );

-- Calendar Events
CREATE POLICY "Calendar events view policy" ON calendar_events
    FOR SELECT USING (
        get_current_user_role() = 'admin' OR
        pegawai_id = auth.uid() OR
        psikolog_id = auth.uid()
    );

CREATE POLICY "Calendar events insert policy" ON calendar_events
    FOR INSERT WITH CHECK (
        get_current_user_role() = 'admin' OR
        pegawai_id = auth.uid()
    );

-- Session Notes
CREATE POLICY "Session notes view policy" ON session_notes
    FOR SELECT USING (
        get_current_user_role() = 'admin' OR
        psikolog_id = auth.uid() OR
        (visible_to_pegawai = TRUE AND EXISTS (SELECT 1 FROM sessions WHERE sessions.id = session_notes.session_id AND sessions.pegawai_id = auth.uid()))
    );

-- Files Access Policy
CREATE POLICY "Files view policy" ON files
    FOR SELECT USING (
        get_current_user_role() = 'admin' OR
        diunggah_oleh = auth.uid() OR
        (jenis = 'rujukan' AND EXISTS (SELECT 1 FROM referrals WHERE referrals.file_id = files.id AND (referrals.pegawai_id = auth.uid() OR referrals.psikolog_id = auth.uid()))) OR
        (jenis = 'avatar')
    );

-- Settings Policy (Hanya Admin yang dapat edit)
CREATE POLICY "Settings view policy" ON app_settings FOR SELECT USING (TRUE);
CREATE POLICY "Settings edit policy" ON app_settings FOR ALL USING (get_current_user_role() = 'admin');

-- ====================================================================
-- SEED DATA AWAL (DEFAULT DINAMIS)
-- ====================================================================

-- 1. Super Admin Pertama Basarnas
INSERT INTO profiles (
    id, nip, nama_lengkap, email, no_wa, no_wa_terverifikasi, role,
    unit_kerja, pangkat_golongan, jabatan, status_akun
) VALUES (
    '00000000-0000-0000-0000-000000000001',
    '198501152010121001',
    'Super Admin Konseling BASARNAS',
    'superadmin.konseling@basarnas.go.id',
    '',
    FALSE,
    'super_admin',
    'BASARNAS Pusat',
    'Pembina (IV/a)',
    'Super Administrator Layanan Psikologi & Konseling SAR',
    'aktif'
) ON CONFLICT (email) DO NOTHING;

-- 2. Master Data: Kategori Keluhan
INSERT INTO master_data (tipe, kode, label, warna, deskripsi, urutan) VALUES
('kategori_keluhan', 'trauma_sar', 'Stres Pasca-Operasi SAR / Trauma', '#E06D53', 'Tekanan mental pascapenanganan kecelakaan berat, bencana alam, atau pencarian korban.', 1),
('kategori_keluhan', 'beban_kerja', 'Kelelahan & Beban Kerja Tinggi (Burnout)', '#D97706', 'Kondisi kelelahan fisik dan mental akibat intensitas siaga operasi 24/7.', 2),
('kategori_keluhan', 'masalah_keluarga', 'Masalah Keluarga / Personal', '#3F7F93', 'Dilema penugasan jauh dari keluarga, konflik rumah tangga, atau relasi sosial.', 3),
('kategori_keluhan', 'kecemasan', 'Kecemasan & Depresi Ringan', '#7FA89A', 'Gejala cemas berlebihan, insomnia, atau penurunan mood berkelanjutan.', 4),
('kategori_keluhan', 'lainnya', 'Lainnya', '#6B7280', 'Konsultasi pengembangan diri, kesiapan mental seleksi tugas khusus.', 5)
ON CONFLICT (tipe, kode) DO NOTHING;

-- 3. Master Data: Tingkat Urgensi
INSERT INTO master_data (tipe, kode, label, warna, deskripsi, urutan) VALUES
('urgensi', 'biasa', 'Biasa (Jadwal Reguler)', '#7FA89A', 'Konseling berkala dalam rentang hari operasional standar.', 1),
('urgensi', 'segera', 'Segera / Urgent (Prioritas SAR)', '#C53030', 'Membutuhkan intervensi psikologis segera pascaoperasi darurat.', 2)
ON CONFLICT (tipe, kode) DO NOTHING;

-- 8. Event Notifikasi & Template WhatsApp Fonnte Default
INSERT INTO notification_events (event_key, nama_event, deskripsi, penerima, is_mandatory, template_lonceng, template_wa) VALUES
('registrasi_baru', 'Registrasi Akun Baru', 'Pemberitahuan saat pegawai baru mendaftar mandiri', '["admin", "pegawai"]'::jsonb, TRUE,
 'Registrasi akun atas nama {{nama_pegawai}} telah diterima.',
 'Halo {{nama_pegawai}}, registrasi akun Anda di {{nama_aplikasi}} telah kami terima. Tim admin akan memverifikasi permohonan Anda.'),

('akun_disetujui', 'Akun Disetujui', 'Pemberitahuan saat akun pegawai diverifikasi admin', '["pegawai"]'::jsonb, TRUE,
 'Akun Anda telah disetujui. Silakan login ke sistem.',
 'Yth. {{nama_pegawai}}, akun Anda di {{nama_aplikasi}} telah DISETUJUI oleh Admin. Anda kini dapat mengajukan sesi konseling psikologis.'),

('pengajuan_dibuat', 'Pengajuan Sesi Baru', 'Pemberitahuan saat pegawai mengajukan sesi konseling', '["admin", "pegawai"]'::jsonb, FALSE,
 'Pengajuan konseling baru dengan kode {{kode_pengajuan}} telah diajukan.',
 'Yth. {{nama_pegawai}}, pengajuan konseling Anda (Kategori: {{kategori_keluhan}}) berhasil dikirim. Harap menunggu konfirmasi jadwal dan psikolog dari Admin.'),

('sesi_dikonfirmasi_pegawai', 'Sesi Dikonfirmasi (Ke Pegawai)', 'Pemberitahuan jadwal resmi ke pegawai', '["pegawai"]'::jsonb, TRUE,
 'Jadwal konseling Anda telah dikonfirmasi untuk tanggal {{tanggal}} pukul {{jam_mulai}}.',
 'Yth. {{nama_pegawai}}, sesi konseling Anda telah dijadwalkan bersama {{nama_psikolog}} pada hari/tgl {{tanggal}}, jam {{jam_mulai}} - {{jam_selesai}} WIB.\n\nMetode: {{metode}}\n{{#online}}Platform: Google Meet/Zoom\nTautan: {{link_meeting}}{{/online}}{{#offline}}Lokasi: {{lokasi}}, Gedung: {{gedung}}, Lantai: {{lantai}}, Ruangan: {{ruangan}}{{/offline}}\n\nMohon hadir tepat waktu. Informasi ini bersifat rahasia.'),

('sesi_dikonfirmasi_psikolog', 'Sesi Dikonfirmasi (Ke Psikolog)', 'Pemberitahuan tugas penanganan ke psikolog', '["psikolog"]'::jsonb, TRUE,
 'Penugasan konseling baru: {{nama_pegawai}} pada tanggal {{tanggal}}.',
 'Yth. {{nama_psikolog}}, Anda telah ditugaskan menangani konseling pegawai:\nNama: {{nama_pegawai}}\nUnit: {{unit_kerja}}\nKategori: {{kategori_keluhan}}\nJadwal: {{tanggal}}, {{jam_mulai}} - {{jam_selesai}} WIB\nMetode: {{metode}}\n{{#online}}Tautan: {{link_meeting}}{{/online}}{{#offline}}Lokasi: {{ruangan}}, {{gedung}}{{/offline}}\n\nSilakan periksa detail di portal.'),

('pengajuan_ditolak', 'Pengajuan Ditolak', 'Pemberitahuan saat permohonan sesi tidak dapat disetujui', '["pegawai"]'::jsonb, TRUE,
 'Pengajuan konseling Anda belum dapat disetujui.',
 'Yth. {{nama_pegawai}}, mohon maaf pengajuan konseling Anda belum dapat disetujui dengan alasan: {{alasan_penolakan}}. Silakan ajukan ulang atau hubungi admin.'),

('jadwal_diubah', 'Jadwal Diubah', 'Pemberitahuan saat waktu atau lokasi sesi diperbarui', '["pegawai", "psikolog"]'::jsonb, TRUE,
 'Pemberitahuan perubahan jadwal sesi konseling {{kode_sesi}}.',
 'Pemberitahuan: Jadwal konseling Anda telah disesuaikan menjadi tanggal {{tanggal}} pukul {{jam_mulai}} - {{jam_selesai}} WIB. Silakan periksa kalender Anda di {{nama_aplikasi}}.'),

('jadwal_dibatalkan', 'Sesi Dibatalkan', 'Pemberitahuan pembatalan sesi', '["pegawai", "psikolog"]'::jsonb, TRUE,
 'Sesi konseling pada tanggal {{tanggal}} telah dibatalkan.',
 'Pemberitahuan: Sesi konseling pada {{tanggal}} pukul {{jam_mulai}} telah dibatalkan. Hubungi admin untuk informasi lebih lanjut.'),

('rujukan_diterbitkan', 'Surat Rujukan Diterbitkan', 'Pemberitahuan rujukan medis/psikiatri eksternal', '["pegawai"]'::jsonb, TRUE,
 'Surat rujukan klinis telah diterbitkan untuk Anda.',
 'Yth. {{nama_pegawai}}, surat rujukan layanan lanjutan telah diterbitkan. Silakan buka menu Rujukan di aplikasi {{nama_aplikasi}} untuk pratinjau dokumen.'),

('sesi_lanjutan_disetujui', 'Sesi Lanjutan Disetujui', 'Pemberitahuan persetujuan sesi konseling lanjutan', '["pegawai", "psikolog"]'::jsonb, TRUE,
 'Usulan sesi lanjutan telah disetujui oleh admin.',
 'Yth. {{nama_pegawai}}, usulan sesi konseling lanjutan bersama {{nama_psikolog}} telah disetujui dan segera dijadwalkan.')
ON CONFLICT (event_key) DO NOTHING;

-- 9. Aturan Pengingat Otomatis (Reminder Rules)
INSERT INTO reminder_rules (nama, offset_nilai, offset_satuan, tipe_offset, penerima, template_wa, aktif) VALUES
('Pengingat 24 Jam Sebelum Sesi', 24, 'jam', 'sebelum', '["pegawai", "psikolog"]'::jsonb,
 'PENGINGAT KONSULTASI: Sesi konseling Anda dijadwalkan BESOK, {{tanggal}} pukul {{jam_mulai}} WIB ({{metode}}). Mohon pastikan kesiapan Anda.', TRUE),
('Pengingat 1 Jam Sebelum Sesi', 1, 'jam', 'sebelum', '["pegawai", "psikolog"]'::jsonb,
 'PENGINGAT SEGERA: Sesi konseling Anda akan dimulai dalam 1 jam (pukul {{jam_mulai}} WIB). {{#online}}Tautan: {{link_meeting}}{{/online}}{{#offline}}Ruangan: {{ruangan}}{{/offline}}', TRUE)
ON CONFLICT DO NOTHING;

-- 10. Pengaturan Aplikasi Default (App Settings)
INSERT INTO app_settings (key, value_json, kategori, deskripsi) VALUES
('identitas', '{"nama_aplikasi": "Sistem Konseling Pegawai BASARNAS", "nama_instansi": "Badan Nasional Pencarian dan Pertolongan (BASARNAS)", "tagline": "Avignam Jagat Samagram - Menjaga Kesehatan Mental Personel Penyelamat", "footer_text": "© 2026 Biro Kepegawaian & Organisasi BASARNAS. Hak Cipta Dilindungi Undang-Undang.", "kontak_bantuan": "+62 812-3456-7890 (Layanan Konseling SAR)"}'::jsonb, 'identitas', 'Identitas instansi dan branding aplikasi'),
('tema_palet', '{"terang": {"bg": "#F7F9FB", "card": "#FFFFFF", "border": "#E5E9EF", "text_primary": "#1F2937", "text_secondary": "#6B7280", "primary": "#3F7F93", "primary_hover": "#326778", "accent": "#7FA89A"}, "gelap": {"bg": "#0F1720", "card": "#17212B", "border": "#26323F", "text_primary": "#E6EBF0", "text_secondary": "#94A3B8", "primary": "#6FB1C4", "primary_hover": "#5DA1B4", "accent": "#8EB7A9"}, "status": {"menunggu": "#F59E0B", "dikonfirmasi": "#7FA89A", "selesai": "#3F7F93", "ditolak": "#EF4444", "dibatalkan": "#9CA3AF"}, "radius": "14px", "font_family": "Plus Jakarta Sans"}'::jsonb, 'tampilan', 'Pengaturan palet tema terang dan gelap dinamis'),
('aturan_bisnis', '{"registrasi_perlu_persetujuan": true, "rujukan_perlu_persetujuan": true, "sesi_lanjutan_perlu_persetujuan": true, "catatan_tampil_default_ke_pegawai": false, "durasi_default_menit": 60, "jam_kerja_mulai": "08:00", "jam_kerja_selesai": "17:00", "hari_kerja": [1, 2, 3, 4, 5], "jeda_minimal_antar_sesi_menit": 15, "batas_pengajuan_aktif_per_pegawai": 2, "minimal_hari_sebelum_pengajuan": 1, "zona_waktu": "Asia/Jakarta", "format_tanggal": "DD/MM/YYYY", "maks_ukuran_file_mb": 4, "ekstensi_diizinkan": [".pdf", ".jpg", ".jpeg", ".png"]}'::jsonb, 'bisnis', 'Aturan alur kerja dan batasan operasional konseling'),
('pengaturan_file', '{"watermark_aktif": true, "format_watermark": "RAHASIA BASARNAS - {{nama_user}} ({{role}}) - {{tanggal_jam}}", "role_lihat_riwayat_akses": ["admin"], "retensi_log_hari": 365, "ambang_akses_mencurigakan_per_jam": 10, "blokir_klik_kanan_viewer": true}'::jsonb, 'file', 'Konfigurasi keamanan Google Drive dan watermark dokumen'),
('pengaturan_kalender', '{"jam_awal_grid": "07:00", "jam_akhir_grid": "18:00", "jam_auto_scroll": "08:00", "interval_menit": 30, "awal_pekan": 1, "tampilan_default_admin": "timeGridWeek", "tampilan_default_psikolog": "timeGridWeek", "tampilan_default_pegawai": "dayGridMonth", "tampilkan_akhir_pekan": false, "izinkan_drag_resize_admin": true, "izinkan_ics_subscription": true}'::jsonb, 'kalender', 'Konfigurasi Google Calendar scheduler dinamis')
ON CONFLICT (key) DO NOTHING;

-- 11. Teks Antarmuka (App Texts)
INSERT INTO app_texts (key, value_text, kategori, deskripsi) VALUES
('dashboard_welcome', 'Selamat datang di Layanan Konseling Pegawai BASARNAS.', 'dashboard', 'Pesan sambutan dashboard'),
('counseling_confidential_notice', 'Layanan ini menjamin kerahasiaan penuh data pribadi dan catatan psikologis Anda sesuai kode etik profesi psikologi.', 'umum', 'Klausul privasi konseling'),
('empty_requests', 'Belum ada pengajuan konseling.', 'empty_state', 'Teks pengajuan kosong'),
('empty_sessions', 'Tidak ada jadwal sesi konseling.', 'empty_state', 'Teks sesi kosong')
ON CONFLICT (key) DO NOTHING;

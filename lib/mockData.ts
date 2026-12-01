// ====================================================================
// SEED DATA LENGKAP BASARNAS (INITIAL REALISTIC DATA)
// Untuk inisialisasi lokal, database, dan pengujian interaktif
// ====================================================================

import {
  UserProfile,
  Kantor,
  Biro,
  MasterDataItem,
  MasterLocation,
  FieldDefinition,
  CounselingRequest,
  Session,
  SessionNote,
  FollowupRequest,
  Referral,
  Report,
  EmployeeHistory,
  StoredFile,
  FileAccessLog,
  NotificationItem,
  ReminderRule,
  WaLog,
  PsikologAvailability,
  PsikologTimeOff,
  BlockedDate,
  IntegrationConfig,
  SettingsAuditLog
} from './types';

// ====================================================================
// MASTER KANTOR SAR (TENANT LEVEL 1)
// ====================================================================
export const INITIAL_KANTOR: Kantor[] = [];

// ====================================================================
// MASTER BIRO / BAGIAN / KEDEPUTIAN (TENANT LEVEL 2)
// ====================================================================
export const INITIAL_BIRO: Biro[] = [];

// ====================================================================
// PROFIL PENGGUNA BERJENJANG (HANYA SUPER ADMIN SAAT AWAL)
// ====================================================================
export const INITIAL_PROFILES: UserProfile[] = [
  // 1. SUPER ADMIN (Nasional: kantor_id = null, biro_id = null)
  {
    id: 'user-admin-01',
    nip: '198501152010121001',
    nama_lengkap: 'Drs. R. Suryohadi, M.Si. (Super Admin)',
    email: 'superadmin.konseling@basarnas.go.id',
    no_wa: '081234567890',
    no_wa_terverifikasi: true,
    role: 'super_admin',
    kantor_id: null,
    biro_id: null,
    unit_kerja: 'Kantor Pusat BASARNAS (Nasional)',
    pangkat_golongan: 'Pembina Utama Muda (IV/c)',
    jabatan: 'Super Administrator Sistem Konseling Nasional',
    status_akun: 'aktif',
    password_hash: '85356b22c027d9d19821e8ca9825433543aff30307acfc7bd4dd5e544db435e7',
    custom_data: {},
    preferensi_tampilan: {
      tema: 'terang',
      kurangi_animasi: false,
      kepadatan: 'nyaman',
      baris_per_halaman: 10,
      format_tanggal: 'DD/MM/YYYY',
      format_jam: '24',
      zona_waktu: 'Asia/Jakarta',
      awal_pekan: 1,
      pintasan_keyboard: true,
    },
    created_at: '2026-01-10T08:00:00Z',
    updated_at: '2026-10-15T09:30:00Z',
  },
];

export const INITIAL_MASTER_DATA: MasterDataItem[] = [
  // Kategori Keluhan
  { id: 'cat-1', tipe: 'kategori_keluhan', kode: 'trauma_sar', label: 'Stres Pasca-Operasi SAR / Trauma', warna: '#E06D53', deskripsi: 'Trauma psikologis pascapencarian korban bencana atau insiden kecelakaan laut/udara berat.', urutan: 1, aktif: true },
  { id: 'cat-2', tipe: 'kategori_keluhan', kode: 'burnout_siaga', label: 'Kelelahan & Burnout Siaga SAR', warna: '#D97706', deskripsi: 'Kondisi stres dan kelelahan kronis akibat rotasi siaga operasi 24 jam.', urutan: 2, aktif: true },
  { id: 'cat-3', tipe: 'kategori_keluhan', kode: 'masalah_keluarga', label: 'Masalah Keluarga / Personal', warna: '#3F7F93', deskripsi: 'Tantangan penugasan jauh dari keluarga, relasi rumah tangga, dan komunikasi.', urutan: 3, aktif: true },
  { id: 'cat-4', tipe: 'kategori_keluhan', kode: 'kecemasan_depresi', label: 'Kecemasan & Gangguan Tidur (Insomnia)', warna: '#7FA89A', deskripsi: 'Kecemasan intens, kilas balik bayangan korban, dan insomnia berkepanjangan.', urutan: 4, aktif: true },
  { id: 'cat-5', tipe: 'kategori_keluhan', kode: 'pengembangan_diri', label: 'Konseling Kesiapan Mental & Karir', warna: '#6B7280', deskripsi: 'Peningkatan daya tahan psikologis (mental resilience) personel penyelamat.', urutan: 5, aktif: true },

  // Urgensi
  { id: 'urg-1', tipe: 'urgensi', kode: 'biasa', label: 'Biasa (Jadwal Reguler)', warna: '#7FA89A', deskripsi: 'Konsultasi dalam rentang jadwal kerja standar (1-3 hari kerja).', urutan: 1, aktif: true },
  { id: 'urg-2', tipe: 'urgensi', kode: 'segera', label: 'Segera / Prioritas Pasca-Operasi SAR', warna: '#C53030', deskripsi: 'Intervensi krisis psikologis segera untuk rescuer pascaoperasi SAR darurat.', urutan: 2, aktif: true },

  // Unit Kerja
  { id: 'unit-1', tipe: 'unit_kerja', kode: 'pusat_biro_kepegawaian', label: 'Biro Kepegawaian & Organisasi Pusat', urutan: 1, aktif: true },
  { id: 'unit-2', tipe: 'unit_kerja', kode: 'pusat_dit_operasi', label: 'Direktorat Operasi SAR', urutan: 2, aktif: true },
  { id: 'unit-3', tipe: 'unit_kerja', kode: 'pusat_dit_kesiapsiagaan', label: 'Direktorat Kesiapsiagaan', urutan: 3, aktif: true },
  { id: 'unit-4', tipe: 'unit_kerja', kode: 'sar_jakarta', label: 'Kantor SAR Kelas A Jakarta', urutan: 4, aktif: true },
  { id: 'unit-5', tipe: 'unit_kerja', kode: 'sar_surabaya', label: 'Kantor SAR Kelas A Surabaya', urutan: 5, aktif: true },
  { id: 'unit-6', tipe: 'unit_kerja', kode: 'sar_denpasar', label: 'Kantor SAR Kelas A Denpasar', urutan: 6, aktif: true },
  { id: 'unit-7', tipe: 'unit_kerja', kode: 'sar_balikpapan', label: 'Kantor SAR Kelas A Balikpapan', urutan: 7, aktif: true },
  { id: 'unit-8', tipe: 'unit_kerja', kode: 'sar_medan', label: 'Kantor SAR Kelas A Medan', urutan: 8, aktif: true },

  // Pangkat / Golongan
  { id: 'pkt-1', tipe: 'pangkat', kode: 'ii_c', label: 'Pengatur (II/c)', urutan: 1, aktif: true },
  { id: 'pkt-2', tipe: 'pangkat', kode: 'iii_a', label: 'Penata Muda (III/a)', urutan: 2, aktif: true },
  { id: 'pkt-3', tipe: 'pangkat', kode: 'iii_b', label: 'Penata Muda Tk. I (III/b)', urutan: 3, aktif: true },
  { id: 'pkt-4', tipe: 'pangkat', kode: 'iii_c', label: 'Penata (III/c)', urutan: 4, aktif: true },
  { id: 'pkt-5', tipe: 'pangkat', kode: 'iii_d', label: 'Penata Tk. I (III/d)', urutan: 5, aktif: true },
  { id: 'pkt-6', tipe: 'pangkat', kode: 'iv_a', label: 'Pembina (IV/a)', urutan: 6, aktif: true },

  // Spesialisasi Psikolog
  { id: 'spc-1', tipe: 'spesialisasi', kode: 'trauma_ptsd', label: 'Trauma & PTSD Pasca-Bencana', urutan: 1, aktif: true },
  { id: 'spc-2', tipe: 'spesialisasi', kode: 'psikologi_klinis', label: 'Psikologi Klinis Dewasa', urutan: 2, aktif: true },
  { id: 'spc-3', tipe: 'spesialisasi', kode: 'resiliensi_organisasi', label: 'Resiliensi & Burnout Operasi', urutan: 3, aktif: true },
];

export const INITIAL_LOCATIONS: MasterLocation[] = [];

export const INITIAL_FIELD_DEFINITIONS: FieldDefinition[] = [
  {
    id: 'field-1',
    target_form: 'pengajuan_konseling',
    nama_field: 'riwayat_operasi_terakhir',
    label: 'Nama Operasi SAR Terakhir (Jika relevan)',
    tipe_input: 'text',
    placeholder: 'Contoh: Operasi SAR Evakuasi KM Marina di Selat Sunda',
    wajib: false,
    role_visibility: ['admin', 'psikolog', 'pegawai'],
    editable_by_user: true,
    urutan: 1,
    aktif: true,
  },
  {
    id: 'field-2',
    target_form: 'pengajuan_konseling',
    nama_field: 'gejala_fisik_dirasakan',
    label: 'Gejala Fisik yang Dirasakan',
    tipe_input: 'multiselect',
    opsi: ['Sulit tidur / Insomnia', 'Mimpi buruk terkait operasi', 'Jantung berdebar cepat', 'Kehilangan nafsu makan', 'Sakit kepala tegang', 'Kelelahan ekstrem', 'Tidak ada gejala fisik'],
    wajib: false,
    role_visibility: ['admin', 'psikolog', 'pegawai'],
    editable_by_user: true,
    urutan: 2,
    aktif: true,
  },
  {
    id: 'field-3',
    target_form: 'profil_pegawai',
    nama_field: 'kualifikasi_sar',
    label: 'Kualifikasi Khusus SAR',
    tipe_input: 'select',
    opsi: ['Penyelam SAR (Scuba Rescue)', 'High Angle Rescue (HART)', 'Jungle Rescue & Navigasi Darat', 'K9 SAR Handler', 'Operator Komunikasi 115', 'Staf Administrasi / Pendukung'],
    wajib: false,
    role_visibility: ['admin', 'psikolog', 'pegawai'],
    editable_by_user: true,
    urutan: 1,
    aktif: true,
  },
];

// File metadata (kosong awal)
export const INITIAL_FILES: StoredFile[] = [];

// Counseling requests (kosong awal)
export const INITIAL_REQUESTS: CounselingRequest[] = [];

// Sessions (kosong awal)
export const INITIAL_SESSIONS: Session[] = [];

export const INITIAL_NOTES: SessionNote[] = [];

export const INITIAL_FOLLOWUP_REQUESTS: FollowupRequest[] = [];

export const INITIAL_REFERRALS: Referral[] = [];

export const INITIAL_REPORTS: Report[] = [];

export const INITIAL_EMPLOYEE_HISTORIES: EmployeeHistory[] = [];

export const INITIAL_FILE_ACCESS_LOGS: FileAccessLog[] = [];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_REMINDER_RULES: ReminderRule[] = [
  {
    id: 'rule-1',
    nama: 'Pengingat 24 Jam Sebelum Konseling',
    offset_nilai: 24,
    offset_satuan: 'jam',
    tipe_offset: 'sebelum',
    penerima: ['pegawai', 'psikolog'],
    template_wa: 'Halo {{nama_pegawai}}, mengingatkan sesi konseling psikologis Anda dijadwalkan BESOK, {{tanggal}} pukul {{jam_mulai}} WIB ({{metode}}). Mohon hadir tepat waktu.',
    aktif: true,
  },
  {
    id: 'rule-2',
    nama: 'Pengingat 1 Jam Sebelum Konseling',
    offset_nilai: 1,
    offset_satuan: 'jam',
    tipe_offset: 'sebelum',
    penerima: ['pegawai', 'psikolog'],
    template_wa: 'PENGINGAT SEGERA: Sesi konseling Anda akan dimulai dalam 1 jam (pukul {{jam_mulai}} WIB). {{#online}}Tautan: {{link_meeting}}{{/online}}{{#offline}}Ruangan: {{ruangan}}, {{gedung}}{{/offline}}',
    aktif: true,
  },
];

export const INITIAL_WA_LOGS: WaLog[] = [];

export const INITIAL_PSIKOLOG_AVAILABILITY: PsikologAvailability[] = [];

export const INITIAL_TIME_OFFS: PsikologTimeOff[] = [];

export const INITIAL_BLOCKED_DATES: BlockedDate[] = [];

export const INITIAL_INTEGRATIONS: IntegrationConfig[] = [
  {
    provider: 'fonnte',
    aktif: false,
    status_terakhir: 'belum_dikonfigurasi',
    config: {
      baseUrl: 'https://api.fonnte.com/send',
      countryCode: '62',
      delay: '5-10',
      typing: true,
      sandboxMode: false,
      sandboxPhone: '',
      allowedHoursStart: '06:00',
      allowedHoursEnd: '21:00',
      deviceTokenMasked: '',
      deviceName: '',
      quota: '',
    },
  },
  {
    provider: 'google_drive',
    aktif: false,
    status_terakhir: 'belum_dikonfigurasi',
    config: {
      accountEmail: '',
      clientIdMasked: '',
      parentFolderId: '',
      subfolders: {
        rujukan: 'Rujukan Medis',
        laporan: 'Laporan Psikologi',
        avatar: 'Foto Profil',
        arsip: 'Arsip Dokumen Rahasia',
      },
      deletePolicy: 'archive',
      storageUsedMb: 0,
    },
  },
  {
    provider: 'zoom',
    aktif: false,
    status_terakhir: 'belum_dikonfigurasi',
    config: {
      accountIdMasked: '',
      clientIdMasked: '',
    },
  },
  {
    provider: 'email_smtp',
    aktif: false,
    status_terakhir: 'belum_dikonfigurasi',
    config: {
      host: 'smtp.basarnas.go.id',
      port: 587,
      user: '',
    },
  },
];

export const INITIAL_AUDIT_LOGS: SettingsAuditLog[] = [];

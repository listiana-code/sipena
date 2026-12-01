// ====================================================================
// TIPE DATA & INTERFACE UTAMA
// Sistem Manajemen Konseling Pegawai BASARNAS
// ====================================================================

// Hierarki Peran Bertingkat Multi-Kantor
export type UserRole = 
  | 'super_admin'   // Super Admin Nasional (kantor_id = null, biro_id = null)
  | 'admin_kantor'  // Admin Kantor SAR (kantor_id terisi, biro_id = null)
  | 'admin_biro'    // Admin Biro/Kedeputian (kantor_id & biro_id terisi)
  | 'admin'         // Kompatibilitas mundur (diperlakukan sebagai admin_biro / admin_kantor)
  | 'psikolog'      // Psikolog Klinis (kantor_id & biro_id terisi)
  | 'pegawai';      // Pegawai / Personel SAR (kantor_id & biro_id terisi)

// Master Kantor SAR (Tenant Utama)
export interface Kantor {
  id: string;               // Contoh: 'kantor-sar-makassar', 'kantor-sar-jakarta'
  nama: string;             // Contoh: 'Kantor SAR Kelas A Makassar'
  kode: string;             // Contoh: 'SAR-MKS'
  alamat: string;
  wilayah_operasi?: string;
  telepon?: string;
  status_aktif: boolean;
  created_at: string;
  updated_at: string;
}

// Master Biro / Bagian / Kedeputian dalam satu Kantor SAR
export interface Biro {
  id: string;               // Contoh: 'biro-ops-mks', 'biro-umum-mks'
  kantor_id: string;        // Foreign key ke Kantor
  nama: string;             // Contoh: 'Seksi Operasi dan Siaga'
  kode?: string;            // Contoh: 'OPS'
  status_aktif: boolean;
  created_at: string;
  updated_at: string;
}

export type AccountStatus = 'menunggu_persetujuan' | 'aktif' | 'ditolak' | 'dinonaktifkan';

export type RequestStatus = 'menunggu' | 'dikonfirmasi' | 'ditolak' | 'dibatalkan' | 'selesai';

export type SessionStatus = 'menunggu_konfirmasi' | 'dikonfirmasi' | 'selesai' | 'dibatalkan';

export type SessionMethod = 'online' | 'offline';

export type FileType = 'rujukan' | 'laporan' | 'avatar' | 'lampiran_custom' | 'arsip';

export type FileAction = 'unggah' | 'lihat' | 'unduh' | 'ganti' | 'arsip' | 'hapus' | 'ditolak';

export interface UserProfile {
  id: string;
  nip: string;
  nama_lengkap: string;
  email: string;
  no_wa: string;
  no_wa_terverifikasi: boolean;
  role: UserRole;
  kantor_id?: string | null;  // Multi-tenant: ID Kantor SAR
  biro_id?: string | null;    // Multi-tenant: ID Biro / Bagian
  nama_kantor?: string;       // Label kantor terdenormalisasi
  nama_biro?: string;         // Label biro terdenormalisasi
  unit_kerja: string;
  pangkat_golongan: string;
  jabatan: string;
  spesialisasi?: string;
  bio?: string;
  str_sip?: string;
  jenis_kelamin?: 'Laki-laki' | 'Perempuan';
  pengalaman_tahun?: number;
  foto_file_id?: string;
  foto_url?: string;
  status_akun: AccountStatus;
  custom_data: Record<string, any>;
  preferensi_tampilan: {
    tema: 'terang' | 'gelap' | 'sistem';
    kurangi_animasi: boolean;
    kepadatan: 'nyaman' | 'ringkas';
    baris_per_halaman: number;
    format_tanggal: string;
    format_jam: '12' | '24';
    zona_waktu: string;
    awal_pekan: number;
    pintasan_keyboard: boolean;
  };
  preferensi_konseling?: {
    metode_favorit: SessionMethod;
    jam_nyaman: string;
  };
  kontak_darurat?: {
    nama: string;
    hubungan: string;
    no_telepon: string;
  };
  wajib_ganti_password?: boolean;
  password?: string;
  password_hash?: string;
  password_diubah_pada?: string;
  terkunci_sampai?: string | null;
  ics_token?: string;
  created_at: string;
  updated_at: string;
}

export interface MasterDataItem {
  id: string;
  tipe: 'kategori_keluhan' | 'urgensi' | 'unit_kerja' | 'pangkat' | 'jabatan' | 'spesialisasi' | 'metode' | 'jenis_riwayat' | 'jenis_rujukan' | 'jenis_laporan' | 'status_label';
  kode: string;
  label: string;
  warna?: string;
  deskripsi?: string;
  urutan: number;
  aktif: boolean;
  meta?: Record<string, any>;
}

export interface MasterLocation {
  id: string;
  nama: string;
  gedung: string;
  lantai: string;
  ruangan: string;
  kapasitas: number;
  fasilitas?: string;
  aktif: boolean;
}

export interface FieldDefinition {
  id: string;
  target_form: 'pengajuan_konseling' | 'profil_pegawai' | 'profil_psikolog';
  nama_field: string;
  label: string;
  tipe_input: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'multiselect' | 'checkbox' | 'file';
  placeholder?: string;
  wajib: boolean;
  opsi?: string[];
  role_visibility: UserRole[];
  editable_by_user: boolean;
  urutan: number;
  aktif: boolean;
}

export interface CounselingRequest {
  id: string;
  kode_pengajuan: string;
  pegawai_id: string;
  pegawai?: UserProfile;
  kantor_id?: string | null;
  biro_id?: string | null;
  tanggal_diinginkan: string;
  jam_diinginkan: string;
  metode: SessionMethod;
  kategori_keluhan_id: string;
  kategori_keluhan?: MasterDataItem;
  tingkat_urgensi_id: string;
  tingkat_urgensi?: MasterDataItem;
  deskripsi_keluhan: string;
  custom_data: Record<string, any>;
  status: RequestStatus;
  alasan_penolakan?: string;
  disetujui_oleh?: string;
  disetujui_pada?: string;
  created_at: string;
}

export interface Session {
  id: string;
  kode_sesi: string;
  request_id?: string;
  pegawai_id: string;
  pegawai?: UserProfile;
  psikolog_id: string;
  psikolog?: UserProfile;
  kantor_id?: string | null;
  biro_id?: string | null;
  tanggal: string; // YYYY-MM-DD
  jam_mulai: string; // HH:mm
  jam_selesai: string; // HH:mm
  durasi_menit: number;
  metode: SessionMethod;
  platform_online?: string;
  link_meeting?: string;
  meeting_id?: string;
  lokasi_offline?: string;
  gedung?: string;
  lantai?: string;
  ruangan?: string;
  status: SessionStatus;
  catatan_admin?: string;
  has_notes?: boolean;
  note?: SessionNote;
  created_at: string;
  updated_at: string;
}

export interface SessionNote {
  id: string;
  session_id: string;
  psikolog_id: string;
  kantor_id?: string | null;
  biro_id?: string | null;
  ringkasan_konseling: string;
  evaluasi_psikologis?: string;
  rekomendasi?: string;
  tindakan_lanjutan?: string;
  catatan_pegawai?: string;
  laporan_id?: string;
  visible_to_pegawai: boolean;
  created_at: string;
  updated_at: string;
}

export interface FollowupRequest {
  id: string;
  session_id: string;
  session?: Session;
  pegawai_id: string;
  pegawai?: UserProfile;
  psikolog_id: string;
  psikolog?: UserProfile;
  kantor_id?: string | null;
  biro_id?: string | null;
  diusulkan_oleh: string;
  alasan_lanjutan: string;
  jumlah_sesi_disarankan: number;
  prioritas: 'biasa' | 'segera';
  status: 'menunggu' | 'disetujui' | 'ditolak' | 'dijadwalkan';
  catatan_admin?: string;
  created_at: string;
}

export interface Referral {
  id: string;
  nomor_surat: string;
  pegawai_id: string;
  pegawai?: UserProfile;
  psikolog_id?: string;
  psikolog?: UserProfile;
  kantor_id?: string | null;
  biro_id?: string | null;
  diusulkan_oleh: string;
  jenis_rujukan: string;
  tujuan_rujukan: string;
  indikasi_klinis?: string;
  diagnosa_awal?: string;
  file_id?: string;
  file?: StoredFile;
  status: 'menunggu_persetujuan' | 'diterbitkan' | 'ditolak';
  catatan_admin?: string;
  diterbitkan_oleh?: string;
  diterbitkan_pada?: string;
  created_at: string;
}

export interface Report {
  id: string;
  nomor_laporan?: string;
  judul: string;
  jenis_laporan: string;
  deskripsi?: string;
  pegawai_id?: string;
  pegawai?: UserProfile;
  psikolog_id: string;
  psikolog?: UserProfile;
  kantor_id?: string | null;
  biro_id?: string | null;
  session_id?: string;
  session?: Session;
  file_id?: string;
  file?: StoredFile;
  hasil_observasi?: string;
  kesimpulan_rekomendasi?: string;
  periode_mulai?: string;
  periode_selesai?: string;
  status: 'draft' | 'diunggah' | 'ditinjau' | 'diarsipkan';
  created_at: string;
  updated_at?: string;
}

export interface EmployeeHistory {
  id: string;
  pegawai_id: string;
  kantor_id?: string | null;
  biro_id?: string | null;
  jenis_riwayat: string;
  judul: string;
  keterangan: string;
  tanggal_kejadian: string;
  tercatat_oleh?: string;
  created_at: string;
}

export interface StoredFile {
  id: string;
  drive_file_id: string;
  nama_file: string;
  mime_type: string;
  ukuran_bytes: number;
  jenis: FileType;
  kantor_id?: string | null;
  biro_id?: string | null;
  diunggah_oleh: string;
  uploader?: UserProfile;
  terkait_tipe?: string;
  terkait_id?: string;
  is_archived: boolean;
  created_at: string;
}

export interface FileAccessLog {
  id: string;
  file_id: string;
  file_name?: string;
  user_id: string;
  user_name?: string;
  role: UserRole;
  aksi: FileAction;
  ip_address: string;
  user_agent: string;
  detail?: Record<string, any>;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  kantor_id?: string | null;
  biro_id?: string | null;
  judul: string;
  pesan: string;
  tipe: 'info' | 'sukses' | 'peringatan' | 'penting';
  tautan?: string;
  is_read: boolean;
  metadata?: Record<string, any>;
  created_at: string;
}

export interface NotificationEventConfig {
  id: string;
  event_key: string;
  nama_event: string;
  deskripsi?: string;
  lonceng_aktif: boolean;
  wa_aktif: boolean;
  email_aktif: boolean;
  penerima: UserRole[];
  is_mandatory: boolean;
  template_lonceng: string;
  template_wa: string;
  template_email?: string;
}

export interface ReminderRule {
  id: string;
  nama: string;
  offset_nilai: number;
  offset_satuan: 'menit' | 'jam' | 'hari';
  tipe_offset: 'sebelum' | 'sesudah';
  penerima: UserRole[];
  template_wa: string;
  aktif: boolean;
}

export interface WaLog {
  id: string;
  session_id?: string;
  event_key: string;
  target_nomor: string;
  pesan: string;
  status: 'pending' | 'terkirim' | 'gagal';
  respon_api?: any;
  attempt_count: number;
  created_at: string;
}

export interface WaQueueItem {
  id: string;
  target_nomor: string;
  pesan: string;
  priority: number;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  attempt_count: number;
  scheduled_at: string;
  sent_at?: string;
  last_error?: string;
}

export interface PsikologAvailability {
  id: string;
  psikolog_id: string;
  hari_indeks: number; // 0=Minggu, 1=Senin, ..., 6=Sabtu
  jam_mulai: string;
  jam_selesai: string;
  metode: 'online' | 'offline' | 'semua';
  aktif: boolean;
}

export interface PsikologTimeOff {
  id: string;
  psikolog_id: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  alasan: string;
  status: 'menunggu' | 'disetujui' | 'ditolak';
}

export interface BlockedDate {
  id: string;
  tanggal: string;
  keterangan: string;
  tipe: 'hari_libur' | 'cuti_bersama' | 'siaga_sar_nasional';
}

export interface AppSettings {
  identitas: {
    nama_aplikasi: string;
    nama_instansi: string;
    tagline: string;
    footer_text: string;
    kontak_bantuan: string;
    teks_login?: string;
    teks_pengantar_pegawai?: string;
    logo_url?: string;
    logo_path?: string;
    logo_teks?: string;
    favicon_url?: string;
  };
  tema_palet: {
    terang: {
      bg: string;
      card: string;
      border: string;
      text_primary: string;
      text_secondary: string;
      primary: string;
      primary_hover: string;
      accent: string;
    };
    gelap: {
      bg: string;
      card: string;
      border: string;
      text_primary: string;
      text_secondary: string;
      primary: string;
      primary_hover: string;
      accent: string;
    };
    status: {
      menunggu: string;
      dikonfirmasi: string;
      selesai: string;
      ditolak: string;
      dibatalkan: string;
    };
    radius: string;
    font_family: string;
  };
  aturan_bisnis: {
    registrasi_perlu_persetujuan: boolean;
    rujukan_perlu_persetujuan: boolean;
    sesi_lanjutan_perlu_persetujuan: boolean;
    catatan_tampil_default_ke_pegawai: boolean;
    durasi_default_menit: number;
    jam_kerja_mulai: string;
    jam_kerja_selesai: string;
    hari_kerja: number[];
    jeda_minimal_antar_sesi_menit: number;
    batas_pengajuan_aktif_per_pegawai: number;
    minimal_hari_sebelum_pengajuan: number;
    zona_waktu: string;
    format_tanggal: string;
    maks_ukuran_file_mb: number;
    ekstensi_diizinkan: string[];
  };
  pengaturan_file: {
    watermark_aktif: boolean;
    format_watermark: string;
    role_lihat_riwayat_akses: UserRole[];
    role_dapat_mengunduh?: UserRole[];
    retensi_log_hari: number;
    ambang_akses_mencurigakan_per_jam: number;
    blokir_klik_kanan_viewer: boolean;
  };
  pengaturan_kalender: {
    jam_awal_grid: string;
    jam_akhir_grid: string;
    jam_auto_scroll: string;
    interval_menit: number;
    awal_pekan: number;
    tampilan_default_admin: string;
    tampilan_default_psikolog: string;
    tampilan_default_pegawai: string;
    tampilkan_akhir_pekan: boolean;
    izinkan_drag_resize_admin: boolean;
    izinkan_ics_subscription: boolean;
  };
  kebijakan_akun: {
    panjang_minimal_password: number;
    wajib_huruf_besar: boolean;
    wajib_angka: boolean;
    wajib_simbol: boolean;
    masa_berlaku_hari: number;
    wajib_ganti_pertama: boolean;
    batas_gagal_login: number;
    lama_kunci_menit: number;
    otp_masa_berlaku_menit: number;
    otp_maks_percobaan: number;
  };
}

export interface IntegrationConfig {
  provider: 'fonnte' | 'google_drive' | 'zoom' | 'email_smtp';
  aktif: boolean;
  status_terakhir: 'terhubung' | 'belum_dikonfigurasi' | 'error';
  pesan_error_terakhir?: string;
  dicek_pada?: string;
  config: Record<string, any>;
}

export interface SettingsAuditLog {
  id: string;
  user_id: string;
  user_name?: string;
  role?: string;
  section: string;
  action: string;
  keterangan?: string;
  old_value?: any;
  new_value?: any;
  ip_address?: string;
  created_at: string;
}

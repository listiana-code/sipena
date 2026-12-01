// ====================================================================
// SETTINGS LOADER DENGAN CACHE & REVALIDASI
// Mengambil konfigurasi dinamis (tema, aturan bisnis, file, kalender)
// ====================================================================

import { AppSettings } from './types';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  identitas: {
    nama_aplikasi: 'SIPENA',
    nama_instansi: 'Badan Nasional Pencarian dan Pertolongan (BASARNAS)',
    tagline: 'Sistem Informasi Pelayanan, Aman Dan Nyaman',
    footer_text: '© 2026 Biro Kepegawaian & Organisasi BASARNAS. Hak Cipta Dilindungi Undang-Undang.',
    kontak_bantuan: '+62 812-3456-7890 (Layanan Konseling SAR)',
    teks_login: 'Silakan masuk menggunakan NIP atau Akun BASARNAS resmi untuk mengakses layanan konsultasi psikologis.',
    teks_pengantar_pegawai: 'Layanan konseling psikologis rahasia untuk mendukung kesehatan mental dan resiliensi personel BASARNAS.',
  },
  tema_palet: {
    terang: {
      bg: '#F7F9FB',
      card: '#FFFFFF',
      border: '#E5E9EF',
      text_primary: '#1F2937',
      text_secondary: '#6B7280',
      primary: '#3F7F93',
      primary_hover: '#326778',
      accent: '#7FA89A',
    },
    gelap: {
      bg: '#0F1720',
      card: '#17212B',
      border: '#26323F',
      text_primary: '#E6EBF0',
      text_secondary: '#94A3B8',
      primary: '#6FB1C4',
      primary_hover: '#5DA1B4',
      accent: '#8EB7A9',
    },
    status: {
      menunggu: '#F59E0B',
      dikonfirmasi: '#7FA89A',
      selesai: '#3F7F93',
      ditolak: '#EF4444',
      dibatalkan: '#9CA3AF',
    },
    radius: '14px',
    font_family: 'Plus Jakarta Sans',
  },
  aturan_bisnis: {
    registrasi_perlu_persetujuan: false,
    rujukan_perlu_persetujuan: true,
    sesi_lanjutan_perlu_persetujuan: true,
    catatan_tampil_default_ke_pegawai: false,
    durasi_default_menit: 60,
    jam_kerja_mulai: '08:00',
    jam_kerja_selesai: '17:00',
    hari_kerja: [1, 2, 3, 4, 5],
    jeda_minimal_antar_sesi_menit: 15,
    batas_pengajuan_aktif_per_pegawai: 2,
    minimal_hari_sebelum_pengajuan: 1,
    zona_waktu: 'Asia/Jakarta',
    format_tanggal: 'DD/MM/YYYY',
    maks_ukuran_file_mb: 4,
    ekstensi_diizinkan: ['.pdf', '.jpg', '.jpeg', '.png'],
  },
  pengaturan_file: {
    watermark_aktif: true,
    format_watermark: 'RAHASIA BASARNAS - {{nama_user}} ({{role}}) - {{tanggal_jam}}',
    role_lihat_riwayat_akses: ['admin'],
    retensi_log_hari: 365,
    ambang_akses_mencurigakan_per_jam: 10,
    blokir_klik_kanan_viewer: true,
  },
  pengaturan_kalender: {
    jam_awal_grid: '07:00',
    jam_akhir_grid: '18:00',
    jam_auto_scroll: '08:00',
    interval_menit: 30,
    awal_pekan: 1, // Senin
    tampilan_default_admin: 'timeGridWeek',
    tampilan_default_psikolog: 'timeGridWeek',
    tampilan_default_pegawai: 'dayGridMonth',
    tampilkan_akhir_pekan: false,
    izinkan_drag_resize_admin: true,
    izinkan_ics_subscription: true,
  },
  kebijakan_akun: {
    panjang_minimal_password: 8,
    wajib_huruf_besar: true,
    wajib_angka: true,
    wajib_simbol: false,
    masa_berlaku_hari: 90,
    wajib_ganti_pertama: true,
    batas_gagal_login: 5,
    lama_kunci_menit: 15,
    otp_masa_berlaku_menit: 5,
    otp_maks_percobaan: 3,
  },
};

// In-Memory cache dengan TTL (60 detik)
let cachedSettings: AppSettings | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60 * 1000;

export function invalidateSettingsCache() {
  cachedSettings = null;
  cacheTimestamp = 0;
}

export function getCachedSettings(): AppSettings {
  const now = Date.now();
  if (cachedSettings && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedSettings;
  }

  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('basarnas_app_settings');
      if (stored) {
        const parsed = { ...DEFAULT_APP_SETTINGS, ...JSON.parse(stored) };
        cachedSettings = parsed;
        cacheTimestamp = now;
        return parsed;
      }
    } catch {

      // ignore
    }
  }

  cachedSettings = DEFAULT_APP_SETTINGS;
  cacheTimestamp = now;
  return DEFAULT_APP_SETTINGS;
}


export function updateLocalSettings(newSettings: Partial<AppSettings>) {
  const current = getCachedSettings();
  const updated = {
    ...current,
    ...newSettings,
  };
  cachedSettings = updated;
  cacheTimestamp = Date.now();

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('basarnas_app_settings', JSON.stringify(updated));
    } catch {
      // ignore
    }
  }
  return updated;
}

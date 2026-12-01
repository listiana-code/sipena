// ====================================================================
// TEMPLATE ENGINE UNTUK NOTIFIKASI & WHATSAPP
// Mendukung tag ramah [Nama Pegawai] dan placeholder {{key}}
// ====================================================================

export interface TemplateContext {
  nama_pegawai?: string;
  nama_psikolog?: string;
  tanggal?: string;
  jam_mulai?: string;
  jam_selesai?: string;
  durasi?: string | number;
  metode?: 'online' | 'offline' | string;
  link_meeting?: string;
  platform?: string;
  lokasi?: string;
  gedung?: string;
  lantai?: string;
  ruangan?: string;
  unit_kerja?: string;
  jabatan?: string;
  kategori_keluhan?: string;
  kode_pengajuan?: string;
  kode_sesi?: string;
  alasan_penolakan?: string;
  nama_aplikasi?: string;
  link_aplikasi?: string;
  nomor_surat?: string;
  nomor_wa_admin?: string;
  nama_user?: string;
  role?: string;
  [key: string]: any;
}

/**
 * Mapping tag ramah manusia [Nama Variabel] ke format kunci internal
 */
const BRACKET_TAG_MAPPING: Record<string, string> = {
  '[nama pegawai]': '{{nama_pegawai}}',
  '[nama klien]': '{{nama_pegawai}}',
  '[nama psikolog]': '{{nama_psikolog}}',
  '[nama penerima]': '{{nama_penerima}}',
  '[nama anda]': '{{nama_penerima}}',
  '[nama user]': '{{nama_user}}',
  '[tanggal]': '{{tanggal}}',
  '[hari/tanggal]': '{{tanggal}}',
  '[jam mulai]': '{{jam_mulai}}',
  '[jam selesai]': '{{jam_selesai}}',
  '[metode]': '{{metode}}',
  '[tautan atau ruangan]': '{{tautan_atau_ruangan}}',
  '[lokasi / tautan]': '{{tautan_atau_ruangan}}',
  '[tempat / tautan]': '{{tautan_atau_ruangan}}',
  '[unit kerja]': '{{unit_kerja}}',
  '[kategori keluhan]': '{{kategori_keluhan}}',
  '[kode pengajuan]': '{{kode_pengajuan}}',
  '[kode sesi]': '{{kode_sesi}}',
  '[nomor surat]': '{{nomor_surat}}',
  '[alasan penolakan]': '{{alasan_penolakan}}',
  '[alasan pembatalan]': '{{alasan_penolakan}}',
  '[nomor wa admin]': '{{nomor_wa_admin}}',
  '[nama aplikasi]': '{{nama_aplikasi}}',
  '[link portal]': '{{link_aplikasi}}',
};

/**
 * Sanitasi string teks dari karakter injeksi HTML / script berbahaya (CWE-79 XSS Prevention)
 */
export function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Render template teks dengan parsing placeholder dinamis dan kondisional.
 * Menghapus tag script berbahaya pada input teks.
 */
export function renderTemplate(
  templateString: string,
  context: TemplateContext = {},
  options: { escapeForHtml?: boolean } = {}
): string {
  if (!templateString) return '';

  let output = templateString;

  // Resolusi dinamis lokasi vs tautan meeting
  const resolvedTautanRuangan =
    String(context.metode || '').toLowerCase() === 'online'
      ? context.link_meeting || 'Google Meet (Tautan akan dibagikan)'
      : Array.from(
          new Set([context.ruangan, context.lantai, context.gedung, context.lokasi].filter(Boolean))
        ).join(', ') || 'Ruang Konseling Kantor BASARNAS';

  // Fallback nomor WA Admin
  let adminPhone = context.nomor_wa_admin;
  if (!adminPhone && typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('basarnas_admin_wa');
      if (stored) adminPhone = stored;
    } catch (e) {}
  }
  if (!adminPhone) adminPhone = '0812-3456-7890';

  // Fallback default aplikasi jika belum terisi
  const enrichedContext: TemplateContext = {
    nama_aplikasi: 'SIPENA',
    link_aplikasi: typeof window !== 'undefined' ? window.location.origin : 'https://konseling.basarnas.go.id',
    tautan_atau_ruangan: resolvedTautanRuangan,
    nomor_wa_admin: adminPhone,
    ...context,
  };

  // 1. Konversi tag ramah dalam kurung siku [Tag] ke placeholder internal
  for (const [bracketTag, mustacheTag] of Object.entries(BRACKET_TAG_MAPPING)) {
    const escaped = bracketTag.replace(/[[\]/]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    output = output.replace(regex, mustacheTag);
  }

  // 2. Parsing Blok Kondisional Warisan: {{#online}}...{{/online}}
  const isOnline = String(enrichedContext.metode || '').toLowerCase() === 'online';
  output = output.replace(/\{\{#online\}\}([\s\S]*?)\{\{\/online\}\}/gi, isOnline ? '$1' : '');

  // 3. Parsing Blok Kondisional Warisan: {{#offline}}...{{/offline}}
  const isOffline = String(enrichedContext.metode || '').toLowerCase() === 'offline';
  output = output.replace(/\{\{#offline\}\}([\s\S]*?)\{\{\/offline\}\}/gi, isOffline ? '$1' : '');

  // 4. Parsing Blok Kondisional Umum: {{#if_key}}...{{/if_key}}
  const generalCondRegex = /\{\{#if_([a-zA-Z0-9_]+)\}\}([\s\S]*?)\{\{\/if_\1\}\}/gi;
  output = output.replace(generalCondRegex, (_, key, content) => {
    return enrichedContext[key] ? content : '';
  });

  // 5. Replace placeholder {{key}} dengan sanitasi
  const placeholderRegex = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  output = output.replace(placeholderRegex, (match, key) => {
    const val = enrichedContext[key];
    if (val !== undefined && val !== null) {
      const rawStr = String(val);
      // Strip potentially dangerous inline script tags or escape if HTML option enabled
      const sanitized = rawStr.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
      return options.escapeForHtml ? escapeHtml(sanitized) : sanitized;
    }
    return ''; // Hilangkan placeholder kosong
  });

  // 6. Bersihkan baris kosong berlebih
  return output.replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Daftar variabel tag ramah non-koding untuk disisipkan ke editor
 */
export const FRIENDLY_TAGS = [
  { tag: '[Nama Penerima]', label: 'Nama Penerima Pesan (Otomatis Pegawai/Psikolog)', contoh: 'Nama yang dituju' },
  { tag: '[Nama Pegawai]', label: 'Nama Pegawai / Klien', contoh: 'Budi Santoso, S.Kom.' },
  { tag: '[Nama Psikolog]', label: 'Nama Psikolog Pendamping', contoh: 'Dra. Nurul Hidayati, M.Psi.' },
  { tag: '[Tanggal]', label: 'Tanggal Sesi', contoh: '25/10/2026' },
  { tag: '[Jam Mulai]', label: 'Jam Mulai', contoh: '09:00' },
  { tag: '[Jam Selesai]', label: 'Jam Selesai', contoh: '10:00' },
  { tag: '[Metode]', label: 'Metode Konseling', contoh: 'Online / Offline' },
  { tag: '[Tautan atau Ruangan]', label: 'Link Meet / Ruang Konseling', contoh: 'https://meet.google.com/... atau Ruang 304' },
  { tag: '[Unit Kerja]', label: 'Unit Kerja Pegawai', contoh: 'Kantor SAR Jakarta' },
  { tag: '[Kategori Keluhan]', label: 'Kategori Keluhan', contoh: 'Stres Pasca-Operasi SAR' },
  { tag: '[Kode Pengajuan]', label: 'Kode Permohonan', contoh: 'REQ-2026-1001' },
  { tag: '[Kode Sesi]', label: 'Kode Sesi', contoh: 'SES-2026-0045' },
  { tag: '[Nomor Surat]', label: 'Nomor Surat Rujukan', contoh: 'B/142/SAR-KONS/X/2026' },
  { tag: '[Alasan Penolakan]', label: 'Alasan Penolakan / Catatan', contoh: 'Jadwal psikolog penuh' },
  { tag: '[Nomor WA Admin]', label: 'Nomor WA Admin / Helpdesk', contoh: '0812-3456-7890' },
];

/**
 * Fallback kompatibilitas
 */
export const AVAILABLE_PLACEHOLDERS = FRIENDLY_TAGS.map((t) => ({
  key: t.tag,
  label: t.label,
  contoh: t.contoh,
}));

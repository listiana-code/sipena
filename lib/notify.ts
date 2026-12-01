// ====================================================================
// CENTRAL NOTIFICATION DISPATCHER: notify(eventKey, targets, context)
// Mengirim notifikasi lonceng in-app, antrean WhatsApp Fonnte, dan email
// Memisahkan secara tegas pesan dan nama sapaan untuk Pegawai vs Psikolog
// ====================================================================

import { TemplateContext, renderTemplate } from './template';
import { sendWhatsApp, normalizePhoneNumber, isWithinAllowedHours } from './fonnte';
import { NotificationEventConfig, WaLog, WaQueueItem, NotificationItem, UserRole } from './types';
import { db } from './storage';

// Event notification registry default (Terpisah jelas untuk Pegawai vs Psikolog)
export const DEFAULT_NOTIFICATION_EVENTS: Record<string, Partial<NotificationEventConfig>> = {
  registrasi_baru: {
    nama_event: 'Registrasi Akun Baru',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Registrasi akun atas nama {{nama_penerima}} telah diterima.',
    template_wa: 'Halo {{nama_penerima}},\n\nRegistrasi akun Anda di {{nama_aplikasi}} telah kami terima. Tim admin akan memverifikasi permohonan pendaftaran Anda.',
  },
  akun_disetujui: {
    nama_event: 'Akun Disetujui',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Akun Anda telah disetujui. Silakan masuk ke portal sistem.',
    template_wa: 'Yth. {{nama_penerima}},\n\nAkun Anda di {{nama_aplikasi}} telah DISETUJUI oleh Admin. Anda kini dapat masuk ke portal dan menggunakan seluruh fasilitas layanan konseling.',
  },
  pengajuan_dibuat: {
    nama_event: 'Pengajuan Sesi Baru (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: false,
    template_lonceng: 'Pengajuan konseling baru dengan kode {{kode_pengajuan}} telah diajukan.',
    template_wa: 'Yth. {{nama_pegawai}},\n\nPengajuan konseling Anda (Kategori: {{kategori_keluhan}}, Kode: {{kode_pengajuan}}) berhasil kami terima. Harap menunggu konfirmasi penetapan jadwal dan psikolog dari Admin.',
  },

  // 1. SESI DIKONFIRMASI / JADWAL BARU (KE PEGAWAI)
  sesi_dikonfirmasi_pegawai: {
    nama_event: 'Jadwal Konseling Dikonfirmasi (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Sesi konseling Anda ({{kode_sesi}}) bersama Psikolog {{nama_psikolog}} telah dijadwalkan pada {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Yth. {{nama_pegawai}},\n\nSesi konseling psikologis Anda di BASARNAS telah berhasil dikonfirmasi:\n- Psikolog Pendamping: {{nama_psikolog}}\n- Hari/Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Metode: {{metode}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nMohon hadir tepat waktu. Seluruh sesi dan percakapan dijaga kerahasiaannya sesuai kode etik profesi.\n\nJika ada pertanyaan darurat, hubungi Hotline Admin di {{nomor_wa_admin}}.',
  },

  // 2. SESI DIKONFIRMASI / PENUGASAN BARU (KE PSIKOLOG)
  sesi_dikonfirmasi_psikolog: {
    nama_event: 'Penugasan Konseling Baru (Ke Psikolog)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Penugasan konseling baru: pendampingan klien {{nama_pegawai}} pada {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Yth. {{nama_psikolog}},\n\nAnda telah ditugaskan mendampingi sesi konseling personel BASARNAS:\n- Nama Klien: {{nama_pegawai}}\n- Unit Kerja: {{unit_kerja}}\n- Kategori Keluhan: {{kategori_keluhan}}\n- Hari/Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Metode: {{metode}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nDetail lengkap berkas konseling dapat diakses melalui portal konseling BASARNAS.',
  },

  // Alias Umum Penetapan Jadwal
  jadwal_konseling_disetujui: {
    nama_event: 'Jadwal Konseling Ditetapkan (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Sesi konseling Anda ({{kode_sesi}}) bersama Psikolog {{nama_psikolog}} dijadwalkan pada {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Yth. {{nama_pegawai}},\n\nSesi konseling Anda telah dijadwalkan bersama Psikolog {{nama_psikolog}}:\n- Hari/Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Metode: {{metode}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nMohon hadir tepat waktu. Sesi ini bersifat rahasia sesuai kode etik profesi.',
  },

  // 3. SESI LANJUTAN DISETUJUI (KE PEGAWAI)
  sesi_lanjutan_disetujui: {
    nama_event: 'Sesi Lanjutan Disetujui (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Usulan sesi konseling lanjutan Anda bersama Psikolog {{nama_psikolog}} telah disetujui.',
    template_wa: 'Yth. {{nama_pegawai}},\n\nUsulan sesi konseling lanjutan Anda bersama Psikolog {{nama_psikolog}} telah disetujui oleh Koordinator Admin:\n- Hari/Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Metode: {{metode}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nSilakan konfirmasi kehadiran Anda melalui portal aplikasi.',
  },

  // 4. SESI LANJUTAN DISETUJUI (KE PSIKOLOG)
  sesi_lanjutan_psikolog: {
    nama_event: 'Sesi Lanjutan Disetujui (Ke Psikolog)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Sesi lanjutan untuk klien {{nama_pegawai}} telah disetujui & dijadwalkan pada {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Yth. {{nama_psikolog}},\n\nUsulan sesi konseling lanjutan untuk klien {{nama_pegawai}} telah disetujui oleh Admin dan resmi dijadwalkan:\n- Nama Klien: {{nama_pegawai}}\n- Unit Kerja: {{unit_kerja}}\n- Hari/Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Metode: {{metode}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nJadwal telah ditambahkan ke kalender tugas Anda di portal.',
  },
  sesi_lanjutan_disetujui_psikolog: {
    nama_event: 'Sesi Lanjutan Disetujui (Ke Psikolog)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Sesi lanjutan untuk klien {{nama_pegawai}} telah disetujui & dijadwalkan pada {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Yth. {{nama_psikolog}},\n\nUsulan sesi konseling lanjutan untuk klien {{nama_pegawai}} telah disetujui oleh Admin dan resmi dijadwalkan:\n- Nama Klien: {{nama_pegawai}}\n- Unit Kerja: {{unit_kerja}}\n- Hari/Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Metode: {{metode}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nJadwal telah ditambahkan ke kalender tugas Anda di portal.',
  },

  // 5. PENYESUAIAN JADWAL (KE PEGAWAI)
  jadwal_diubah: {
    nama_event: 'Penyesuaian Jadwal (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Pembaruan jadwal sesi konseling {{kode_sesi}} menjadi {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Pemberitahuan Penyesuaian Jadwal:\n\nYth. {{nama_pegawai}}, jadwal sesi konseling Anda bersama Psikolog {{nama_psikolog}} telah disesuaikan kembali:\n- Jadwal Baru: {{tanggal}}, Pukul {{jam_mulai}} - {{jam_selesai}} WIB\n- Psikolog Pendamping: {{nama_psikolog}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nApabila berhalangan hadir, silakan hubungi admin di {{nomor_wa_admin}}.',
  },

  // 6. PENYESUAIAN JADWAL (KE PSIKOLOG)
  jadwal_diubah_psikolog: {
    nama_event: 'Penyesuaian Jadwal Penugasan (Ke Psikolog)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Jadwal pendampingan klien {{nama_pegawai}} ({{kode_sesi}}) disesuaikan menjadi {{tanggal}} pukul {{jam_mulai}} WIB.',
    template_wa: 'Pemberitahuan Penyesuaian Jadwal Penugasan:\n\nYth. {{nama_psikolog}}, jadwal sesi konseling pendampingan klien {{nama_pegawai}} telah disesuaikan kembali oleh Admin:\n- Jadwal Baru: {{tanggal}}, Pukul {{jam_mulai}} - {{jam_selesai}} WIB\n- Nama Klien: {{nama_pegawai}}\n- Unit Kerja: {{unit_kerja}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n- Kode Sesi: {{kode_sesi}}\n\nMohon memeriksa pembaruan kalender tugas Anda di portal aplikasi.',
  },

  // 7. PEMBATALAN SESI (KE PEGAWAI)
  jadwal_dibatalkan: {
    nama_event: 'Pembatalan Sesi (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Sesi konseling pada tanggal {{tanggal}} pukul {{jam_mulai}} WIB telah dibatalkan.',
    template_wa: 'Pemberitahuan Pembatalan Sesi:\n\nYth. {{nama_pegawai}}, sesi konseling Anda pada tanggal {{tanggal}} pukul {{jam_mulai}} WIB telah dibatalkan.\nAlasan/Keterangan: {{alasan_penolakan}}\n\nUntuk menjadwalkan ulang, silakan ajukan permohonan baru di portal atau hubungi Admin Konseling di {{nomor_wa_admin}}.',
  },

  // 8. PEMBATALAN SESI (KE PSIKOLOG)
  jadwal_dibatalkan_psikolog: {
    nama_event: 'Pembatalan Jadwal Konseling (Ke Psikolog)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Sesi konseling pendampingan klien {{nama_pegawai}} pada {{tanggal}} telah dibatalkan.',
    template_wa: 'Pemberitahuan Pembatalan Jadwal Konseling:\n\nYth. {{nama_psikolog}}, sesi konseling pendampingan klien {{nama_pegawai}} pada tanggal {{tanggal}} pukul {{jam_mulai}} WIB telah dibatalkan oleh Admin.\nAlasan/Keterangan: {{alasan_penolakan}}\n\nSlot waktu tersebut telah dikosongkan dari agenda kerja Anda di portal.',
  },

  // 9. PENGINGAT 24 JAM (KE PEGAWAI)
  pengingat_24jam: {
    nama_event: 'Pengingat Sesi H-24 Jam (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: false,
    template_lonceng: 'Pengingat: Sesi konseling Anda bersama Psikolog {{nama_psikolog}} dijadwalkan besok pukul {{jam_mulai}} WIB.',
    template_wa: 'Halo {{nama_pegawai}},\n\nMengingatkan kembali bahwa sesi konseling psikologis Anda dijadwalkan BESOK:\n- Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Psikolog: {{nama_psikolog}}\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n\nMohon hadir tepat waktu. Tetap semangat dalam menjalankan tugas mulia SAR!',
  },

  // 10. PENGINGAT 24 JAM (KE PSIKOLOG)
  pengingat_24jam_psikolog: {
    nama_event: 'Pengingat Sesi H-24 Jam (Ke Psikolog)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: false,
    template_lonceng: 'Pengingat: Agenda pendampingan klien {{nama_pegawai}} dijadwalkan besok pukul {{jam_mulai}} WIB.',
    template_wa: 'Halo {{nama_psikolog}},\n\nMengingatkan kembali agenda pendampingan konseling Anda BESOK:\n- Klien: {{nama_pegawai}} ({{unit_kerja}})\n- Tanggal: {{tanggal}}\n- Pukul: {{jam_mulai}} - {{jam_selesai}} WIB\n- Lokasi / Tautan: {{tautan_atau_ruangan}}\n\nTerima kasih atas dedikasi dan kesiapan Anda.',
  },

  // 11. PENGAJUAN DITOLAK (KE PEGAWAI)
  pengajuan_ditolak: {
    nama_event: 'Pengajuan Ditolak (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Pengajuan konseling dengan kode {{kode_pengajuan}} belum dapat disetujui.',
    template_wa: 'Yth. {{nama_pegawai}},\n\nPermohonan konseling Kode {{kode_pengajuan}} belum dapat disetujui saat ini.\nKeterangan Admin: {{alasan_penolakan}}\n\nSilakan menghubungi Admin Konseling di {{nomor_wa_admin}} jika membutuhkan konsultasi lebih lanjut.',
  },

  // 12. SURAT RUJUKAN (KE PEGAWAI)
  rujukan_diterbitkan: {
    nama_event: 'Surat Rujukan Diterbitkan (Ke Pegawai)',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'Surat rujukan klinis telah diterbitkan untuk Anda (Nomor: {{nomor_surat}}).',
    template_wa: 'Yth. {{nama_pegawai}},\n\nSurat rujukan layanan psikologi lanjutan telah diterbitkan dengan Nomor: {{nomor_surat}} oleh Psikolog {{nama_psikolog}}.\n\nSilakan buka menu Rujukan di aplikasi {{nama_aplikasi}} untuk pratinjau dokumen rahasia.',
  },

  // 13. KEAMANAN
  akses_file_mencurigakan: {
    nama_event: 'Akses File Mencurigakan',
    lonceng_aktif: true,
    wa_aktif: true,
    is_mandatory: true,
    template_lonceng: 'PERINGATAN KEAMANAN: Terdeteksi akses file dokumen di atas ambang batas wajar.',
    template_wa: 'PERINGATAN KEAMANAN SISTEM BASARNAS: Terdeteksi aktivitas akses file melebihi ambang batas oleh user {{nama_user}} ({{role}}). Segera periksa log audit di portal.',
  },
};

export interface NotifyTarget {
  userId: string;
  role: UserRole;
  phone?: string;
  email?: string;
}

export interface NotifyResult {
  eventId: string;
  bellCreated: boolean;
  waQueued: boolean;
  waSentDirect: boolean;
  error?: string;
}

/**
 * Dispatcher notifikasi universal: membaca template role-specific,
 * menyapa nama penerima yang sesuai (bukan nama orang lain),
 * menghasilkan lonceng in-app dan mengirim WhatsApp Fonnte.
 */
export async function notify(
  eventKey: string,
  targets: NotifyTarget[],
  context: TemplateContext,
  options?: {
    forceDirectWa?: boolean;
    customMessage?: string;
    onNotificationCreated?: (notification: NotificationItem) => void;
    onWaLogged?: (log: WaLog) => void;
  }
): Promise<NotifyResult[]> {
  // Muat custom template jika admin telah mengedit di halaman pengaturan
  let savedTemplates: Record<string, string> = {};
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('basarnas_wa_templates');
      if (stored) {
        savedTemplates = JSON.parse(stored);
      }
    } catch {}
  }

  const results: NotifyResult[] = [];

  for (const target of targets) {
    // 1. Kenali profil & role penerima
    const recipientProfile = db.getProfileById(target.userId);
    const targetRole = target.role || recipientProfile?.role || 'pegawai';

    // 2. Tentukan nama asli penerima yang benar
    let recipientName = '';
    if (targetRole === 'psikolog') {
      recipientName = context.nama_psikolog || recipientProfile?.nama_lengkap || 'Psikolog Klinis';
    } else if (targetRole === 'pegawai') {
      recipientName = context.nama_pegawai || recipientProfile?.nama_lengkap || 'Personel SAR';
    } else {
      recipientName = recipientProfile?.nama_lengkap || context.nama_user || 'Administrator';
    }

    // 3. Tentukan event key yang sesuai untuk role penerima
    let effectiveEventKey = eventKey;
    if (targetRole === 'psikolog') {
      if (eventKey === 'sesi_dikonfirmasi_pegawai' || eventKey === 'jadwal_konseling_disetujui') {
        effectiveEventKey = 'sesi_dikonfirmasi_psikolog';
      } else if (eventKey === 'sesi_lanjutan_disetujui') {
        effectiveEventKey = 'sesi_lanjutan_psikolog';
      } else if (eventKey === 'jadwal_diubah') {
        effectiveEventKey = 'jadwal_diubah_psikolog';
      } else if (eventKey === 'jadwal_dibatalkan') {
        effectiveEventKey = 'jadwal_dibatalkan_psikolog';
      } else if (eventKey === 'pengingat_24jam') {
        effectiveEventKey = 'pengingat_24jam_psikolog';
      } else if (DEFAULT_NOTIFICATION_EVENTS[`${eventKey}_psikolog`]) {
        effectiveEventKey = `${eventKey}_psikolog`;
      }
    } else if (targetRole === 'pegawai') {
      if (eventKey === 'jadwal_konseling_disetujui' || eventKey === 'sesi_dikonfirmasi_psikolog') {
        effectiveEventKey = 'sesi_dikonfirmasi_pegawai';
      } else if (eventKey === 'sesi_lanjutan_psikolog' || eventKey === 'sesi_lanjutan_disetujui_psikolog') {
        effectiveEventKey = 'sesi_lanjutan_disetujui';
      } else if (eventKey === 'jadwal_diubah_psikolog') {
        effectiveEventKey = 'jadwal_diubah';
      } else if (eventKey === 'jadwal_dibatalkan_psikolog') {
        effectiveEventKey = 'jadwal_dibatalkan';
      }
    }

    // 4. Cari konfigurasi event & custom template
    let customWaTemplate = '';
    if (savedTemplates[effectiveEventKey]) {
      customWaTemplate = savedTemplates[effectiveEventKey];
    } else if (targetRole === 'psikolog' && savedTemplates[`${eventKey}_psikolog`]) {
      customWaTemplate = savedTemplates[`${eventKey}_psikolog`];
    } else if (savedTemplates[eventKey] && targetRole === 'pegawai') {
      customWaTemplate = savedTemplates[eventKey];
    }

    const eventConfig = DEFAULT_NOTIFICATION_EVENTS[effectiveEventKey] ||
      DEFAULT_NOTIFICATION_EVENTS[eventKey] || {
        nama_event: eventKey,
        lonceng_aktif: true,
        wa_aktif: true,
        is_mandatory: false,
        template_lonceng: 'Pemberitahuan aktivitas konseling baru.',
        template_wa: 'Pemberitahuan konseling BASARNAS. Silakan periksa di portal aplikasi.',
      };

    // 5. Bangun context yang disesuaikan secara personal untuk penerima ini
    const targetContext: TemplateContext = {
      ...context,
      nama_penerima: recipientName,
      nama_user: recipientName,
      role_penerima: targetRole === 'psikolog' ? 'Psikolog Klinis' : targetRole === 'pegawai' ? 'Pegawai' : 'Admin',
      nama_pegawai: context.nama_pegawai || (targetRole === 'pegawai' ? recipientName : 'Personel SAR'),
      nama_psikolog: context.nama_psikolog || (targetRole === 'psikolog' ? recipientName : 'Psikolog BASARNAS'),
      unit_kerja: context.unit_kerja || (targetRole === 'pegawai' ? recipientProfile?.unit_kerja : undefined) || 'Kantor BASARNAS',
    };

    // 6. Render teks Lonceng & WhatsApp
    const renderedBell = renderTemplate(eventConfig.template_lonceng || '', targetContext);
    const rawTemplateWa = options?.customMessage || customWaTemplate || eventConfig.template_wa || '';
    let renderedWa = renderTemplate(rawTemplateWa, targetContext);

    // 7. Pengamanan Ekstra (Fail-safe): Jika target adalah Psikolog, pastikan sapaan TIDAK menggunakan nama pegawai
    if (targetRole === 'psikolog') {
      if (context.nama_pegawai && renderedWa.includes(`Yth. ${context.nama_pegawai}`)) {
        renderedWa = renderedWa.replace(new RegExp(`Yth\\.\\s*${context.nama_pegawai}`, 'g'), `Yth. ${recipientName}`);
      }
      if (context.nama_pegawai && renderedWa.includes(`Halo ${context.nama_pegawai}`)) {
        renderedWa = renderedWa.replace(new RegExp(`Halo\\s*${context.nama_pegawai}`, 'g'), `Halo ${recipientName}`);
      }
      if (renderedWa.includes('sesi konseling Anda telah dijadwalkan bersama')) {
        renderedWa = renderedWa.replace(
          'sesi konseling Anda telah dijadwalkan bersama',
          `Anda telah ditugaskan mendampingi sesi konseling klien ${context.nama_pegawai || 'Personel SAR'}`
        );
      }
    } else if (targetRole === 'pegawai') {
      // Pastikan sapaan tidak tertukar dengan nama psikolog
      if (context.nama_psikolog && renderedWa.includes(`Yth. ${context.nama_psikolog}`)) {
        renderedWa = renderedWa.replace(new RegExp(`Yth\\.\\s*${context.nama_psikolog}`, 'g'), `Yth. ${recipientName}`);
      }
    }

    let bellCreated = false;
    let waQueued = false;
    let waSentDirect = false;

    // 8. In-App Notification Bell
    if (eventConfig.lonceng_aktif) {
      const notifItem: NotificationItem = {
        id: `notif_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        user_id: target.userId,
        judul: eventConfig.nama_event || 'Pemberitahuan',
        pesan: renderedBell,
        tipe: eventKey.includes('peringatan') || eventKey.includes('mencurigakan') ? 'peringatan' : 'info',
        tautan: context.tautan || '/kalender',
        is_read: false,
        created_at: new Date().toISOString(),
      };
      if (options?.onNotificationCreated) {
        options.onNotificationCreated(notifItem);
      }
      bellCreated = true;
    }

    // 9. WhatsApp Notification (Hanya dikirim jika nomor ada dan WA aktif pada event)
    const targetPhone = target.phone || recipientProfile?.no_wa;
    if (eventConfig.wa_aktif && targetPhone) {
      const normalizedPhone = normalizePhoneNumber(targetPhone);

      // Keamanan: Pesan WhatsApp tidak boleh memuat isi catatan psikologis rahasia
      const sanitizedWaMessage = renderedWa
        .replace(/diagnosa:[^\n]+/gi, '')
        .replace(/catatan klinis:[^\n]+/gi, '');

      const waLogItem: WaLog = {
        id: `walog_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        session_id: context.sessionId,
        event_key: effectiveEventKey,
        target_nomor: normalizedPhone,
        pesan: sanitizedWaMessage,
        status: 'terkirim',
        attempt_count: 1,
        created_at: new Date().toISOString(),
      };

      if (options?.onWaLogged) {
        options.onWaLogged(waLogItem);
      }
      waSentDirect = true;
      waQueued = true;

      // Pengiriman Nyata melalui API Fonnte jika token telah dikonfigurasi
      if (typeof window !== 'undefined') {
        const storedToken = localStorage.getItem('basarnas_fonnte_token');
        if (storedToken && storedToken.trim()) {
          const storedApiUrl =
            localStorage.getItem('basarnas_fonnte_api_url') || 'https://api.fonnte.com/send';
          sendWhatsApp(normalizedPhone, sanitizedWaMessage, {
            token: storedToken.trim(),
            baseUrl: storedApiUrl,
          })
            .then((res) => {
              if (res.status) {
                console.log(`[Fonnte WA] Sukses terkirim ke ${normalizedPhone} (${targetRole}: ${recipientName})`);
              } else {
                console.warn(`[Fonnte WA] Peringatan: ${res.reason}`);
              }
            })
            .catch((err) => {
              console.error('[Fonnte WA] Network error:', err);
            });
        }
      }
    }

    results.push({
      eventId: effectiveEventKey,
      bellCreated,
      waQueued,
      waSentDirect,
    });
  }

  return results;
}

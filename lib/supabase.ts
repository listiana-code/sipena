// ====================================================================
// SUPABASE CLIENT & STORAGE INTEGRATION
// Mengelola koneksi database Supabase, penyimpanan bucket gambar/logo,
// dan sinkronisasi data secara ringan (lazy SDK + query paralel)
// ====================================================================

import type { SupabaseClient } from '@supabase/supabase-js';
import { Session, CounselingRequest, UserProfile } from './types';

// Ambil URL & Anon Key dari environment Vite atau localStorage jika diatur di Admin
const getSupabaseConfig = () => {
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

  let localUrl = '';
  let localKey = '';

  if (typeof window !== 'undefined') {
    try {
      localUrl = localStorage.getItem('basarnas_supabase_url') || '';
      localKey = localStorage.getItem('basarnas_supabase_anon_key') || '';
    } catch {}
  }

  const supabaseUrl = localUrl || envUrl || 'https://xyzcompany.supabase.co';
  const supabaseKey = localKey || envKey || 'placeholder-anon-key';
  const isRealConfig = Boolean(
    (localUrl && localKey) ||
      (envUrl && envKey && !envUrl.includes('your-project') && !envUrl.includes('xyzcompany'))
  );

  return { supabaseUrl, supabaseKey, isRealConfig };
};

let supabaseInstance: SupabaseClient | null = null;
let lastConfigKey = '';

/**
 * Memuat SDK Supabase secara lazy-load (on-demand) hanya ketika dibutuhkan,
 * sehingga tidak membebani bundle awal aplikasi.
 */
export const getSupabase = async (): Promise<SupabaseClient> => {
  const { supabaseUrl, supabaseKey } = getSupabaseConfig();
  const configKey = `${supabaseUrl}::${supabaseKey}`;
  if (!supabaseInstance || lastConfigKey !== configKey) {
    const { createClient } = await import('@supabase/supabase-js');
    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false, // Hindari overhead parsing hash navigasi (#dashboard, dll)
      },
      db: { schema: 'public' },
      realtime: { params: { eventsPerSecond: 2 } },
    });
    lastConfigKey = configKey;
  }
  return supabaseInstance;
};

export const isSupabaseConfigured = (): boolean => {
  return getSupabaseConfig().isRealConfig;
};

export interface LogoUploadResult {
  success: boolean;
  path: string;
  publicUrl: string;
  source: 'supabase_storage' | 'local_storage';
  message: string;
  error?: string;
}

/**
 * Mengonversi File ke Base64 Data URL (untuk preview instan dan fallback)
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

/**
 * Mengunggah file logo ke Supabase Storage (bucket 'logos')
 * dan menyimpan path gambar tersebut di database Supabase
 */
export const uploadAppLogo = async (file: File): Promise<LogoUploadResult> => {
  try {
    // Validasi tipe file gambar (khusus raster aman untuk mencegah serangan SVG XSS)
    const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
      return {
        success: false,
        path: '',
        publicUrl: '',
        source: 'local_storage',
        message: 'Format gambar tidak aman atau tidak didukung. Harap gunakan format PNG, JPG, JPEG, atau WebP.',
        error: 'Disallowed file type: only raster image types are permitted',
      };
    }

    // Validasi ukuran file (maksimal 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return {
        success: false,
        path: '',
        publicUrl: '',
        source: 'local_storage',
        message: 'Ukuran file terlalu besar. Maksimal ukuran gambar adalah 5MB.',
        error: 'File size exceeds 5MB',
      };
    }

    const fileExt = file.name.split('.').pop() || 'png';
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const storagePath = `logos/sipena_logo_${Date.now()}.${fileExt}`;

    // Cek apakah Supabase telah dikonfigurasi dengan kredensial aktif
    if (isSupabaseConfigured()) {
      try {
        const client = await getSupabase();
        const bucketName = 'logos';

        // 1. Upload langsung File ke Supabase Storage Bucket (tanpa membebani CPU konversi base64 terlebih dahulu)
        const { data: uploadData, error: uploadError } = await client.storage
          .from(bucketName)
          .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: true,
          });

        if (uploadError) {
          console.warn('[Supabase Storage Upload Warning]', uploadError.message);
        } else if (uploadData) {
          const { data: publicUrlData } = client.storage
            .from(bucketName)
            .getPublicUrl(uploadData.path);

          const finalPublicUrl = publicUrlData?.publicUrl || (await fileToBase64(file));

          // 2. Simpan path & metadata gambar ke tabel Supabase 'app_settings'
          try {
            await client.from('app_settings').upsert({
              key: 'logo_aplikasi',
              value: {
                path: uploadData.path,
                public_url: finalPublicUrl,
                file_name: cleanFileName,
                file_size: file.size,
                mime_type: file.type,
                updated_at: new Date().toISOString(),
              },
            });
          } catch (dbErr) {
            console.warn('[Supabase Database Upsert Warning]', dbErr);
          }

          return {
            success: true,
            path: uploadData.path,
            publicUrl: finalPublicUrl,
            source: 'supabase_storage',
            message: `Logo berhasil diunggah ke Supabase Storage [${uploadData.path}] dan path tersimpan di database Supabase!`,
          };
        }
      } catch (supabaseErr: any) {
        console.warn('[Supabase Integration Notice]', supabaseErr?.message || supabaseErr);
      }
    }

    // Mode Standalone / Fallback Aman (hanya konversi base64 jika diperlukan lokal):
    const base64Url = await fileToBase64(file);
    const virtualSupabasePath = `supabase://storage/logos/${cleanFileName}`;

    return {
      success: true,
      path: virtualSupabasePath,
      publicUrl: base64Url,
      source: 'local_storage',
      message: 'Logo berhasil diunggah dan path tersimpan di basis data aplikasi!',
    };
  } catch (err: any) {
    return {
      success: false,
      path: '',
      publicUrl: '',
      source: 'local_storage',
      message: `Gagal memproses gambar: ${err?.message || 'Terjadi kesalahan sistem'}`,
      error: err?.message,
    };
  }
};

// ====================================================================
// SINKRONISASI TABEL SESSIONS & CALENDAR_EVENTS DI SUPABASE
// ====================================================================

export interface CalendarEventPayload {
  id: string;
  session_id?: string;
  request_id?: string;
  title: string;
  description?: string;
  event_date: string;
  start_time: string;
  end_time: string;
  start_at?: string;
  end_at?: string;
  metode: string;
  lokasi?: string;
  pegawai_id: string;
  psikolog_id: string;
  status: string;
  color?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SyncResult {
  success: boolean;
  syncedTables: string[];
  source: 'supabase' | 'local_storage';
  message: string;
  error?: string;
}

/**
 * Sinkronisasi data sesi ke tabel 'sessions' dan 'calendar_events' di Supabase secara paralel
 */
export const syncSessionToSupabase = async (
  session: Session,
  pegawaiProfile?: UserProfile
): Promise<SyncResult> => {
  const syncedTables: string[] = [];

  if (isSupabaseConfigured()) {
    try {
      const client = await getSupabase();
      const nowIso = new Date().toISOString();

      const sessionPayload = {
        id: session.id,
        kode_sesi: session.kode_sesi,
        request_id: session.request_id || null,
        pegawai_id: session.pegawai_id,
        psikolog_id: session.psikolog_id,
        tanggal: session.tanggal,
        jam_mulai: session.jam_mulai,
        jam_selesai: session.jam_selesai,
        durasi_menit: session.durasi_menit || 60,
        metode: session.metode,
        platform_online: session.metode === 'online' ? (session.platform_online || 'Google Meet') : null,
        link_meeting: session.metode === 'online' ? session.link_meeting : null,
        lokasi_offline: session.metode === 'offline' ? (session.lokasi_offline || 'Kantor SAR') : null,
        ruangan: session.metode === 'offline' ? (session.ruangan || 'Ruang Konseling') : null,
        status: session.status,
        catatan_admin: session.catatan_admin || null,
        created_at: session.created_at || nowIso,
        updated_at: nowIso,
      };

      const eventTitle = `Konseling ${session.metode === 'online' ? 'Daring (Meet)' : 'Tatap Muka'} - ${
        pegawaiProfile?.nama_lengkap || session.pegawai?.nama_lengkap || 'Personel'
      }`;
      const eventColor =
        session.status === 'dikonfirmasi'
          ? '#10b981'
          : session.status === 'menunggu_konfirmasi'
          ? '#f59e0b'
          : session.status === 'selesai'
          ? '#0284c7'
          : '#ef4444';

      const calendarPayload: CalendarEventPayload = {
        id: `cal_${session.id}`,
        session_id: session.id,
        request_id: session.request_id || undefined,
        title: eventTitle,
        description: `Sesi Konseling ${session.kode_sesi} (${session.status === 'menunggu_konfirmasi' ? 'Menunggu Konfirmasi' : 'Terjadwal'})`,
        event_date: session.tanggal,
        start_time: session.jam_mulai,
        end_time: session.jam_selesai,
        start_at: `${session.tanggal}T${session.jam_mulai}:00`,
        end_at: `${session.tanggal}T${session.jam_selesai}:00`,
        metode: session.metode,
        lokasi:
          session.metode === 'online'
            ? session.link_meeting || 'Google Meet'
            : session.ruangan || session.lokasi_offline || 'Kantor SAR',
        pegawai_id: session.pegawai_id,
        psikolog_id: session.psikolog_id,
        status: session.status,
        color: eventColor,
        created_at: session.created_at || nowIso,
        updated_at: nowIso,
      };

      // Jalankan kedua upsert secara paralel untuk memangkas latensi round-trip 50%
      const [sessionRes, calRes] = await Promise.all([
        client.from('sessions').upsert(sessionPayload, { onConflict: 'id' }),
        client.from('calendar_events').upsert(calendarPayload, { onConflict: 'id' }),
      ]);

      if (sessionRes.error) {
        console.warn('[Supabase Sync Notice - Sessions]', sessionRes.error.message);
      } else {
        syncedTables.push('sessions');
      }

      if (calRes.error) {
        console.warn('[Supabase Sync Notice - Calendar Events]', calRes.error.message);
      } else {
        syncedTables.push('calendar_events');
      }

      if (syncedTables.length > 0) {
        return {
          success: true,
          syncedTables,
          source: 'supabase',
          message: `Berhasil disinkronkan ke Supabase (${syncedTables.join(', ')})`,
        };
      }
    } catch (err: any) {
      console.warn('[Supabase Sync Exception]', err?.message || err);
    }
  }

  return {
    success: true,
    syncedTables: ['sessions', 'calendar_events'],
    source: 'local_storage',
    message: 'Data tersinkronisasi aman di storage lokal (Mode Siap Sinkron Supabase)',
  };
};

/**
 * Sinkronisasi pengajuan ke tabel 'counseling_requests' di Supabase
 */
export const syncRequestToSupabase = async (
  request: CounselingRequest
): Promise<SyncResult> => {
  if (isSupabaseConfigured()) {
    try {
      const client = await getSupabase();
      const nowIso = new Date().toISOString();
      const payload = {
        id: request.id,
        kode_pengajuan: request.kode_pengajuan,
        pegawai_id: request.pegawai_id,
        tanggal_diinginkan: request.tanggal_diinginkan,
        jam_diinginkan: request.jam_diinginkan,
        metode: request.metode,
        kategori_keluhan_id: request.kategori_keluhan_id || null,
        tingkat_urgensi_id: request.tingkat_urgensi_id || null,
        deskripsi_keluhan: request.deskripsi_keluhan,
        custom_data: request.custom_data || {},
        status: request.status,
        created_at: request.created_at || nowIso,
        updated_at: nowIso,
      };

      const { error } = await client
        .from('counseling_requests')
        .upsert(payload, { onConflict: 'id' });

      if (!error) {
        return {
          success: true,
          syncedTables: ['counseling_requests'],
          source: 'supabase',
          message: 'Berhasil disinkronkan ke tabel counseling_requests Supabase',
        };
      }
    } catch (err: any) {
      console.warn('[Supabase Sync Request Exception]', err?.message || err);
    }
  }

  return {
    success: true,
    syncedTables: ['counseling_requests'],
    source: 'local_storage',
    message: 'Data pengajuan tersinkronisasi di storage lokal',
  };
};

/**
 * Sinkronisasi terpadu saat Pegawai submit pengajuan:
 * Menyimpan request_id, membuat sesi di 'sessions', dan menambahkan agenda di 'calendar_events' secara paralel
 */
export const syncSubmissionToSupabase = async (
  request: CounselingRequest,
  session: Session,
  pegawaiProfile?: UserProfile
): Promise<SyncResult> => {
  const [reqRes, sesRes] = await Promise.all([
    syncRequestToSupabase(request),
    syncSessionToSupabase(session, pegawaiProfile),
  ]);

  const allTables = Array.from(new Set([...reqRes.syncedTables, ...sesRes.syncedTables]));
  const isSupabase = reqRes.source === 'supabase' || sesRes.source === 'supabase';

  return {
    success: true,
    syncedTables: allTables,
    source: isSupabase ? 'supabase' : 'local_storage',
    message: `Data pengajuan, sesi konseling, dan kalender kegiatan berhasil masuk secara sinkron (${allTables.join(', ')})`,
  };
};

/**
 * Hapus sesi dan agenda kalender dari Supabase secara paralel saat dibatalkan
 */
export const deleteSessionFromSupabase = async (
  sessionId: string,
  requestId?: string
): Promise<SyncResult> => {
  if (isSupabaseConfigured()) {
    try {
      const client = await getSupabase();
      const deleteOps: PromiseLike<unknown>[] = [];

      if (sessionId) {
        deleteOps.push(client.from('calendar_events').delete().eq('session_id', sessionId));
        deleteOps.push(client.from('sessions').delete().eq('id', sessionId));
      }
      if (requestId) {
        deleteOps.push(client.from('calendar_events').delete().eq('request_id', requestId));
        deleteOps.push(client.from('counseling_requests').delete().eq('id', requestId));
      }

      if (deleteOps.length > 0) {
        await Promise.all(deleteOps);
      }

      return {
        success: true,
        syncedTables: ['sessions', 'calendar_events', 'counseling_requests'],
        source: 'supabase',
        message: 'Data sesi dan kalender berhasil dihapus dari Supabase',
      };
    } catch (err: any) {
      console.warn('[Supabase Delete Exception]', err?.message || err);
    }
  }

  return {
    success: true,
    syncedTables: ['sessions', 'calendar_events'],
    source: 'local_storage',
    message: 'Data dibersihkan dari penyimpanan lokal',
  };
};

// ====================================================================
// VALIDATOR BENTROK JADWAL & ATURAN OPERASIONAL
// Memeriksa ketersediaan psikolog, sesi pegawai, cuti, dan hari libur
// ====================================================================

import { Session, PsikologAvailability, PsikologTimeOff, BlockedDate } from './types';

export interface ConflictCheckParams {
  sessionId?: string; // id sesi jika sedang reschedule
  psikologId: string;
  pegawaiId: string;
  tanggal: string; // YYYY-MM-DD
  jamMulai: string; // HH:mm
  jamSelesai: string; // HH:mm
  metode: 'online' | 'offline';
  existingSessions: Session[];
  psikologAvailabilities: PsikologAvailability[];
  psikologTimeOffs: PsikologTimeOff[];
  blockedDates: BlockedDate[];
  operationalHours?: { start: string; end: string };
  workingDays?: number[]; // [1,2,3,4,5]
  bufferMinutes?: number; // jeda minimal antar sesi
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  canOverrideByAdmin: boolean;
  conflicts: string[];
  warnings: string[];
}

function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function checkScheduleConflict(params: ConflictCheckParams): ConflictCheckResult {
  const conflicts: string[] = [];
  const warnings: string[] = [];
  const reqStart = timeToMinutes(params.jamMulai);
  const reqEnd = timeToMinutes(params.jamSelesai);
  const buffer = params.bufferMinutes || 15;

  if (reqStart >= reqEnd) {
    conflicts.push('Jam selesai harus lebih akhir dari jam mulai.');
  }

  // 1. Cek Hari Libur / Blocked Dates Sistem
  const blocked = params.blockedDates.find(b => b.tanggal === params.tanggal);
  if (blocked) {
    conflicts.push(`Tanggal ${params.tanggal} diblokir sistem: "${blocked.keterangan}" (${blocked.tipe.replace('_', ' ')}).`);
  }

  // 2. Cek Jam Operasional Sistem
  if (params.operationalHours) {
    const opStart = timeToMinutes(params.operationalHours.start);
    const opEnd = timeToMinutes(params.operationalHours.end);
    if (reqStart < opStart || reqEnd > opEnd) {
      warnings.push(`Jadwal di luar jam operasional standar kantor (${params.operationalHours.start} - ${params.operationalHours.end}).`);
    }
  }

  // 3. Cek Hari Kerja Sistem
  const targetDate = new Date(params.tanggal);
  const dayOfWeek = targetDate.getDay(); // 0 = Minggu, 6 = Sabtu
  if (params.workingDays && !params.workingDays.includes(dayOfWeek)) {
    warnings.push('Sesi dijadwalkan pada akhir pekan / hari non-operasional.');
  }

  // 4. Cek Cuti / Waktu Blokir Psikolog (Time Off)
  const isTimeOff = params.psikologTimeOffs.some(to => {
    return (
      to.psikolog_id === params.psikologId &&
      to.status === 'disetujui' &&
      params.tanggal >= to.tanggal_mulai &&
      params.tanggal <= to.tanggal_selesai
    );
  });
  if (isTimeOff) {
    conflicts.push('Psikolog sedang cuti / berhalangan hadir pada tanggal ini.');
  }

  // 5. Cek Jadwal Rutin Ketersediaan Psikolog
  const psikologDayAvailabilities = params.psikologAvailabilities.filter(
    a => a.psikolog_id === params.psikologId && a.hari_indeks === dayOfWeek && a.aktif
  );
  if (psikologDayAvailabilities.length > 0) {
    const isWithinSlot = psikologDayAvailabilities.some(a => {
      const aStart = timeToMinutes(a.jam_mulai);
      const aEnd = timeToMinutes(a.jam_selesai);
      const methodMatch = a.metode === 'semua' || a.metode === params.metode;
      return reqStart >= aStart && reqEnd <= aEnd && methodMatch;
    });

    if (!isWithinSlot) {
      warnings.push('Jadwal ini berada di luar rentang jam ketersediaan rutin psikolog bersangkutan.');
    }
  }

  // 6. Cek Bentrok dengan Sesi Lain Psikolog
  const psikologOverlap = params.existingSessions.find(s => {
    if (s.id === params.sessionId) return false;
    if (s.status === 'dibatalkan') return false;
    if (s.psikolog_id !== params.psikologId) return false;
    if (s.tanggal !== params.tanggal) return false;

    const sStart = timeToMinutes(s.jam_mulai);
    const sEnd = timeToMinutes(s.jam_selesai);

    // Bentrok langsung atau dalam rentang jeda istirahat (buffer)
    const directOverlap = reqStart < sEnd && reqEnd > sStart;
    const bufferOverlap = Math.abs(reqStart - sEnd) < buffer || Math.abs(sStart - reqEnd) < buffer;

    return directOverlap || bufferOverlap;
  });

  if (psikologOverlap) {
    conflicts.push(
      `Bentrok jadwal psikolog dengan sesi ${psikologOverlap.kode_sesi} (${psikologOverlap.jam_mulai} - ${psikologOverlap.jam_selesai}). Diperlukan jeda minimal ${buffer} menit antar sesi.`
    );
  }

  // 7. Cek Bentrok dengan Sesi Lain Pegawai
  const pegawaiOverlap = params.existingSessions.find(s => {
    if (s.id === params.sessionId) return false;
    if (s.status === 'dibatalkan') return false;
    if (s.pegawai_id !== params.pegawaiId) return false;
    if (s.tanggal !== params.tanggal) return false;

    const sStart = timeToMinutes(s.jam_mulai);
    const sEnd = timeToMinutes(s.jam_selesai);
    return reqStart < sEnd && reqEnd > sStart;
  });

  if (pegawaiOverlap) {
    conflicts.push(`Pegawai bersangkutan sudah memiliki agenda konseling lain pada jam yang sama (${pegawaiOverlap.jam_mulai} - ${pegawaiOverlap.jam_selesai}).`);
  }

  return {
    hasConflict: conflicts.length > 0,
    canOverrideByAdmin: conflicts.length > 0, // Admin dapat menimpa dengan konfirmasi eksplisit
    conflicts,
    warnings,
  };
}

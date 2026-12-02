// ====================================================================
// EVENT DETAIL POPOVER (GOOGLE CALENDAR STYLE + BASARNAS DETAILS)
// Menampilkan info sesi komprehensif: NIP, Pangkat, Unit Pegawai,
// Spesialisasi Psikolog, Pemilahan Lokasi Offline (Kantor, Lantai, Ruangan),
// Tautan Online, Catatan Asesmen Psikolog, dan Akses ke Dokumen Lengkap
// ====================================================================

import React, { useState } from 'react';
import {
  X,
  Clock,
  Video,
  MapPin,
  User,
  CheckCircle2,
  Trash2,
  ExternalLink,
  FileText,
  AlertCircle,
  Building2,
  Layers,
  DoorOpen,
  Phone,
  Copy,
  Check,
  Shield,
  Download,
} from 'lucide-react';
import { Session, UserRole, UserProfile, SessionNote } from '../../lib/types';
import { downloadIcsFile } from '../../lib/ics';
import { db } from '../../lib/storage';

interface EventPopoverProps {
  session: Session;
  currentUserRole: UserRole;
  onClose: () => void;
  onViewDetails: (session: Session) => void;
  onMarkCompleted?: (session: Session) => void;
  onCancelSession?: (session: Session) => void;
  onConfirmSession?: (session: Session) => void;
  onRescheduleSession?: (session: Session) => void;
  position?: { top: number; left: number };
}

export const EventPopover: React.FC<EventPopoverProps> = ({
  session,
  currentUserRole,
  onClose,
  onViewDetails,
  onMarkCompleted,
  onCancelSession,
  onConfirmSession,
  onRescheduleSession,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  // Ambil profil lengkap pegawai & psikolog dari DB jika objek partial
  const employee: UserProfile | undefined =
    session.pegawai || (session.pegawai_id ? db.getProfileById(session.pegawai_id) : undefined);
  const psychologist: UserProfile | undefined =
    session.psikolog || (session.psikolog_id ? db.getProfileById(session.psikolog_id) : undefined);
  const note: SessionNote | undefined =
    session.note || (session.id ? db.getNotes().find((n) => n.session_id === session.id) : undefined);

  const isOnline = session.metode === 'online';

  // Format kantor yang tidak menduplikasi gedung dan lokasi_offline
  const kantorText = session.gedung || session.lokasi_offline || 'Kantor SAR / Unit Kerja';
  const lantaiText = session.lantai || '-';
  const ruanganText = session.ruangan || 'Ruang Konseling SAR';

  const handleCopyLink = () => {
    if (session.link_meeting) {
      navigator.clipboard.writeText(session.link_meeting);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const statusBadge = () => {
    switch (session.status) {
      case 'dikonfirmasi':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Dikonfirmasi
          </span>
        );
      case 'menunggu_konfirmasi':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Menunggu
          </span>
        );
      case 'selesai':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
            <Check className="h-3 w-3 stroke-[3] text-emerald-700" />
            Selesai
          </span>
        );
      case 'dibatalkan':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
            Dibatalkan
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden flex flex-col max-h-[92vh] my-auto">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E4ECE8] bg-[#F7FBF9]">
          <div className="flex items-center gap-2">
            {statusBadge()}
            <span className="font-mono text-xs font-bold text-slate-500 bg-white px-2 py-0.5 rounded-md border border-[#E4ECE8]">
              {session.kode_sesi}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EAF3EE] transition-colors cursor-pointer"
            title="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs text-slate-700">
          {/* Judul & Pegawai */}
          <div className="p-3.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Klien (Personel SAR)
                </span>
                <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                  {employee?.nama_lengkap || session.pegawai?.nama_lengkap || 'Personel SAR'}
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px] shrink-0">
                {employee?.jabatan || 'Rescuer'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600 pt-1.5 border-t border-[#E4ECE8]">
              <div>
                <span className="text-slate-400">NIP:</span>{' '}
                <strong className="text-slate-800 font-mono">{employee?.nip || '-'}</strong>
              </div>
              <div>
                <span className="text-slate-400">Golongan:</span>{' '}
                <span className="text-slate-800">{employee?.pangkat_golongan || 'Penata Muda'}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400">Unit:</span>{' '}
                <span className="text-slate-800">{employee?.unit_kerja || 'BASARNAS'}</span>
              </div>
              {employee?.no_wa && (
                <div className="sm:col-span-2 pt-0.5">
                  <a
                    href={`https://wa.me/${employee.no_wa.replace(/^0/, '62')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-mono font-semibold"
                  >
                    <Phone className="h-3 w-3" />
                    <span>WhatsApp: {employee.no_wa}</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Tanggal & Waktu */}
          <div className="flex items-start gap-3 p-3.5 bg-white border border-[#E4ECE8] rounded-xl shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
            <Clock className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
            <div className="flex-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                Jadwal Konseling
              </span>
              <div className="font-bold text-slate-900 text-xs sm:text-sm">
                {new Date(session.tanggal).toLocaleDateString('id-ID', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Pukul <strong className="text-slate-900">{session.jam_mulai} - {session.jam_selesai} WIB</strong> ({session.durasi_menit} menit)
              </div>
            </div>
          </div>

          {/* Psikolog Pendamping */}
          <div className="flex items-start gap-3 p-3.5 bg-white border border-[#E4ECE8] rounded-xl shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
            <User className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
            <div className="flex-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                Psikolog Penanggung Jawab
              </span>
              <div className="font-bold text-slate-900 text-xs sm:text-sm">
                {psychologist?.nama_lengkap || session.psikolog?.nama_lengkap || 'Psikolog Klinis BASARNAS'}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                Spesialisasi: <span className="font-medium text-slate-800">{psychologist?.spesialisasi || 'Trauma SAR & Resiliensi'}</span>
              </div>
              {psychologist?.no_wa && (
                <div className="mt-1">
                  <a
                    href={`https://wa.me/${psychologist.no_wa.replace(/^0/, '62')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-mono text-[11px] font-semibold"
                  >
                    <Phone className="h-3 w-3" />
                    <span>WhatsApp: {psychologist.no_wa}</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Metode & Rincian Lokasi Offline / Online */}
          <div className="p-3.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                {isOnline ? <Video className="h-4 w-4 text-emerald-700" /> : <MapPin className="h-4 w-4 text-emerald-700" />}
                <span>Metode: {isOnline ? 'Daring (Online)' : 'Tatap Muka (Offline)'}</span>
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                isOnline ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {isOnline ? 'Google Meet' : 'Kantor SAR'}
              </span>
            </div>

            {/* Offline Details: Rincian Terstruktur Kantor, Lantai, Ruangan */}
            {!isOnline ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 bg-white rounded-xl border border-[#E4ECE8]">
                  <div className="flex items-center gap-1 text-slate-400 mb-0.5">
                    <Building2 className="h-3 w-3 text-emerald-700" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Kantor</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-800 leading-tight">
                    {kantorText}
                  </p>
                </div>

                <div className="p-2.5 bg-white rounded-xl border border-[#E4ECE8]">
                  <div className="flex items-center gap-1 text-slate-400 mb-0.5">
                    <Layers className="h-3 w-3 text-emerald-700" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Lantai</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-800 leading-tight">
                    {lantaiText}
                  </p>
                </div>

                <div className="p-2.5 bg-white rounded-xl border border-[#E4ECE8]">
                  <div className="flex items-center gap-1 text-slate-400 mb-0.5">
                    <DoorOpen className="h-3 w-3 text-emerald-700" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Ruangan</span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-800 leading-tight">
                    {ruanganText}
                  </p>
                </div>
              </div>
            ) : (
              /* Online Details: Link & Platform */
              <div className="pt-1 space-y-2">
                <p className="text-[11px] text-slate-600">
                  Platform: <strong className="text-slate-900">{session.platform_online || 'Google Meet'}</strong>
                </p>
                {session.link_meeting && (
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={session.link_meeting}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold transition-colors shadow-2xs"
                    >
                      <span>Masuk Pertemuan Online</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedLink ? 'Tersalin' : 'Salin Link'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Laporan & Hasil Asesmen Psikolog (Bila Sesi Selesai / Ada Catatan) */}
          {session.status === 'selesai' && (
            <div className="p-3.5 rounded-xl bg-[#EAF7F2]/80 border border-emerald-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                  <FileText className="h-3 w-3 text-emerald-700" />
                  <span>Hasil Sesi & Catatan Psikolog</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  Selesai Dievaluasi
                </span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-700">
                <div>
                  <span className="text-[10px] text-slate-500 font-semibold block">Ringkasan Sesi:</span>
                  <p className="text-slate-800 leading-relaxed text-justify">
                    {note?.ringkasan_konseling || 'Sesi konseling telah dilaksanakan. Klien mendapatkan pendampingan psikologis dan ventilasi emosional secara menyeluruh.'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-semibold block">Rekomendasi Psikolog:</span>
                  <p className="text-slate-800 font-medium leading-relaxed text-justify">
                    {note?.rekomendasi || 'Relaksasi berkala serta istirahat pemulihan pasca operasi SAR berat.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Catatan Admin / Alasan Sesi */}
          {session.catatan_admin && (
            <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] text-xs text-slate-600 space-y-0.5">
              <span className="font-bold text-slate-700 block text-[11px]">Catatan / Keterangan Sesi:</span>
              <p className="font-mono text-slate-800">{session.catatan_admin}</p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between px-4 sm:px-5 py-3.5 border-t border-[#E4ECE8] bg-[#F7FBF9] gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onViewDetails(session)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Lihat Detail Lengkap</span>
            </button>

            <button
              type="button"
              onClick={() => downloadIcsFile(session)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-xs font-medium text-slate-700 transition-all cursor-pointer"
              title="Unduh jadwal ke kalender"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              <span>Unduh .ICS</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Super Admin & Admin can confirm pending schedule */}
            {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentUserRole) && session.status === 'menunggu_konfirmasi' && onConfirmSession && (
              <button
                type="button"
                onClick={() => onConfirmSession(session)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Konfirmasi Jadwal</span>
              </button>
            )}

            {/* Psikolog, Super Admin & Admin can mark completed */}
            {['psikolog', 'super_admin', 'admin'].includes(currentUserRole) && session.status === 'dikonfirmasi' && onMarkCompleted && (
              <button
                type="button"
                onClick={() => onMarkCompleted(session)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Tandai Selesai</span>
              </button>
            )}

            {/* Super Admin & Admin can reschedule session */}
            {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentUserRole) && session.status !== 'dibatalkan' && session.status !== 'selesai' && onRescheduleSession && (
              <button
                type="button"
                onClick={() => onRescheduleSession(session)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-teal-700 hover:bg-teal-50 border border-teal-200 text-xs font-semibold transition-all cursor-pointer"
                title="Jadwalkan ulang sesi ini"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Jadwalkan Ulang</span>
              </button>
            )}

            {/* Super Admin & Admin can cancel session */}
            {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentUserRole) && session.status !== 'dibatalkan' && session.status !== 'selesai' && onCancelSession && (
              <button
                type="button"
                onClick={() => onCancelSession(session)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-medium transition-all cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Batalkan</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

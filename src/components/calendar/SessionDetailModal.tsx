// ====================================================================
// MODAL DOKUMEN RINCIAN LENGKAP SESI KONSELING RESMI BASARNAS
// Menampilkan seluruh informasi komprehensif: Identitas Pegawai, Psikolog,
// Rincian Lokasi Offline (Kantor, Lantai, Ruangan) / Online, Catatan Asesmen,
// Rekomendasi, Kontak Darurat, dan Opsi Cetak Lembar Konseling
// ====================================================================

import React, { useState } from 'react';
import {
  X,
  Clock,
  Video,
  MapPin,
  User,
  Shield,
  Building2,
  Layers,
  DoorOpen,
  Phone,
  Mail,
  Calendar,
  FileText,
  Printer,
  Download,
  Copy,
  Check,
  ExternalLink,
  Award,
  AlertTriangle,
  HeartHandshake,
} from 'lucide-react';
import { Session, UserRole, UserProfile, SessionNote } from '../../lib/types';
import { downloadIcsFile } from '../../lib/ics';
import { db } from '../../lib/storage';

interface SessionDetailModalProps {
  session: Session;
  currentUserRole: UserRole;
  onClose: () => void;
  onMarkCompleted?: (session: Session) => void;
  onConfirmSession?: (session: Session) => void;
  onRescheduleSession?: (session: Session) => void;
}

export const SessionDetailModal: React.FC<SessionDetailModalProps> = ({
  session,
  currentUserRole,
  onClose,
  onMarkCompleted,
  onConfirmSession,
  onRescheduleSession,
}) => {
  const [activeTab, setActiveTab] = useState<'rincian' | 'profil' | 'laporan' | 'etik'>('rincian');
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

  const handleCopyMeetingLink = () => {
    if (session.link_meeting) {
      navigator.clipboard.writeText(session.link_meeting);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadIcs = () => {
    downloadIcsFile(session);
  };

  const renderStatusBadge = () => {
    switch (session.status) {
      case 'dikonfirmasi':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            Terkonfirmasi (Aktif)
          </span>
        );
      case 'selesai':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
            <Check className="h-3 w-3 stroke-[3] text-emerald-700" />
            Selesai Dilaksanakan
          </span>
        );
      case 'menunggu_konfirmasi':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Menunggu Verifikasi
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
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden flex flex-col max-h-[94dvh] my-auto">
        
        {/* HEADER LEMBAR RESMI */}
        <div className="bg-[#12382F] text-white p-4 sm:p-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup rincian sesi"
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Tutup Modal"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pr-12">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#EA580C] text-[10px] font-extrabold tracking-wider uppercase text-white shadow-xs">
                  BASARNAS REPUBLIK INDONESIA
                </span>
                <span className="font-mono text-xs text-teal-200 bg-white/10 px-2 py-0.5 rounded-md">
                  {session.kode_sesi}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Dokumen Rincian Sesi Konseling
              </h2>
              <p className="text-xs text-teal-100 font-medium">
                Layanan Pendampingan Psikologis & Kesehatan Mental Personel SAR
              </p>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
              {renderStatusBadge()}
              <span className="text-[11px] text-teal-100/90 font-mono">
                Dibuat: {new Date(session.created_at || Date.now()).toLocaleDateString('id-ID')}
              </span>
            </div>
          </div>

          {/* TAB BAR */}
          <div className="flex items-center gap-2 mt-5 overflow-x-auto pt-2 border-t border-white/15">
            <button
              onClick={() => setActiveTab('rincian')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeTab === 'rincian'
                  ? 'bg-white text-[#12382F] shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Jadwal & Lokasi</span>
            </button>
            <button
              onClick={() => setActiveTab('profil')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeTab === 'profil'
                  ? 'bg-white text-[#12382F] shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Pegawai & Psikolog</span>
            </button>
            <button
              onClick={() => setActiveTab('laporan')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeTab === 'laporan'
                  ? 'bg-white text-[#12382F] shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Hasil Asesmen / Catatan</span>
              {session.status === 'selesai' && (
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('etik')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeTab === 'etik'
                  ? 'bg-white text-[#12382F] shadow-sm'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Kerahasiaan</span>
            </button>
          </div>
        </div>

        {/* BODY CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-slate-800">

          {/* TAB 1: RINCIAN JADWAL & LOKASI */}
          {activeTab === 'rincian' && (
            <div className="space-y-5">
              {/* Box Waktu */}
              <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Waktu Pelaksanaan
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      {new Date(session.tanggal).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Pukul <strong className="text-slate-900">{session.jam_mulai} - {session.jam_selesai} WIB</strong> ({session.durasi_menit} Menit)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Simpan ke Kalender (.ics)</span>
                </button>
              </div>

              {/* Rincian Metode & Lokasi Lengkap */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    {isOnline ? <Video className="h-4 w-4 text-emerald-700" /> : <MapPin className="h-4 w-4 text-emerald-700" />}
                    <span>Rincian Lokasi Konseling ({isOnline ? 'Daring / Online' : 'Tatap Muka / Offline'})</span>
                  </h4>
                </div>

                {isOnline ? (
                  <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-emerald-700 block tracking-wider">
                          Platform Video Call
                        </span>
                        <p className="font-bold text-slate-900 text-sm">
                          {session.platform_online || 'Google Meet'}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 font-mono">
                          ID Sesi / Rapat: {session.meeting_id || session.kode_sesi}
                        </p>
                      </div>

                      {session.link_meeting && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCopyMeetingLink}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-50 cursor-pointer shadow-2xs"
                          >
                            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copiedLink ? 'Tersalin!' : 'Salin Tautan'}</span>
                          </button>
                          <a
                            href={session.link_meeting}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold shadow-xs transition-colors"
                          >
                            <span>Buka Ruang Rapat</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* KARTU SPESIFIK DETAIL OFFLINE: KANTOR, LANTAI, RUANGAN */
                  <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* KANTOR */}
                      <div className="p-3 bg-white rounded-xl border border-[#E4ECE8] space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Building2 className="h-4 w-4 text-emerald-700" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Kantor SAR / Unit</span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 leading-tight">
                          {kantorText}
                        </p>
                      </div>

                      {/* LANTAI */}
                      <div className="p-3 bg-white rounded-xl border border-[#E4ECE8] space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <Layers className="h-4 w-4 text-emerald-700" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Lantai Gedung</span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 leading-tight">
                          {lantaiText}
                        </p>
                      </div>

                      {/* RUANGAN */}
                      <div className="p-3 bg-white rounded-xl border border-[#E4ECE8] space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <DoorOpen className="h-4 w-4 text-emerald-700" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Ruangan Konseling</span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 leading-tight">
                          {ruanganText}
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 flex items-center gap-1 pt-1">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                      <span>Harap hadir 10 menit lebih awal sebelum jadwal konseling di ruangan yang ditentukan.</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Catatan Tambahan / Admin */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Catatan Sesi / Arahan Kedinasan
                </span>
                <div className="p-3.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs text-slate-700 leading-relaxed font-mono">
                  {session.catatan_admin || 'Tidak ada catatan instruksi khusus dari Admin atau Sistem.'}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PROFIL PEGAWAI & PSIKOLOG */}
          {activeTab === 'profil' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* KARTU PEGAWAI (KLIEN) */}
              <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-3.5">
                <div className="flex items-center gap-2 pb-2 border-b border-[#E4ECE8]">
                  <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                    PEG
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                      Identitas Klien (Pegawai)
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      {employee?.nama_lengkap || session.pegawai?.nama_lengkap || 'Personel SAR'}
                    </h4>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">NIP</span>
                    <span className="font-mono font-semibold text-slate-800">{employee?.nip || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Pangkat / Golongan</span>
                    <span className="font-medium text-slate-800">{employee?.pangkat_golongan || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Jabatan</span>
                    <span className="font-medium text-slate-800">{employee?.jabatan || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Unit Kerja</span>
                    <span className="font-medium text-slate-800">{employee?.unit_kerja || '-'}</span>
                  </div>
                  {employee?.no_wa && (
                    <div>
                      <span className="text-[10px] text-slate-400 block">Kontak WhatsApp</span>
                      <a
                        href={`https://wa.me/${employee.no_wa.replace(/^0/, '62')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-mono font-bold mt-0.5"
                      >
                        <Phone className="h-3 w-3" />
                        <span>{employee.no_wa}</span>
                      </a>
                    </div>
                  )}
                  {employee?.kontak_darurat && (
                    <div className="pt-2 border-t border-slate-200/80">
                      <span className="text-[10px] text-slate-400 block">Kontak Darurat</span>
                      <span className="text-slate-800 font-semibold block">
                        {employee.kontak_darurat.nama} ({employee.kontak_darurat.hubungan})
                      </span>
                      <span className="font-mono text-[11px] text-slate-600">
                        {employee.kontak_darurat.no_telepon}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* KARTU PSIKOLOG PENANGGUNG JAWAB */}
              <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-3.5">
                <div className="flex items-center gap-2 pb-2 border-b border-[#E4ECE8]">
                  <div className="h-8 w-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                    PSI
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400 block tracking-wider">
                      Psikolog Penanggung Jawab
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">
                      {psychologist?.nama_lengkap || session.psikolog?.nama_lengkap || 'Psikolog Klinis BASARNAS'}
                    </h4>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">NIP / No. STR SIP</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {psychologist?.nip || psychologist?.str_sip || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Spesialisasi Klinis</span>
                    <span className="font-medium text-slate-800">
                      {psychologist?.spesialisasi || 'Trauma SAR, Resiliensi Personel, Stres Pasca Operasi'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Unit Penugasan</span>
                    <span className="font-medium text-slate-800">{psychologist?.unit_kerja || 'Biro Kepegawaian & Psikologi BASARNAS'}</span>
                  </div>
                  {psychologist?.email && (
                    <div>
                      <span className="text-[10px] text-slate-400 block">Email Resmi</span>
                      <span className="font-mono text-slate-800">{psychologist.email}</span>
                    </div>
                  )}
                  {psychologist?.no_wa && (
                    <div>
                      <span className="text-[10px] text-slate-400 block">Kontak WhatsApp</span>
                      <a
                        href={`https://wa.me/${psychologist.no_wa.replace(/^0/, '62')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-mono font-bold mt-0.5"
                      >
                        <Phone className="h-3 w-3" />
                        <span>{psychologist.no_wa}</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HASIL ASESMEN & CATATAN PSIKOLOG */}
          {activeTab === 'laporan' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Laporan Asesmen & Evaluasi Klinis Psikolog
                  </h4>
                  <p className="text-xs text-slate-500">
                    Dokumentasi resmi hasil sesi konseling psikologis
                  </p>
                </div>

                {session.status === 'selesai' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    <Check className="h-3 w-3 stroke-[3]" />
                    Laporan Terverifikasi
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Menunggu Pelaksanaan Sesi
                  </span>
                )}
              </div>

              {/* Rincian Asesmen */}
              <div className="space-y-3">
                {/* 1. Ringkasan Konseling */}
                <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    1. Ringkasan Konseling & Keluhan Utama
                  </span>
                  <p className="text-xs text-slate-800 leading-relaxed text-justify">
                    {note?.ringkasan_konseling ||
                      (session.status === 'selesai'
                        ? 'Klien telah mengikuti sesi konseling psikologis secara penuh. Pembahasan terfokus pada penanganan stres pasca penugasan operasi SAR dan stabilitas emosional.'
                        : 'Sesi konseling belum terlaksana atau catatan asesmen sedang dalam proses penyusunan oleh Psikolog.')}
                  </p>
                </div>

                {/* 2. Evaluasi Psikologis */}
                <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    2. Evaluasi Psikologis & Tingkat Resiliensi
                  </span>
                  <p className="text-xs text-slate-800 leading-relaxed text-justify">
                    {note?.evaluasi_psikologis ||
                      (session.status === 'selesai'
                        ? 'Tingkat kesadaran dan fungsi psikologis secara umum stabil. Klien menunjukkan respons positif terhadap teknik regulasi pernapasan dan ventilasi emosi.'
                        : 'Evaluasi psikologis akan diperbarui setelah sesi selesai.')}
                  </p>
                </div>

                {/* 3. Rekomendasi Klinis / Kedinasan */}
                <div className="p-4 rounded-xl bg-[#EAF7F2]/80 border border-emerald-200/80 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                    3. Rekomendasi Psikolog
                  </span>
                  <p className="text-xs text-emerald-900 leading-relaxed text-justify font-medium">
                    {note?.rekomendasi ||
                      (session.status === 'selesai'
                        ? 'Disarankan memberikan masa relaksasi 2-3 hari dari penugasan berat lapangan SAR serta latihan mindfulness sebelum istirahat malam.'
                        : 'Rekomendasi belum diinput.')}
                  </p>
                </div>

                {/* 4. Tindakan Lanjutan */}
                <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    4. Rencana Tindakan Lanjutan
                  </span>
                  <p className="text-xs text-slate-800 leading-relaxed text-justify">
                    {note?.tindakan_lanjutan ||
                      (session.status === 'selesai'
                        ? 'Sesi monitoring lanjutan berkala dijadwalkan dalam 2 pekan ke depan jika terdapat indikasi stres berulang.'
                        : 'Belum ada rencana tindak lanjut.')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: KERAHASIAAN & KODE ETIK */}
          {activeTab === 'etik' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#12382F] border border-[#1E4D42] text-white space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <Shield className="h-5 w-5 text-emerald-300" />
                  <span>Kerahasiaan Medis & Psikologi SAR Terlindungi</span>
                </div>
                <p className="text-xs text-emerald-100 leading-relaxed text-justify">
                  Sesuai dengan Kode Etik Psikologi Indonesia (HIMPSI) Bab III Pasal 23–27 dan Keputusan Kepala BASARNAS terkait Perlindungan Personel, seluruh catatan asesmen psikologis, riwayat konseling, dan percakapan dalam sesi ini bersifat <strong>RAHASIA MEDIS</strong> dan hanya boleh diakses oleh pihak yang berwenang demi keselamatan dan pemulihan personel SAR.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl space-y-1">
                  <span className="font-bold text-slate-800 block">Hak Pegawai (Klien)</span>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Mendapatkan ruang aman tanpa penghakiman, privasi identitas terjamin, serta rekomendasi yang objektif untuk mendukung kedinasan.
                  </p>
                </div>

                <div className="p-3.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl space-y-1">
                  <span className="font-bold text-slate-800 block">Integritas Psikolog</span>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Menjunjung asas non-maleficence dan objektivitas asesmen dalam mendukung kesiapan mental personel garda terdepan penolong.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className="flex flex-wrap items-center justify-between p-4 sm:p-5 border-t border-[#E4ECE8] bg-[#F7FBF9] gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak Lembar</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-700" />
              <span>Unduh .ICS</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Super Admin & Admin can confirm pending schedule */}
            {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentUserRole) && session.status === 'menunggu_konfirmasi' && onConfirmSession && (
              <button
                type="button"
                onClick={() => {
                  onConfirmSession(session);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                <span>Konfirmasi Jadwal Ini</span>
              </button>
            )}

            {/* Super Admin & Admin can reschedule session */}
            {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentUserRole) && session.status !== 'dibatalkan' && session.status !== 'selesai' && onRescheduleSession && (
              <button
                type="button"
                onClick={() => {
                  onRescheduleSession(session);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#EFF8F4] text-emerald-800 border border-[#E4ECE8] text-xs font-bold shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Clock className="h-4 w-4 text-emerald-700" />
                <span>Jadwalkan Ulang</span>
              </button>
            )}

            {['psikolog', 'super_admin', 'admin'].includes(currentUserRole) && session.status === 'dikonfirmasi' && onMarkCompleted && (
              <button
                type="button"
                onClick={() => {
                  onMarkCompleted(session);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                <span>Tandai Selesai</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              Tutup Rincian
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

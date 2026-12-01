// ====================================================================
// MODAL REKAM JEJAK KONSELING & RUJUKAN PEGAWAI (UNTUK PSIKOLOG KLINIS)
// Memungkinkan psikolog melihat riwayat konseling terdahulu pegawai,
// psikolog siapa yang menangani sebelumnya, riwayat surat rujukan medis,
// dan membuka/membaca surat rujukan resmi secara langsung.
// ====================================================================

import React, { useState, useMemo } from 'react';
import {
  X,
  User,
  Clock,
  Calendar,
  FileText,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Activity,
  Award,
  Video,
  MapPin,
  CheckCircle2,
  Stethoscope,
  Building2,
  Phone,
  Eye,
  FileCheck2,
  ArrowLeft,
} from 'lucide-react';
import { Session, Referral, SessionNote, UserProfile, EmployeeHistory } from '../../lib/types';
import { db } from '../../lib/storage';
import { useApp } from '../../context/AppContext';

interface PegawaiRiwayatModalProps {
  isOpen: boolean;
  onClose: () => void;
  pegawaiId: string | null;
  currentSessionId?: string;
}

export const PegawaiRiwayatModal: React.FC<PegawaiRiwayatModalProps> = ({
  isOpen,
  onClose,
  pegawaiId,
  currentSessionId,
}) => {
  const { openReferralModal } = useApp();
  const [activeTab, setActiveTab] = useState<'sesi' | 'rujukan' | 'insiden'>('sesi');

  // Ambil data profil pegawai
  const pegawai = useMemo(() => {
    if (!pegawaiId) return null;
    return db.getProfileById(pegawaiId) || null;
  }, [pegawaiId]);

  // Ambil semua sesi konseling milik pegawai ini
  const allSessions = useMemo(() => {
    if (!pegawaiId) return [];
    return db
      .getSessions()
      .filter((s) => s.pegawai_id === pegawaiId)
      .sort((a, b) => (b.tanggal + b.jam_mulai).localeCompare(a.tanggal + a.jam_mulai));
  }, [pegawaiId]);

  // Ambil semua surat rujukan medis untuk pegawai ini
  const allReferrals = useMemo(() => {
    if (!pegawaiId) return [];
    return db
      .getReferrals()
      .filter((r) => r.pegawai_id === pegawaiId)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  }, [pegawaiId]);

  // Ambil riwayat penugasan operasi SAR & insiden pegawai
  const employeeHistories = useMemo(() => {
    if (!pegawaiId) return [];
    return db.getEmployeeHistories(pegawaiId);
  }, [pegawaiId]);

  // Ambil semua catatan konseling terkait sesi-sesi pegawai ini
  const notesMap = useMemo(() => {
    const notes = db.getNotes();
    const map = new Map<string, SessionNote>();
    notes.forEach((n) => {
      map.set(n.session_id, n);
    });
    return map;
  }, []);

  if (!isOpen || !pegawaiId) return null;

  const hasReferral = allReferrals.length > 0;
  const totalCompletedSessions = allSessions.filter((s) => s.status === 'selesai' || s.has_notes).length;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[92dvh]">
        
        {/* ==================================================================== */}
        {/* HEADER MODAL: IDENTITAS RESCUER / PEGAWAI */}
        {/* ==================================================================== */}
        <div className="bg-[#12382F] p-4 sm:p-6 text-white shrink-0 relative border-b border-[#1E4D42]">
          <div className="flex items-center justify-end gap-2 mb-3 sm:mb-0 sm:absolute sm:top-4 sm:right-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-xs font-semibold border border-white/20 transition-colors cursor-pointer"
              title="Kembali"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-slate-200" />
              <span>Kembali</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup riwayat pegawai"
              className="p-2 sm:p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
              title="Tutup riwayat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:pr-36">
            {pegawai?.foto_url ? (
              <img
                src={pegawai.foto_url}
                alt={pegawai.nama_lengkap}
                className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover ring-2 ring-emerald-400/80 shadow-md shrink-0 bg-[#1B4A3E]"
              />
            ) : (
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-[#1D9B7E] flex items-center justify-center text-white text-2xl font-bold ring-1 ring-emerald-400/50 shrink-0">
                {pegawai?.nama_lengkap ? pegawai.nama_lengkap.charAt(0) : 'P'}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-snug">
                  {pegawai?.nama_lengkap || 'Personel SAR'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  {pegawai?.pangkat_golongan || 'Personel Aktif'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-emerald-100/85">
                <span className="font-mono bg-white/10 px-2 py-0.5 rounded text-[11px] text-white">
                  NIP: {pegawai?.nip || '-'}
                </span>
                <span>•</span>
                <span className="font-semibold text-white">{pegawai?.jabatan || 'Rescuer'}</span>
                <span>•</span>
                <span className="text-emerald-100/80 truncate max-w-xs">{pegawai?.unit_kerja || '-'}</span>
              </div>

              {/* Status Rujukan & Kesiapan Mental */}
              <div className="pt-1 flex flex-wrap items-center gap-2">
                {hasReferral ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500/25 border border-rose-400/40 text-rose-100 text-xs font-bold shadow-2xs">
                    <ShieldAlert className="h-3.5 w-3.5 text-rose-300 shrink-0" />
                    <span>Pernah Dirujuk ({allReferrals.length} Surat Rujukan Medis)</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 text-xs font-bold shadow-2xs">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                    <span>Belum Pernah Dirujuk Medis Eksternal</span>
                  </div>
                )}

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-emerald-50 text-xs font-medium">
                  <Clock className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                  <span>{allSessions.length} Total Sesi ({totalCompletedSessions} Selesai)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* TAB NAVIGASI REKAM JEJAK */}
        {/* ==================================================================== */}
        <div className="flex items-center border-b border-[#E4ECE8] bg-[#F7FBF9] px-5 pt-3 gap-2 shrink-0 overflow-x-auto text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => setActiveTab('sesi')}
            className={`pb-3 px-3 font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'sesi'
                ? 'border-[#1D9B7E] text-emerald-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Clock className="h-4 w-4 text-emerald-700" />
            <span>Riwayat Konseling & Psikolog Sebelumnya ({allSessions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rujukan')}
            className={`pb-3 px-3 font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'rujukan'
                ? 'border-rose-600 text-rose-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Stethoscope className="h-4 w-4 text-rose-600" />
            <span>Surat Rujukan Medis ({allReferrals.length})</span>
            {hasReferral && (
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('insiden')}
            className={`pb-3 px-3 font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'insiden'
                ? 'border-amber-600 text-amber-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Activity className="h-4 w-4 text-amber-600" />
            <span>Riwayat Penugasan & Insiden SAR ({employeeHistories.length})</span>
          </button>
        </div>

        {/* ==================================================================== */}
        {/* KONTEN UTAMA REKAM JEJAK (SCROLLABLE) */}
        {/* ==================================================================== */}
        <div className="p-5 sm:p-6 flex-1 overflow-y-auto space-y-4 bg-[#F4F8F6]/60 text-xs sm:text-sm">
          
          {/* ------------------------------------------------------------------ */}
          {/* TAB 1: RIWAYAT SESI KONSELING & PSIKOLOG SEBELUMNYA */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'sesi' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#EAF7F2]/75 border border-emerald-200/80 text-emerald-950 text-xs leading-relaxed flex items-start gap-2.5">
                <UserCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Informasi Klinis Kolegial: </span>
                  Anda dapat meninjau psikolog yang menangani pegawai ini pada sesi-sesi sebelumnya, ringkasan dinamika psikologis, serta rekomendasi tindakan klinis yang telah diberikan.
                </div>
              </div>

              {allSessions.length === 0 ? (
                <div className="p-10 text-center bg-white rounded-2xl border border-[#E4ECE8] text-slate-400 space-y-2">
                  <Clock className="h-10 w-10 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-700">Belum Ada Sesi Konseling Terdahulu</p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Pegawai ini belum memiliki catatan riwayat sesi konseling sebelumnya di sistem SIPENA BASARNAS.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {allSessions.map((session, index) => {
                    const note = notesMap.get(session.id) || session.note;
                    const isCurrent = session.id === currentSessionId;
                    const psi = session.psikolog || db.getProfileById(session.psikolog_id);

                    return (
                      <div
                        key={session.id}
                        className={`p-4 sm:p-5 rounded-2xl bg-white border transition-all space-y-3 shadow-[0_1px_2px_rgba(16,42,36,0.03)] ${
                          isCurrent
                            ? 'border-[#1D9B7E] ring-2 ring-[#1D9B7E]/20 bg-[#EAF7F2]/25'
                            : 'border-[#E4ECE8] hover:border-[#CFDCD6]'
                        }`}
                      >
                        {/* Baris Atas: Kode Sesi, Tanggal, dan Status */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4ECE8] pb-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#F7FBF9] border border-[#E4ECE8] text-slate-700">
                              {session.kode_sesi}
                            </span>
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#EAF7F2] text-emerald-800 border border-emerald-200">
                                Sesi Sedang Ditangani Saat Ini
                              </span>
                            )}
                            <span className="text-slate-400 text-xs">| Sesi ke-{allSessions.length - index}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold capitalize ${
                                session.status === 'selesai'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : session.status === 'dikonfirmasi'
                                  ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {session.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>

                        {/* Baris Kedua: PSIKOLOG YANG MENANGANI & WAKTU */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] text-xs">
                          {/* Psikolog yang menangani */}
                          <div className="flex items-start gap-2.5">
                            <div className="h-8 w-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0 ring-1 ring-indigo-200 mt-0.5">
                              {psi?.nama_lengkap ? psi.nama_lengkap.charAt(0) : 'Ψ'}
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                                Ditangani Oleh Psikolog:
                              </span>
                              <div className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                                {psi?.nama_lengkap || 'Psikolog Klinis BASARNAS'}
                              </div>
                              {psi?.str_sip && (
                                <div className="text-[11px] text-indigo-700 font-mono">
                                  SIPP/STR: {psi.str_sip}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Waktu & Metode */}
                          <div className="space-y-1 md:border-l md:border-slate-200 md:pl-3">
                            <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                              <Calendar className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                              <span>
                                {new Date(session.tanggal).toLocaleDateString('id-ID', {
                                  weekday: 'long',
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric',
                                })}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-600 font-mono text-[11px]">
                              <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                              <span>{session.jam_mulai} - {session.jam_selesai} WIB ({session.durasi_menit} Menit)</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                              {session.metode === 'online' ? (
                                <>
                                  <Video className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                                  <span>Online via {session.platform_online || 'Google Meet'}</span>
                                </>
                              ) : (
                                <>
                                  <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                                  <span>Tatap Muka di {session.ruangan || session.lokasi_offline || 'Ruang Konseling SAR'}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Catatan Klinis dari Psikolog Sebelumnya */}
                        {note ? (
                          <div className="space-y-2.5 pt-1">
                            {note.ringkasan_konseling && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                                  <FileText className="h-3.5 w-3.5 text-teal-700" />
                                  <span>Ringkasan Konseling & Keluhan:</span>
                                </span>
                                <p className="text-xs text-slate-800 leading-relaxed bg-white p-2.5 rounded-xl border border-slate-200/80">
                                  {note.ringkasan_konseling}
                                </p>
                              </div>
                            )}

                            {note.evaluasi_psikologis && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                                  <Activity className="h-3.5 w-3.5 text-teal-700" />
                                  <span>Evaluasi Klinis & Tingkat Stres:</span>
                                </span>
                                <p className="text-xs text-slate-700 leading-relaxed bg-teal-50/50 p-2.5 rounded-xl border border-teal-100">
                                  {note.evaluasi_psikologis}
                                </p>
                              </div>
                            )}

                            {note.rekomendasi && (
                              <div className="space-y-1">
                                <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                                  <Award className="h-3.5 w-3.5 text-emerald-600" />
                                  <span>Rekomendasi Kesiapan Operasi SAR:</span>
                                </span>
                                <p className="text-xs text-emerald-950 font-medium leading-relaxed bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                                  {note.rekomendasi}
                                </p>
                              </div>
                            )}

                            {note.tindakan_lanjutan && (
                              <div className="text-[11px] text-slate-600 bg-slate-100/70 p-2 rounded-lg">
                                <b>Saran Tindak Lanjut:</b> {note.tindakan_lanjutan}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                            Catatan evaluasi klinis untuk sesi ini belum diinput oleh psikolog yang bertugas.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------------------------------ */}
          {/* TAB 2: SURAT RUJUKAN MEDIS (APAKAH PERNAH DIRUJUK & LIHAT SURAT) */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'rujukan' && (
            <div className="space-y-4">
              {/* Banner Penjelasan Status Rujukan Pegawai */}
              {hasReferral ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3 shadow-2xs">
                  <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-rose-900">
                      Personel Ini Pernah Memiliki Surat Rujukan Medis ({allReferrals.length} Surat)
                    </h4>
                    <p className="text-xs text-rose-800 leading-relaxed">
                      Pegawai ini sebelumnya telah mendapatkan rujukan pemeriksaan medis / psikiatri ke fasilitas kesehatan lanjutan. Anda dapat membaca berkas surat resmi lengkap dengan mengklik tombol <b>"Baca & Unduh Surat Rujukan"</b> di bawah.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-3 shadow-2xs">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="font-bold text-sm text-emerald-900">
                      Belum Pernah Dirujuk ke Fasilitas Medis Eksternal
                    </h4>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      Pegawai ini belum pernah mendapatkan rujukan medis/psikiatri eksternal. Seluruh riwayat penanganan masih berada dalam lingkup konseling internal BASARNAS. Jika pada sesi ini Anda menilai pegawai memerlukan pemeriksaan psikiater/dokter spesialis, gunakan tombol <b>"+ Usulkan Rujukan"</b> pada menu sesi.
                    </p>
                  </div>
                </div>
              )}

              {/* Daftar Surat Rujukan yang Pernah Diterbitkan */}
              {hasReferral && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Daftar Surat Rujukan Resmi Terbit untuk {pegawai?.nama_lengkap}:
                  </h4>

                  {allReferrals.map((ref) => {
                    const psiPengusul = ref.psikolog || (ref.psikolog_id ? db.getProfileById(ref.psikolog_id) : undefined);

                    return (
                      <div
                        key={ref.id}
                        className="p-5 rounded-2xl bg-white border border-rose-200 hover:border-rose-300 shadow-xs space-y-3.5 transition-all"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                          <div>
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 inline-block">
                              {ref.nomor_surat}
                            </span>
                            <span className="text-slate-400 text-xs ml-2">
                              Diterbitkan:{' '}
                              {new Date(ref.diterbitkan_pada || ref.created_at).toLocaleDateString('id-ID', {
                                dateStyle: 'medium',
                              })}
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 self-start sm:self-auto capitalize">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{ref.status.replace('_', ' ')}</span>
                          </span>
                        </div>

                        {/* Rincian Faskes & Diagnosa */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                              Fasilitas Kesehatan / Rumah Sakit Tujuan:
                            </span>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <Building2 className="h-4 w-4 text-teal-700 shrink-0" />
                              <span>{ref.tujuan_rujukan}</span>
                            </div>
                            <div className="text-[11px] text-slate-600">
                              Jenis: <b>{ref.jenis_rujukan}</b>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                              Diusulkan Oleh Psikolog:
                            </span>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <UserCheck className="h-4 w-4 text-indigo-700 shrink-0" />
                              <span>{psiPengusul?.nama_lengkap || ref.diusulkan_oleh || 'Psikolog BASARNAS'}</span>
                            </div>
                            {psiPengusul?.str_sip && (
                              <div className="text-[11px] text-indigo-700 font-mono">
                                SIPP/STR: {psiPengusul.str_sip}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Diagnosa Awal & Indikasi Klinis */}
                        <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-100 space-y-1.5 text-xs text-rose-950">
                          <div>
                            <span className="font-bold text-rose-900">Diagnosa Awal / Asesmen: </span>
                            <span>{ref.diagnosa_awal || 'Gejala stres pascatrauma operasi SAR'}</span>
                          </div>
                          {ref.indikasi_klinis && (
                            <div>
                              <span className="font-bold text-rose-900">Indikasi Klinis: </span>
                              <span className="italic">{ref.indikasi_klinis}</span>
                            </div>
                          )}
                        </div>

                        {/* TOMBOL UTAMA: BACA & UNDUH SURAT RUJUKAN RESMI */}
                        <div className="flex items-center justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => openReferralModal(ref)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:bg-emerald-900 text-white font-bold text-xs shadow-md transition-all cursor-pointer hover:shadow-lg"
                            title="Baca dan telaah berkas surat rujukan resmi ber-KOP BASARNAS"
                          >
                            <Eye className="h-4 w-4" />
                            <span>Buka & Baca Surat Rujukan Resmi</span>
                            <ChevronRight className="h-4 w-4 opacity-70" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ------------------------------------------------------------------ */}
          {/* TAB 3: RIWAYAT PENUGASAN & INSIDEN SAR PEGAWAI */}
          {/* ------------------------------------------------------------------ */}
          {activeTab === 'insiden' && (
            <div className="space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Latar Belakang Operasional SAR: </span>
                  Catatan riwayat operasi berisiko tinggi, insiden penyelamatan ekstrem, dan rotasi dinas personel yang dapat memicu trauma psikologis.
                </div>
              </div>

              {employeeHistories.length === 0 ? (
                <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 space-y-1">
                  <Activity className="h-8 w-8 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-700 text-xs">Belum Ada Riwayat Insiden Khusus</p>
                  <p className="text-xs text-slate-500">Tidak ada catatan penugasan kritis khusus yang dilaporkan pada akun ini.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {employeeHistories.map((hist) => (
                    <div
                      key={hist.id}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          {hist.judul}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {new Date(hist.tanggal_kejadian).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold text-[11px]">
                          {hist.jenis_riwayat}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Tercatat oleh: <b>{hist.tercatat_oleh}</b>
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        {hist.keterangan}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ==================================================================== */}
        {/* FOOTER MODAL */}
        {/* ==================================================================== */}
        <div className="p-4 bg-[#F7FBF9] border-t border-[#E4ECE8] flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 hidden sm:block">
            Kerahasiaan data rekam konseling dilindungi Kode Etik Psikologi & Kebijakan Internal BASARNAS.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer ml-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Sesi Konseling</span>
          </button>
        </div>

      </div>
    </div>
  );
};

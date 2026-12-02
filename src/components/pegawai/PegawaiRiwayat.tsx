// ====================================================================
// PEGAWAI RIWAYAT LENGKAP & PORTOFOLIO KEDINASAN
// Menampilkan riwayat kedinasan (input admin), sesi konseling, pengajuan, & rujukan
// ====================================================================

import React, { useState } from 'react';
import {
  History,
  Calendar,
  FileCheck2,
  Clock,
  Search,
  Printer,
  ChevronRight,
  ShieldCheck,
  Building,
  User,
  Activity,
  FileText,
  AlertTriangle,
  Stethoscope,
  X,
  ExternalLink,
  CheckCircle2,
  GitPullRequest,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { EmployeeHistory, Session, CounselingRequest, Referral, SessionNote } from '../../lib/types';

interface PegawaiRiwayatProps {
  onNavigate?: (module: string) => void;
}

export const PegawaiRiwayat: React.FC<PegawaiRiwayatProps> = ({ onNavigate }) => {
  const { currentUser, openReferralModal } = useApp();

  // Tab aktif
  const [activeTab, setActiveTab] = useState<'admin_history' | 'konseling' | 'pengajuan' | 'rujukan'>('admin_history');

  // Search & Filters untuk riwayat admin
  const [searchQuery, setSearchQuery] = useState('');
  const [filterJenis, setFilterJenis] = useState('semua');

  // Modal Detail Riwayat Admin
  const [selectedHistory, setSelectedHistory] = useState<EmployeeHistory | null>(null);

  // Modal Catatan Konseling
  const [selectedSessionNote, setSelectedSessionNote] = useState<{
    session: Session;
    note?: SessionNote;
  } | null>(null);

  // Modal Respon Pengajuan
  const [selectedRequest, setSelectedRequest] = useState<CounselingRequest | null>(null);

  // Modal Cetak Portofolio
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Data Queries
  const myHistories = db.getEmployeeHistories(currentUser?.id) || [];
  const mySessions = (db.getSessions() || []).filter((s) => s.pegawai_id === currentUser?.id);
  const myRequests = (db.getRequests() || []).filter((r) => r.pegawai_id === currentUser?.id);
  const myReferrals = (db.getReferrals() || []).filter((r) => r.pegawai_id === currentUser?.id);
  const allNotes = db.getNotes() || [];

  // Filtered Admin Histories
  const filteredHistories = myHistories.filter((h) => {
    const matchSearch =
      (h.judul || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.keterangan || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.jenis_riwayat || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchJenis = filterJenis === 'semua' || h.jenis_riwayat === filterJenis;
    return matchSearch && matchJenis;
  });

  // Unique Jenis Riwayat options
  const jenisOptions = Array.from(new Set(myHistories.map((h) => h.jenis_riwayat).filter(Boolean)));

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto text-slate-800">
      {/* 1. HEADER & PERSONA BANNER (RINGKAS & RAPI) */}
      <div className="bg-[#12382F] text-white px-4 py-3.5 sm:px-5 sm:py-4 rounded-2xl border border-[#1E4D42] shadow-[0_1px_2px_rgba(16,42,36,0.06)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {currentUser?.foto_url ? (
              <img
                src={currentUser.foto_url}
                alt={currentUser.nama_lengkap}
                className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl object-cover ring-2 ring-emerald-400/40 shrink-0 shadow-2xs"
              />
            ) : (
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-[#1D9B7E] text-white font-bold flex items-center justify-center text-sm sm:text-base ring-2 ring-emerald-400/40 shrink-0 shadow-2xs">
                {currentUser?.nama_lengkap?.charAt(0) || 'P'}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-white truncate">
                  {currentUser?.nama_lengkap}
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 shrink-0">
                  Riwayat Kedinasan
                </span>
                <span className="text-emerald-200/70 text-[11px] font-mono">• Terverifikasi</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-emerald-100/80 pt-0.5 font-normal">
                <span>NIP: <b className="font-mono text-white">{currentUser?.nip || '-'}</b></span>
                <span>•</span>
                <span>Jabatan: <b className="text-white">{currentUser?.jabatan || '-'}</b></span>
                <span>•</span>
                <span>Pangkat: <b className="text-white">{currentUser?.pangkat_golongan || '-'}</b></span>
                <span>•</span>
                <span>Unit: <b className="text-white">{currentUser?.unit_kerja || '-'}</b></span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#EFF8F4] text-[#12382F] font-bold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-emerald-700" />
              <span>Cetak Rekap</span>
            </button>
            {onNavigate && (
              <a
                href="#pengajuan_saya"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('pengajuan_saya');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                <span>Ajukan Konseling</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* 2. STATS SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => setActiveTab('admin_history')}
          className={`p-4 rounded-2xl border shadow-[0_1px_2px_rgba(16,42,36,0.03)] transition-colors cursor-pointer ${
            activeTab === 'admin_history'
              ? 'bg-[#EAF7F2]/75 border-[#1D9B7E] ring-1 ring-[#1D9B7E]/25'
              : 'bg-white border-[#E4ECE8] hover:border-[#CFDCD6]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-xl bg-[#EAF7F2] text-emerald-700">
              <History className="h-5 w-5" />
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-[#F7FBF9] text-emerald-800 border border-[#E4ECE8]">
              Input Admin
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{myHistories.length}</div>
            <div className="text-xs text-slate-600 font-medium mt-0.5">Riwayat Kedinasan & Misi SAR</div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('konseling')}
          className={`p-4 rounded-2xl border shadow-[0_1px_2px_rgba(16,42,36,0.03)] transition-colors cursor-pointer ${
            activeTab === 'konseling'
              ? 'bg-[#EAF7F2]/75 border-[#1D9B7E] ring-1 ring-[#1D9B7E]/25'
              : 'bg-white border-[#E4ECE8] hover:border-[#CFDCD6]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <Calendar className="h-5 w-5" />
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-[#F7FBF9] text-slate-700 border border-[#E4ECE8]">
              Psikolog
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{mySessions.length}</div>
            <div className="text-xs text-slate-600 font-medium mt-0.5">Sesi Konseling Terlaksana</div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('pengajuan')}
          className={`p-4 rounded-2xl border shadow-[0_1px_2px_rgba(16,42,36,0.03)] transition-colors cursor-pointer ${
            activeTab === 'pengajuan'
              ? 'bg-[#EAF7F2]/75 border-[#1D9B7E] ring-1 ring-[#1D9B7E]/25'
              : 'bg-white border-[#E4ECE8] hover:border-[#CFDCD6]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <GitPullRequest className="h-5 w-5" />
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-[#F7FBF9] text-slate-700 border border-[#E4ECE8]">
              Mandiri
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{myRequests.length}</div>
            <div className="text-xs text-slate-600 font-medium mt-0.5">Permohonan Konseling</div>
          </div>
        </div>

        <div
          onClick={() => setActiveTab('rujukan')}
          className={`p-4 rounded-2xl border shadow-[0_1px_2px_rgba(16,42,36,0.03)] transition-colors cursor-pointer ${
            activeTab === 'rujukan'
              ? 'bg-[#EAF7F2]/75 border-[#1D9B7E] ring-1 ring-[#1D9B7E]/25'
              : 'bg-white border-[#E4ECE8] hover:border-[#CFDCD6]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-xl bg-teal-50 text-teal-700">
              <Stethoscope className="h-5 w-5" />
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-[#F7FBF9] text-slate-700 border border-[#E4ECE8]">
              RS / Faskes
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">{myReferrals.length}</div>
            <div className="text-xs text-slate-600 font-medium mt-0.5">Surat Rujukan Medis</div>
          </div>
        </div>
      </div>



      {/* 4. CONTENT AREA BERDASARKAN TAB */}

      {/* TAB 1: RIWAYAT KEDINASAN DARI ADMIN */}
      {activeTab === 'admin_history' && (
        <div className="space-y-4">
          {/* Banner Info Resmi Admin */}
          <div className="p-4 rounded-2xl bg-[#EAF7F2]/70 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-800">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-900">
                  Rekam Jejak Resmi Ditambahkan & Diverifikasi oleh Administrator Kepegawaian SAR
                </p>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Catatan di bawah mencakup operasi SAR darurat, misi pencarian lapangan, pelatihan spesialisasi, evaluasi kesiapsiagaan fisik/psikososial, dan penugasan khusus personel.
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-white text-emerald-800 border border-[#E4ECE8]">
                Total: {filteredHistories.length} Catatan
              </span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari misi, operasi, judul riwayat..."
                className="w-full pl-9 pr-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-emerald-700 focus:bg-white transition-all"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium shrink-0">Jenis Riwayat:</span>
              <select
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value)}
                className="px-3 py-1.5 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-semibold text-slate-700 focus:outline-hidden focus:border-emerald-700 focus:bg-white transition-all"
              >
                <option value="semua">-- Semua Kategori --</option>
                {jenisOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tabel Riwayat dengan Strict Atomic Columns */}
          <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead>
                  <tr className="bg-[#F7FBF9] text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-[#E4ECE8]">
                    <th className="py-3 px-3 w-12 text-center">NO</th>
                    <th className="py-3 px-3 w-32">TANGGAL KEJADIAN</th>
                    <th className="py-3 px-3 w-44">JENIS RIWAYAT</th>
                    <th className="py-3 px-3">JUDUL PENUGASAN / OPERASI</th>
                    <th className="py-3 px-3">URAIAN & CATATAN KEDINASAN</th>
                    <th className="py-3 px-3 w-44">DIVERIFIKASI OLEH</th>
                    <th className="py-3 px-3 w-32 text-center">TANGGAL INPUT</th>
                    <th className="py-3 px-3 w-24 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4ECE8]/70 text-xs text-slate-800">
                  {filteredHistories.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <History className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold">Belum ada riwayat kedinasan yang tercatat oleh Administrator.</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Setiap penugasan operasi SAR atau evaluasi personel yang diinput admin akan otomatis muncul di sini.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredHistories.map((h, idx) => {
                      const isOperasi = (h.jenis_riwayat || '').toLowerCase().includes('operasi');
                      const isLatihan = (h.jenis_riwayat || '').toLowerCase().includes('latihan');
                      const isEvaluasi = (h.jenis_riwayat || '').toLowerCase().includes('evaluasi');

                      return (
                        <tr key={h.id || idx} className="hover:bg-[#F7FBF9] transition-colors">
                          <td className="py-3 px-3 text-center font-medium text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-mono font-medium text-slate-700 whitespace-nowrap">
                            {new Date(h.tanggal_kejadian).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-md text-[10px] font-bold ${
                                isOperasi
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : isLatihan
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : isEvaluasi
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-[#EAF7F2] text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {h.jenis_riwayat}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900 max-w-xs">
                            {h.judul}
                          </td>
                          <td className="py-3 px-3 text-slate-600 leading-relaxed max-w-sm line-clamp-2">
                            {h.keterangan || '-'}
                          </td>
                          <td className="py-3 px-3 text-emerald-800 font-semibold whitespace-nowrap">
                            {h.tercatat_oleh || 'Administrator SAR'}
                          </td>
                          <td className="py-3 px-3 text-center text-slate-500 font-mono whitespace-nowrap">
                            {h.created_at ? h.created_at.split('T')[0] : '-'}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedHistory(h)}
                              className="px-2.5 py-1 rounded-lg bg-[#EAF7F2] hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition-colors cursor-pointer"
                            >
                              Rincian
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RIWAYAT SESI KONSELING & SARAN PSIKOLOG */}
      {activeTab === 'konseling' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] flex items-center justify-between text-xs text-slate-800">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-emerald-700 shrink-0" />
              <div>
                <p className="font-bold text-slate-900">Arsip Sesi Konseling & Intervensi Psikologis</p>
                <p className="text-slate-600 mt-0.5">
                  Daftar seluruh sesi yang dijadwalkan bersama psikolog klinis BASARNAS beserta catatan evaluasi dan rekomendasi pemulihan.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-white text-emerald-800 border border-[#E4ECE8]">
              {mySessions.length} Sesi
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead>
                  <tr className="bg-[#F7FBF9] text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-[#E4ECE8]">
                    <th className="py-3 px-3 w-12 text-center">NO</th>
                    <th className="py-3 px-3 w-32">KODE SESI</th>
                    <th className="py-3 px-3 w-32">TANGGAL</th>
                    <th className="py-3 px-3 w-28">WAKTU</th>
                    <th className="py-3 px-3 w-28">METODE</th>
                    <th className="py-3 px-3">PSIKOLOG PENDAMPING</th>
                    <th className="py-3 px-3 text-center w-32">STATUS</th>
                    <th className="py-3 px-3 text-center w-36">CATATAN & SARAN</th>
                    <th className="py-3 px-3 text-center w-28">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4ECE8]/70 text-xs text-slate-800">
                  {mySessions.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Calendar className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold">Belum ada riwayat sesi konseling.</p>
                      </td>
                    </tr>
                  ) : (
                    mySessions.map((ses, idx) => {
                      const note = allNotes.find((n) => n.session_id === ses.id);
                      const hasVisibleNote = note && note.visible_to_pegawai;

                      return (
                        <tr key={ses.id || idx} className="hover:bg-[#F7FBF9] transition-colors">
                          <td className="py-3 px-3 text-center font-medium text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                            {(ses.id || ses.kode_sesi || 'SESI').slice(0, 12)}
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                            {ses.tanggal
                              ? new Date(ses.tanggal).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : '-'}
                          </td>
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                            {ses.jam_mulai} - {ses.jam_selesai}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold capitalize ${
                                ses.metode === 'online'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : 'bg-[#EAF7F2] text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {ses.metode}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-emerald-800 whitespace-nowrap">
                            {ses.psikolog?.nama_lengkap || 'Psikolog BASARNAS'}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                ses.status === 'selesai'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : ses.status === 'dikonfirmasi'
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {ses.status === 'selesai'
                                ? 'Selesai'
                                : ses.status === 'dikonfirmasi'
                                ? 'Dikonfirmasi'
                                : 'Dijadwalkan'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            {hasVisibleNote ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Tersedia</span>
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">
                                Belum ada
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedSessionNote({ session: ses, note: hasVisibleNote ? note : undefined })}
                              className="px-2.5 py-1 rounded-lg bg-[#EAF7F2] hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition-colors cursor-pointer"
                            >
                              Lihat
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RIWAYAT PERMOHONAN KONSELING */}
      {activeTab === 'pengajuan' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] flex items-center justify-between text-xs text-slate-800">
            <div className="flex items-center gap-3">
              <GitPullRequest className="h-5 w-5 text-emerald-700 shrink-0" />
              <div>
                <p className="font-bold text-slate-900">Arsip Permohonan Layanan Konseling Mandiri</p>
                <p className="text-slate-600 mt-0.5">
                  Rekam permohonan konseling yang pernah Anda ajukan melalui sistem layanan psikologi BASARNAS.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-white text-emerald-800 border border-[#E4ECE8]">
              {myRequests.length} Pengajuan
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead>
                  <tr className="bg-[#F7FBF9] text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-[#E4ECE8]">
                    <th className="py-3 px-3 w-12 text-center">NO</th>
                    <th className="py-3 px-3 w-32">KODE TIKET</th>
                    <th className="py-3 px-3 w-32">TGL DIAJUKAN</th>
                    <th className="py-3 px-3">KATEGORI KELUHAN</th>
                    <th className="py-3 px-3 w-32">URGENSI</th>
                    <th className="py-3 px-3 w-36">JADWAL DIINGINKAN</th>
                    <th className="py-3 px-3 text-center w-32">STATUS</th>
                    <th className="py-3 px-3 text-center w-28">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4ECE8]/70 text-xs text-slate-800">
                  {myRequests.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <GitPullRequest className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold">Belum ada permohonan konseling yang diajukan.</p>
                      </td>
                    </tr>
                  ) : (
                    myRequests.map((req, idx) => (
                      <tr key={req.id || idx} className="hover:bg-[#F7FBF9] transition-colors">
                        <td className="py-3 px-3 text-center font-medium text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                          {(req.id || req.kode_pengajuan || 'REQ').slice(0, 10)}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {req.created_at ? req.created_at.split('T')[0] : '-'}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          {req.kategori_keluhan?.label || '-'}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              req.tingkat_urgensi?.label?.includes('Tinggi') || req.tingkat_urgensi?.label?.includes('Darurat')
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-[#F7FBF9] text-slate-700 border border-[#E4ECE8]'
                            }`}
                          >
                            {req.tingkat_urgensi?.label || 'Biasa'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {req.tanggal_diinginkan} • {req.jam_diinginkan}
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                              req.status === 'dikonfirmasi' || req.status === 'selesai'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : req.status === 'menunggu'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {req.status === 'dikonfirmasi'
                              ? 'Dikonfirmasi'
                              : req.status === 'selesai'
                              ? 'Selesai'
                              : req.status === 'menunggu'
                              ? 'Menunggu'
                              : 'Ditolak'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedRequest(req)}
                            className="px-2.5 py-1 rounded-lg bg-[#EAF7F2] hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition-colors cursor-pointer"
                          >
                            Rincian
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RIWAYAT SURAT RUJUKAN MEDIS */}
      {activeTab === 'rujukan' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] flex items-center justify-between text-xs text-slate-800">
            <div className="flex items-center gap-3">
              <Stethoscope className="h-5 w-5 text-emerald-700 shrink-0" />
              <div>
                <p className="font-bold text-slate-900">Surat Rujukan Medis & Lanjutan Rumah Sakit</p>
                <p className="text-slate-600 mt-0.5">
                  Surat rekomendasi medis resmi dari psikolog BASARNAS untuk pemeriksaan lanjutan spesialis di fasilitas kesehatan mitra.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-white text-emerald-800 border border-[#E4ECE8]">
              {myReferrals.length} Rujukan
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[950px]">
                <thead>
                  <tr className="bg-[#F7FBF9] text-[11px] font-bold text-slate-600 uppercase tracking-wider border-b border-[#E4ECE8]">
                    <th className="py-3 px-3 w-12 text-center">NO</th>
                    <th className="py-3 px-3 w-40">NOMOR SURAT</th>
                    <th className="py-3 px-3 w-32">TANGGAL</th>
                    <th className="py-3 px-3">FASILITAS KESEHATAN TUJUAN</th>
                    <th className="py-3 px-3 w-44">DOKTER / SPESIALIS</th>
                    <th className="py-3 px-3 w-44">PSIKOLOG PERUJUK</th>
                    <th className="py-3 px-3 text-center w-32">STATUS</th>
                    <th className="py-3 px-3 text-center w-28">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4ECE8]/70 text-xs text-slate-800">
                  {myReferrals.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <Stethoscope className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold">Tidak ada surat rujukan medis yang diterbitkan.</p>
                      </td>
                    </tr>
                  ) : (
                    myReferrals.map((ref, idx) => (
                      <tr key={ref.id || idx} className="hover:bg-[#F7FBF9] transition-colors">
                        <td className="py-3 px-3 text-center font-medium text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 whitespace-nowrap">
                          {ref.nomor_surat || '-'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {ref.created_at ? ref.created_at.split('T')[0] : '-'}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-900">
                          {ref.tujuan_rujukan}
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {ref.indikasi_klinis || ref.jenis_rujukan || 'Spesialis Psikiatri / Kedokteran Jiwa'}
                        </td>
                        <td className="py-3 px-3 text-emerald-800 font-semibold whitespace-nowrap">
                          {ref.psikolog?.nama_lengkap || 'Psikolog BASARNAS'}
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Resmi Diterbitkan
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openReferralModal(ref)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                          >
                            <span>Buka Surat</span>
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL RINCIAN RIWAYAT KEDINASAN DARI ADMIN */}
      {selectedHistory && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="p-4 sm:p-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-[#EAF7F2] text-emerald-700 border border-emerald-200 shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">
                    Rincian Riwayat Kedinasan & Penugasan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Catatan terverifikasi oleh Administrator Kepegawaian SAR
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian riwayat kedinasan"
                onClick={() => setSelectedHistory(null)}
                className="p-2 sm:p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto overscroll-contain">
              <div className="p-4 rounded-2xl bg-[#EAF7F2]/60 border border-emerald-200/70 space-y-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
                  {selectedHistory.jenis_riwayat}
                </span>
                <h4 className="text-base font-bold text-slate-900 leading-snug">
                  {selectedHistory.judul}
                </h4>
                <div className="flex items-center gap-3 text-slate-500 pt-1">
                  <span>
                    Tanggal Kejadian:{' '}
                    <b className="text-slate-800">
                      {new Date(selectedHistory.tanggal_kejadian).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </b>
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Uraian & Keterangan Penugasan:
                </label>
                <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedHistory.keterangan || 'Tidak ada uraian tambahan.'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E4ECE8] text-slate-600">
                <div>
                  <span className="text-[11px] text-slate-400 block">Diverifikasi & Dicatat Oleh:</span>
                  <span className="font-bold text-emerald-800">
                    {selectedHistory.tercatat_oleh || 'Administrator SAR'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Waktu Pencatatan Sistem:</span>
                  <span className="font-mono text-slate-700">
                    {selectedHistory.created_at ? (selectedHistory.created_at.replace('T', ' ').slice(0, 16) || '-') : '-'} WIB
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#E4ECE8] bg-[#F7FBF9] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedHistory(null)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 font-bold text-xs cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL RINCIAN SESI & SARAN PSIKOLOG */}
      {selectedSessionNote && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="p-4 sm:p-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-[#EAF7F2] text-emerald-700 border border-emerald-200 shrink-0">
                  <Calendar className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">
                    Rincian Sesi & Saran Psikolog
                  </h3>
                  <p className="text-xs text-slate-500">
                    Sesi: {selectedSessionNote.session.tanggal} ({selectedSessionNote.session.jam_mulai} - {selectedSessionNote.session.jam_selesai})
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian sesi"
                onClick={() => setSelectedSessionNote(null)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EAF3EE] cursor-pointer transition-colors shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto overscroll-contain">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8]">
                <div>
                  <span className="text-[11px] text-slate-400 block">Psikolog Pendamping:</span>
                  <span className="font-bold text-emerald-800">
                    {selectedSessionNote.session.psikolog?.nama_lengkap || 'Psikolog BASARNAS'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Metode Sesi:</span>
                  <span className="font-bold capitalize text-slate-800">
                    {selectedSessionNote.session.metode}
                  </span>
                </div>
              </div>

              {selectedSessionNote.note ? (
                <div className="space-y-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Ringkasan Konseling:
                    </label>
                    <div className="p-3.5 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {selectedSessionNote.note.ringkasan_konseling || 'Tidak ada catatan ringkasan.'}
                    </div>
                  </div>

                  {selectedSessionNote.note.catatan_pegawai && (
                    <div>
                      <label className="font-bold text-emerald-800 block mb-1 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Pesan & Catatan Khusus dari Psikolog untuk Anda:</span>
                      </label>
                      <div className="p-3.5 rounded-xl bg-[#EAF7F2]/70 border border-emerald-200 text-emerald-950 leading-relaxed whitespace-pre-wrap font-medium">
                        {selectedSessionNote.note.catatan_pegawai}
                      </div>
                    </div>
                  )}

                  {selectedSessionNote.note.rekomendasi && (
                    <div>
                      <label className="font-bold text-emerald-800 block mb-1 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Saran & Langkah Tindak Lanjut untuk Anda:</span>
                      </label>
                      <div className="p-3.5 rounded-xl bg-[#EAF7F2] border border-emerald-200 text-emerald-900 leading-relaxed whitespace-pre-wrap font-medium">
                        {selectedSessionNote.note.rekomendasi}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-400 bg-[#F7FBF9] rounded-2xl border border-dashed border-[#CFDCD6]">
                  <p className="font-bold text-slate-600">Belum ada catatan evaluasi terbuka</p>
                  <p className="text-[11px] mt-1 text-slate-400">
                    Catatan klinis belum diterbitkan oleh psikolog atau masih dalam tinjauan internal.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#E4ECE8] bg-[#F7FBF9] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedSessionNote(null)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 font-bold text-xs cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. MODAL RESIDUAL RINCIAN PERMOHONAN */}
      {selectedRequest && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] flex flex-col border border-[#E4ECE8] shadow-xl overflow-hidden my-auto">
            <div className="p-4 sm:p-5 border-b border-[#E4ECE8] flex items-center justify-between gap-2 bg-[#F7FBF9] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                  <GitPullRequest className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-sm truncate">
                    Rincian Permohonan Konseling
                  </h3>
                  <p className="text-xs text-slate-500 truncate">Tiket ID: {selectedRequest.id}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup rincian permohonan"
                onClick={() => setSelectedRequest(null)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EAF3EE] cursor-pointer transition-colors shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-3 text-xs text-slate-700 overflow-y-auto overscroll-contain">
              <div className="p-3.5 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-1">
                <div className="text-[11px] text-slate-400">Kategori & Urgensi:</div>
                <div className="font-bold text-slate-900">
                  {selectedRequest.kategori_keluhan?.label} • {selectedRequest.tingkat_urgensi?.label}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Uraian Masalah yang Anda Sampaikan:
                </label>
                <div className="p-3.5 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedRequest.deskripsi_keluhan || '-'}
                </div>
              </div>

              {selectedRequest.alasan_penolakan && (
                <div>
                  <label className="font-bold text-rose-800 block mb-1">
                    Catatan Alasan / Arahan Admin:
                  </label>
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 leading-relaxed whitespace-pre-wrap font-medium">
                    {selectedRequest.alasan_penolakan}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#E4ECE8] bg-[#F7FBF9] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 font-bold text-xs cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODAL CETAK LEMBAR REKAP PORTOFOLIO RESMI (KOP BASARNAS) */}
      {isPrintModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-start justify-center p-2 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-4xl w-full border border-[#E4ECE8] shadow-xl overflow-hidden my-4 sm:my-8">
            <div className="p-3.5 sm:p-4 border-b border-[#E4ECE8] flex flex-wrap items-center justify-between gap-2 bg-[#F7FBF9] print:hidden">
              <div className="flex items-center gap-2 min-w-0">
                <Printer className="h-5 w-5 text-emerald-700 shrink-0" />
                <h3 className="font-bold text-sm text-slate-900 truncate">
                  Pratinjau Lembar Rekap Riwayat Personel
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 sm:py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  type="button"
                  aria-label="Tutup pratinjau cetak"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EAF3EE] cursor-pointer transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* AREA DOKUMEN RESMI BASARNAS UNTUK DICETAK */}
            <div className="p-4 sm:p-10 space-y-6 text-slate-900 bg-white">
              {/* KOP RESMI BASARNAS */}
              <div className="border-b-4 border-double border-slate-900 pb-4 text-center space-y-1">
                <div className="text-xs font-bold uppercase tracking-widest text-slate-700">
                  BADAN NASIONAL PENCARIAN DAN PERTOLONGAN (BASARNAS)
                </div>
                <div className="text-base sm:text-lg font-black uppercase text-slate-900 tracking-wider">
                  LEMBAR PORTOFOLIO & REKAM JEJAK KEDINASAN PERSONEL
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  Sistem Informasi Manajemen Konseling & Kesiapsiagaan Personel SAR • Dicetak: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
                </div>
              </div>

              {/* IDENTITAS PERSONEL DENGAN FORMAT ATOMIK BERSIH */}
              <div className="border border-slate-300 rounded-xl p-4 bg-slate-50/50 space-y-2 text-xs">
                <div className="font-bold text-slate-900 uppercase border-b border-slate-200 pb-1">
                  I. IDENTITAS PERSONEL
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-slate-700">
                  <div>
                    <span className="text-slate-500">Nama Lengkap:</span>{' '}
                    <b className="text-slate-900">{currentUser?.nama_lengkap}</b>
                  </div>
                  <div>
                    <span className="text-slate-500">NIP:</span>{' '}
                    <b className="font-mono text-slate-900">{currentUser?.nip || '-'}</b>
                  </div>
                  <div>
                    <span className="text-slate-500">Pangkat / Golongan:</span>{' '}
                    <b className="text-slate-900">{currentUser?.pangkat_golongan || '-'}</b>
                  </div>
                  <div>
                    <span className="text-slate-500">Jabatan:</span>{' '}
                    <b className="text-slate-900">{currentUser?.jabatan || '-'}</b>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500">Unit Kerja:</span>{' '}
                    <b className="text-slate-900">{currentUser?.unit_kerja || '-'}</b>
                  </div>
                </div>
              </div>

              {/* BAGIAN II: RIWAYAT KEDINASAN & OPERASI (INPUT ADMIN) */}
              <div className="space-y-2">
                <div className="font-bold text-xs uppercase text-slate-900">
                  II. RIWAYAT OPERASI SAR, PENUGASAN, & EVALUASI RESMI (DIVERIFIKASI ADMINISTRATOR)
                </div>
                <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700 border-b border-slate-300">
                      <th className="p-2 border-r border-slate-300 w-10 text-center">NO</th>
                      <th className="p-2 border-r border-slate-300 w-28">TANGGAL</th>
                      <th className="p-2 border-r border-slate-300 w-36">JENIS RIWAYAT</th>
                      <th className="p-2 border-r border-slate-300">JUDUL MISI / PENUGASAN</th>
                      <th className="p-2 border-r border-slate-300">URAIAN</th>
                      <th className="p-2">PENCATAT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {myHistories.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 italic">
                          Belum ada catatan riwayat kedinasan yang terdaftar.
                        </td>
                      </tr>
                    ) : (
                      myHistories.map((h, i) => (
                        <tr key={h.id || i} className="text-slate-800">
                          <td className="p-2 border-r border-slate-300 text-center">{i + 1}</td>
                          <td className="p-2 border-r border-slate-300 whitespace-nowrap">{h.tanggal_kejadian || '-'}</td>
                          <td className="p-2 border-r border-slate-300 font-semibold">{h.jenis_riwayat || '-'}</td>
                          <td className="p-2 border-r border-slate-300 font-bold">{h.judul || '-'}</td>
                          <td className="p-2 border-r border-slate-300 leading-snug">{h.keterangan || '-'}</td>
                          <td className="p-2 whitespace-nowrap">{h.tercatat_oleh || 'Administrator SAR'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                </div>
              </div>

              {/* BAGIAN III: REKAP LAYANAN KONSELING & EVALUASI PSIKOLOGIS */}
              <div className="space-y-2">
                <div className="font-bold text-xs uppercase text-slate-900">
                  III. REKAP INTERVENSI & PENDAMPINGAN PSIKOLOGIS
                </div>
                <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-[10px] font-bold uppercase text-slate-700 border-b border-slate-300">
                      <th className="p-2 border-r border-slate-300 w-10 text-center">NO</th>
                      <th className="p-2 border-r border-slate-300 w-28">TANGGAL</th>
                      <th className="p-2 border-r border-slate-300 w-24">METODE</th>
                      <th className="p-2 border-r border-slate-300">PSIKOLOG PENDAMPING</th>
                      <th className="p-2 border-r border-slate-300 w-28 text-center">STATUS</th>
                      <th className="p-2">SARAN KLINIS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {mySessions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 italic">
                          Belum ada rekam sesi konseling yang tercatat.
                        </td>
                      </tr>
                    ) : (
                      mySessions.map((ses, i) => {
                        const note = allNotes.find((n) => n.session_id === ses.id);
                        return (
                          <tr key={ses.id || i} className="text-slate-800">
                            <td className="p-2 border-r border-slate-300 text-center">{i + 1}</td>
                            <td className="p-2 border-r border-slate-300 whitespace-nowrap">{ses.tanggal || '-'}</td>
                            <td className="p-2 border-r border-slate-300 capitalize">{ses.metode || '-'}</td>
                            <td className="p-2 border-r border-slate-300 font-semibold">{ses.psikolog?.nama_lengkap || 'Psikolog BASARNAS'}</td>
                            <td className="p-2 border-r border-slate-300 text-center capitalize">{ses.status || '-'}</td>
                            <td className="p-2 leading-snug">{note?.rekomendasi || note?.ringkasan_konseling || '-'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                </div>
              </div>

              {/* TANDA TANGAN & PENGESAHAN DOKUMEN */}
              <div className="pt-6 grid grid-cols-2 text-xs text-center">
                <div className="space-y-16">
                  <div>Personel Bersangkutan,</div>
                  <div>
                    <div className="font-bold underline">{currentUser?.nama_lengkap}</div>
                    <div className="font-mono text-slate-500">NIP. {currentUser?.nip || '-'}</div>
                  </div>
                </div>

                <div className="space-y-16">
                  <div>
                    Jakarta, {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
                    <br />
                    Administrator Bagian Kepegawaian SAR,
                  </div>
                  <div>
                    {(() => {
                      const certAdmin =
                        db.getProfiles().find((p) => p.status_akun === 'aktif' && p.role === 'admin_kantor' && p.kantor_id === currentUser?.kantor_id) ||
                        db.getProfiles().find((p) => p.status_akun === 'aktif' && p.role === 'super_admin');
                      return (
                        <>
                          <div className="font-bold underline">{certAdmin?.nama_lengkap || 'Koordinator Kepegawaian SAR'}</div>
                          <div className="font-mono text-slate-500">NIP. {certAdmin?.nip || '-'}</div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

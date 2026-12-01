// ====================================================================
// PSIKOLOG DASHBOARD
// Pusat kendali praktik klinis, agenda sesi & dokumentasi rekam medis SAR
// ====================================================================

import React, { useState } from 'react';
import {
  Calendar,
  FileCheck2,
  AlertTriangle,
  FileText,
  Users,
  Video,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Stethoscope,
  CalendarCheck,
  UserCheck,
  Award,
  Search,
  X,
  ClipboardList,
  Send,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { ConfirmModal } from '../common/ConfirmModal';
import { Session, SessionNote, Report } from '../../lib/types';
import { PegawaiRiwayatModal } from './PegawaiRiwayatModal';

interface PsikologDashboardProps {
  onNavigate: (module: string) => void;
}

export const PsikologDashboard: React.FC<PsikologDashboardProps> = ({ onNavigate }) => {
  const { currentUser } = useApp();

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'primary' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'primary',
    onConfirm: () => {},
  });

  const [selectedPegawaiForHistory, setSelectedPegawaiForHistory] = useState<string | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [, setRefreshTrigger] = useState(0);

  const mySessions = db.getSessions().filter((s) => s.psikolog_id === currentUser.id);
  const myNotes = db.getNotes().filter((n) => n.psikolog_id === currentUser.id);
  const myFollowups = db.getFollowups().filter((f) => f.psikolog_id === currentUser.id);
  const myReferrals = db.getReferrals().filter((r) => r.psikolog_id === currentUser.id);
  const myReports = db.getReports().filter((r) => r.psikolog_id === currentUser.id);

  const todayStr = new Date().toISOString().split('T')[0];

  const todaySessions = mySessions
    .filter((s) => s.tanggal === todayStr && s.status === 'dikonfirmasi')
    .sort((a, b) => a.jam_mulai.localeCompare(b.jam_mulai));

  const upcomingSessions = mySessions
    .filter((s) => s.tanggal >= todayStr && s.status === 'dikonfirmasi')
    .sort((a, b) => (a.tanggal + a.jam_mulai).localeCompare(b.tanggal + b.jam_mulai));

  const sessionsNeedNotes = mySessions.filter((s) => {
    const hasNote = myNotes.some((n) => n.session_id === s.id);
    return !hasNote && (s.status === 'selesai' || s.tanggal <= todayStr);
  });

  const uniquePatientsCount = new Set(mySessions.map((s) => s.pegawai_id)).size;

  // Hitung distribusi kategori keluhan nyata berdasarkan pengajuan terkait sesi psikolog
  const allRequests = db.getRequests();
  const linkedRequestIds = new Set(mySessions.map((s) => s.request_id).filter(Boolean));
  const relevantRequests =
    linkedRequestIds.size > 0
      ? allRequests.filter((r) => linkedRequestIds.has(r.id))
      : allRequests.filter((r) =>
          mySessions.some((s) => s.pegawai_id === r.pegawai_id)
        );

  const categoryCounts = new Map<string, number>();
  relevantRequests.forEach((req) => {
    const label = req.kategori_keluhan?.label || 'Lainnya';
    categoryCounts.set(label, (categoryCounts.get(label) || 0) + 1);
  });
  const totalCategorized = Array.from(categoryCounts.values()).reduce((sum, n) => sum + n, 0);
  const realCategoryStats = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, count]) => ({
      label,
      count,
      percent: totalCategorized > 0 ? Math.round((count / totalCategorized) * 100) : 0,
    }));

  // Status ketersediaan klinis psikolog
  const [practiceStatus, setPracticeStatus] = useState<'tersedia' | 'konseling' | 'istirahat'>(() => {
    try {
      return (localStorage.getItem(`psikolog_status_${currentUser.id}`) as any) || 'tersedia';
    } catch {
      return 'tersedia';
    }
  });

  const handleUpdateStatus = (newStatus: 'tersedia' | 'konseling' | 'istirahat') => {
    setPracticeStatus(newStatus);
    try {
      localStorage.setItem(`psikolog_status_${currentUser.id}`, newStatus);
    } catch {
      // ignore
    }
  };

  // Modal Catatan Klinis Cepat
  const [quickNoteSession, setQuickNoteSession] = useState<Session | null>(null);
  const [ringkasan, setRingkasan] = useState('');
  const [evaluasi, setEvaluasi] = useState('');
  const [rekomendasiAdmin, setRekomendasiAdmin] = useState('');
  const [catatanPegawai, setCatatanPegawai] = useState('');
  const [kirimCatatanKePegawai, setKirimCatatanKePegawai] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteSavedAlert, setNoteSavedAlert] = useState(false);

  const isQuickNoteReportComplete = Boolean(
    ringkasan.trim().length > 0 &&
      evaluasi.trim().length > 0 &&
      rekomendasiAdmin.trim().length > 0
  );

  const handleOpenQuickNote = (session: Session) => {
    setQuickNoteSession(session);
    const existing = myNotes.find((n) => n.session_id === session.id);
    if (existing) {
      setRingkasan(existing.ringkasan_konseling || '');
      setEvaluasi(existing.evaluasi_psikologis || '');
      setRekomendasiAdmin(existing.rekomendasi || '');
      setCatatanPegawai(existing.catatan_pegawai || '');
      setKirimCatatanKePegawai(existing.visible_to_pegawai || false);
    } else {
      setRingkasan('');
      setEvaluasi('');
      setRekomendasiAdmin('');
      setCatatanPegawai('');
      setKirimCatatanKePegawai(false);
    }
  };

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteSession) return;

    if (!isQuickNoteReportComplete) {
      setConfirmModal({
        isOpen: true,
        title: 'Laporan Belum Lengkap',
        message:
          'Seluruh 3 bagian Laporan Evaluasi Klinis ke Admin (Ringkasan, Evaluasi, dan Rekomendasi) wajib diisi sebelum sesi dapat diselesaikan.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const isNewCompletion = quickNoteSession.status !== 'selesai';
    const confirmMessage = isNewCompletion
      ? `Apakah Anda yakin ingin menyelesaikan sesi ${quickNoteSession.kode_sesi} untuk "${quickNoteSession.pegawai?.nama_lengkap || 'Personel'}"? Laporan evaluasi klinis resmi akan langsung diterbitkan ke Admin Kepegawaian BASARNAS.`
      : `Apakah Anda yakin ingin memperbarui data laporan evaluasi klinis sesi ${quickNoteSession.kode_sesi}?`;

    setConfirmModal({
      isOpen: true,
      title: isNewCompletion ? 'Konfirmasi Selesaikan Sesi & Kirim Laporan' : 'Konfirmasi Simpan Laporan',
      message: confirmMessage,
      confirmLabel: isNewCompletion ? 'Ya, Selesaikan & Kirim' : 'Ya, Simpan Perubahan',
      cancelLabel: 'Periksa Kembali',
      variant: 'primary',
      onConfirm: () => {
        setIsSavingNote(true);
        const reportId = `rep-${Date.now()}`;

        const newNote: SessionNote = {
          id: `note-${Date.now()}`,
          session_id: quickNoteSession.id,
          psikolog_id: currentUser.id,
          kantor_id: quickNoteSession.kantor_id || currentUser.kantor_id,
          biro_id: quickNoteSession.biro_id || currentUser.biro_id,
          ringkasan_konseling: ringkasan,
          evaluasi_psikologis: evaluasi,
          rekomendasi: rekomendasiAdmin,
          catatan_pegawai: catatanPegawai.trim() ? catatanPegawai : undefined,
          visible_to_pegawai: Boolean(catatanPegawai.trim() && kirimCatatanKePegawai),
          laporan_id: reportId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        db.saveNote(newNote);

        const reportPayload: Report = {
          id: reportId,
          nomor_laporan: `LAP-KONS/${new Date().getFullYear()}/${quickNoteSession.kode_sesi}`,
          judul: `Laporan Hasil Konseling Klinis - ${quickNoteSession.pegawai?.nama_lengkap || 'Personel SAR'}`,
          jenis_laporan: 'Laporan Evaluasi Konseling',
          deskripsi: `Laporan resmi evaluasi konseling sesi ${quickNoteSession.kode_sesi} yang diselesaikan oleh psikolog ${currentUser.nama_lengkap}.`,
          pegawai_id: quickNoteSession.pegawai_id,
          psikolog_id: currentUser.id,
          session_id: quickNoteSession.id,
          kantor_id: quickNoteSession.kantor_id || currentUser.kantor_id,
          biro_id: quickNoteSession.biro_id || currentUser.biro_id,
          hasil_observasi: evaluasi,
          kesimpulan_rekomendasi: rekomendasiAdmin,
          periode_mulai: quickNoteSession.tanggal,
          periode_selesai: quickNoteSession.tanggal,
          status: 'diunggah',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        db.saveReport(reportPayload);

        const updatedSession = {
          ...quickNoteSession,
          status: 'selesai' as const,
          has_notes: true,
          updated_at: new Date().toISOString(),
        };
        db.saveSession(updatedSession);

        db.logActivity({
          actor: currentUser,
          section: 'SESI_KONSELING',
          action: 'SELESAIKAN_SESI',
          keterangan: `Menyelesaikan sesi konseling ${quickNoteSession.kode_sesi} untuk "${quickNoteSession.pegawai?.nama_lengkap || 'Personel'}" dan menyerahkan laporan klinis (${reportPayload.nomor_laporan}) ke Admin`,
          new_value: {
            session_code: quickNoteSession.kode_sesi,
            client: quickNoteSession.pegawai?.nama_lengkap,
            report_no: reportPayload.nomor_laporan,
          },
        });

        db.saveNotification({
          id: `notif-${Date.now()}-admin`,
          user_id: 'user-admin-01',
          judul: `Laporan Konseling Selesai: ${quickNoteSession.kode_sesi}`,
          pesan: `Psikolog ${currentUser.nama_lengkap} telah menyelesaikan sesi konseling untuk ${quickNoteSession.pegawai?.nama_lengkap || 'Personel SAR'} dan menyerahkan laporan klinis resmi.`,
          tipe: 'sukses',
          tautan: '/admin/laporan',
          is_read: false,
          created_at: new Date().toISOString(),
        });

        if (catatanPegawai.trim() && kirimCatatanKePegawai) {
          db.saveNotification({
            id: `notif-${Date.now()}-pegawai`,
            user_id: quickNoteSession.pegawai_id,
            judul: 'Pesan & Saran Pemulihan dari Psikolog',
            pesan: `Psikolog ${currentUser.nama_lengkap} telah menyelesaikan sesi konseling dan membagikan catatan pemulihan untuk Anda. Silakan periksa di menu Riwayat.`,
            tipe: 'info',
            tautan: '/pegawai/riwayat',
            is_read: false,
            created_at: new Date().toISOString(),
          });
        }

        setTimeout(() => {
          setIsSavingNote(false);
          setQuickNoteSession(null);
          setRefreshTrigger((prev) => prev + 1);
          setNoteSavedAlert(true);
          setTimeout(() => setNoteSavedAlert(false), 3500);
        }, 300);
      },
    });
  };

  const [patientSearch, setPatientSearch] = useState('');
  const allPatients = Array.from(
    new Map(
      mySessions
        .filter((s) => s.pegawai)
        .map((s) => [s.pegawai_id, s.pegawai!])
    ).values()
  );

  const filteredPatients = allPatients.filter(
    (p) =>
      p.nama_lengkap.toLowerCase().includes(patientSearch.toLowerCase()) ||
      p.nip.includes(patientSearch) ||
      p.unit_kerja?.toLowerCase().includes(patientSearch.toLowerCase())
  );

  const metricsCards = [
    {
      title: 'Sesi Hari Ini',
      count: todaySessions.length,
      subtitle: `${upcomingSessions.length} sesi mendatang`,
      icon: CalendarCheck,
      target: 'sesi_saya',
      highlight: todaySessions.length > 0 ? 'text-emerald-700' : 'text-slate-500',
    },
    {
      title: 'Perlu Catatan',
      count: sessionsNeedNotes.length,
      subtitle: sessionsNeedNotes.length > 0 ? 'Menunggu evaluasi' : 'Semua terdokumentasi',
      icon: AlertTriangle,
      target: 'sesi_saya',
      highlight: sessionsNeedNotes.length > 0 ? 'text-amber-700' : 'text-slate-500',
    },
    {
      title: 'Personel Pasien',
      count: uniquePatientsCount,
      subtitle: 'Rescuer & staf aktif',
      icon: Users,
      target: 'sesi_saya',
      highlight: 'text-slate-500',
    },
    {
      title: 'Sesi Lanjutan',
      count: myFollowups.length,
      subtitle: 'Usulan tindak lanjut',
      icon: FileCheck2,
      target: 'sesi_saya',
      highlight: 'text-slate-500',
    },
    {
      title: 'Rujukan Medis',
      count: myReferrals.length,
      subtitle: 'Surat rujukan klinis',
      icon: Stethoscope,
      target: 'rujukan',
      highlight: 'text-slate-500',
    },
    {
      title: 'Laporan Klinis',
      count: myReports.length,
      subtitle: 'Dokumen diserahkan',
      icon: ClipboardList,
      target: 'laporan',
      highlight: 'text-slate-500',
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto text-slate-900">
      {noteSavedAlert && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Catatan evaluasi klinis berhasil disimpan dan status sesi telah diperbarui menjadi Selesai.</span>
          </div>
          <button
            type="button"
            onClick={() => setNoteSavedAlert(false)}
            aria-label="Tutup pemberitahuan"
            className="text-emerald-700 hover:text-emerald-900 p-1 rounded-md cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header Praktik Klinis Psikolog */}
      <header className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {currentUser?.foto_url ? (
              <img
                src={currentUser.foto_url}
                alt={currentUser.nama_lengkap}
                className="h-11 w-11 rounded-xl object-cover border border-[#E4ECE8] shrink-0"
              />
            ) : (
              <div className="h-11 w-11 rounded-xl bg-emerald-700 text-white font-bold flex items-center justify-center text-base shrink-0">
                {currentUser?.nama_lengkap ? currentUser.nama_lengkap.charAt(0) : 'P'}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {currentUser.nama_lengkap}
                </h1>
                <span className="text-xs font-medium text-emerald-700">&middot; Psikolog Klinis</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                <span>
                  SIP/STR: <strong className="font-mono font-semibold text-slate-700 tabular-nums">{currentUser.str_sip || '-'}</strong>
                </span>
                <span>&middot;</span>
                <span>
                  Spesialisasi: <strong className="font-medium text-slate-700">{currentUser.spesialisasi || 'Trauma SAR & PTSD'}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Status Praktek */}
            <div className="bg-[#F2F7F5] p-1 rounded-xl border border-[#E4ECE8] flex items-center gap-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => handleUpdateStatus('tersedia')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  practiceStatus === 'tersedia'
                    ? 'bg-white text-slate-900 font-semibold border border-[#E4ECE8]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <span>Tersedia</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus('konseling')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  practiceStatus === 'konseling'
                    ? 'bg-white text-slate-900 font-semibold border border-[#E4ECE8]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span>Sesi</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus('istirahat')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  practiceStatus === 'istirahat'
                    ? 'bg-white text-slate-900 font-semibold border border-[#E4ECE8]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-rose-600" />
                <span>Cuti</span>
              </button>
            </div>

            <a
              href="#sesi_saya"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('sesi_saya');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 font-semibold text-xs border border-[#E4ECE8] transition-colors cursor-pointer"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-slate-500" />
              <span>Penugasan</span>
            </a>
            <a
              href="#kalender"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('kalender');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 font-semibold text-xs border border-[#E4ECE8] transition-colors cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              <span>Kalender</span>
            </a>
            <a
              href="#laporan"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('laporan');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span className="tabular-nums">Laporan ({myReports.length})</span>
            </a>
          </div>
        </div>
      </header>

      {/* Strip Metrik KPI Balanced 6-Kolom */}
      <section aria-label="Ringkasan praktik psikolog">
        <div className="bg-[#E4ECE8] rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px overflow-hidden">
          {metricsCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <a
                key={card.title}
                href={`#${card.target}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(card.target);
                }}
                className={`group p-4 transition-colors flex flex-col justify-between gap-2.5 cursor-pointer ${
                  idx === 0 ? 'bg-[#EAF7F2] hover:bg-[#DFF3EB]' : 'bg-white hover:bg-[#F4F8F6]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 truncate">{card.title}</span>
                  <Icon className={`h-4 w-4 shrink-0 ${idx === 0 ? 'text-emerald-700' : 'text-slate-400 group-hover:text-emerald-700'}`} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">{card.count}</div>
                  <div className={`text-[11px] font-medium mt-0.5 truncate tabular-nums ${card.highlight}`}>
                    {card.subtitle}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Layout 2-Kolom Utama */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri (2 Span) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Agenda Konseling Hari Ini */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">Agenda Konseling Hari Ini</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {new Date().toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <a
                href="#sesi_saya"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('sesi_saya');
                }}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Lihat Seluruh Sesi</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {todaySessions.length > 0 ? (
              <div className="divide-y divide-[#E4ECE8]">
                {todaySessions.map((session) => {
                  const hasNote = myNotes.some((n) => n.session_id === session.id);
                  return (
                    <div
                      key={session.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F4F8F6] transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                        {session.pegawai?.foto_url ? (
                          <img
                            src={session.pegawai.foto_url}
                            alt={session.pegawai.nama_lengkap}
                            className="h-11 w-11 rounded-xl object-cover border border-[#E4ECE8] shrink-0"
                          />
                        ) : (
                          <div className="h-11 w-11 rounded-xl bg-emerald-700 text-white font-bold flex items-center justify-center text-sm shrink-0">
                            {session.pegawai?.nama_lengkap ? session.pegawai.nama_lengkap.charAt(0) : 'P'}
                          </div>
                        )}
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {session.pegawai?.nama_lengkap || 'Personel Pegawai SAR'}
                            </span>
                            <span className="text-xs text-slate-500 capitalize">
                              &middot; {session.pegawai?.jabatan || 'Rescuer'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                hasNote ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  hasNote ? 'bg-emerald-600' : 'bg-amber-500'
                                }`}
                              />
                              {hasNote ? 'Ada Catatan' : 'Belum Dinilai'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-1">
                            Keluhan: <strong className="font-medium text-slate-800">{session.catatan_admin || `Sesi ${session.kode_sesi}`}</strong>
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                              {session.jam_mulai} - {session.jam_selesai} WIB
                            </span>
                            <span>&middot;</span>
                            <span className="inline-flex items-center gap-1 capitalize">
                              {session.metode === 'online' ? (
                                <Video className="h-3.5 w-3.5 text-slate-500" />
                              ) : (
                                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                              )}
                              {session.metode === 'online'
                                ? 'Google Meet Online'
                                : session.lokasi_offline || 'Ruang Konseling Kantor SAR'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-center shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPegawaiForHistory(session.pegawai_id);
                            setIsHistoryModalOpen(true);
                          }}
                          className="h-8 px-3 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                          title="Lihat riwayat konseling dan surat rujukan pegawai"
                        >
                          <FileText className="h-3.5 w-3.5 text-slate-500" />
                          <span>Riwayat & Rujukan</span>
                        </button>

                        {session.metode === 'online' &&
                          (session.link_meeting || (session as any).tautan_online) && (
                            <a
                              href={session.link_meeting || (session as any).tautan_online}
                              target="_blank"
                              rel="noreferrer"
                              className="h-8 px-3 rounded-xl bg-white hover:bg-[#EFF8F4] text-emerald-700 border border-emerald-200 font-semibold text-xs inline-flex items-center gap-1.5"
                            >
                              <Video className="h-3.5 w-3.5" />
                              <span>Buka Meet</span>
                            </a>
                          )}

                        <button
                          type="button"
                          onClick={() => handleOpenQuickNote(session)}
                          className="h-8 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                        >
                          {hasNote ? 'Edit Catatan' : 'Tulis Catatan'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center space-y-1.5">
                <p className="text-sm font-semibold text-slate-800">Tidak Ada Jadwal Sesi Hari Ini</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Anda tidak memiliki agenda konseling hari ini. Periksa daftar sesi mendatang atau lengkapi catatan sesi yang tertunda di bawah.
                </p>
              </div>
            )}
          </section>

          {/* Sesi Menunggu Pengisian Catatan Klinis */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">
                  Sesi Menunggu Catatan Klinis
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sesi yang telah terlaksana dan membutuhkan dokumentasi evaluasi psikologis resmi
                </p>
              </div>
              <span className="text-xs font-semibold text-amber-700 font-mono tabular-nums shrink-0">
                {sessionsNeedNotes.length} Tertunda
              </span>
            </div>

            {sessionsNeedNotes.length > 0 ? (
              <div className="divide-y divide-[#E4ECE8]">
                {sessionsNeedNotes.slice(0, 4).map((ses) => (
                  <div
                    key={ses.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F4F8F6] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {ses.pegawai?.foto_url ? (
                        <img
                          src={ses.pegawai.foto_url}
                          alt={ses.pegawai.nama_lengkap}
                          className="h-9 w-9 rounded-xl object-cover border border-[#E4ECE8] shrink-0"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-bold flex items-center justify-center text-xs shrink-0">
                          {ses.pegawai?.nama_lengkap ? ses.pegawai.nama_lengkap.charAt(0) : 'P'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900 truncate">
                            {ses.pegawai?.nama_lengkap || 'Personel SAR'}
                          </span>
                          <span className="text-xs text-slate-500 font-mono tabular-nums">
                            {ses.tanggal} ({ses.jam_mulai} WIB)
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                          {ses.catatan_admin || 'Konseling Intervensi Lapangan'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenQuickNote(ses)}
                      className="h-8 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs self-start sm:self-auto cursor-pointer shrink-0 transition-colors"
                    >
                      Tulis Catatan
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-emerald-700 font-medium">
                Seluruh sesi konseling Anda telah terdokumentasi lengkap dengan catatan klinis.
              </div>
            )}
          </section>

          {/* Daftar Personel Pasien Konseling */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">Daftar Personel Pasien</h2>
                <p className="text-xs text-slate-500 mt-0.5">Personel SAR yang pernah atau sedang didampingi</p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Cari nama atau NIP..."
                  className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#E4ECE8] rounded-xl focus:border-emerald-700 outline-none"
                />
              </div>
            </div>

            {filteredPatients.length > 0 ? (
              <div className="divide-y divide-[#E4ECE8]">
                {filteredPatients.slice(0, 6).map((patient) => {
                  const patientSessions = mySessions.filter((s) => s.pegawai_id === patient.id);
                  return (
                    <div
                      key={patient.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F4F8F6] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {patient.foto_url ? (
                          <img
                            src={patient.foto_url}
                            alt={patient.nama_lengkap}
                            className="h-9 w-9 rounded-xl object-cover border border-[#E4ECE8] shrink-0"
                          />
                        ) : (
                          <div className="h-9 w-9 rounded-xl bg-[#EAF7F2] text-emerald-800 border border-[#BCE5D4] font-bold flex items-center justify-center text-xs shrink-0">
                            {patient.nama_lengkap.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {patient.nama_lengkap}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate tabular-nums">
                            {patient.unit_kerja || 'Kantor SAR'} &middot; NIP {patient.nip} &middot; {patientSessions.length} sesi
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPegawaiForHistory(patient.id);
                            setIsHistoryModalOpen(true);
                          }}
                          className="h-8 px-2.5 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <FileText className="h-3.5 w-3.5 text-slate-500" />
                          <span className="hidden sm:inline">Riwayat & Rujukan</span>
                        </button>
                        <a
                          href="#sesi_saya"
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate('sesi_saya');
                          }}
                          aria-label={`Buka rekam sesi ${patient.nama_lengkap}`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-xl bg-white border border-[#E4ECE8] text-slate-600 hover:text-emerald-700 hover:border-emerald-300 transition-colors cursor-pointer shrink-0"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                Tidak ada personel pasien yang sesuai dengan kata kunci pencarian.
              </div>
            )}
          </section>
        </div>

        {/* Kolom Kanan */}
        <aside className="space-y-6">
          {/* Distribusi Kategori Kasus Nyata */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9]">
              <h2 className="font-bold text-slate-900 text-sm">Distribusi Keluhan Personel</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Rekapitulasi kategori dari pengajuan terkait pasien Anda
              </p>
            </div>
            <div className="p-5 space-y-3.5">
              {realCategoryStats.length > 0 ? (
                realCategoryStats.map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-slate-700 truncate">{item.label}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                        {item.count} ({item.percent}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[#EAF7F2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#23B091]"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Belum ada data kategori keluhan tercatat pada daftar pasien Anda saat ini.
                </p>
              )}
            </div>
          </section>

          {/* Protokol CISD */}
          <section className="bg-[#12382F] text-white rounded-2xl p-5 space-y-3.5 border border-[#1E4D42]">
            <div className="flex items-center gap-2 text-emerald-300">
              <Stethoscope className="h-4 w-4 shrink-0" />
              <span className="text-xs font-semibold">Protokol Klinis Operasional</span>
            </div>
            <h2 className="text-sm font-bold text-white">Critical Incident Stress Debriefing (CISD)</h2>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              Panduan intervensi 24-72 jam pertama pasca penemuan korban atau situasi berisiko tinggi:
            </p>
            <div className="space-y-2 text-xs text-emerald-50 border-t border-[#1E4D42] pt-3">
              <div>
                <strong className="text-white block">1. Stabilisasi Sensorik & Ventilasi</strong>
                <span className="text-emerald-200/75">Validasi reaksi emosional wajar terhadap insiden ekstrem.</span>
              </div>
              <div>
                <strong className="text-white block">2. Triage Gejala PTSD</strong>
                <span className="text-emerald-200/75">Amati kilas balik, mati rasa emosional, dan hiperarousal akut.</span>
              </div>
              <div>
                <strong className="text-white block">3. Rujukan Medis Lanjutan</strong>
                <span className="text-emerald-200/75">Terbitkan Surat Rujukan apabila muncul gejala disosiatif berat.</span>
              </div>
            </div>
            <a
              href="#rujukan"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('rujukan');
              }}
              className="w-full h-9 px-3 rounded-xl bg-[#23B091] hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span>Buat Surat Rujukan Medis</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </section>

          {/* Etika HIMPSI */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-700">
              <Award className="h-4 w-4 shrink-0" />
              <h2 className="text-xs font-bold">Etika Profesi HIMPSI</h2>
            </div>
            <h3 className="text-sm font-bold text-slate-900">Kerahasiaan Rekam Klinis Personel</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Catatan evaluasi klinis dan diagnosis dijaga kerahasiaannya di bawah sumpah profesi psikolog. Hanya rekomendasi kesiapan tugas yang diteruskan ke Admin Kepegawaian.
            </p>
          </section>
        </aside>
      </div>

      {/* Modal Pengisian Catatan Klinis Cepat */}
      {quickNoteSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-note-title"
        >
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden max-h-[90dvh] flex flex-col">
            <div className="px-4 sm:px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 id="quick-note-title" className="font-bold text-slate-900 text-sm">
                  Dokumentasi Catatan Evaluasi Klinis
                </h3>
                <p className="text-xs text-slate-600 truncate mt-0.5 tabular-nums">
                  Pasien: <strong className="text-slate-900">{quickNoteSession.pegawai?.nama_lengkap}</strong> &middot; Sesi {quickNoteSession.tanggal}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPegawaiForHistory(quickNoteSession.pegawai_id);
                    setIsHistoryModalOpen(true);
                  }}
                  className="h-8 px-2.5 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-500" />
                  <span>Riwayat & Rujukan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQuickNoteSession(null)}
                  aria-label="Tutup modal catatan klinis"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-[#E4ECE8]/70 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveQuickNote} className="p-4 sm:p-5 space-y-5 text-xs overflow-y-auto overscroll-contain">
              <div className="px-3.5 py-2.5 rounded-xl bg-[#F4F8F6] border border-[#E4ECE8] text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Periksa riwayat psikolog terdahulu dan surat rujukan pegawai sebelum mencatat.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPegawaiForHistory(quickNoteSession.pegawai_id);
                    setIsHistoryModalOpen(true);
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap cursor-pointer shrink-0"
                >
                  Buka Rekam Jejak
                </button>
              </div>

              {/* Bagian 1 */}
              <div className="space-y-3.5 pb-4 border-b border-[#E4ECE8]">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-xs">
                    1. Laporan Evaluasi Klinis ke Admin Kepegawaian
                  </h4>
                  <span className="text-[11px] font-semibold text-rose-700">Wajib diisi</span>
                </div>

                <div>
                  <label htmlFor="qn-ringkasan" className="block text-xs font-semibold text-slate-800 mb-1">
                    Ringkasan Konseling & Dinamika Keluhan Rescuer <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="qn-ringkasan"
                    rows={3}
                    required
                    value={ringkasan}
                    onChange={(e) => setRingkasan(e.target.value)}
                    placeholder="Ringkas pokok keluhan utama personel dan jalannya sesi konseling..."
                    className="w-full p-2.5 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 font-sans transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="qn-evaluasi" className="block text-xs font-semibold text-slate-800 mb-1">
                    Evaluasi Klinis Psikologis & Indikasi Resiliensi <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="qn-evaluasi"
                    rows={2}
                    required
                    value={evaluasi}
                    onChange={(e) => setEvaluasi(e.target.value)}
                    placeholder="Observasi tingkat stres akut, burnout, kecemasan, atau resiliensi mental..."
                    className="w-full p-2.5 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 font-sans transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="qn-rekomendasi" className="block text-xs font-semibold text-slate-800 mb-1">
                    Rekomendasi Penugasan & Kesiapan Tugas SAR <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="qn-rekomendasi"
                    rows={2}
                    required
                    value={rekomendasiAdmin}
                    onChange={(e) => setRekomendasiAdmin(e.target.value)}
                    placeholder="Rekomendasi kelayakan dinas SAR, batasan siaga darurat, atau rujukan medis..."
                    className="w-full p-2.5 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 font-sans transition-colors"
                  />
                </div>
              </div>

              {/* Bagian 2 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-xs">
                    2. Catatan Pemulihan untuk Pegawai
                  </h4>
                  <span className="text-[11px] font-medium text-slate-500">Opsional</span>
                </div>

                <div>
                  <label htmlFor="qn-catatan-pegawai" className="block text-xs font-semibold text-slate-800 mb-1">
                    Panduan Relaksasi / Pesan Mandiri
                  </label>
                  <textarea
                    id="qn-catatan-pegawai"
                    rows={2}
                    value={catatanPegawai}
                    onChange={(e) => setCatatanPegawai(e.target.value)}
                    placeholder="Contoh: Latihan pernapasan terstruktur, atur ritme istirahat di sela piket..."
                    className="w-full p-2.5 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 font-sans transition-colors"
                  />
                </div>

                <label className="flex items-center gap-2.5 p-3 bg-[#F4F8F6] border border-[#E4ECE8] rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kirimCatatanKePegawai}
                    onChange={(e) => setKirimCatatanKePegawai(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700 rounded cursor-pointer"
                  />
                  <div>
                    <span className="font-semibold text-xs text-slate-900 block">
                      Bagikan catatan ini ke dashboard pegawai
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Personel dapat membaca pesan panduan ini pada menu Riwayat Konseling.
                    </span>
                  </div>
                </label>
              </div>

              {!isQuickNoteReportComplete ? (
                <div className="flex items-center gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <Lock className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>
                    Lengkapi seluruh kolom <strong>Laporan Evaluasi Klinis</strong> (Ringkasan, Evaluasi, Rekomendasi) untuk menyelesaikan sesi.
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    Laporan klinis lengkap dan siap diterbitkan ke Admin Kepegawaian.
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setQuickNoteSession(null)}
                  className="min-h-9 py-2 px-4 rounded-xl border border-[#E4ECE8] text-slate-700 hover:bg-[#EFF8F4] font-semibold cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isQuickNoteReportComplete || isSavingNote}
                  className={`inline-flex items-center justify-center gap-2 min-h-9 py-2 px-4 rounded-xl text-xs font-semibold transition-colors ${
                    isQuickNoteReportComplete
                      ? 'bg-[#1D9B7E] hover:bg-[#157D65] text-white cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {isQuickNoteReportComplete ? <Send className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  <span>
                    {isSavingNote
                      ? 'Menyimpan & Mengirim...'
                      : quickNoteSession.status === 'selesai'
                      ? 'Perbarui Laporan Klinis'
                      : 'Kirim Laporan & Selesaikan Sesi'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PegawaiRiwayatModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        pegawaiId={selectedPegawaiForHistory}
        currentSessionId={quickNoteSession?.id}
      />

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={confirmModal.cancelLabel}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

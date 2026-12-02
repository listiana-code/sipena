// ====================================================================
// PSIKOLOG SESI & INTERVENSI KLINIS
// Daftar tugas sesi dari admin, form catatan sesi selesai, usul rujukan & sesi lanjutan
// ====================================================================

import React, { useState } from 'react';
import {
  FileText,
  CheckCircle,
  Video,
  MapPin,
  ExternalLink,
  PlusCircle,
  Clock,
  Shield,
  Upload,
  History,
  UserCheck,
  Send,
  Lock,
  AlertCircle,
} from 'lucide-react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { ConfirmModal } from '../common/ConfirmModal';
import { Session, SessionNote, Report } from '../../lib/types';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { PegawaiRiwayatModal } from './PegawaiRiwayatModal';

export const PsikologSesi: React.FC = () => {
  const { currentUser, openFileViewer, triggerNotify } = useApp();
  const [sessions, setSessions] = useState<Session[]>(() =>
    db.getSessions().filter((s) => s.psikolog_id === currentUser.id)
  );

  // State Modal Konfirmasi Alert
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

  // Modal Rekam Jejak & Riwayat Pasien (Psikolog sebelumnya & Surat Rujukan)
  const [selectedPegawaiIdForHistory, setSelectedPegawaiIdForHistory] = useState<string | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Modal Catatan Sesi & Laporan Klinis
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  
  // Form Laporan Klinis ke Admin (Wajib)
  const [ringkasan, setRingkasan] = useState('');
  const [evaluasi, setEvaluasi] = useState('');
  const [rekomendasi, setRekomendasi] = useState('');
  const [tindakanLanjutan, setTindakanLanjutan] = useState('');

  // Form Catatan Opsional untuk Pegawai
  const [catatanPegawai, setCatatanPegawai] = useState('');
  const [kirimCatatanKePegawai, setKirimCatatanKePegawai] = useState(false);

  // Validasi: Laporan klinis wajib terisi lengkap
  const isReportComplete = Boolean(
    ringkasan.trim().length > 0 &&
    evaluasi.trim().length > 0 &&
    rekomendasi.trim().length > 0
  );

  // Modal Usul Sesi Lanjutan
  const [isFollowupModalOpen, setIsFollowupModalOpen] = useState(false);
  const [followupAlasan, setFollowupAlasan] = useState('');
  const [followupCount, setFollowupCount] = useState(1);
  const [followupPriority, setFollowupPriority] = useState<'biasa' | 'segera'>('biasa');

  // Modal Usul Rujukan
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [referralJenis, setReferralJenis] = useState('Rujukan Medis / Psikiatri Eksternal');
  const [referralTujuan, setReferralTujuan] = useState('RSAL Dr. Mintohardjo Jakarta');
  const [referralDiagnosa, setReferralDiagnosa] = useState('');

  const refreshData = () => {
    setSessions(db.getSessions().filter((s) => s.psikolog_id === currentUser.id));
  };

  const handleOpenNote = (s: Session) => {
    setActiveSession(s);
    const existing = db.getNotes().find((n) => n.session_id === s.id);
    if (existing) {
      setRingkasan(existing.ringkasan_konseling || '');
      setEvaluasi(existing.evaluasi_psikologis || '');
      setRekomendasi(existing.rekomendasi || '');
      setTindakanLanjutan(existing.tindakan_lanjutan || '');
      setCatatanPegawai(existing.catatan_pegawai || '');
      setKirimCatatanKePegawai(existing.visible_to_pegawai || false);
    } else {
      setRingkasan('');
      setEvaluasi('');
      setRekomendasi('');
      setTindakanLanjutan('');
      setCatatanPegawai('');
      setKirimCatatanKePegawai(false);
    }
    setIsNoteModalOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;

    if (!isReportComplete) {
      setConfirmModal({
        isOpen: true,
        title: 'Laporan Belum Lengkap',
        message: 'Peringatan: Seluruh 3 bagian Laporan Evaluasi Klinis ke Admin (Ringkasan, Evaluasi, dan Rekomendasi) wajib diisi sebelum sesi dapat diselesaikan.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const isNewCompletion = activeSession.status !== 'selesai';
    const confirmMessage = isNewCompletion
      ? `Apakah Anda yakin ingin menyelesaikan sesi ${activeSession.kode_sesi} untuk ${activeSession.pegawai?.nama_lengkap || 'Personel'}? Laporan evaluasi klinis resmi akan langsung diterbitkan dan dikirimkan ke Admin Kepegawaian BASARNAS.`
      : `Apakah Anda yakin ingin memperbarui data laporan evaluasi klinis sesi ${activeSession.kode_sesi}?`;

    setConfirmModal({
      isOpen: true,
      title: isNewCompletion ? 'Konfirmasi Selesaikan Sesi & Kirim Laporan' : 'Konfirmasi Simpan Laporan',
      message: confirmMessage,
      confirmLabel: isNewCompletion ? 'Ya, Selesaikan & Kirim' : 'Ya, Simpan Perubahan',
      cancelLabel: 'Periksa Kembali',
      variant: 'primary',
      onConfirm: () => {
        const reportId = `rep-${Date.now()}`;

        // 1. Simpan Catatan Evaluasi Klinis Sesi
        const notePayload: SessionNote = {
          id: `note_${Date.now()}`,
          session_id: activeSession.id,
          psikolog_id: currentUser.id,
          kantor_id: activeSession.kantor_id || currentUser.kantor_id,
          biro_id: activeSession.biro_id || currentUser.biro_id,
          ringkasan_konseling: ringkasan,
          evaluasi_psikologis: evaluasi,
          rekomendasi,
          tindakan_lanjutan: tindakanLanjutan,
          catatan_pegawai: catatanPegawai.trim() ? catatanPegawai : undefined,
          visible_to_pegawai: Boolean(catatanPegawai.trim() && kirimCatatanKePegawai),
          laporan_id: reportId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        db.saveNote(notePayload);

        // 2. Perbarui Sesi Menjadi Selesai
        const updatedSession: Session = {
          ...activeSession,
          status: 'selesai',
          has_notes: true,
          updated_at: new Date().toISOString(),
        };
        db.saveSession(updatedSession);

        // 3. Terbitkan Laporan Resmi ke Admin Kepegawaian
        const reportPayload: Report = {
          id: reportId,
          nomor_laporan: `LAP-KONS/${new Date().getFullYear()}/${activeSession.kode_sesi}`,
          judul: `Laporan Hasil Konseling Klinis - ${activeSession.pegawai?.nama_lengkap || 'Personel SAR'}`,
          jenis_laporan: 'Laporan Evaluasi Konseling',
          deskripsi: `Laporan resmi hasil pelaksanaan sesi konseling ${activeSession.kode_sesi} yang diselesaikan oleh psikolog ${currentUser.nama_lengkap}.`,
          pegawai_id: activeSession.pegawai_id,
          psikolog_id: currentUser.id,
          session_id: activeSession.id,
          kantor_id: activeSession.kantor_id || currentUser.kantor_id,
          biro_id: activeSession.biro_id || currentUser.biro_id,
          hasil_observasi: evaluasi,
          kesimpulan_rekomendasi: rekomendasi,
          periode_mulai: activeSession.tanggal,
          periode_selesai: activeSession.tanggal,
          status: 'diunggah',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        db.saveReport(reportPayload);

        // 4. Catat Log Aktivitas & CRUD
        db.logActivity({
          actor: currentUser,
          section: 'SESI_KONSELING',
          action: 'SELESAIKAN_SESI',
          keterangan: `Menyelesaikan sesi konseling ${activeSession.kode_sesi} untuk "${activeSession.pegawai?.nama_lengkap || 'Personel'}" dan menerbitkan laporan evaluasi klinis (${reportPayload.nomor_laporan}) ke Admin`,
          new_value: { session_code: activeSession.kode_sesi, client: activeSession.pegawai?.nama_lengkap, report_no: reportPayload.nomor_laporan },
        });

        // 5. Kirim Notifikasi ke Super Admin dan Admin Kantor / Biro terkait yang aktif
        const activeAdmins = db.getProfiles().filter(
          (p) =>
            p.status_akun === 'aktif' &&
            (p.role === 'super_admin' ||
              (activeSession.kantor_id && p.role === 'admin_kantor' && p.kantor_id === activeSession.kantor_id) ||
              (activeSession.biro_id && p.role === 'admin_biro' && p.biro_id === activeSession.biro_id))
        );

        const targetAdminIds = activeAdmins.length > 0 ? activeAdmins.map((a) => a.id) : ['user-admin-01'];
        targetAdminIds.forEach((adminId, idx) => {
          db.saveNotification({
            id: `notif-${Date.now()}-admin-${idx}`,
            user_id: adminId,
            judul: `Laporan Konseling Selesai: ${activeSession.kode_sesi}`,
            pesan: `Psikolog ${currentUser.nama_lengkap} telah menyelesaikan sesi konseling untuk ${activeSession.pegawai?.nama_lengkap || 'Personel SAR'} dan menyerahkan laporan klinis resmi.`,
            tipe: 'sukses',
            tautan: '/admin/laporan',
            is_read: false,
            created_at: new Date().toISOString(),
          });
        });

        // 7. Jika psikolog memberikan catatan mandiri ke pegawai, kirim notifikasi ke pegawai
        if (catatanPegawai.trim() && kirimCatatanKePegawai) {
          db.saveNotification({
            id: `notif-${Date.now()}-pegawai`,
            user_id: activeSession.pegawai_id,
            judul: `Pesan & Saran Pemulihan dari Psikolog`,
            pesan: `Psikolog ${currentUser.nama_lengkap} telah menyelesaikan sesi konseling dan membagikan catatan pemulihan untuk Anda. Silakan cek di menu Riwayat.`,
            tipe: 'info',
            tautan: '/pegawai/riwayat',
            is_read: false,
            created_at: new Date().toISOString(),
          });
        }

        setIsNoteModalOpen(false);
        refreshData();
      },
    });
  };

  const handleSaveFollowup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;

    setConfirmModal({
      isOpen: true,
      title: 'Usulan Sesi Konseling Lanjutan',
      message: `Apakah Anda yakin ingin mengajukan rekomendasi ${followupCount} sesi lanjutan untuk "${activeSession.pegawai?.nama_lengkap || 'klien'}" ke Administrator?`,
      confirmLabel: 'Ya, Kirim Usulan',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const item = {
          id: `flw_${Date.now()}`,
          session_id: activeSession.id,
          pegawai_id: activeSession.pegawai_id,
          psikolog_id: currentUser.id,
          diusulkan_oleh: currentUser.id,
          alasan_lanjutan: followupAlasan,
          jumlah_sesi_disarankan: followupCount,
          prioritas: followupPriority,
          status: 'menunggu' as const,
          created_at: new Date().toISOString(),
        };

        db.saveFollowup(item);
        db.logActivity({
          actor: currentUser,
          section: 'SESI_LANJUTAN',
          action: 'USULKAN_SESI_LANJUTAN',
          keterangan: `Mengajukan usulan ${followupCount} sesi lanjutan untuk "${activeSession.pegawai?.nama_lengkap || 'Personel'}". Rekomendasi: "${followupAlasan}"`,
          new_value: { id: item.id, pegawai: activeSession.pegawai?.nama_lengkap, jumlah_sesi: followupCount },
        });

        setIsFollowupModalOpen(false);
        refreshData();
      },
    });
  };

  const handleSaveReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;

    setConfirmModal({
      isOpen: true,
      title: 'Usulan Surat Rujukan Medis',
      message: `Apakah Anda yakin ingin mengajukan usulan rujukan medis ke ${referralTujuan} untuk "${activeSession.pegawai?.nama_lengkap || 'klien'}"?`,
      confirmLabel: 'Ya, Kirim Rekomendasi',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const item = {
          id: `ref_${Date.now()}`,
          nomor_surat: `B/${Math.floor(100 + Math.random() * 900)}/SAR-KONS/X/${new Date().getFullYear()}`,
          pegawai_id: activeSession.pegawai_id,
          psikolog_id: currentUser.id,
          diusulkan_oleh: currentUser.id,
          jenis_rujukan: referralJenis,
          tujuan_rujukan: referralTujuan,
          diagnosa_awal: referralDiagnosa,
          status: 'menunggu_persetujuan' as const,
          created_at: new Date().toISOString(),
        };

        db.saveReferral(item);
        db.logActivity({
          actor: currentUser,
          section: 'RUJUKAN_MEDIS',
          action: 'USULKAN_RUJUKAN',
          keterangan: `Mengajukan usulan rujukan medis (${referralJenis}) untuk "${activeSession.pegawai?.nama_lengkap || 'Personel'}" ke ${referralTujuan}`,
          new_value: { id: item.id, nomor_surat: item.nomor_surat, tujuan: referralTujuan },
        });

        setIsReferralModalOpen(false);
        refreshData();
      },
    });
  };

  const columns: ColumnDef<Session>[] = [
    {
      key: 'kode_sesi',
      header: 'KODE SESI',
      sortable: true,
      className: 'font-mono text-xs font-semibold text-slate-700',
    },
    {
      key: 'nip',
      header: 'NIP',
      sortable: true,
      render: (s) => <span className="font-mono text-xs text-slate-600">{s.pegawai?.nip || '-'}</span>,
    },
    {
      key: 'pegawai',
      header: 'PEGAWAI',
      sortable: true,
      render: (s) => <span className="font-semibold text-slate-900 text-xs sm:text-sm">{s.pegawai?.nama_lengkap || '-'}</span>,
    },
    {
      key: 'unit_kerja',
      header: 'UNIT KERJA',
      sortable: true,
      render: (s) => <span className="text-xs text-slate-600">{s.pegawai?.unit_kerja || '-'}</span>,
    },
    {
      key: 'tanggal',
      header: 'TANGGAL',
      sortable: true,
      render: (s) => (
        <span className="text-xs text-slate-800 whitespace-nowrap">
          {new Date(s.tanggal).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
        </span>
      ),
    },
    {
      key: 'waktu',
      header: 'WAKTU',
      render: (s) => (
        <span className="text-xs text-slate-700 font-mono whitespace-nowrap">
          {s.jam_mulai} - {s.jam_selesai} WIB
        </span>
      ),
    },
    {
      key: 'metode',
      header: 'METODE',
      sortable: true,
      render: (s) => (
        <span className="text-xs capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
          {s.metode}
        </span>
      ),
    },
    {
      key: 'lokasi',
      header: 'LOKASI / TAUTAN',
      render: (s) => (
        <div className="text-xs">
          {s.metode === 'online' ? (
            <a
              href={s.link_meeting}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-teal-700 hover:underline font-medium"
            >
              <Video className="h-3.5 w-3.5" />
              <span>Link Google Meet</span>
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-teal-600" />
              <span>{s.ruangan || s.lokasi_offline || 'Ruang Konseling Pusat'}</span>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      render: (s) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize border ${
            s.status === 'selesai'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${s.status === 'selesai' ? 'bg-emerald-600' : 'bg-amber-600'}`} />
          {s.status.replace('_', ' ')}
        </span>
      ),
    },
    {
      key: 'aksi',
      header: 'Intervensi Klinis',
      className: 'text-right',
      render: (s) => (
        <div className="flex items-center justify-end gap-1.5 flex-wrap">
          {/* Tombol Cek Rekam Jejak Pegawai, Psikolog Sebelumnya & Surat Rujukan */}
          <button
            type="button"
            onClick={() => {
              setSelectedPegawaiIdForHistory(s.pegawai_id);
              setIsHistoryModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F7FBF9] hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] text-xs font-semibold transition-colors cursor-pointer"
            title="Lihat riwayat konseling, psikolog sebelumnya, dan surat rujukan pegawai ini"
          >
            <History className="h-3.5 w-3.5 text-emerald-700" />
            <span>Riwayat & Rujukan</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenNote(s)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{s.status === 'selesai' ? 'Lihat Laporan & Catatan' : 'Isi Laporan & Selesaikan Sesi'}</span>
          </button>

          {s.status === 'selesai' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveSession(s);
                  setIsFollowupModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF7F2] hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer"
                title="Usulkan Sesi Lanjutan"
              >
                + Lanjutan
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSession(s);
                  setIsReferralModalOpen(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-semibold transition-colors cursor-pointer"
                title="Usulkan Rujukan Medis"
              >
                + Rujukan
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          Penugasan Konseling Psikologis Saya
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Daftar sesi konsultasi rescuer yang ditugaskan oleh koordinator admin kepegawaian.
        </p>
      </div>

      <DataTable
        data={sessions}
        columns={columns}
        searchPlaceholder="Cari nama rescuer atau kode sesi..."
        searchKeys={['kode_sesi']}
      />

      {/* MODAL CATATAN KLINIS SESI */}
      {isNoteModalOpen && activeSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] p-5 space-y-4 text-xs sm:text-sm max-h-[90vh] overflow-y-auto">
            <div className="border-b border-[#E4ECE8] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Catatan Hasil Konseling & Evaluasi Psikologis
                </h3>
                <p className="text-xs text-slate-500">
                  Klien: <b>{activeSession.pegawai?.nama_lengkap}</b> ({activeSession.kode_sesi})
                </p>
              </div>

              {/* Tombol Langsung Cek Riwayat Sebelumnya di dalam Modal Catatan */}
              <button
                type="button"
                onClick={() => {
                  setSelectedPegawaiIdForHistory(activeSession.pegawai_id);
                  setIsHistoryModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7FBF9] hover:bg-[#EFF8F4] text-emerald-800 border border-[#E4ECE8] text-xs font-bold transition-all shadow-2xs cursor-pointer self-start sm:self-auto"
                title="Lihat riwayat psikolog sebelumnya & surat rujukan"
              >
                <History className="h-3.5 w-3.5 text-emerald-700" />
                <span>Lihat Riwayat & Rujukan Klien</span>
              </button>
            </div>

            {/* Info Box Banner Rekam Jejak */}
            <div className="bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl p-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-800">
                <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>
                  Pastikan memeriksa penanganan <b>psikolog sebelumnya</b> dan status <b>surat rujukan medis</b> pegawai sebelum memberikan evaluasi final.
                </span>
              </div>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-4">
              {/* BAGIAN 1: LAPORAN EVALUASI KLINIS KE ADMIN (WAJIB) */}
              <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#E4ECE8] pb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    <span className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                      1. Laporan Evaluasi Klinis ke Admin Kepegawaian
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                    WAJIB DIISI
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Ringkasan Konseling & Dinamika Keluhan Rescuer <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={ringkasan}
                    onChange={(e) => setRingkasan(e.target.value)}
                    placeholder="Uraikan keluhan utama yang disampaikan personel dan jalannya konsultasi..."
                    required
                    className="w-full px-3 py-2 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Evaluasi Klinis Psikologis & Indikator Stres / Trauma <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={evaluasi}
                    onChange={(e) => setEvaluasi(e.target.value)}
                    placeholder="Observasi gejala stres akut (ASD/PTSD), burnout, kecemasan, atau resiliensi..."
                    required
                    className="w-full px-3 py-2 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Rekomendasi Penugasan & Kesiapan Tugas SAR untuk Admin <span className="text-rose-600 font-bold">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={rekomendasi}
                    onChange={(e) => setRekomendasi(e.target.value)}
                    placeholder="Rekomendasi dinas lapangan, pembatasan siaga, atau tindakan medis lanjutan..."
                    required
                    className="w-full px-3 py-2 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 transition-colors"
                  />
                </div>
              </div>

              {/* BAGIAN 2: CATATAN & PESAN UNTUK PEGAWAI (OPSIONAL) */}
              <div className="p-4 rounded-xl bg-[#EAF7F2]/60 border border-emerald-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-emerald-200/60 pb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-700" />
                    <span className="font-bold text-emerald-950 text-xs uppercase tracking-wide">
                      2. Catatan & Pesan Pemulihan untuk Pegawai
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    OPSIONAL
                  </span>
                </div>
                <p className="text-[11px] text-teal-900 leading-relaxed">
                  Anda dapat memberikan panduan latihan relaksasi mandiri, tips tidur, atau pesan afirmasi yang akan dibaca langsung oleh pegawai di portal pribadinya. Jika dikosongkan, laporan klinis bersifat konfidensial ke Admin saja.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Pesan / Catatan Mandiri untuk Personel (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={catatanPegawai}
                    onChange={(e) => setCatatanPegawai(e.target.value)}
                    placeholder="(Opsional) Contoh: Lakukan latihan pernapasan diafragma 4-7-8 setiap sebelum tidur, luangkan waktu istirahat sejenak pascaoperasi..."
                    className="w-full px-3 py-2 bg-white border border-teal-200 rounded-xl outline-none focus:border-teal-600 transition-colors"
                  />
                </div>

                <label className="flex items-center gap-2.5 p-2.5 bg-white/80 border border-teal-200 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kirimCatatanKePegawai}
                    onChange={(e) => setKirimCatatanKePegawai(e.target.checked)}
                    className="h-4 w-4 accent-teal-700 rounded cursor-pointer"
                  />
                  <div>
                    <span className="font-bold text-xs text-teal-950 block">
                      Bagikan Catatan Ini ke Dashboard Pegawai
                    </span>
                    <span className="text-[11px] text-teal-700">
                      Personel dapat membaca pesan panduan ini pada menu Riwayat Konseling.
                    </span>
                  </div>
                </label>
              </div>

              {/* Status Validasi Tombol Selesaikan Sesi */}
              {!isReportComplete ? (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs">
                  <Lock className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>
                    <b>Tombol Selesaikan Sesi Terkunci:</b> Mohon isi seluruh bagian <b>Laporan Evaluasi Klinis ke Admin</b> (Ringkasan, Evaluasi, dan Rekomendasi) sebelum dapat menyelesaikan sesi.
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs">
                  <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    <b>Laporan Klinis Lengkap:</b> Anda siap menyelesaikan sesi. Laporan resmi akan langsung diterbitkan dan dikirimkan ke Admin Kepegawaian.
                  </span>
                </div>
              )}

              {/* Tombol Aksi */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] font-semibold text-xs cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={!isReportComplete}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 ${
                    isReportComplete
                      ? 'bg-[#1D9B7E] hover:bg-[#157D65] text-white cursor-pointer'
                      : 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none'
                  }`}
                  title={
                    isReportComplete
                      ? 'Kirim laporan resmi ke Admin dan selesaikan sesi'
                      : 'Lengkapi 3 kolom Laporan Klinis wajib untuk mengaktifkan tombol ini'
                  }
                >
                  {isReportComplete ? <Send className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  <span>
                    {activeSession.status === 'selesai'
                      ? 'Perbarui Laporan Klinis'
                      : 'Kirim Laporan ke Admin & Selesaikan Sesi'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL USULAN SESI LANJUTAN */}
      {isFollowupModalOpen && activeSession && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-xl border border-[#E4ECE8] p-4 sm:p-5 space-y-4 text-xs sm:text-sm my-auto">
            <h4 className="font-bold text-slate-900">
              Usulkan Sesi Konseling Lanjutan
            </h4>
            <p className="text-xs text-slate-500">
              Klien: {activeSession.pegawai?.nama_lengkap}
            </p>

            <form onSubmit={handleSaveFollowup} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alasan Perlunya Sesi Lanjutan
                </label>
                <textarea
                  rows={3}
                  value={followupAlasan}
                  onChange={(e) => setFollowupAlasan(e.target.value)}
                  placeholder="Klien masih memerlukan stabilisasi emosi pascaoperasi..."
                  required
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jumlah Sesi Saran
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={followupCount}
                    onChange={(e) => setFollowupCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white font-mono tabular-nums transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Prioritas
                  </label>
                  <select
                    value={followupPriority}
                    onChange={(e) => setFollowupPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  >
                    <option value="biasa">Biasa</option>
                    <option value="segera">Segera / Urgent</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsFollowupModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] text-xs font-medium cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Kirim Usulan ke Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL USULAN RUJUKAN */}
      {isReferralModalOpen && activeSession && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-xl border border-[#E4ECE8] p-4 sm:p-5 space-y-4 text-xs sm:text-sm my-auto">
            <h4 className="font-bold text-slate-900">
              Usulkan Surat Rujukan Medis / Psikiatri
            </h4>
            <p className="text-xs text-slate-500">
              Klien: {activeSession.pegawai?.nama_lengkap}
            </p>

            <form onSubmit={handleSaveReferral} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fasilitas Kesehatan Tujuan Rujukan
                </label>
                <input
                  type="text"
                  value={referralTujuan}
                  onChange={(e) => setReferralTujuan(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Diagnosa Awal / Indikasi Klinis
                </label>
                <textarea
                  rows={3}
                  value={referralDiagnosa}
                  onChange={(e) => setReferralDiagnosa(e.target.value)}
                  placeholder="Indikasi PTSD berat pascaevakuasi atau gangguan tidur somatik..."
                  required
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsReferralModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 hover:bg-[#EFF8F4] text-xs font-medium cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Kirim Usulan Rujukan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REKAM JEJAK KONSELING, PSIKOLOG SEBELUMNYA & SURAT RUJUKAN */}
      <PegawaiRiwayatModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        pegawaiId={selectedPegawaiIdForHistory}
        currentSessionId={activeSession?.id}
      />

      {/* Modal Konfirmasi Terpadu Anti-Kesalahan */}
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

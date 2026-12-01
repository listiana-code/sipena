// ====================================================================
// ADMIN PENGAJUAN KONSELING
// Daftar permohonan konseling rescuer, konfirmasi jadwal & penugasan psikolog
// ====================================================================

import React, { useState } from 'react';
import { Trash2, FileText } from 'lucide-react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { CounselingRequest, Session } from '../../lib/types';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { ConfirmModal } from '../common/ConfirmModal';
import { syncSessionToSupabase, deleteSessionFromSupabase } from '../../lib/supabase';

export const AdminPengajuan: React.FC = () => {
  const { triggerNotify, currentUser, currentRole, currentKantor, currentBiro, selectedKantorFilter } = useApp();
  
  const [dataVersion, setDataVersion] = useState(0);
  const requests = React.useMemo(
    () => db.getScopedRequests(currentUser, selectedKantorFilter),
    [currentUser?.id, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, dataVersion]
  );

  // Modal Konfirmasi Jadwal
  const [selectedReq, setSelectedReq] = useState<CounselingRequest | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  // Form Konfirmasi State
  const psychologists = db.getProfiles().filter((p) => p.role === 'psikolog' && p.status_akun === 'aktif');

  const [assignedPsychologistId, setAssignedPsychologistId] = useState(psychologists[0]?.id || '');
  const [sessionDate, setSessionDate] = useState('');
  const [sessionTimeStart, setSessionTimeStart] = useState('09:00');
  const [sessionDuration, setSessionDuration] = useState(60);
  const [sessionMethod, setSessionMethod] = useState<'online' | 'offline'>('online');
  const [platformOnline, setPlatformOnline] = useState('Google Meet');
  const [meetLink, setMeetLink] = useState('https://meet.google.com/sar-konseling-resmi');
  const [offlineGedung, setOfflineGedung] = useState('');
  const [offlineLantai, setOfflineLantai] = useState('');
  const [offlineRuangan, setOfflineRuangan] = useState('');

  // Modal Tolak State
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const refreshData = () => {
    setDataVersion((v) => v + 1);
  };

  React.useEffect(() => {
    const handleUpdate = () => refreshData();
    window.addEventListener('basarnas_request_updated', handleUpdate);
    window.addEventListener('basarnas_session_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('basarnas_request_updated', handleUpdate);
      window.removeEventListener('basarnas_session_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Dialog Konfirmasi Terpadu
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'danger' | 'warning' | 'primary' | 'info';
    confirmText?: string;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'danger',
    confirmText: 'Ya, Lanjutkan',
    onConfirm: () => {},
  });

  const handleDeleteRequestPrompt = (req: CounselingRequest) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Data Pengajuan Konseling',
      message: `Apakah Anda yakin ingin menghapus data permohonan konseling ${req.kode_pengajuan} milik ${req.pegawai?.nama_lengkap || 'Pegawai'}? Data yang dihapus tidak dapat dipulihkan.`,
      variant: 'danger',
      onConfirm: () => {
        db.deleteRequest(req.id);
        db.logActivity({
          actor: currentUser,
          section: 'PENGAJUAN_KONSELING',
          action: 'HAPUS_PENGAJUAN',
          keterangan: `Menghapus data permohonan konseling ${req.kode_pengajuan} milik ${req.pegawai?.nama_lengkap || 'Pegawai'}`,
          new_value: { id: req.id, kode: req.kode_pengajuan, pegawai: req.pegawai?.nama_lengkap },
        });
        refreshData();
      },
    });
  };

  const handleOpenConfirm = (req: CounselingRequest) => {
    const freshPsis = db.getProfiles().filter((p) => p.role === 'psikolog' && p.status_akun === 'aktif');
    setAssignedPsychologistId((prev) => prev || freshPsis[0]?.id || '');
    setOfflineGedung(currentKantor?.nama || currentUser.nama_kantor || req.pegawai?.nama_kantor || 'Kantor SAR');
    setOfflineLantai('');
    setOfflineRuangan('');
    setSelectedReq(req);
    setSessionDate(req.tanggal_diinginkan);
    setSessionTimeStart(req.jam_diinginkan || '09:00');
    setSessionMethod(req.metode);
    setIsConfirmModalOpen(true);
  };

  const handleOpenReject = (req: CounselingRequest) => {
    setSelectedReq(req);
    setRejectionReason('');
    setIsRejectModalOpen(true);
  };

  // Submit Konfirmasi Jadwal
  const handleConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    if (!assignedPsychologistId) {
      setConfirmModal({
        isOpen: true,
        title: 'Psikolog Belum Tersedia',
        message: 'Belum ada akun Psikolog Klinis aktif yang terdaftar. Daftarkan akun Psikolog terlebih dahulu melalui menu Akun Pegawai & Psikolog.',
        variant: 'warning',
        confirmText: 'Mengerti',
        onConfirm: () => {},
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Penetapan Jadwal Konseling',
      message: `Apakah Anda yakin ingin menyetujui permohonan ${selectedReq.kode_pengajuan} dan menetapkan sesi pada ${sessionDate} pukul ${sessionTimeStart} WIB? Notifikasi resmi akan langsung dikirimkan ke pemohon dan psikolog.`,
      variant: 'primary',
      confirmText: 'Konfirmasi & Terbitkan Jadwal',
      onConfirm: () => {
        // Hitung jam selesai
        const [h, m] = sessionTimeStart.split(':').map(Number);
        const totalMin = h * 60 + m + sessionDuration;
        const endH = Math.floor(totalMin / 60) % 24;
        const endM = totalMin % 60;
        const timeEnd = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

        const cleanGedung = offlineGedung.trim() || currentKantor?.nama || 'Kantor SAR';
        const cleanLantai = offlineLantai.trim() || '-';
        const cleanRuangan = offlineRuangan.trim() || 'Ruang Konseling SAR';

        // 1. Buat atau Perbarui Sesi (Reuse sesi antrean yang sudah diajukan pegawai)
        const existingSession = db.getSessions().find((s) => s.request_id === selectedReq.id);
        const newSession: Session = {
          id: existingSession ? existingSession.id : `ses_${Date.now()}`,
          kode_sesi: existingSession ? existingSession.kode_sesi : `SES-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          request_id: selectedReq.id,
          pegawai_id: selectedReq.pegawai_id,
          psikolog_id: assignedPsychologistId,
          kantor_id: selectedReq.pegawai?.kantor_id || existingSession?.kantor_id || currentUser.kantor_id || null,
          biro_id: selectedReq.pegawai?.biro_id || existingSession?.biro_id || currentUser.biro_id || null,
          tanggal: sessionDate,
          jam_mulai: sessionTimeStart,
          jam_selesai: timeEnd,
          durasi_menit: sessionDuration,
          metode: sessionMethod,
          platform_online: sessionMethod === 'online' ? platformOnline : undefined,
          link_meeting: sessionMethod === 'online' ? meetLink : undefined,
          lokasi_offline: sessionMethod === 'offline' ? cleanGedung : undefined,
          gedung: sessionMethod === 'offline' ? cleanGedung : undefined,
          lantai: sessionMethod === 'offline' ? cleanLantai : undefined,
          ruangan: sessionMethod === 'offline' ? cleanRuangan : undefined,
          status: 'dikonfirmasi',
          catatan_admin: `Dikonfirmasi dari Pengajuan ${selectedReq.kode_pengajuan}`,
          created_at: existingSession?.created_at || new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveSession(newSession);

        // 2. Perbarui Status Pengajuan
        selectedReq.status = 'dikonfirmasi';
        selectedReq.disetujui_pada = new Date().toISOString();
        db.saveRequest(selectedReq);

        const emp = db.getProfileById(selectedReq.pegawai_id);
        const psi = db.getProfileById(assignedPsychologistId);

        // Sinkronisasi status terkonfirmasi ke tabel 'sessions' dan 'calendar_events' di Supabase
        syncSessionToSupabase(newSession, emp).catch((err) => {
          console.warn('[Supabase Sync Notice]', err);
        });

        // Catat di riwayat rekam jejak pegawai
        db.saveEmployeeHistory({
          id: `hist_${Date.now()}`,
          pegawai_id: selectedReq.pegawai_id,
          kantor_id: selectedReq.pegawai?.kantor_id || currentUser.kantor_id || null,
          biro_id: selectedReq.pegawai?.biro_id || currentUser.biro_id || null,
          jenis_riwayat: 'Konseling Dikonfirmasi',
          judul: `Jadwal Konseling Dikonfirmasi (${newSession.kode_sesi})`,
          keterangan: `Sesi bersama Psikolog ${psi?.nama_lengkap || 'Klinis'} pada ${sessionDate} pukul ${sessionTimeStart} - ${timeEnd} WIB (${
            sessionMethod === 'online'
              ? 'Daring Google Meet'
              : `Tatap Muka: ${cleanRuangan}${cleanLantai !== '-' ? `, ${cleanLantai}` : ''}, ${cleanGedung}`
          }).`,
          tanggal_kejadian: sessionDate,
          tercatat_oleh: currentUser.nama_lengkap,
          created_at: new Date().toISOString(),
        });

        // Catat di audit log aktivitas
        db.logActivity({
          actor: currentUser,
          section: 'PENGAJUAN_KONSELING',
          action: 'SETUJUI_PENGAJUAN',
          keterangan: `Menyetujui pengajuan ${selectedReq.kode_pengajuan} (${selectedReq.pegawai?.nama_lengkap || 'Pegawai'}) dan menerbitkan sesi konseling ${newSession.kode_sesi} pada ${sessionDate} pukul ${sessionTimeStart} WIB`,
          new_value: { pengajuan: selectedReq.kode_pengajuan, sesi: newSession.kode_sesi, tanggal: sessionDate, jam: sessionTimeStart },
        });

        // 3. Notifikasi WhatsApp & Lonceng
        triggerNotify(
          'sesi_dikonfirmasi_pegawai',
          {
            nama_pegawai: emp?.nama_lengkap,
            nama_psikolog: psi?.nama_lengkap,
            tanggal: sessionDate,
            jam_mulai: sessionTimeStart,
            jam_selesai: timeEnd,
            metode: sessionMethod,
            link_meeting: meetLink,
            ruangan: sessionMethod === 'offline' ? cleanRuangan : undefined,
            lantai: sessionMethod === 'offline' && cleanLantai !== '-' ? cleanLantai : undefined,
            gedung: sessionMethod === 'offline' ? cleanGedung : undefined,
            lokasi: sessionMethod === 'offline' ? `${cleanRuangan}${cleanLantai !== '-' ? `, ${cleanLantai}` : ''}, ${cleanGedung}` : undefined,
            kode_sesi: newSession.kode_sesi,
            unit_kerja: emp?.unit_kerja || 'Kantor SAR',
            kategori_keluhan: selectedReq.kategori_keluhan?.label || 'Konseling Kesiapsiagaan SAR',
          },
          [
            { userId: selectedReq.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
            { userId: assignedPsychologistId, role: 'psikolog', phone: psi?.no_wa },
          ]
        );

        setIsConfirmModalOpen(false);
        refreshData();
      },
    });
  };

  // Submit Penolakan
  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Penolakan Permohonan Konseling',
      message: `Apakah Anda yakin ingin menolak permohonan konseling ${selectedReq.kode_pengajuan}? Alasan penolakan akan dikirimkan langsung ke pegawai pemohon.`,
      variant: 'warning',
      confirmText: 'Ya, Tolak Permohonan',
      onConfirm: () => {
        selectedReq.status = 'ditolak';
        selectedReq.alasan_penolakan = rejectionReason || 'Jadwal psikolog atau ruang konseling penuh pada tanggal tersebut.';
        db.saveRequest(selectedReq);

        // Hapus sesi antrean terkait dari jadwal & kalender jika ada
        const linkedSession = db.getSessions().find((s) => s.request_id === selectedReq.id);
        if (linkedSession) {
          db.deleteSession(linkedSession.id);
          deleteSessionFromSupabase(linkedSession.id, selectedReq.id).catch((err) => {
            console.warn('[Supabase Delete Notice]', err);
          });
        }

        const emp = db.getProfileById(selectedReq.pegawai_id);

        db.logActivity({
          actor: currentUser,
          section: 'PENGAJUAN_KONSELING',
          action: 'TOLAK_PENGAJUAN',
          keterangan: `Menolak permohonan konseling ${selectedReq.kode_pengajuan} milik ${emp?.nama_lengkap || 'Pegawai'}. Alasan: "${selectedReq.alasan_penolakan}"`,
          new_value: { kode: selectedReq.kode_pengajuan, alasan: selectedReq.alasan_penolakan },
        });

        triggerNotify(
          'pengajuan_ditolak',
          {
            nama_pegawai: emp?.nama_lengkap,
            alasan_penolakan: selectedReq.alasan_penolakan,
            kode_pengajuan: selectedReq.kode_pengajuan,
          },
          [{ userId: selectedReq.pegawai_id, role: 'pegawai', phone: emp?.no_wa }]
        );

        setIsRejectModalOpen(false);
        refreshData();
      },
    });
  };

  const columns: ColumnDef<CounselingRequest>[] = [
    {
      key: 'kode_pengajuan',
      header: 'KODE',
      sortable: true,
      className: 'font-mono text-xs font-semibold text-slate-700',
    },
    {
      key: 'pegawai',
      header: 'PEMOHON & UNIT KERJA',
      sortable: true,
      render: (req) => (
        <div className="min-w-0 py-0.5">
          <div className="font-bold text-slate-900 text-xs sm:text-sm truncate max-w-[200px]">
            {req.pegawai?.nama_lengkap || '-'}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono mt-0.5">
            <span>{req.pegawai?.nip || '-'}</span>
            <span className="text-slate-300">·</span>
            <span className="font-sans text-slate-600 truncate max-w-[150px]">{req.pegawai?.unit_kerja || '-'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'kategori_keluhan',
      header: 'LAYANAN & URGENSI',
      sortable: true,
      render: (req) => (
        <div className="min-w-0">
          <div className="font-medium text-xs text-slate-800 truncate max-w-[180px]">
            {req.kategori_keluhan?.label || 'Konseling Umum'}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span
              className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                req.tingkat_urgensi?.kode === 'segera'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {req.tingkat_urgensi?.label || 'Biasa'}
            </span>
            <span className="text-[11px] text-slate-500 capitalize">{req.metode}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'tanggal_diinginkan',
      header: 'JADWAL DIINGINKAN',
      sortable: true,
      render: (req) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800 whitespace-nowrap">
            {new Date(req.tanggal_diinginkan).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5">{req.jam_diinginkan} WIB</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      render: (req) => {
        switch (req.status) {
          case 'menunggu':
            return <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">Menunggu</span>;
          case 'dikonfirmasi':
            return <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">Dikonfirmasi</span>;
          case 'ditolak':
            return <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200">Ditolak</span>;
          default:
            return <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-200 capitalize">{req.status}</span>;
        }
      },
    },
    {
      key: 'aksi',
      header: 'Tindakan',
      className: 'text-right',
      render: (req) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          {req.status === 'menunggu' && (
            <>
              <button
                type="button"
                onClick={() => handleOpenConfirm(req)}
                className="inline-flex items-center gap-1 bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-2xs transition-colors cursor-pointer"
              >
                Jadwalkan
              </button>
              <button
                type="button"
                onClick={() => handleOpenReject(req)}
                className="inline-flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
              >
                Tolak
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => handleDeleteRequestPrompt(req)}
            className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
            title="Hapus Data Pengajuan"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4 text-slate-800">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Pengajuan Konseling Pegawai BASARNAS
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Verifikasi permohonan konseling, tetapkan jadwal resmi, dan tugaskan psikolog klinis pendamping.
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="p-8 sm:p-12 text-center bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-3">
          <div className="h-12 w-12 mx-auto rounded-2xl bg-[#F2F7F5] border border-[#E4ECE8] flex items-center justify-center text-emerald-700">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Belum Ada Pengajuan Konseling di {currentBiro?.nama || currentKantor?.nama || (selectedKantorFilter && selectedKantorFilter !== 'semua' ? db.getKantors().find(k => k.id === selectedKantorFilter)?.nama : 'Wilayah Kerja Ini')}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Saat ini belum ada permohonan konseling masuk dari personel di daerah kerja dan unit kerja ini.
            </p>
          </div>
        </div>
      ) : (
        <DataTable
          data={requests}
          columns={columns}
          searchPlaceholder="Cari nama pegawai, NIP, atau kode pengajuan..."
          searchKeys={['kode_pengajuan', 'deskripsi_keluhan']}
          filters={[
            {
              key: 'status',
              label: 'Status',
              options: [
                { label: 'Menunggu', value: 'menunggu' },
                { label: 'Dikonfirmasi', value: 'dikonfirmasi' },
                { label: 'Ditolak', value: 'ditolak' },
              ],
            },
          ]}
        />
      )}

      {/* MODAL KONFIRMASI JADWAL & PENUGASAN PSIKOLOG */}
      {isConfirmModalOpen && selectedReq && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
          <div className="relative w-full max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden my-auto">
            <div className="px-4 sm:px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] shrink-0">
              <h3 className="text-sm font-bold text-slate-900">
                Konfirmasi Jadwal & Tugaskan Psikolog
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pengajuan: {selectedReq.kode_pengajuan} ({selectedReq.pegawai?.nama_lengkap})
              </p>
            </div>

            <form onSubmit={handleConfirmSubmit} className="p-4 sm:p-5 space-y-4 text-xs sm:text-sm overflow-y-auto overscroll-contain">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pilih Psikolog Pendamping
                </label>
                <select
                  value={assignedPsychologistId}
                  onChange={(e) => setAssignedPsychologistId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 transition-colors"
                >
                  {psychologists.length === 0 ? (
                    <option value="">-- Belum ada Psikolog terdaftar --</option>
                  ) : (
                    psychologists.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama_lengkap} ({p.spesialisasi || 'Psikolog Klinis'})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Sesi Resmi
                  </label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Mulai (WIB)
                  </label>
                  <input
                    type="time"
                    value={sessionTimeStart}
                    onChange={(e) => setSessionTimeStart(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Metode Konseling
                  </label>
                  <select
                    value={sessionMethod}
                    onChange={(e) => setSessionMethod(e.target.value as 'online' | 'offline')}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 transition-colors"
                  >
                    <option value="online">Online (Google Meet / Zoom)</option>
                    <option value="offline">Offline (Tatap Muka di Ruangan)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Durasi Sesi
                  </label>
                  <select
                    value={sessionDuration}
                    onChange={(e) => setSessionDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 transition-colors"
                  >
                    <option value={45}>45 Menit</option>
                    <option value={60}>60 Menit (Standar)</option>
                    <option value={90}>90 Menit</option>
                  </select>
                </div>
              </div>

              {sessionMethod === 'online' ? (
                <div className="space-y-1.5 p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Tautan Google Meet
                    </label>
                    <button
                      type="button"
                      onClick={() => setMeetLink(`https://meet.google.com/sar-${Math.random().toString(36).substring(2, 6)}-${Math.random().toString(36).substring(2, 6)}`)}
                      className="text-[11px] text-emerald-700 font-semibold hover:underline cursor-pointer"
                    >
                      Generate Ulang Link
                    </button>
                  </div>
                  <input
                    type="url"
                    value={meetLink}
                    onChange={(e) => setMeetLink(e.target.value)}
                    required
                    className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800"
                  />
                </div>
              ) : (
                <div className="space-y-3 p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
                  <div className="text-xs font-semibold text-slate-700">
                    Rincian Ruang Konseling Offline (Tatap Muka)
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Kantor / Gedung *
                    </label>
                    <input
                      type="text"
                      value={offlineGedung}
                      onChange={(e) => setOfflineGedung(e.target.value)}
                      placeholder="Contoh: Gedung Utama Kantor SAR"
                      required
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Lantai
                      </label>
                      <input
                        type="text"
                        value={offlineLantai}
                        onChange={(e) => setOfflineLantai(e.target.value)}
                        placeholder="Contoh: Lantai 2"
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Nama / Nomor Ruangan *
                      </label>
                      <input
                        type="text"
                        value={offlineRuangan}
                        onChange={(e) => setOfflineRuangan(e.target.value)}
                        placeholder="Contoh: Ruang Konseling Psikologi"
                        required
                        className="w-full px-3 py-1.5 text-xs bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsConfirmModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                >
                  Kirim Konfirmasi & Notifikasi WA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TOLAK PENGAJUAN */}
      {isRejectModalOpen && selectedReq && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-xl border border-[#E4ECE8] text-xs sm:text-sm my-auto">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9]">
              <h3 className="text-sm font-bold text-slate-900">
                Tolak Permohonan Konseling
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pengajuan: {selectedReq.kode_pengajuan} atas nama {selectedReq.pegawai?.nama_lengkap}.
              </p>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alasan Penolakan (Akan dikirimkan ke WhatsApp Pegawai)
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Contoh: Jadwal psikolog penuh atau permohonan di luar lingkup penanganan klinis."
                  required
                  className="w-full px-3 py-2 text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-rose-500 focus:bg-white text-slate-800 transition-colors"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsRejectModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleRejectSubmit}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                >
                  Konfirmasi Penolakan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dialog Konfirmasi Terpadu */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        variant={confirmModal.variant}
        confirmText={confirmModal.confirmText}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
      />
    </div>
  );
};

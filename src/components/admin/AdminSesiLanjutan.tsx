import React, { useState } from 'react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { FollowupRequest, Referral, Session } from '../../lib/types';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import {
  FileText,
  CheckCircle,
  Clock,
  ExternalLink,
  Calendar,
  MapPin,
  Video,
  UserCheck,
  X,
  AlertCircle,
  Send,
  Plus,
  Trash2,
  Eye,
} from 'lucide-react';
import { ConfirmModal } from '../common/ConfirmModal';
import { syncSessionToSupabase } from '../../lib/supabase';

export const AdminSesiLanjutan: React.FC = () => {
  const { triggerNotify, navigateToModule, currentUser, currentRole, selectedKantorFilter } = useApp();
  
  const [followupVersion, setFollowupVersion] = useState(0);
  const followups = React.useMemo(
    () => db.getFollowups().filter((f) => db.canAccessEntity(currentUser, f, selectedKantorFilter)),
    [currentUser?.id, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, followupVersion]
  );
  const refreshFollowups = () => setFollowupVersion((v) => v + 1);

  // Confirm Modal State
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

  const handleDeleteFollowupPrompt = (f: FollowupRequest) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Usulan Sesi Lanjutan',
      message: `Apakah Anda yakin ingin menghapus usulan sesi lanjutan untuk "${f.pegawai?.nama_lengkap || 'personel ini'}" secara permanen? Data yang telah dihapus tidak dapat dipulihkan.`,
      confirmLabel: 'Ya, Hapus Usulan',
      cancelLabel: 'Batal',
      onConfirm: () => {
        db.deleteFollowup(f.id);
        db.logActivity({
          actor: currentUser,
          section: 'SESI_LANJUTAN',
          action: 'HAPUS_USULAN_LANJUTAN',
          keterangan: `Menghapus usulan sesi lanjutan untuk "${f.pegawai?.nama_lengkap || 'Personel'}" secara permanen`,
          new_value: { id: f.id, pegawai: f.pegawai?.nama_lengkap, alasan: f.alasan_lanjutan },
        });
        refreshFollowups();
      },
    });
  };

  // Master Data & Kebutuhan Penjadwalan
  const psychologists = db.getProfiles().filter((p) => p.role === 'psikolog' && p.status_akun === 'aktif');

  // State Modal Penjadwalan Sesi Lanjutan
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedFollowup, setSelectedFollowup] = useState<FollowupRequest | null>(null);

  // Form Fields Penjadwalan
  const [sessionDate, setSessionDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [sessionTimeStart, setSessionTimeStart] = useState('09:00');
  const [sessionDuration, setSessionDuration] = useState(60);
  const [sessionMethod, setSessionMethod] = useState<'online' | 'offline'>('online');
  const [platformOnline, setPlatformOnline] = useState('Google Meet');
  const [meetLink, setMeetLink] = useState('https://meet.google.com/sar-lanjutan-sesi');
  const [offlineGedung, setOfflineGedung] = useState('');
  const [offlineLantai, setOfflineLantai] = useState('');
  const [offlineRuangan, setOfflineRuangan] = useState('');
  const [assignedPsychologistId, setAssignedPsychologistId] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  // State Modal Tolak
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  // Buka Modal Penjadwalan Sesi Lanjutan
  const handleOpenScheduleModal = (item: FollowupRequest) => {
    setSelectedFollowup(item);
    setAssignedPsychologistId(item.psikolog_id || psychologists[0]?.id || '');
    setOfflineGedung(currentUser.nama_kantor || item.pegawai?.nama_kantor || 'Kantor SAR');
    setOfflineLantai('');
    setOfflineRuangan('');
    setSessionNotes(`Sesi tindak lanjut rekomendasi: ${item.alasan_lanjutan}`);
    setMeetLink(
      `https://meet.google.com/sar-${Math.random().toString(36).substring(2, 6)}-${Math.random()
        .toString(36)
        .substring(2, 6)}`
    );
    setIsScheduleModalOpen(true);
  };

  // Submit Penjadwalan Sesi Lanjutan
  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFollowup) return;
    if (!assignedPsychologistId) {
      setConfirmModal({
        isOpen: true,
        title: 'Psikolog Belum Tersedia',
        message: 'Harap pilih atau daftarkan akun Psikolog Klinis aktif terlebih dahulu sebelum menjadwalkan sesi lanjutan.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    // Hitung Jam Selesai
    const [h, m] = sessionTimeStart.split(':').map(Number);
    const endTotalMinutes = h * 60 + m + sessionDuration;
    const endH = Math.floor(endTotalMinutes / 60);
    const endM = endTotalMinutes % 60;
    const timeEnd = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

    const cleanGedung = offlineGedung.trim() || currentUser.nama_kantor || 'Kantor SAR';
    const cleanLantai = offlineLantai.trim() || '-';
    const cleanRuangan = offlineRuangan.trim() || 'Ruang Konseling SAR';
    const emp = db.getProfileById(selectedFollowup.pegawai_id) || selectedFollowup.pegawai;
    const psi = db.getProfileById(assignedPsychologistId) || selectedFollowup.psikolog;

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Penjadwalan Sesi Lanjutan',
      message: `Apakah Anda yakin ingin menyetujui dan menjadwalkan sesi lanjutan untuk "${emp?.nama_lengkap}" pada ${sessionDate} pukul ${sessionTimeStart} - ${timeEnd} WIB?`,
      confirmLabel: 'Ya, Jadwalkan Sesi',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        // 1. Buat Sesi Baru Terjadwal
        const newSession: Session = {
          id: `ses-${Date.now()}`,
          kode_sesi: `SES-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          request_id: selectedFollowup.id,
          pegawai_id: selectedFollowup.pegawai_id,
          pegawai: emp,
          psikolog_id: assignedPsychologistId,
          psikolog: psi,
          kantor_id: selectedFollowup.kantor_id || emp?.kantor_id || currentUser.kantor_id || null,
          biro_id: selectedFollowup.biro_id || emp?.biro_id || currentUser.biro_id || null,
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
          catatan_admin: `Sesi Tambahan/Lanjutan - ${sessionNotes}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveSession(newSession);
        syncSessionToSupabase(newSession, emp).catch(() => {});

        // Catat ke riwayat rekam jejak pegawai
        db.saveEmployeeHistory({
          id: `hist_${Date.now()}`,
          pegawai_id: selectedFollowup.pegawai_id,
          kantor_id: newSession.kantor_id,
          biro_id: newSession.biro_id,
          jenis_riwayat: 'Sesi Lanjutan Terjadwal',
          judul: `Sesi Konseling Lanjutan Ditetapkan (${newSession.kode_sesi})`,
          keterangan: `Sesi lanjutan disetujui bersama Psikolog ${psi?.nama_lengkap || 'Klinis'} pada ${sessionDate} pukul ${sessionTimeStart} - ${timeEnd} WIB (${
            sessionMethod === 'online'
              ? 'Daring Meet'
              : `Tatap Muka: ${cleanRuangan}${cleanLantai !== '-' ? `, ${cleanLantai}` : ''}, ${cleanGedung}`
          }).`,
          tanggal_kejadian: sessionDate,
          tercatat_oleh: currentUser.nama_lengkap,
          created_at: new Date().toISOString(),
        });

        // 2. Perbarui status FollowupRequest
        selectedFollowup.status = 'disetujui';
        selectedFollowup.catatan_admin = `Dijadwalkan pada ${sessionDate} pukul ${sessionTimeStart} - ${timeEnd} WIB (${
          sessionMethod === 'online' ? 'Online' : `${cleanRuangan}, ${cleanGedung}`
        }). Sesi: ${newSession.kode_sesi}`;
        db.saveFollowup(selectedFollowup);

        db.logActivity({
          actor: currentUser,
          section: 'SESI_LANJUTAN',
          action: 'SETUJUI_USULAN_LANJUTAN',
          keterangan: `Menyetujui usulan sesi lanjutan untuk "${emp?.nama_lengkap || 'Personel'}" dan menerbitkan jadwal sesi ${newSession.kode_sesi} pada ${sessionDate} pukul ${sessionTimeStart} WIB`,
          new_value: { followup_id: selectedFollowup.id, session_code: newSession.kode_sesi, tanggal: sessionDate },
        });

        // 3. Kirim Notifikasi WhatsApp & Lonceng ke Pegawai & Psikolog
        triggerNotify(
          'sesi_lanjutan_disetujui',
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
          },
          [
            { userId: selectedFollowup.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
            { userId: assignedPsychologistId, role: 'psikolog', phone: psi?.no_wa },
          ]
        );

        setIsScheduleModalOpen(false);
        refreshFollowups();
      },
    });
  };

  // Submit Penolakan Usulan
  const handleRejectFollowup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFollowup) return;

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Penolakan Sesi Lanjutan',
      message: `Apakah Anda yakin ingin menolak usulan sesi lanjutan untuk "${selectedFollowup.pegawai?.nama_lengkap || 'personel ini'}"?`,
      confirmLabel: 'Ya, Tolak Usulan',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: () => {
        selectedFollowup.status = 'ditolak';
        selectedFollowup.catatan_admin = rejectionReason || 'Usulan sesi lanjutan belum memenuhi kriteria rekomendasi saat ini.';
        db.saveFollowup(selectedFollowup);

        const emp = db.getProfileById(selectedFollowup.pegawai_id);
        const psi = db.getProfileById(selectedFollowup.psikolog_id);

        db.logActivity({
          actor: currentUser,
          section: 'SESI_LANJUTAN',
          action: 'TOLAK_USULAN_LANJUTAN',
          keterangan: `Menolak usulan sesi lanjutan untuk "${emp?.nama_lengkap || 'Personel'}". Alasan: "${selectedFollowup.catatan_admin}"`,
          new_value: { id: selectedFollowup.id, alasan: selectedFollowup.catatan_admin },
        });

        triggerNotify(
          'jadwal_dibatalkan',
          {
            nama_pegawai: emp?.nama_lengkap,
            nama_psikolog: psi?.nama_lengkap,
            alasan_penolakan: selectedFollowup.catatan_admin,
          },
          [
            { userId: selectedFollowup.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
            { userId: selectedFollowup.psikolog_id, role: 'psikolog', phone: psi?.no_wa },
          ]
        );

        setIsRejectModalOpen(false);
        refreshFollowups();
      },
    });
  };

  const columns: ColumnDef<FollowupRequest>[] = [
    {
      key: 'pegawai',
      header: 'PEMOHON & UNIT KERJA',
      sortable: true,
      render: (f) => (
        <div className="min-w-0 py-0.5">
          <div className="font-bold text-slate-900 text-xs sm:text-sm truncate max-w-[200px]">
            {f.pegawai?.nama_lengkap || '-'}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono mt-0.5">
            <span>{f.pegawai?.nip || '-'}</span>
            <span className="text-slate-300">·</span>
            <span className="font-sans text-slate-600 truncate max-w-[150px]">{f.pegawai?.unit_kerja || '-'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'psikolog',
      header: 'PENGUSUL & REKOMENDASI',
      sortable: true,
      render: (f) => (
        <div className="min-w-0">
          <div className="text-xs font-semibold text-teal-900 truncate max-w-[180px]">
            {f.psikolog?.nama_lengkap || '-'}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded">
              {f.jumlah_sesi_disarankan} Sesi Lanjutan
            </span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase ${
                f.prioritas === 'segera'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-teal-50 text-teal-700 border border-teal-200'
              }`}
            >
              {f.prioritas}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'alasan_lanjutan',
      header: 'ALASAN TINDAK LANJUT',
      render: (f) => (
        <div className="max-w-xs text-xs text-slate-700 space-y-1">
          <p className="line-clamp-2 text-slate-600 italic">
            "{f.alasan_lanjutan}"
          </p>
          {f.catatan_admin && (
            <div className="text-[11px] text-emerald-700 font-medium">
              Ket: {f.catatan_admin}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (f) => {
        return (
          <span
            className={`px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize inline-flex items-center gap-1 ${
              f.status === 'disetujui'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : f.status === 'ditolak'
                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}
          >
            {f.status === 'disetujui' && <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />}
            {f.status === 'menunggu' && <Clock className="h-3.5 w-3.5 text-amber-600" />}
            {f.status}
          </span>
        );
      },
    },
    {
      key: 'aksi',
      header: 'Tindakan Admin',
      className: 'text-right',
      render: (f) => (
        <div className="flex items-center justify-end gap-2">
          {f.status === 'menunggu' && (
            <>
              <button
                type="button"
                onClick={() => handleOpenScheduleModal(f)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-all shadow-2xs cursor-pointer"
                title="Konfirmasi & Jadwalkan Sesi Kapan dan Dimana"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Konfirmasi & Jadwalkan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedFollowup(f);
                  setRejectionReason('');
                  setIsRejectModalOpen(true);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-rose-200/80 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition-all cursor-pointer"
              >
                Tolak
              </button>
            </>
          )}

          {f.status === 'disetujui' && (
            <button
              type="button"
              onClick={() => navigateToModule('kalender')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F7FBF9] hover:bg-[#EFF8F4] border border-[#E4ECE8] text-slate-700 text-xs font-semibold transition-all cursor-pointer"
              title="Lihat sesi ini di Kalender Konseling"
            >
              <Calendar className="h-3.5 w-3.5 text-emerald-700" />
              <span>Buka di Kalender</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleDeleteFollowupPrompt(f)}
            className="p-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] text-slate-500 hover:text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
            title="Hapus Usulan Sesi Lanjutan"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      <div className="bg-white p-5 rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-emerald-700" />
          <span>Usulan Sesi Konseling Lanjutan & Tambahan</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Daftar rekomendasi tindak lanjut intervensi psikologis dari psikolog pendamping. Admin dapat
          mengonfirmasi dan langsung menjadwalkan kapan dan di mana sesi tambahan dilaksanakan.
        </p>
      </div>

      <DataTable
        data={followups}
        columns={columns}
        searchPlaceholder="Cari pegawai atau psikolog pengusul..."
      />

      {/* ==================================================================== */}
      {/* MODAL PENJADWALAN SESI TAMBAHAN / LANJUTAN */}
      {/* ==================================================================== */}
      {isScheduleModalOpen && selectedFollowup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl border border-[#E4ECE8] p-6 space-y-4 text-xs sm:text-sm max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E4ECE8] pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-700" />
                  <span>Jadwalkan Sesi Konseling Lanjutan</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tentukan tanggal, jam, durasi, dan lokasi/metode sesi tambahan untuk personel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EFF8F4] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Ringkasan Usulan */}
            <div className="p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8] space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Pegawai (Klien):</span>
                <span className="font-bold text-slate-900">{selectedFollowup.pegawai?.nama_lengkap}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Unit Kerja:</span>
                <span className="text-slate-700">{selectedFollowup.pegawai?.unit_kerja}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Psikolog Pengusul:</span>
                <span className="font-semibold text-emerald-800">{selectedFollowup.psikolog?.nama_lengkap}</span>
              </div>
              <div className="pt-1 text-slate-600 italic">
                Alasan: "{selectedFollowup.alasan_lanjutan}"
              </div>
            </div>

            <form onSubmit={handleConfirmSchedule} className="space-y-4">
              {/* Pilih Psikolog */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Psikolog Pendamping Sesi Tambahan
                </label>
                <select
                  value={assignedPsychologistId}
                  onChange={(e) => setAssignedPsychologistId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 font-medium transition-colors"
                >
                  {psychologists.length === 0 ? (
                    <option value="">-- Belum ada Psikolog terdaftar --</option>
                  ) : (
                    psychologists.map((psi) => (
                      <option key={psi.id} value={psi.id}>
                        {psi.nama_lengkap} ({psi.spesialisasi || 'Psikolog Klinis'})
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* KAPAN: Tanggal & Waktu */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hari & Tanggal
                  </label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 font-medium transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jam Mulai (WIB)
                  </label>
                  <input
                    type="time"
                    value={sessionTimeStart}
                    onChange={(e) => setSessionTimeStart(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 font-medium transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Durasi Sesi
                  </label>
                  <select
                    value={sessionDuration}
                    onChange={(e) => setSessionDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 font-medium transition-colors"
                  >
                    <option value={45}>45 Menit</option>
                    <option value={60}>60 Menit (Standar)</option>
                    <option value={90}>90 Menit</option>
                  </select>
                </div>
              </div>

              {/* DIMANA: Metode Konseling */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Metode Konseling
                  </label>
                  <select
                    value={sessionMethod}
                    onChange={(e) => setSessionMethod(e.target.value as 'online' | 'offline')}
                    className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 font-medium transition-colors"
                  >
                    <option value="online">Online (Google Meet / Zoom)</option>
                    <option value="offline">Offline (Tatap Muka di Ruangan)</option>
                  </select>
                </div>

                {sessionMethod === 'online' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Platform Online
                    </label>
                    <select
                      value={platformOnline}
                      onChange={(e) => setPlatformOnline(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 font-medium transition-colors"
                    >
                      <option value="Google Meet">Google Meet</option>
                      <option value="Zoom Meeting">Zoom Meeting</option>
                      <option value="WhatsApp Call">WhatsApp Video Call</option>
                    </select>
                  </div>
                ) : (
                  <div className="flex items-end">
                    <span className="text-[11px] text-slate-500 pb-2">
                      Isi detail lokasi ruang konseling tatap muka di bawah ini.
                    </span>
                  </div>
                )}
              </div>

              {sessionMethod === 'offline' && (
                <div className="space-y-3 p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
                  <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                    <span>Rincian Ruang Konseling Offline</span>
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
                      className="w-full px-3 py-2 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Lantai
                      </label>
                      <input
                        type="text"
                        value={offlineLantai}
                        onChange={(e) => setOfflineLantai(e.target.value)}
                        placeholder="Contoh: Lantai 2"
                        className="w-full px-3 py-2 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800 text-xs"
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
                        className="w-full px-3 py-2 bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {sessionMethod === 'online' && (
                <div className="space-y-1.5 p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Video className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Tautan / Link Google Meet</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setMeetLink(
                          `https://meet.google.com/sar-${Math.random()
                            .toString(36)
                            .substring(2, 6)}-${Math.random().toString(36).substring(2, 6)}`
                        )
                      }
                      className="text-[11px] text-emerald-700 font-bold hover:underline cursor-pointer"
                    >
                      Generate Ulang Link
                    </button>
                  </div>
                  <input
                    type="url"
                    value={meetLink}
                    onChange={(e) => setMeetLink(e.target.value)}
                    required
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 text-slate-800 font-mono"
                  />
                </div>
              )}

              {/* Catatan Admin */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Catatan Sesi / Arahan Pelaksanaan
                </label>
                <input
                  type="text"
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  placeholder="Contoh: Sesi lanjutan evaluasi kesiapan tugas operasi SAR perairan"
                  className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white text-slate-800 transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold shadow-2xs transition-all cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Jadwalkan & Kirim Notifikasi WA</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL TOLAK USULAN */}
      {/* ==================================================================== */}
      {isRejectModalOpen && selectedFollowup && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-xl border border-[#E4ECE8] text-xs sm:text-sm my-auto">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9]">
              <h3 className="text-sm font-bold text-slate-900">
                Tolak Usulan Sesi Lanjutan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Usulan untuk: {selectedFollowup.pegawai?.nama_lengkap}. Berikan alasan klinis atau administratif penolakan.
              </p>
            </div>

            <form onSubmit={handleRejectFollowup} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alasan Penolakan
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Contoh: Pegawai sedang dalam rotasi penugasan SAR luar daerah atau target konseling awal dinilai sudah memadai."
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
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-2xs cursor-pointer"
                >
                  Konfirmasi Tolak
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Terpadu */}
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

export const AdminRujukan: React.FC = () => {
  const { openReferralModal, currentUser, currentRole, selectedKantorFilter, triggerNotify } = useApp();

  const [referralVersion, setReferralVersion] = useState(0);
  const referrals = React.useMemo(
    () => db.getReferrals().filter((r) => db.canAccessEntity(currentUser, r, selectedKantorFilter)),
    [currentUser?.id, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, referralVersion]
  );
  const refreshReferrals = () => setReferralVersion((v) => v + 1);

  const scopedProfiles = db.getScopedProfiles(currentUser, selectedKantorFilter);
  const employees = scopedProfiles.filter((p) => p.role === 'pegawai' && p.status_akun === 'aktif');
  const psychologists = db.getProfiles().filter((p) => p.role === 'psikolog' && p.status_akun === 'aktif');

  // Confirm Modal State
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

  // State Modal Buat Rujukan Baru
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPegawaiId, setNewPegawaiId] = useState(employees[0]?.id || '');
  const [newPsikologId, setNewPsikologId] = useState(psychologists[0]?.id || '');
  const [newFaskesTujuan, setNewFaskesTujuan] = useState('RSUP Persahabatan - Poliklinik Jiwa');
  const [newTglRujukan, setNewTglRujukan] = useState(() => new Date().toISOString().split('T')[0]);
  const [newJenisRujukan, setNewJenisRujukan] = useState('Rujukan Medis / Psikiatri');
  const [newDiagnosaAwal, setNewDiagnosaAwal] = useState('PTSD / Gangguan Kecemasan Akut Pasca Operasi');
  const [newIndikasiKlinis, setNewIndikasiKlinis] = useState('Evaluasi dan tatalaksana komprehensif dokter spesialis kedokteran jiwa');

  const handleDeleteReferral = (r: Referral) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Surat Rujukan',
      message: `Apakah Anda yakin ingin menghapus surat rujukan nomor ${r.nomor_surat} untuk "${r.pegawai?.nama_lengkap || 'personel ini'}" secara permanen? Data yang telah dihapus tidak dapat dipulihkan.`,
      confirmLabel: 'Ya, Hapus Rujukan',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: () => {
        db.deleteReferral(r.id);
        db.logActivity({
          actor: currentUser,
          section: 'RUJUKAN_MEDIS',
          action: 'HAPUS_RUJUKAN',
          keterangan: `Menghapus surat rujukan nomor ${r.nomor_surat} untuk "${r.pegawai?.nama_lengkap || 'personel'}" secara permanen`,
          new_value: { id: r.id, nomor_surat: r.nomor_surat, pegawai: r.pegawai?.nama_lengkap },
        });
        refreshReferrals();
      },
    });
  };

  const handleCreateReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPegawaiId || !newPsikologId) {
      setConfirmModal({
        isOpen: true,
        title: 'Data Belum Lengkap',
        message: 'Harap pastikan akun Pegawai dan Psikolog Penanggung Jawab sudah terdaftar dan dipilih sebelum menerbitkan surat rujukan.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }
    const emp = db.getProfileById(newPegawaiId);
    const psi = db.getProfileById(newPsikologId);

    setConfirmModal({
      isOpen: true,
      title: 'Terbitkan Surat Rujukan Medis',
      message: `Apakah Anda yakin ingin menerbitkan surat rujukan medis resmi ini untuk "${emp?.nama_lengkap || 'personel'}" ke ${newFaskesTujuan}?`,
      confirmLabel: 'Ya, Terbitkan Surat',
      cancelLabel: 'Periksa Kembali',
      variant: 'primary',
      onConfirm: () => {
        const newRef: Referral = {
          id: `ref-${Date.now()}`,
          nomor_surat: `SR-BASARNAS/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`,
          pegawai_id: newPegawaiId,
          pegawai: emp,
          psikolog_id: newPsikologId,
          psikolog: psi,
          diusulkan_oleh: psi?.nama_lengkap || 'Psikolog BASARNAS',
          jenis_rujukan: newJenisRujukan,
          tujuan_rujukan: newFaskesTujuan.trim(),
          diagnosa_awal: newDiagnosaAwal.trim(),
          indikasi_klinis: newIndikasiKlinis.trim(),
          status: 'diterbitkan',
          diterbitkan_oleh: 'Administrator SAR',
          diterbitkan_pada: new Date(newTglRujukan).toISOString(),
          created_at: new Date().toISOString(),
        };

        db.saveReferral(newRef);

        // Simpan ke riwayat pegawai
        db.saveEmployeeHistory({
          id: `hist_${Date.now()}`,
          pegawai_id: newPegawaiId,
          kantor_id: emp?.kantor_id || currentUser.kantor_id || null,
          biro_id: emp?.biro_id || currentUser.biro_id || null,
          jenis_riwayat: 'Rujukan Medis',
          judul: `Surat Rujukan Medis Diterbitkan (${newRef.nomor_surat})`,
          keterangan: `Fasilitas rujukan: ${newRef.tujuan_rujukan}. Diagnosa awal: ${newRef.diagnosa_awal}.`,
          tanggal_kejadian: new Date().toISOString().split('T')[0],
          tercatat_oleh: currentUser.nama_lengkap,
          created_at: new Date().toISOString(),
        });

        // Kirim WhatsApp ke Pegawai
        triggerNotify(
          'rujukan_diterbitkan',
          {
            nama_pegawai: emp?.nama_lengkap,
            nama_psikolog: psi?.nama_lengkap,
            nomor_surat: newRef.nomor_surat,
            nama_faskes: newRef.tujuan_rujukan,
          },
          [{ userId: newPegawaiId, role: 'pegawai', phone: emp?.no_wa }]
        );

        db.logActivity({
          actor: currentUser,
          section: 'RUJUKAN_MEDIS',
          action: 'TERBITKAN_RUJUKAN',
          keterangan: `Menerbitkan surat rujukan medis ${newRef.nomor_surat} untuk "${emp?.nama_lengkap || 'Personel'}" ke ${newRef.tujuan_rujukan}`,
          new_value: { id: newRef.id, nomor_surat: newRef.nomor_surat, pegawai: emp?.nama_lengkap, faskes: newRef.tujuan_rujukan },
        });
        refreshReferrals();
        setIsAddModalOpen(false);
      },
    });
  };

  const handleApproveReferral = (r: Referral) => {
    const emp = db.getProfileById(r.pegawai_id) || r.pegawai;
    const psi = (r.psikolog_id ? db.getProfileById(r.psikolog_id) : undefined) || r.psikolog;

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Penerbitan Surat Rujukan',
      message: `Apakah Anda yakin ingin menyetujui dan menerbitkan surat rujukan resmi ${r.nomor_surat} untuk "${emp?.nama_lengkap || 'Personel'}" ke ${r.tujuan_rujukan}? Notifikasi resmi akan langsung dikirimkan ke WhatsApp pegawai.`,
      confirmLabel: 'Ya, Terbitkan & Kirim Notif',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        r.status = 'diterbitkan';
        r.diterbitkan_oleh = currentUser.nama_lengkap;
        r.diterbitkan_pada = new Date().toISOString();
        db.saveReferral(r);

        // Simpan ke riwayat pegawai
        db.saveEmployeeHistory({
          id: `hist_${Date.now()}`,
          pegawai_id: r.pegawai_id,
          kantor_id: emp?.kantor_id || currentUser.kantor_id || null,
          biro_id: emp?.biro_id || currentUser.biro_id || null,
          jenis_riwayat: 'Rujukan Medis',
          judul: `Surat Rujukan Medis Diterbitkan (${r.nomor_surat})`,
          keterangan: `Rujukan ke ${r.tujuan_rujukan} telah disetujui Admin. Rekomendasi oleh ${psi?.nama_lengkap || 'Psikolog'}.`,
          tanggal_kejadian: new Date().toISOString().split('T')[0],
          tercatat_oleh: currentUser.nama_lengkap,
          created_at: new Date().toISOString(),
        });

        // Kirim WhatsApp ke Pegawai
        triggerNotify(
          'rujukan_diterbitkan',
          {
            nama_pegawai: emp?.nama_lengkap,
            nama_psikolog: psi?.nama_lengkap,
            nomor_surat: r.nomor_surat,
            nama_faskes: r.tujuan_rujukan,
          },
          [{ userId: r.pegawai_id, role: 'pegawai', phone: emp?.no_wa }]
        );

        db.logActivity({
          actor: currentUser,
          section: 'RUJUKAN_MEDIS',
          action: 'TERBITKAN_RUJUKAN',
          keterangan: `Menyetujui dan menerbitkan surat rujukan medis ${r.nomor_surat} untuk "${emp?.nama_lengkap || 'Personel'}" ke ${r.tujuan_rujukan}`,
          new_value: { id: r.id, nomor_surat: r.nomor_surat, pegawai: emp?.nama_lengkap, faskes: r.tujuan_rujukan },
        });

        refreshReferrals();
      },
    });
  };

  // Filter facets
  const psychologistOptions = psychologists.map((p) => ({
    label: p.nama_lengkap,
    value: p.id,
  }));

  const columns: ColumnDef<Referral>[] = [
    {
      key: 'pegawai',
      header: 'PEGAWAI & UNIT KERJA',
      sortable: true,
      render: (r) => (
        <div className="min-w-0 py-0.5">
          <div className="font-semibold text-slate-900 leading-snug truncate max-w-[200px]">
            {r.pegawai?.nama_lengkap || '-'}
          </div>
          <div className="text-slate-500 text-[11px] font-normal truncate max-w-[180px] mt-0.5">
            {r.pegawai?.unit_kerja || '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'psikolog',
      header: 'PSIKOLOG PENANGGUNG JAWAB',
      sortable: true,
      render: (r) => (
        <span className="font-semibold text-[#0f766e] text-xs sm:text-sm">
          {r.psikolog?.nama_lengkap || r.diusulkan_oleh || 'Psikolog Klinis BASARNAS'}
        </span>
      ),
    },
    {
      key: 'tujuan_rujukan',
      header: 'FASKES / KLINIK TUJUAN',
      sortable: true,
      render: (r) => (
        <span className="text-slate-800 text-xs sm:text-sm font-medium">
          {r.tujuan_rujukan}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      render: (r) => (
        <span
          className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
            r.status === 'menunggu_persetujuan'
              ? 'bg-amber-50 text-amber-800 border border-amber-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          {r.status === 'menunggu_persetujuan' ? 'Menunggu Persetujuan' : 'Diterbitkan'}
        </span>
      ),
    },
    {
      key: 'diterbitkan_pada',
      header: 'TGL RUJUKAN',
      sortable: true,
      render: (r) => {
        const dateVal = r.diterbitkan_pada || r.created_at;
        return (
          <span className="text-slate-700 text-xs sm:text-sm font-normal whitespace-nowrap">
            {new Date(dateVal).toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        );
      },
    },
    {
      key: 'aksi',
      header: 'AKSI',
      align: 'center',
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
          {r.status === 'menunggu_persetujuan' && (
            <button
              type="button"
              onClick={() => handleApproveReferral(r)}
              className="inline-flex items-center gap-1 bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold px-2.5 py-1.5 rounded-xl shadow-2xs transition-colors cursor-pointer"
              title="Setujui dan Terbitkan Surat Rujukan"
            >
              <CheckCircle className="h-3.5 w-3.5" />
              <span>Konfirmasi & Terbitkan</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openReferralModal(r)}
            className="inline-flex items-center gap-1 bg-[#F7FBF9] hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            title="Lihat Surat Rujukan Resmi"
          >
            <Eye className="h-3.5 w-3.5 text-emerald-700" />
            <span>Lihat</span>
          </button>
          <button
            type="button"
            onClick={() => handleDeleteReferral(r)}
            className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-xs font-semibold px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            title="Hapus Surat Rujukan"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            Surat Rujukan Medis & Psikiatri
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Arsip surat rujukan resmi personel BASARNAS ke fasilitas kesehatan rujukan lanjutan.
          </p>
        </div>
      </div>

      <DataTable
        data={referrals}
        columns={columns}
        searchPlaceholder="Cari pegawai, unit, atau faskes tujuan..."
        searchKeys={['tujuan_rujukan', 'nomor_surat', 'jenis_rujukan']}
        filters={[
          {
            key: 'psikolog_id',
            label: 'Semua Psikolog',
            options: psychologistOptions,
          },
        ]}
        headerActions={
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 inline-flex items-center gap-1.5 bg-[#1D9B7E] hover:bg-[#157D65] text-white px-4 rounded-xl font-bold text-xs uppercase shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>+ BUAT RUJUKAN BARU</span>
          </button>
        }
      />

      {/* MODAL BUAT RUJUKAN BARU */}
      {isAddModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 overflow-y-auto overscroll-contain">
          <div className="w-full max-w-xl max-h-[90dvh] flex flex-col bg-white rounded-2xl shadow-xl border border-[#E4ECE8] overflow-hidden my-auto">
            <div className="p-4 sm:p-5 bg-[#F7FBF9] border-b border-[#E4ECE8] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Buat Surat Rujukan Baru
                </h3>
                <p className="text-xs text-slate-500">
                  Penerbitan surat rujukan resmi personel SAR ke fasilitas kesehatan lanjutan
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal buat surat rujukan"
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EFF8F4] transition-colors cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReferral} className="p-4 sm:p-5 space-y-3.5 text-xs sm:text-sm overflow-y-auto overscroll-contain">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pilih Pegawai / Personel SAR
                  </label>
                  <select
                    value={newPegawaiId}
                    onChange={(e) => setNewPegawaiId(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white cursor-pointer transition-colors"
                  >
                    {employees.length === 0 ? (
                      <option value="">-- Belum ada Pegawai terdaftar --</option>
                    ) : (
                      employees.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama_lengkap} ({p.unit_kerja})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Psikolog Penanggung Jawab
                  </label>
                  <select
                    value={newPsikologId}
                    onChange={(e) => setNewPsikologId(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white cursor-pointer transition-colors"
                  >
                    {psychologists.length === 0 ? (
                      <option value="">-- Belum ada Psikolog terdaftar --</option>
                    ) : (
                      psychologists.map((psi) => (
                        <option key={psi.id} value={psi.id}>
                          {psi.nama_lengkap}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Faskes / Klinik Tujuan
                  </label>
                  <input
                    type="text"
                    value={newFaskesTujuan}
                    onChange={(e) => setNewFaskesTujuan(e.target.value)}
                    placeholder="Contoh: RSUP Persahabatan - Poliklinik Jiwa"
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tanggal Rujukan
                  </label>
                  <input
                    type="date"
                    value={newTglRujukan}
                    onChange={(e) => setNewTglRujukan(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Diagnosa Awal / Keluhan Utama
                </label>
                <input
                  type="text"
                  value={newDiagnosaAwal}
                  onChange={(e) => setNewDiagnosaAwal(e.target.value)}
                  placeholder="Contoh: PTSD, Gangguan Tidur Kronis, atau Respon Trauma Akut"
                  required
                  className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Indikasi Klinis & Rekomendasi untuk Fasilitas Kesehatan
                </label>
                <textarea
                  rows={3}
                  value={newIndikasiKlinis}
                  onChange={(e) => setNewIndikasiKlinis(e.target.value)}
                  placeholder="Uraikan alasan rujukan, riwayat konseling di BASARNAS, dan saran tindakan medis/psikiatri..."
                  required
                  className="w-full p-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold uppercase shadow-2xs cursor-pointer transition-colors"
                >
                  Simpan & Terbitkan Rujukan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Terpadu */}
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

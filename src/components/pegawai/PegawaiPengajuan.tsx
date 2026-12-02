// ====================================================================
// PEGAWAI PENGAJUAN KONSELING & BERKAS
// Permohonan konseling mandiri, riwayat status, catatan psikolog & surat rujukan
// ====================================================================

import React, { useState } from 'react';
import { PlusCircle, Clock, Video, MapPin, FileText, CheckCircle, Shield, AlertTriangle, Trash2 } from 'lucide-react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { DynamicFormRenderer } from '../form/DynamicFormRenderer';
import { CounselingRequest, MasterDataItem, SessionMethod, Referral, SessionNote, Session } from '../../lib/types';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { ConfirmModal } from '../common/ConfirmModal';
import { syncSubmissionToSupabase, deleteSessionFromSupabase } from '../../lib/supabase';

export const PegawaiPengajuan: React.FC = () => {
  const { currentUser, openFileViewer, openReferralModal, triggerNotify } = useApp();
  const [activeTab, setActiveTab] = useState<'buat' | 'riwayat' | 'catatan' | 'rujukan'>('buat');

  // Master Data
  const categories = db.getMasterData('kategori_keluhan');
  const urgencies = db.getMasterData('urgensi');
  const customFields = db.getFieldDefinitions('pengajuan_konseling');

  // Form State
  const [kategoriId, setKategoriId] = useState(categories[0]?.id || '');
  const [urgensiId, setUrgensiId] = useState(urgencies[0]?.id || '');
  const [metode, setMetode] = useState<SessionMethod>('online');
  const [tanggalDiinginkan, setTanggalDiinginkan] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [jamDiinginkan, setJamDiinginkan] = useState('09:00');
  const [deskripsiKeluhan, setDeskripsiKeluhan] = useState('');
  const [customData, setCustomData] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Data lists
  const [myRequests, setMyRequests] = useState<CounselingRequest[]>(() =>
    db.getRequests().filter((r) => r.pegawai_id === currentUser.id)
  );

  const [myReferrals, setMyReferrals] = useState<Referral[]>(() =>
    db.getReferrals().filter((r) => r.pegawai_id === currentUser.id)
  );

  const visibleNotes = db
    .getNotes()
    .filter((n) => {
      if (!n.visible_to_pegawai) return false;
      const s = db.getSessions().find((ses) => ses.id === n.session_id);
      return s?.pegawai_id === currentUser.id;
    })
    .map((n) => ({
      ...n,
      session: db.getSessions().find((ses) => ses.id === n.session_id),
      psikolog: db.getProfileById(n.psikolog_id),
    }));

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

  const handleCustomFieldChange = (fieldName: string, value: any) => {
    setCustomData((prev) => ({ ...prev, [fieldName]: value }));
  };

  const handleCancelRequestPrompt = (req: CounselingRequest) => {
    setConfirmModal({
      isOpen: true,
      title: 'Batalkan & Hapus Pengajuan Konseling',
      message: `Apakah Anda yakin ingin membatalkan dan menghapus pengajuan konseling ${req.kode_pengajuan}? Data pengajuan ini akan dihapus dari antrean sistem.`,
      confirmLabel: 'Ya, Batalkan Pengajuan',
      cancelLabel: 'Kembali',
      variant: 'danger',
      onConfirm: () => {
        db.deleteRequest(req.id);
        // Hapus juga sesi terkait dari jadwal & kalender
        const linkedSession = db.getSessions().find((s) => s.request_id === req.id);
        if (linkedSession) {
          db.deleteSession(linkedSession.id);
        }

        // Sinkronisasi pembersihan ke Supabase (sessions, calendar_events, counseling_requests)
        deleteSessionFromSupabase(linkedSession?.id || '', req.id).catch((err) => {
          console.warn('[Supabase Delete Notice]', err);
        });

        db.logActivity({
          actor: currentUser,
          section: 'PENGAJUAN_PEGAWAI',
          action: 'BATALKAN_PENGAJUAN',
          keterangan: `Membatalkan permohonan konseling ${req.kode_pengajuan} serta menghapus jadwal antrean di kalender dan database`,
          new_value: { id: req.id, kode: req.kode_pengajuan },
        });
        setMyRequests(db.getRequests().filter((r) => r.pegawai_id === currentUser.id));
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deskripsiKeluhan.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Formulir Belum Lengkap',
        message: 'Harap jelaskan keluhan atau kondisi yang Anda alami sebelum mengirim permohonan konseling.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Kirim Pengajuan Konseling',
      message: 'Apakah Anda yakin data pengajuan konseling sudah benar dan ingin mengirimkannya ke Tim Kepegawaian BASARNAS? Jadwal ini akan langsung tercatat di Kalender Konseling Anda.',
      confirmLabel: 'Ya, Kirim Pengajuan',
      cancelLabel: 'Periksa Kembali',
      variant: 'primary',
      onConfirm: () => {
        setIsSubmitting(true);

        // Hitung jam selesai (default durasi 60 menit)
        const [h, m] = jamDiinginkan.split(':').map(Number);
        const validH = isNaN(h) ? 9 : h;
        const validM = isNaN(m) ? 0 : m;
        const totalMin = validH * 60 + validM + 60;
        const endH = Math.floor(totalMin / 60) % 24;
        const endM = totalMin % 60;
        const timeEnd = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

        // Alokasikan ke psikolog aktif kantor yang sama atau psikolog aktif yang tersedia
        const allPsychologists = db.getProfiles().filter((u) => u.role === 'psikolog' && u.status_akun === 'aktif');
        const matchedPsi = allPsychologists.find((u) => u.kantor_id === currentUser.kantor_id) || allPsychologists[0];
        const assignedPsychologistId = matchedPsi ? matchedPsi.id : '';

        const newReq: CounselingRequest = {
          id: `req_${Date.now()}`,
          kode_pengajuan: `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          pegawai_id: currentUser.id,
          kantor_id: currentUser.kantor_id || null,
          biro_id: currentUser.biro_id || null,
          tanggal_diinginkan: tanggalDiinginkan,
          jam_diinginkan: jamDiinginkan,
          metode,
          kategori_keluhan_id: kategoriId,
          tingkat_urgensi_id: urgensiId,
          deskripsi_keluhan: deskripsiKeluhan,
          custom_data: customData,
          status: 'menunggu',
          created_at: new Date().toISOString(),
        };

        db.saveRequest(newReq);

        // Langsung daftarkan ke tabel Sesi & Kalender dengan status 'menunggu_konfirmasi'
        const newSession: Session = {
          id: `ses_${Date.now()}`,
          kode_sesi: `SES-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          request_id: newReq.id,
          pegawai_id: currentUser.id,
          psikolog_id: assignedPsychologistId,
          kantor_id: currentUser.kantor_id || null,
          biro_id: currentUser.biro_id || null,
          tanggal: tanggalDiinginkan,
          jam_mulai: jamDiinginkan,
          jam_selesai: timeEnd,
          durasi_menit: 60,
          metode,
          platform_online: metode === 'online' ? 'Google Meet BASARNAS' : undefined,
          link_meeting: metode === 'online' ? 'https://meet.google.com/sar-konseling' : undefined,
          lokasi_offline: metode === 'offline' ? (currentUser.unit_kerja || 'Kantor SAR') : undefined,
          ruangan: metode === 'offline' ? 'Ruang Konseling & Relaksasi SAR' : undefined,
          status: 'menunggu_konfirmasi',
          catatan_admin: `Diajukan oleh ${currentUser.nama_lengkap} (${newReq.kode_pengajuan})`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveSession(newSession);
        setMyRequests(db.getRequests().filter((r) => r.pegawai_id === currentUser.id));

        // Sinkronisasi data masuk ke tabel 'sessions', 'calendar_events', dan 'counseling_requests' di Supabase
        syncSubmissionToSupabase(newReq, newSession, currentUser)
          .then((syncRes) => {
            console.info('[Supabase Sync Result]', syncRes.message);
          })
          .catch((err) => {
            console.warn('[Supabase Sync Notice]', err);
          });

        const cat = categories.find((c) => c.id === kategoriId);

        // Catat di riwayat rekam jejak pegawai
        db.saveEmployeeHistory({
          id: `hist_${Date.now()}`,
          pegawai_id: currentUser.id,
          kantor_id: currentUser.kantor_id || null,
          biro_id: currentUser.biro_id || null,
          jenis_riwayat: 'Pengajuan Konseling',
          judul: `Permohonan Konseling Baru (${newReq.kode_pengajuan})`,
          keterangan: `Kategori: ${cat?.label || 'Konseling SAR'}. Diharapkan pada ${tanggalDiinginkan} pukul ${jamDiinginkan} WIB (${metode === 'online' ? 'Daring Meet' : 'Tatap Muka'}).`,
          tanggal_kejadian: tanggalDiinginkan,
          tercatat_oleh: currentUser.nama_lengkap,
          created_at: new Date().toISOString(),
        });

        // Catat di log audit aktivitas
        db.logActivity({
          actor: currentUser,
          section: 'PENGAJUAN_PEGAWAI',
          action: 'AJUKAN_KONSELING',
          keterangan: `Mengajukan permohonan konseling baru (${newReq.kode_pengajuan}) kategori "${cat?.label || 'Konseling'}" untuk tanggal ${tanggalDiinginkan} pukul ${jamDiinginkan} WIB (Masuk Jadwal & Kalender)`,
          new_value: { kode: newReq.kode_pengajuan, sesi: newSession.kode_sesi, tanggal: tanggalDiinginkan, metode },
        });

        // Kirim notifikasi ke pegawai dan seluruh admin hierarki terkait yang aktif
        const adminRecipients = db
          .getProfiles()
          .filter(
            (p) =>
              p.status_akun === 'aktif' &&
              (p.role === 'super_admin' ||
                (p.role === 'admin_kantor' && p.kantor_id === currentUser.kantor_id) ||
                (p.role === 'admin_biro' && p.biro_id === currentUser.biro_id))
          )
          .map((p) => ({ userId: p.id, role: p.role, phone: p.no_wa }));

        triggerNotify(
          'pengajuan_dibuat',
          {
            nama_pegawai: currentUser.nama_lengkap,
            kode_pengajuan: newReq.kode_pengajuan,
            kategori_keluhan: cat?.label,
          },
          [
            { userId: currentUser.id, role: 'pegawai', phone: currentUser.no_wa },
            ...(adminRecipients.length > 0 ? adminRecipients : [{ userId: 'user-admin-01', role: 'super_admin' as const }]),
          ]
        );

        setIsSubmitting(false);
        setDeskripsiKeluhan('');
        setActiveTab('riwayat');
      },
    });
  };

  const requestColumns: ColumnDef<CounselingRequest>[] = [
    {
      key: 'kode_pengajuan',
      header: 'KODE',
      className: 'font-mono text-xs font-semibold text-slate-700',
    },
    {
      key: 'kategori_keluhan',
      header: 'KATEGORI KELUHAN',
      render: (r) => (
        <span className="font-medium text-xs text-slate-800">
          {r.kategori_keluhan?.label || 'Konseling'}
        </span>
      ),
    },
    {
      key: 'tanggal_diinginkan',
      header: 'TANGGAL',
      render: (r) => (
        <span className="text-xs text-slate-800 whitespace-nowrap">
          {new Date(r.tanggal_diinginkan).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
        </span>
      ),
    },
    {
      key: 'jam_diinginkan',
      header: 'JAM',
      render: (r) => <span className="text-xs text-slate-700 font-mono">{r.jam_diinginkan} WIB</span>,
    },
    {
      key: 'metode',
      header: 'METODE',
      render: (r) => (
        <span className="text-xs capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
          {r.metode}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      render: (r) => {
        switch (r.status) {
          case 'menunggu':
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Menunggu Konfirmasi
              </span>
            );
          case 'dikonfirmasi':
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Dikonfirmasi (Ada di Kalender)
              </span>
            );
          case 'ditolak':
            return (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                Belum Dapat Disetujui
              </span>
            );
          default:
            return <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 capitalize">{r.status}</span>;
        }
      },
    },
    {
      key: 'id',
      header: 'AKSI',
      render: (r) => (
        <div className="flex items-center gap-1.5 justify-end">
          {r.status === 'menunggu' && (
            <button
              type="button"
              onClick={() => handleCancelRequestPrompt(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-700 hover:bg-rose-50 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
              title="Batalkan & Hapus Pengajuan Konseling"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Batalkan</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Tab Navigation */}
      <div className="flex items-center gap-1 overflow-x-auto pb-2 border-b border-[#E4ECE8] text-xs sm:text-sm">
        <button
          onClick={() => setActiveTab('buat')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'buat'
              ? 'bg-[#1D9B7E] text-white shadow-xs'
              : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-slate-900'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          <span>Ajukan Konseling Baru</span>
        </button>

        <button
          onClick={() => setActiveTab('riwayat')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'riwayat'
              ? 'bg-[#1D9B7E] text-white shadow-xs'
              : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-slate-900'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Status Pengajuan ({myRequests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('catatan')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'catatan'
              ? 'bg-[#1D9B7E] text-white shadow-xs'
              : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-slate-900'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Catatan & Saran Psikolog ({visibleNotes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('rujukan')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'rujukan'
              ? 'bg-[#1D9B7E] text-white shadow-xs'
              : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-slate-900'
          }`}
        >
          <Shield className="h-4 w-4" />
          <span>Surat Rujukan Medis ({myReferrals.length})</span>
        </button>
      </div>

      {/* TAB 1: FORM PENGAJUAN BARU */}
      {activeTab === 'buat' && (
        <form onSubmit={handleSubmit} className="p-6 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-4 text-xs sm:text-sm">
          <div className="border-b border-[#E4ECE8] pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Formulir Pengajuan Konseling Psikologis BASARNAS
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Data keluhan Anda bersifat RAHASIA dan hanya dapat diakses oleh Administrator Kepegawaian dan Psikolog yang bertugas.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-gray-700 mb-1">
                Kategori Keluhan Utama <span className="text-rose-500">*</span>
              </label>
              <select
                value={kategoriId}
                onChange={(e) => setKategoriId(e.target.value)}
                required
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Tingkat Urgensi Intervensi
              </label>
              <select
                value={urgensiId}
                onChange={(e) => setUrgensiId(e.target.value)}
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              >
                {urgencies.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Perkiraan Tanggal yang Diinginkan
              </label>
              <input
                type="date"
                value={tanggalDiinginkan}
                onChange={(e) => setTanggalDiinginkan(e.target.value)}
                required
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Waktu yang Nyaman (Jam)
              </label>
              <input
                type="time"
                value={jamDiinginkan}
                onChange={(e) => setJamDiinginkan(e.target.value)}
                required
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1.5">
                Pilihan Metode Konsultasi
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMetode('online')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    metode === 'online'
                      ? 'border-[#1D9B7E] bg-[#EAF7F2] text-emerald-800'
                      : 'border-[#E4ECE8] hover:bg-[#F7FBF9] text-slate-600'
                  }`}
                >
                  <Video className="h-4 w-4" />
                  <span>Online (Google Meet / Zoom)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMetode('offline')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    metode === 'offline'
                      ? 'border-[#1D9B7E] bg-[#EAF7F2] text-emerald-800'
                      : 'border-[#E4ECE8] hover:bg-[#F7FBF9] text-slate-600'
                  }`}
                >
                  <MapPin className="h-4 w-4" />
                  <span>Offline (Tatap Muka di Ruangan Konseling)</span>
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">
                Deskripsi Kondisi / Keluhan yang Dirasakan <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={deskripsiKeluhan}
                onChange={(e) => setDeskripsiKeluhan(e.target.value)}
                placeholder="Ceritakan secara singkat kondisi emosi, kilas balik memori operasi SAR, pola tidur, atau tekanan kerja yang sedang dialami..."
                required
                className="w-full px-3 py-2 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl outline-none focus:border-emerald-700 focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Form Builder Dynamic Fields */}
          <DynamicFormRenderer
            fields={customFields}
            values={customData}
            onChange={handleCustomFieldChange}
            currentUserRole="pegawai"
          />

          <div className="flex justify-end pt-3 border-t border-[#E4ECE8]">
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Mengirimkan...' : 'Kirim Permohonan Konseling'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: RIWAYAT STATUS PENGAJUAN */}
      {activeTab === 'riwayat' && (
        <div className="space-y-4">
          <DataTable
            data={myRequests}
            columns={requestColumns}
            searchPlaceholder="Cari riwayat pengajuan Anda..."
          />
        </div>
      )}

      {/* TAB 3: CATATAN & REKOMENDASI PSIKOLOG */}
      {activeTab === 'catatan' && (
        <div className="space-y-4">
          {visibleNotes.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] text-xs text-slate-400">
              Belum ada catatan atau rekomendasi psikolog yang dipublikasikan untuk Anda.
            </div>
          ) : (
            visibleNotes.map((note) => (
              <div
                key={note.id}
                className="p-5 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-3 text-xs sm:text-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4ECE8] pb-2.5">
                  <div>
                    <h4 className="font-bold text-slate-900">
                      Rekomendasi dari {note.psikolog?.nama_lengkap}
                    </h4>
                    <span className="text-slate-400 text-xs">
                      Sesi: {note.session?.kode_sesi} • Tanggal: {note.session?.tanggal}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#EAF7F2] text-emerald-800 border border-emerald-200">
                    Rekomendasi Kesiapan Mental
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8] text-slate-700 leading-relaxed italic">
                  "{note.rekomendasi || 'Tetap lakukan relaksasi mandiri secara berkala.'}"
                </div>

                {note.tindakan_lanjutan && (
                  <p className="text-xs text-slate-500">
                    <b>Tindak Lanjut Disarankan:</b> {note.tindakan_lanjutan}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: SURAT RUJUKAN RESMI */}
      {activeTab === 'rujukan' && (
        <div className="space-y-4">
          {myReferrals.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] text-xs text-slate-400">
              Tidak ada surat rujukan medis eksternal yang diterbitkan untuk akun Anda.
            </div>
          ) : (
            myReferrals.map((ref) => (
              <div
                key={ref.id}
                className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 text-xs sm:text-sm"
              >
                <div className="min-w-0">
                  <span className="font-mono text-xs text-slate-500 block">{ref.nomor_surat}</span>
                  <h4 className="font-bold text-slate-900 mt-0.5">
                    {ref.jenis_rujukan}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Tujuan: <b>{ref.tujuan_rujukan}</b> • Status:{' '}
                    <span className="text-emerald-800 font-bold bg-[#EAF7F2] px-2 py-0.5 rounded-md border border-emerald-200">
                      {ref.status.replace('_', ' ')}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openReferralModal(ref)}
                  className="inline-flex items-center self-start sm:self-auto gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer shrink-0"
                  title="Baca & Unduh Surat Rujukan Resmi"
                >
                  <FileText className="h-4 w-4" />
                  <span>Baca & Unduh Surat</span>
                </button>
              </div>
            ))
          )}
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

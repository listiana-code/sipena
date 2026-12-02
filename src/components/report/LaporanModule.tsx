// ====================================================================
// MODUL LAPORAN PSIKOLOGIS & KLINIS (ADMIN & PSIKOLOG)
// Pembuatan laporan oleh psikolog & peninjauan arsip resmi oleh admin
// ====================================================================

import React, { useState, useMemo } from 'react';
import {
  FileText,
  Plus,
  Eye,
  Trash2,
  Edit,
  Download,
  Printer,
  CheckCircle2,
  X,
  Calendar,
  Building2,
  User,
  Shield,
  FileCheck,
} from 'lucide-react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { ConfirmModal } from '../common/ConfirmModal';
import { Report, UserProfile, Session } from '../../lib/types';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';

export const LaporanModule: React.FC = () => {
  const { currentRole, currentUser, selectedKantorFilter } = useApp();

  // State Modal Konfirmasi Terpadu Anti-Kesalahan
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

  const [dataVersion, setDataVersion] = useState(0);
  const reports = React.useMemo(
    () => db.getScopedReports(currentUser, selectedKantorFilter),
    [currentUser?.id, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, dataVersion]
  );

  // Master Data Sesuai Wilayah Kerja
  const scopedProfiles = db.getScopedProfiles(currentUser, selectedKantorFilter);
  const employees = scopedProfiles.filter((p) => p.role === 'pegawai' && p.status_akun === 'aktif');
  const psychologists = db.getProfiles().filter((p) => p.role === 'psikolog' && p.status_akun === 'aktif');
  const allSessions = db.getScopedSessions(currentUser, selectedKantorFilter);

  // State Modal Detail / Lembar Laporan
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);

  // State Modal Buat / Edit Laporan (Khusus Psikolog)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);

  // Form Fields
  const [judul, setJudul] = useState('');
  const [nomorLaporan, setNomorLaporan] = useState('');
  const [jenisLaporan, setJenisLaporan] = useState('Laporan Evaluasi Konseling');
  const [selectedPegawaiId, setSelectedPegawaiId] = useState(employees[0]?.id || '');
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [periodeMulai, setPeriodeMulai] = useState(() => new Date().toISOString().split('T')[0]);
  const [periodeSelesai, setPeriodeSelesai] = useState(() => new Date().toISOString().split('T')[0]);
  const [deskripsi, setDeskripsi] = useState('');
  const [hasilObservasi, setHasilObservasi] = useState('');
  const [kesimpulanRekomendasi, setKesimpulanRekomendasi] = useState('');
  const [statusLaporan, setStatusLaporan] = useState<'draft' | 'diunggah'>('diunggah');

  // Filtered reports berdasarkan role
  const displayedReports = useMemo(() => {
    if (currentRole === 'psikolog') {
      return reports.filter((r) => r.psikolog_id === currentUser.id);
    }
    return reports;
  }, [reports, currentRole, currentUser.id]);

  const refreshData = () => {
    setDataVersion((v) => v + 1);
  };

  const handleOpenAdd = () => {
    setEditingReportId(null);
    setNomorLaporan(`LAP-PSI/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`);
    setJudul('');
    setJenisLaporan('Laporan Evaluasi Konseling');
    setSelectedPegawaiId(employees[0]?.id || '');
    setSelectedSessionId('');
    setPeriodeMulai(new Date().toISOString().split('T')[0]);
    setPeriodeSelesai(new Date().toISOString().split('T')[0]);
    setDeskripsi('');
    setHasilObservasi('');
    setKesimpulanRekomendasi('');
    setStatusLaporan('diunggah');
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (rep: Report) => {
    setEditingReportId(rep.id);
    setNomorLaporan(rep.nomor_laporan || `LAP-PSI/${new Date().getFullYear()}/100`);
    setJudul(rep.judul);
    setJenisLaporan(rep.jenis_laporan);
    setSelectedPegawaiId(rep.pegawai_id || employees[0]?.id || '');
    setSelectedSessionId(rep.session_id || '');
    setPeriodeMulai(rep.periode_mulai || new Date().toISOString().split('T')[0]);
    setPeriodeSelesai(rep.periode_selesai || new Date().toISOString().split('T')[0]);
    setDeskripsi(rep.deskripsi || '');
    setHasilObservasi(rep.hasil_observasi || '');
    setKesimpulanRekomendasi(rep.kesimpulan_rekomendasi || '');
    setStatusLaporan(rep.status === 'draft' ? 'draft' : 'diunggah');
    setIsFormModalOpen(true);
  };

  const handleSaveReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judul.trim()) {
      setConfirmModal({
        isOpen: true,
        title: 'Formulir Belum Lengkap',
        message: 'Judul laporan tidak boleh kosong. Harap isi judul laporan evaluasi klinis.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    if (!selectedPegawaiId) {
      setConfirmModal({
        isOpen: true,
        title: 'Data Pegawai Belum Dipilih',
        message: 'Harap pastikan data Personel / Pegawai sudah terdaftar dan dipilih sebelum menerbitkan laporan.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    const confirmRepMsg = editingReportId
      ? `Apakah Anda yakin ingin menyimpan perubahan data laporan "${judul.trim()}"?`
      : `Apakah Anda yakin ingin menerbitkan laporan klinis "${judul.trim()}" dan menyerahkannya ke Administrator?`;

    setConfirmModal({
      isOpen: true,
      title: editingReportId ? 'Simpan Perubahan Laporan' : 'Terbitkan Laporan Klinis',
      message: confirmRepMsg,
      confirmLabel: editingReportId ? 'Ya, Simpan Perubahan' : 'Ya, Terbitkan Laporan',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        const payload: Report = {
          id: editingReportId || `rep_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          nomor_laporan: nomorLaporan || `LAP-PSI/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`,
          judul: judul.trim(),
          jenis_laporan: jenisLaporan,
          pegawai_id: selectedPegawaiId,
          psikolog_id: currentUser.id,
          session_id: selectedSessionId || undefined,
          periode_mulai: periodeMulai,
          periode_selesai: periodeSelesai,
          deskripsi: deskripsi.trim(),
          hasil_observasi: hasilObservasi.trim(),
          kesimpulan_rekomendasi: kesimpulanRekomendasi.trim(),
          status: statusLaporan,
          created_at: editingReportId
            ? reports.find((r) => r.id === editingReportId)?.created_at || new Date().toISOString()
            : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        db.saveReport(payload);
        db.logActivity({
          actor: currentUser,
          section: 'LAPORAN_KLINIS',
          action: editingReportId ? 'UBAH_LAPORAN' : 'TAMBAH_LAPORAN',
          keterangan: editingReportId
            ? `Memperbarui data laporan klinis (${payload.nomor_laporan}) "${payload.judul}"`
            : `Menerbitkan laporan psikologi klinis baru (${payload.nomor_laporan}) "${payload.judul}"`,
          new_value: { id: payload.id, nomor: payload.nomor_laporan, judul: payload.judul, status: payload.status },
        });
        refreshData();
        setIsFormModalOpen(false);
      },
    });
  };

  const handleDeleteReport = (rep: Report) => {
    setConfirmModal({
      isOpen: true,
      title: 'Hapus Laporan Klinis',
      message: `Apakah Anda yakin ingin menghapus laporan "${rep.judul}" (${rep.nomor_laporan}) secara permanen? Data yang telah dihapus tidak dapat dipulihkan.`,
      confirmLabel: 'Ya, Hapus Laporan',
      cancelLabel: 'Batal',
      variant: 'danger',
      onConfirm: () => {
        db.deleteReport(rep.id);
        db.logActivity({
          actor: currentUser,
          section: 'LAPORAN_KLINIS',
          action: 'HAPUS_LAPORAN',
          keterangan: `Menghapus laporan klinis (${rep.nomor_laporan}) "${rep.judul}" secara permanen`,
          new_value: { id: rep.id, nomor: rep.nomor_laporan, judul: rep.judul },
        });
        refreshData();
      },
    });
  };

  const handleMarkAsReviewed = (rep: Report) => {
    setConfirmModal({
      isOpen: true,
      title: 'Verifikasi Peninjauan Laporan',
      message: `Apakah Anda yakin ingin menandai laporan "${rep.nomor_laporan || rep.judul}" sebagai telah ditinjau dan terverifikasi? Angka notifikasi di menu kiri akan otomatis diperbarui.`,
      confirmLabel: 'Ya, Tandai Ditinjau',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        rep.status = 'ditinjau';
        db.saveReport(rep);
        db.logActivity({
          actor: currentUser,
          section: 'LAPORAN_KLINIS',
          action: 'VERIFIKASI_LAPORAN',
          keterangan: `Memverifikasi dan menandai laporan klinis (${rep.nomor_laporan || rep.judul}) sebagai telah ditinjau`,
          new_value: { id: rep.id, nomor: rep.nomor_laporan, status: 'ditinjau' },
        });
        refreshData();
        window.dispatchEvent(new CustomEvent('basarnas_report_updated', { detail: rep }));
        if (selectedReport?.id === rep.id) {
          setSelectedReport({ ...rep });
        }
      },
    });
  };

  const handleMarkAllReviewed = () => {
    const unreviewed = displayedReports.filter((r) => r.status === 'diunggah');
    if (unreviewed.length === 0) return;

    setConfirmModal({
      isOpen: true,
      title: 'Tandai Semua Laporan Telah Ditinjau',
      message: `Apakah Anda yakin ingin menandai seluruh ${unreviewed.length} laporan klinis yang belum ditinjau sebagai selesai ditinjau? Angka notifikasi merah di menu kiri akan langsung hilang.`,
      confirmLabel: 'Ya, Tandai Semua Selesai',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        unreviewed.forEach((r) => {
          r.status = 'ditinjau';
          db.saveReport(r);
        });
        db.logActivity({
          actor: currentUser,
          section: 'LAPORAN_KLINIS',
          action: 'VERIFIKASI_SEMUA_LAPORAN',
          keterangan: `Menandai ${unreviewed.length} laporan klinis sebagai telah selesai ditinjau`,
          new_value: { jumlah: unreviewed.length },
        });
        refreshData();
        window.dispatchEvent(new CustomEvent('basarnas_report_updated'));
      },
    });
  };

  const handleOpenPreview = (rep: Report) => {
    // Jika dibuka oleh Admin/Super Admin dan status masih 'diunggah' (belum ditinjau),
    // otomatis tandai sebagai 'ditinjau' karena admin telah membuka dan membaca laporan tersebut.
    if (['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentRole) && rep.status === 'diunggah') {
      rep.status = 'ditinjau';
      db.saveReport(rep);
      db.logActivity({
        actor: currentUser,
        section: 'LAPORAN_KLINIS',
        action: 'LIHAT_LAPORAN',
        keterangan: `Membuka dan melihat lembar laporan klinis (${rep.nomor_laporan || rep.judul})`,
        new_value: { id: rep.id, nomor: rep.nomor_laporan, status: 'ditinjau' },
      });
      refreshData();
      window.dispatchEvent(new CustomEvent('basarnas_report_updated', { detail: rep }));
    }

    setSelectedReport({ ...rep });
    setIsPreviewModalOpen(true);
  };

  // Filter facets
  const psychologistFilterOptions = psychologists.map((p) => ({
    label: p.nama_lengkap,
    value: p.id,
  }));

  const jenisFilterOptions = [
    { label: 'Laporan Evaluasi Konseling', value: 'Laporan Evaluasi Konseling' },
    { label: 'Laporan Kebugaran Mental Personel', value: 'Laporan Kebugaran Mental Personel' },
    { label: 'Laporan Pendampingan Pasca Operasi SAR', value: 'Laporan Pendampingan Pasca Operasi SAR' },
    { label: 'Laporan Triwulan Resiliensi Unit', value: 'Laporan Triwulan Resiliensi Unit' },
    { label: 'Laporan Rujukan Psikiatri', value: 'Laporan Rujukan Psikiatri' },
  ];

  // Columns definition (rapi, terorganisir & responsif)
  const columns: ColumnDef<Report>[] = [
    {
      key: 'judul',
      header: 'DOKUMEN & JUDUL LAPORAN',
      sortable: true,
      render: (r) => (
        <div className="min-w-0 py-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
            <span>{r.nomor_laporan || '-'}</span>
            <span className="text-slate-300">·</span>
            <span className="text-emerald-700 font-semibold">{r.jenis_laporan}</span>
          </div>
          <div className="font-bold text-slate-900 leading-snug line-clamp-1 mt-0.5" title={r.judul}>
            {r.judul}
          </div>
        </div>
      ),
    },
    {
      key: 'pegawai',
      header: 'PERSONEL & UNIT KERJA',
      sortable: true,
      render: (r) => (
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 text-xs sm:text-sm truncate max-w-[200px]">
            {r.pegawai?.nama_lengkap || '-'}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-mono mt-0.5">
            <span>{r.pegawai?.nip || '-'}</span>
            <span className="text-slate-300">·</span>
            <span className="font-sans text-slate-600 truncate max-w-[150px]">{r.pegawai?.unit_kerja || '-'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'psikolog',
      header: 'PSIKOLOG & TANGGAL',
      sortable: true,
      render: (r: Report) => (
        <div className="min-w-0">
          <div className="font-semibold text-teal-800 text-xs truncate max-w-[180px]">
            {r.psikolog?.nama_lengkap || '-'}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {new Date(r.created_at).toLocaleDateString('id-ID', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      render: (r) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold capitalize whitespace-nowrap border ${
            r.status === 'ditinjau'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : r.status === 'diunggah'
              ? 'bg-blue-50 text-blue-800 border-blue-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              r.status === 'ditinjau' ? 'bg-emerald-600' : r.status === 'diunggah' ? 'bg-blue-600' : 'bg-amber-600'
            }`}
          />
          {r.status === 'ditinjau' ? 'Ditinjau' : r.status === 'diunggah' ? 'Diserahkan' : 'Draft'}
        </span>
      ),
    },
    {
      key: 'aksi',
      header: 'AKSI',
      align: 'center',
      render: (r) => (
        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => handleOpenPreview(r)}
            className="inline-flex items-center gap-1 bg-[#F7FBF9] hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            title="Lihat Lembar Laporan Lengkap"
          >
            <Eye className="h-3.5 w-3.5 text-emerald-700" />
            <span>Lihat</span>
          </button>

          {currentRole === 'psikolog' && (
            <>
              <button
                type="button"
                onClick={() => handleOpenEdit(r)}
                className="inline-flex items-center gap-1 bg-[#12382F] hover:bg-[#0D2B24] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-2xs transition-colors cursor-pointer"
                title="Edit Laporan"
              >
                <Edit className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteReport(r)}
                className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                title="Hapus Laporan"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus</span>
              </button>
            </>
          )}

          {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentRole) && r.status === 'diunggah' && (
            <button
              type="button"
              onClick={() => handleMarkAsReviewed(r)}
              className="inline-flex items-center gap-1 bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg shadow-2xs transition-colors cursor-pointer"
              title="Tandai Laporan Telah Selesai Ditinjau"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Tinjau</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-700" />
            <span>
              {currentRole === 'psikolog'
                ? 'Laporan Konseling & Evaluasi Psikologis'
                : 'Arsip Laporan Psikologis Personel SAR'}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {currentRole === 'psikolog'
              ? 'Penyusunan berkas evaluasi klinis dan catatan pemulihan kesiapan mental personel untuk dilaporkan ke Administrator.'
              : 'Pusat peninjauan dan arsip laporan klinis psikologi yang diajukan oleh para psikolog pendamping.'}
          </p>
        </div>

        {currentRole === 'psikolog' ? (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="h-10 inline-flex items-center gap-1.5 bg-[#1D9B7E] hover:bg-[#157D65] text-white px-4 rounded-xl font-bold text-xs shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Buat Laporan Baru</span>
          </button>
        ) : (
          displayedReports.some((r) => r.status === 'diunggah') && (
            <button
              type="button"
              onClick={handleMarkAllReviewed}
              className="h-10 inline-flex items-center gap-1.5 bg-[#1D9B7E] hover:bg-[#157D65] text-white px-4 rounded-xl font-bold text-xs shadow-2xs transition-colors cursor-pointer"
              title="Tandai seluruh laporan klinis yang masuk sebagai selesai ditinjau"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Tandai Semua Ditinjau ({displayedReports.filter((r) => r.status === 'diunggah').length})</span>
            </button>
          )
        )}
      </div>

      {/* Reusable DataTable dengan Kisi & Toolbar Presisi */}
      <DataTable
        data={displayedReports}
        columns={columns}
        searchPlaceholder="Cari nomor laporan, judul, atau nama pegawai..."
        searchKeys={['nomor_laporan', 'judul', 'jenis_laporan']}
        filters={[
          ...(['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentRole)
            ? [
                {
                  key: 'psikolog_id',
                  label: 'Semua Psikolog',
                  options: psychologistFilterOptions,
                },
              ]
            : []),
          {
            key: 'jenis_laporan',
            label: 'Semua Jenis Laporan',
            options: jenisFilterOptions,
          },
        ]}
      />

      {/* ==================================================================== */}
      {/* MODAL BUAT / EDIT LAPORAN OLEH PSIKOLOG */}
      {/* ==================================================================== */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50">
          <div className="w-full max-w-3xl max-h-[92vh] bg-white rounded-2xl shadow-xl border border-[#E4ECE8] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-5 bg-[#F7FBF9] border-b border-[#E4ECE8] flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingReportId ? 'Edit Laporan Psikologi' : 'Buat Laporan Psikologi Baru'}
                </h3>
                <p className="text-xs text-slate-500">
                  Dokumen laporan klinis resmi yang akan diserahkan dan dibaca oleh Administrator SAR
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveReport} className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor Laporan
                  </label>
                  <input
                    type="text"
                    value={nomorLaporan}
                    onChange={(e) => setNomorLaporan(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jenis Laporan
                  </label>
                  <select
                    value={jenisLaporan}
                    onChange={(e) => setJenisLaporan(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors cursor-pointer"
                  >
                    <option value="Laporan Evaluasi Konseling">Laporan Evaluasi Konseling</option>
                    <option value="Laporan Kebugaran Mental Personel">Laporan Kebugaran Mental Personel</option>
                    <option value="Laporan Pendampingan Pasca Operasi SAR">Laporan Pendampingan Pasca Operasi SAR</option>
                    <option value="Laporan Triwulan Resiliensi Unit">Laporan Triwulan Resiliensi Unit</option>
                    <option value="Laporan Rujukan Psikiatri">Laporan Rujukan Psikiatri</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Judul Laporan Resmi
                </label>
                <input
                  type="text"
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder="Contoh: Laporan Evaluasi Pemulihan Mental Rescuer Pasca Operasi Longsor"
                  required
                  className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Personel / Pegawai Terkait
                  </label>
                  <select
                    value={selectedPegawaiId}
                    onChange={(e) => setSelectedPegawaiId(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors cursor-pointer"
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
                    Sesi Konseling Terkait (Opsional)
                  </label>
                  <select
                    value={selectedSessionId}
                    onChange={(e) => setSelectedSessionId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors cursor-pointer"
                  >
                    <option value="">-- Tidak Terikat Sesi Tertentu --</option>
                    {allSessions
                      .filter((s) => s.psikolog_id === currentUser.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.kode_sesi} • {s.tanggal} ({s.pegawai?.nama_lengkap})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Periode Observasi Mulai
                  </label>
                  <input
                    type="date"
                    value={periodeMulai}
                    onChange={(e) => setPeriodeMulai(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Periode Observasi Selesai
                  </label>
                  <input
                    type="date"
                    value={periodeSelesai}
                    onChange={(e) => setPeriodeSelesai(e.target.value)}
                    required
                    className="w-full h-10 px-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ringkasan / Latar Belakang Masalah
                </label>
                <textarea
                  rows={2}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Uraikan peristiwa operasi yang memicu keluhan, frekuensi penugasan, atau kondisi awal personel..."
                  className="w-full p-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Hasil Pemeriksaan & Observasi Klinis
                </label>
                <textarea
                  rows={3}
                  value={hasilObservasi}
                  onChange={(e) => setHasilObservasi(e.target.value)}
                  placeholder="Catatan psikologis mengenai status afek, respon kognitif, tingkat kecemasan/burnout, stabilitas emosi, dan dinamika pemulihan..."
                  required
                  className="w-full p-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kesimpulan & Rekomendasi Kedinasan
                </label>
                <textarea
                  rows={3}
                  value={kesimpulanRekomendasi}
                  onChange={(e) => setKesimpulanRekomendasi(e.target.value)}
                  placeholder="Rekomendasi kesiapan tugas (fit to duty), kebutuhan rotasi istirahat, sesi pendampingan lanjutan, atau rujukan medis spesialis..."
                  required
                  className="w-full p-3 bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>

              <div className="p-3.5 bg-[#F7FBF9] rounded-xl border border-[#E4ECE8]">
                <span className="block text-xs font-bold text-slate-700 mb-1.5">
                  Status Penyerahan Laporan
                </span>
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="status_laporan"
                      value="diunggah"
                      checked={statusLaporan === 'diunggah'}
                      onChange={() => setStatusLaporan('diunggah')}
                      className="text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Resmi Diserahkan (Admin dapat membaca langsung)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="status_laporan"
                      value="draft"
                      checked={statusLaporan === 'draft'}
                      onChange={() => setStatusLaporan('draft')}
                      className="text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Simpan Sebagai Draf (Belum diserahkan)</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E4ECE8] shrink-0">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E4ECE8] bg-white text-slate-700 text-xs font-semibold hover:bg-[#EFF8F4] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-bold shadow-2xs cursor-pointer transition-colors"
                >
                  Simpan & Terbitkan Laporan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL LEMBAR LAPORAN RESMI BASARNAS (DIBACA ADMIN & PSIKOLOG) */}
      {/* ==================================================================== */}
      {isPreviewModalOpen && selectedReport && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 overscroll-contain">
          <div className="w-full max-w-4xl max-h-[92dvh] bg-white rounded-2xl shadow-xl border border-[#E4ECE8] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Topbar Actions */}
            <div className="p-3 sm:p-4 bg-[#12382F] border-b border-[#1E4D42] text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                <span className="text-xs sm:text-sm font-bold truncate">
                  Lembar Laporan Evaluasi Psikologis Resmi BASARNAS
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
                  title="Cetak Laporan"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak / PDF</span>
                </button>
                {['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentRole) && selectedReport.status === 'diunggah' && (
                  <button
                    type="button"
                    onClick={() => handleMarkAsReviewed(selectedReport)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Tandai Selesai Ditinjau</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Tutup pratinjau laporan"
                  onClick={() => setIsPreviewModalOpen(false)}
                  className="p-2 sm:p-1.5 rounded-xl text-emerald-100/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Document Printable Body */}
            <div className="p-4 sm:p-10 overflow-y-auto overscroll-contain space-y-6 flex-1 bg-white text-slate-900">
              {/* Kop Surat Resmi */}
              <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
                <div className="text-xs font-extrabold tracking-widest uppercase text-slate-800">
                  BADAN NASIONAL PENCARIAN DAN PERTOLONGAN (BASARNAS)
                </div>
                <div className="text-sm sm:text-base font-black tracking-tight text-slate-900 uppercase">
                  LAYANAN DUKUNGAN PSIKOLOGIS & KESEHATAN MENTAL PERSONEL SAR
                </div>
                <div className="text-[11px] text-slate-500">
                  Jl. Angkasa Blok B.15 Kav. 2-3, Kemayoran, Jakarta Pusat 10610 • Emergency Call 115
                </div>
              </div>

              {/* Title & Metadata */}
              <div className="text-center space-y-1">
                <h3 className="text-sm sm:text-base font-black uppercase text-slate-900 underline underline-offset-4">
                  {selectedReport.judul}
                </h3>
                <div className="text-xs font-mono font-bold text-slate-600">
                  Nomor: {selectedReport.nomor_laporan || '-'}
                </div>
                <div className="text-xs text-slate-500">
                  Jenis Dokumen: <span className="font-semibold text-slate-800">{selectedReport.jenis_laporan}</span>
                </div>
              </div>

              {/* Identity Grids */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="space-y-1.5">
                  <div className="font-bold text-slate-900 border-b border-slate-200 pb-1 flex items-center gap-1.5 text-teal-800">
                    <User className="h-3.5 w-3.5" />
                    <span>IDENTITAS PERSONEL DIPERIKSA</span>
                  </div>
                  <div><span className="text-slate-500">Nama:</span> <b className="text-slate-900">{selectedReport.pegawai?.nama_lengkap || '-'}</b></div>
                  <div><span className="text-slate-500">NIP:</span> <span className="font-mono text-slate-700">{selectedReport.pegawai?.nip || '-'}</span></div>
                  <div><span className="text-slate-500">Jabatan:</span> <span className="text-slate-800">{selectedReport.pegawai?.jabatan || '-'}</span></div>
                  <div><span className="text-slate-500">Unit Kerja:</span> <span className="text-slate-800">{selectedReport.pegawai?.unit_kerja || '-'}</span></div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-slate-900 border-b border-slate-200 pb-1 flex items-center gap-1.5 text-teal-800">
                    <Shield className="h-3.5 w-3.5" />
                    <span>PSIKOLOG PENANGGUNG JAWAB</span>
                  </div>
                  <div><span className="text-slate-500">Psikolog:</span> <b className="text-slate-900">{selectedReport.psikolog?.nama_lengkap || '-'}</b></div>
                  <div><span className="text-slate-500">Spesialisasi:</span> <span className="text-slate-800">{selectedReport.psikolog?.spesialisasi || 'Psikologi Klinis & Trauma SAR'}</span></div>
                  <div><span className="text-slate-500">Periode Evaluasi:</span> <span className="text-slate-800">{selectedReport.periode_mulai || '-'} s/d {selectedReport.periode_selesai || '-'}</span></div>
                  <div>
                    <span className="text-slate-500">Status Dokumen:</span>{' '}
                    <span className="font-bold uppercase text-emerald-700">
                      {selectedReport.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Uraian 1: Latar Belakang */}
              {selectedReport.deskripsi && (
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold uppercase text-slate-900 border-b border-slate-200 pb-1">
                    I. Latar Belakang & Keluhan Operasional
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {selectedReport.deskripsi}
                  </p>
                </div>
              )}

              {/* Uraian 2: Hasil Pemeriksaan Klinis */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase text-slate-900 border-b border-slate-200 pb-1">
                  II. Hasil Observasi & Pemeriksaan Mental
                </h4>
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                  {selectedReport.hasil_observasi || 'Tidak ada catatan observasi khusus.'}
                </div>
              </div>

              {/* Uraian 3: Kesimpulan & Rekomendasi Kedinasan */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold uppercase text-slate-900 border-b border-slate-200 pb-1">
                  III. Kesimpulan & Rekomendasi Kedinasan
                </h4>
                <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-950 leading-relaxed whitespace-pre-line font-medium">
                  {selectedReport.kesimpulan_rekomendasi || 'Personel direkomendasikan menjalankan tugas dengan supervisi rutin.'}
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-center gap-6">
                <div>
                  <div className="text-slate-500">Mengetahui,</div>
                  <div className="font-bold text-slate-800">Administrator Kepegawaian SAR</div>
                  <div className="h-16 flex items-center justify-center">
                    <span className="text-[10px] text-slate-400 italic">[Tanda Tangan Elektronik]</span>
                  </div>
                  <div className="font-semibold text-slate-900">
                    {db.getProfiles().find((p) => p.role === 'super_admin')?.nama_lengkap || 'Koordinator Layanan Konseling BASARNAS'}
                  </div>
                </div>

                <div>
                  <div className="text-slate-500">
                    Jakarta, {new Date(selectedReport.created_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                  </div>
                  <div className="font-bold text-slate-800">Psikolog Klinis Pemeriksa</div>
                  <div className="h-16 flex items-center justify-center">
                    <span className="text-[10px] text-emerald-700 font-bold border border-emerald-300 rounded px-2 py-1 bg-emerald-50">
                      TERVERIFIKASI
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 underline">
                    {selectedReport.psikolog?.nama_lengkap || 'Psikolog Klinis BASARNAS'}
                  </div>
                  <div className="text-[10px] text-slate-500">Psikolog Klinis BASARNAS</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

// ====================================================================
// IN-APP CONFIDENTIAL FILE VIEWER (MODAL BESAR ANIMASI)
// Watermark dinamis, zoom, navigasi halaman, proteksi privasi & tab riwayat akses
// ====================================================================

import React, { useState } from 'react';
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Clock,
  User,
  HardDrive,
  FileText,
  History,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StoredFile, FileAccessLog } from '../../lib/types';
import { db } from '../../lib/storage';
import { ConfirmModal } from '../common/ConfirmModal';

export const FileViewer: React.FC = () => {
  const { activeViewerFile, closeFileViewer, currentUser, settings } = useApp();
  const [activeTab, setActiveTab] = useState<'preview' | 'history'>('preview');
  const [zoomLevel, setZoomLevel] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 3; // Simulasi dokumen PDF multi-halaman

  if (!activeViewerFile) return null;

  const file = activeViewerFile;
  const isPdf = file.mime_type.includes('pdf');
  const isImage = file.mime_type.includes('image');

  // Security Check: Validasi hak akses berkas berdasarkan tenant dan wewenang akun
  const isAuthorizedToAccess = db.canAccessFile(currentUser, file);

  // Izin unduh: Dibatasi oleh kebijakan keamanan sistem dan otorisasi berkas
  const allowedDownloadRoles = settings.pengaturan_file?.role_dapat_mengunduh || [
    'super_admin',
    'admin_kantor',
    'admin_biro',
    'admin',
    'psikolog',
    'pegawai',
  ];
  const canDownload = isAuthorizedToAccess && allowedDownloadRoles.includes(currentUser?.role || 'pegawai');

  // Cek apakah boleh melihat tab riwayat akses
  const canViewAccessHistory =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'admin' ||
    currentUser?.role === 'admin_kantor' ||
    settings.pengaturan_file?.role_lihat_riwayat_akses?.includes(currentUser?.role || 'pegawai');

  const accessLogs = db.getFileAccessLogs(file.id);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'primary' | 'danger' | 'warning';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const handleDownload = () => {
    if (!canDownload) {
      setConfirmModal({
        isOpen: true,
        title: 'Akses Dibatasi',
        message: 'Anda tidak memiliki izin untuk mengunduh berkas ini sesuai kebijakan keamanan dan hak akses kantor.',
        confirmLabel: 'Mengerti',
        variant: 'warning',
        onConfirm: () => {},
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Konfirmasi Unduh Berkas',
      message: `Apakah Anda yakin ingin mengunduh berkas rahasia "${file.nama_file}"? Aktivitas unduhan akan dicatat pada log audit sistem.`,
      confirmLabel: 'Ya, Unduh Berkas',
      cancelLabel: 'Batal',
      variant: 'primary',
      onConfirm: () => {
        db.logFileAccess({
          file_id: file.id,
          file_name: file.nama_file,
          user_id: currentUser?.id || 'user',
          user_name: currentUser?.nama_lengkap || 'Pengguna',
          role: currentUser?.role || 'pegawai',
          aksi: 'unduh',
          ip_address: '10.20.4.15',
          user_agent: navigator.userAgent,
        });

        db.logActivity({
          actor: currentUser,
          section: 'BERKAS_DOKUMEN',
          action: 'UNDUH_DOKUMEN',
          keterangan: `Mengunduh berkas rahasia: "${file.nama_file}" (${file.jenis.toUpperCase()})`,
          new_value: { file_id: file.id, nama_file: file.nama_file, jenis: file.jenis },
        });

        // Unduhan file
        const blob = new Blob(
          [`Dokumen Konseling BASARNAS: ${file.nama_file}\nDiunduh oleh: ${currentUser?.nama_lengkap || 'Pengguna'}`],
          { type: file.mime_type || 'application/pdf' }
        );
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.nama_file;
        a.click();
        URL.revokeObjectURL(url);
      },
    });
  };

  const watermarkText = settings.pengaturan_file.watermark_aktif
    ? `DOKUMEN RAHASIA BASARNAS • ${currentUser.nama_lengkap} (${currentUser.role.toUpperCase()}) • ${new Date().toLocaleString('id-ID')}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 animate-in fade-in duration-200"
      onContextMenu={(e) => {
        if (settings.pengaturan_file.blokir_klik_kanan_viewer) {
          e.preventDefault();
        }
      }}
    >
      <div role="dialog" aria-modal="true" className="relative flex flex-col w-full max-w-5xl h-[92dvh] bg-white rounded-2xl shadow-xl overflow-hidden border border-[#E4ECE8]">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 border-b border-[#E4ECE8] bg-[#F7FBF9] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7F2] text-emerald-700 flex-shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">
                {file.nama_file}
              </h3>
              <p className="text-xs text-slate-500">
                {(file.ukuran_bytes / 1024).toFixed(1)} KB • {file.jenis.toUpperCase()}
              </p>
            </div>
          </div>

          {/* Tab Selector & Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-[#F2F7F5] border border-[#E4ECE8] p-0.5 rounded-xl text-xs font-medium">
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'preview'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Pratinjau
              </button>
              {canViewAccessHistory && (
                <button
                  onClick={() => setActiveTab('history')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <History className="h-3.5 w-3.5" />
                  Riwayat Akses ({accessLogs.length})
                </button>
              )}
            </div>

            {canDownload && (
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-medium transition-colors cursor-pointer"
                title="Unduh Dokumen"
                aria-label="Unduh Dokumen"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Unduh</span>
              </button>
            )}

            <button
              type="button"
              onClick={closeFileViewer}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-slate-700 text-xs font-bold shadow-2xs transition-colors cursor-pointer"
              title="Kembali"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-slate-600" />
              <span>Kembali</span>
            </button>

            <button
              onClick={closeFileViewer}
              aria-label="Tutup pratinjau berkas"
              className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EAF3EE] transition-colors cursor-pointer ml-auto md:ml-0"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Security Warning Notice */}
        <div className="flex items-center justify-between px-4 py-2 bg-amber-50/80 border-b border-amber-200/70 text-amber-800 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 flex-shrink-0 text-amber-600" />
            <span>Dokumen Rahasia Internal BASARNAS. Setiap akses dan interaksi Anda tercatat dalam audit log.</span>
          </div>
          <span className="hidden md:inline font-mono text-[10px] opacity-75">Penyimpanan Terenkripsi</span>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-auto overscroll-contain bg-[#F4F8F6] p-3 sm:p-6 flex items-start justify-center relative select-none">
          {!isAuthorizedToAccess ? (
            <div className="my-auto p-6 sm:p-8 max-w-md w-full bg-white rounded-2xl shadow-xl border border-rose-200 text-center space-y-3">
              <div className="h-16 w-16 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <ShieldAlert className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Akses Berkas Dibatasi</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dokumen ini berada di luar batas wilayah kantor SAR atau biro wewenang Anda. Sesuai protokol kerahasiaan medis dan data internal BASARNAS, berkas hanya dapat diakses oleh personel yang berwenang.
              </p>
            </div>
          ) : activeTab === 'preview' ? (
            <div className="relative my-auto w-full max-w-3xl min-h-[420px] sm:min-h-[500px] bg-white rounded-2xl shadow-md border border-[#E4ECE8] p-4 sm:p-8 flex flex-col justify-between overflow-hidden">
              {/* Dynamic Watermark Background */}
              {settings.pengaturan_file.watermark_aktif && (
                <div className="absolute inset-0 pointer-events-none flex flex-wrap items-center justify-center gap-16 opacity-[0.08] -rotate-12 select-none overflow-hidden">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="text-center font-mono font-bold text-sm text-gray-900">
                      {watermarkText}
                    </div>
                  ))}
                </div>
              )}

              {/* Document Header Preview */}
              <div className="relative z-10 border-b border-[#E4ECE8] pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold tracking-widest text-emerald-700 uppercase">
                      BADAN NASIONAL PENCARIAN DAN PERTOLONGAN (BASARNAS)
                    </span>
                    <h2 className="text-base font-bold text-slate-900 mt-1">
                      {file.nama_file.replace(/_/g, ' ').replace(/\.pdf$/i, '')}
                    </h2>
                  </div>
                  <div className="self-start sm:self-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EAF7F2] text-emerald-800 border border-emerald-200 text-xs font-bold shrink-0">
                    <span>DOKUMEN RESMI</span>
                  </div>
                </div>
              </div>

              {/* Document Body Simulation */}
              <div className="relative z-10 py-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed font-sans">
                <div className="p-4 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-400">Pengunggah:</span>{' '}
                      <span className="font-medium text-gray-800">{file.uploader?.nama_lengkap || 'Admin'}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Tanggal Terbit:</span>{' '}
                      <span className="font-medium text-gray-800">
                        {new Date(file.created_at).toLocaleDateString('id-ID', { dateStyle: 'long' })}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Kategori:</span>{' '}
                      <span className="font-medium text-gray-800">{file.jenis.toUpperCase()}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">ID Dokumen:</span>{' '}
                      <span className="font-mono text-gray-500">{file.drive_file_id.substring(0, 16)}...</span>
                    </div>
                  </div>
                </div>

                <p className="text-justify">
                  Dokumen ini merupakan arsip layanan dukungan kesehatan psikologis bagi personel Badan Nasional Pencarian dan Pertolongan.
                  Segala informasi medis, evaluasi emosional, rekomendasi klinis, dan riwayat tugas SAR yang tercantum di dalamnya
                  dilindungi oleh Undang-Undang dan Kode Etik Psikologi Klinis.
                </p>

                <p className="text-justify">
                  Dilarang keras menyalin, memotret, memperbanyak, atau menyebarluaskan isi dokumen ini kepada pihak ketiga
                  tanpa persetujuan tertulis dari Kepala Biro Kepegawaian dan Tim Psikolog BASARNAS.
                </p>
              </div>

              {/* Document Footer */}
              <div className="relative z-10 border-t border-gray-200 pt-4 flex items-center justify-between text-xs text-gray-400">
                <span>Halaman {currentPage} dari {totalPages}</span>
                <span className="font-mono text-[10px]">Autentikasi Digital BASARNAS</span>
              </div>
            </div>
          ) : (
            /* TAB RIWAYAT AKSES DOKUMEN */
            <div className="w-full max-w-4xl h-full bg-white rounded-2xl shadow-md border border-[#E4ECE8] overflow-hidden flex flex-col">
              <div className="p-4 border-b border-[#E4ECE8] bg-[#F7FBF9]">
                <h4 className="text-sm font-semibold text-slate-800">
                  Log Audit Akses Dokumen (Masuk & Keluar)
                </h4>
                <p className="text-xs text-slate-500">
                  Menampilkan jejak digital siapa yang mengunggah, membuka pratinjau, atau mengunduh file ini.
                </p>
              </div>

              <div className="flex-1 overflow-auto p-4 divide-y divide-[#E4ECE8]/70">
                {accessLogs.map((log) => (
                  <div key={log.id} className="py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-4 text-xs">
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold uppercase text-[10px] ${
                          log.aksi === 'unggah'
                            ? 'bg-emerald-100 text-emerald-700'
                            : log.aksi === 'unduh'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {log.aksi}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">
                          {log.user_name || 'Pengguna'} ({log.role.toUpperCase()})
                        </div>
                        <div className="text-slate-400 text-[10px]">
                          IP: {log.ip_address} • {log.user_agent ? log.user_agent.split(' ')[0] : 'Web Client'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right text-slate-500">
                      <div>{new Date(log.created_at).toLocaleDateString('id-ID')}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(log.created_at).toLocaleTimeString('id-ID')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Pagination & Zoom Toolbar */}
        {activeTab === 'preview' && (
          <div className="flex items-center justify-between px-5 py-2.5 border-t border-[#E4ECE8] bg-[#F7FBF9] text-xs">
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="p-1.5 rounded-lg bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                {currentPage} / {totalPages}
              </span>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="p-1.5 rounded-lg bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoomLevel((z) => Math.max(50, z - 10))}
                className="p-1.5 rounded-lg bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] cursor-pointer"
                title="Perkecil"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="font-mono">{zoomLevel}%</span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(200, z + 10))}
                className="p-1.5 rounded-lg bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] cursor-pointer"
                title="Perbesar"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={confirmModal.cancelLabel}
        variant={confirmModal.variant}
        onConfirm={() => {
          confirmModal.onConfirm();
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

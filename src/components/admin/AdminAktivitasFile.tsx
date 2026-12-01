// ====================================================================
// PUSAT AUDIT KEAMANAN & JEJAK DIGITAL SISTEM (SECURITY AUDIT CENTER)
// 1. Audit Trail Berkas Dokumen (Akses Masuk & Keluar, Deteksi Anomali)
// 2. Log Audit Tata Kelola Sistem (Perubahan Konfigurasi & Hak Akses)
// ====================================================================

import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldAlert,
  Upload,
  Eye,
  Download,
  ShieldCheck,
  HardDrive,
  FileSpreadsheet,
  Activity,
  Terminal,
} from 'lucide-react';
import { DataTable, ColumnDef } from '../common/DataTable';
import { FileAccessLog, SettingsAuditLog } from '../../lib/types';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';

export const AdminAktivitasFile: React.FC = () => {
  const { openFileViewer, settings } = useApp();
  const [activeTab, setActiveTab] = useState<'system_audit' | 'file_logs'>('system_audit');

  const [fileLogs, setFileLogs] = useState<FileAccessLog[]>(() => db.getFileAccessLogs());
  const [auditLogs, setAuditLogs] = useState<SettingsAuditLog[]>(() => db.getAuditLogs());
  const files = db.getFiles();

  useEffect(() => {
    const handleSync = () => {
      setAuditLogs(db.getAuditLogs());
      setFileLogs(db.getFileAccessLogs());
    };
    window.addEventListener('basarnas_activity_logged', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('basarnas_activity_logged', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Ringkasan Aktivitas Berkas
  const uploadedCount = fileLogs.filter((l) => l.aksi === 'unggah').length;
  const viewedCount = fileLogs.filter((l) => l.aksi === 'lihat' || l.aksi === 'unduh').length;
  const suspiciousCount = fileLogs.filter((l) => l.aksi === 'ditolak').length;

  const handleExportAuditLogs = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['ID,Waktu,Pengguna,Modul,Aksi,Alamat IP']
        .concat(
          auditLogs.map(
            (log) =>
              `"${log.id}","${log.created_at}","${log.user_name || log.user_id}","${log.section}","${log.action}","${log.ip_address || '127.0.0.1'}"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `audit_keamanan_sipena_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Kolom Tabel Log Akses Berkas
  const fileColumns: ColumnDef<FileAccessLog>[] = [
    {
      key: 'waktu',
      header: 'WAKTU AKSES',
      sortable: true,
      render: (log) => (
        <div className="text-xs">
          <div className="font-semibold text-slate-800">
            {new Date(log.created_at).toLocaleDateString('id-ID')}
          </div>
          <div className="text-slate-400 font-mono text-[11px]">
            {new Date(log.created_at).toLocaleTimeString('id-ID')} WIB
          </div>
        </div>
      ),
    },
    {
      key: 'nama_file',
      header: 'DOKUMEN',
      render: (log) => {
        const fileObj = files.find((f) => f.id === log.file_id);
        return (
          <button
            onClick={() => fileObj && openFileViewer(fileObj)}
            className="inline-flex items-center gap-1.5 font-bold text-xs text-emerald-800 hover:text-emerald-950 hover:underline text-left cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="truncate max-w-[200px]">{log.file_name || 'Berkas Dokumen'}</span>
          </button>
        );
      },
    },
    {
      key: 'user_name',
      header: 'PENGGUNA',
      render: (log) => (
        <div className="text-xs font-semibold text-slate-900">{log.user_name || 'Pengguna Sistem'}</div>
      ),
    },
    {
      key: 'role',
      header: 'PERAN',
      render: (log) => (
        <span className="text-[10px] uppercase font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md tracking-wider">
          {log.role}
        </span>
      ),
    },
    {
      key: 'aksi',
      header: 'AKSI',
      render: (log) => {
        switch (log.aksi) {
          case 'unggah':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                <Upload className="h-3 w-3" /> Unggah
              </span>
            );
          case 'lihat':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-800">
                <Eye className="h-3 w-3" /> Lihat Pratinjau
              </span>
            );
          case 'unduh':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800">
                <Download className="h-3 w-3" /> Unduh Dokumen
              </span>
            );
          case 'ditolak':
            return (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                <ShieldAlert className="h-3 w-3" /> Akses Ditolak
              </span>
            );
          default:
            return <span className="text-xs uppercase font-medium">{log.aksi}</span>;
        }
      },
    },
    {
      key: 'ip_address',
      header: 'ALAMAT IP',
      render: (log) => <span className="text-xs text-slate-700 font-mono font-medium">{log.ip_address}</span>,
    },
    {
      key: 'user_agent',
      header: 'PERANGKAT / BROWSER',
      render: (log) => (
        <span className="text-[11px] text-slate-500 font-mono truncate max-w-[180px] block" title={log.user_agent}>
          {log.user_agent}
        </span>
      ),
    },
  ];

  // Kolom Tabel Log Audit Sistem & CRUD
  const auditColumns: ColumnDef<SettingsAuditLog>[] = [
    {
      key: 'waktu',
      header: 'WAKTU & TANGGAL',
      sortable: true,
      render: (log) => (
        <div className="text-xs min-w-[130px]">
          <div className="font-bold text-slate-800">
            {new Date(log.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
          </div>
          <div className="text-slate-500 font-mono text-[11px] mt-0.5">
            {new Date(log.created_at).toLocaleTimeString('id-ID')} WIB
          </div>
        </div>
      ),
    },
    {
      key: 'user_name',
      header: 'AKTOR / PENGGUNA',
      render: (log) => {
        const roleLabel = log.role
          ? log.role.replace('_', ' ').toUpperCase()
          : 'PENGGUNA';
        return (
          <div className="min-w-[150px]">
            <div className="font-bold text-xs text-slate-900">{log.user_name || 'Super Admin'}</div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded uppercase bg-slate-100 text-slate-700 border border-slate-200">
                {roleLabel}
              </span>
              <span className="text-[10px] text-slate-400 font-mono truncate max-w-[110px]">{log.user_id}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'section',
      header: 'MODUL / ENTITAS',
      render: (log) => (
        <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md uppercase whitespace-nowrap">
          {log.section}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'TINDAKAN CRUD',
      render: (log) => {
        const act = (log.action || '').toUpperCase();
        let badgeColor = 'bg-slate-100 text-slate-700 border-slate-200';
        if (act.includes('TAMBAH') || act.includes('CREATE') || act.includes('AJUKAN') || act.includes('SIMPAN')) {
          badgeColor = 'bg-emerald-50 text-emerald-800 border-emerald-200';
        } else if (act.includes('UBAH') || act.includes('UPDATE') || act.includes('EDIT')) {
          badgeColor = 'bg-blue-50 text-blue-800 border-blue-200';
        } else if (act.includes('HAPUS') || act.includes('DELETE') || act.includes('BATALKAN')) {
          badgeColor = 'bg-rose-50 text-rose-800 border-rose-200';
        } else if (act.includes('SETUJUI') || act.includes('APPROVE') || act.includes('JADWAL') || act.includes('VERIFIKASI')) {
          badgeColor = 'bg-teal-50 text-teal-800 border-teal-200';
        } else if (act.includes('TOLAK') || act.includes('REJECT')) {
          badgeColor = 'bg-amber-50 text-amber-800 border-amber-200';
        } else if (act.includes('SELESAI') || act.includes('KIRIM') || act.includes('RUJUKAN') || act.includes('LAPORAN')) {
          badgeColor = 'bg-purple-50 text-purple-800 border-purple-200';
        } else if (act.includes('STATUS') || act.includes('TOGGLE')) {
          badgeColor = 'bg-indigo-50 text-indigo-800 border-indigo-200';
        } else if (act.includes('RESET')) {
          badgeColor = 'bg-orange-50 text-orange-800 border-orange-200';
        }

        return (
          <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-md border inline-flex items-center gap-1 ${badgeColor}`}>
            {log.action}
          </span>
        );
      },
    },
    {
      key: 'keterangan',
      header: 'KETERANGAN & DETAIL AKTIVITAS',
      render: (log) => (
        <div className="max-w-[340px] space-y-1">
          {log.keterangan ? (
            <p className="text-xs text-slate-800 font-semibold leading-relaxed">
              {log.keterangan}
            </p>
          ) : null}
          {log.new_value && (
            <div className="text-[10px] font-mono text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-200 truncate">
              {typeof log.new_value === 'string' ? log.new_value : JSON.stringify(log.new_value)}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'ip_address',
      header: 'ALAMAT IP',
      render: (log) => (
        <span className="text-xs text-slate-600 font-mono">{log.ip_address || '10.20.4.15 (Intranet)'}</span>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#EAF7F2] text-emerald-800 border border-emerald-200/80">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Pusat Audit Keamanan & Kepatuhan Digital
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pengawasan jejak digital dan rekam audit tata kelola institusi aplikasi konseling BASARNAS.
          </p>
        </div>

        {/* Tombol Aksi Cepat */}
        {activeTab === 'system_audit' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportAuditLogs}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              <span>Ekspor Log (CSV)</span>
            </button>
          </div>
        )}
      </div>

      {/* Kartu Ringkasan Statistik */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
        <div className="p-4 rounded-2xl bg-white border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Berkas Privat Terdaftar</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{files.length} <span className="text-xs font-semibold text-slate-400">File</span></div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1">Enkripsi & Watermark Aktif</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Aktivitas Berkas Masuk</div>
          <div className="text-2xl font-bold text-emerald-800 mt-1">{uploadedCount} <span className="text-xs font-semibold text-slate-400">Kali</span></div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Unggahan surat rujukan/laporan</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Akses Pratinjau / Unduh</div>
          <div className="text-2xl font-bold text-teal-700 mt-1">{viewedCount} <span className="text-xs font-semibold text-slate-400">Kali</span></div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Terekam IP & User-Agent</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Insiden Akses Ditolak</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{suspiciousCount} <span className="text-xs font-semibold text-slate-400">Kasus</span></div>
          <div className="text-[11px] text-rose-700 font-medium mt-1">Diblokir oleh aturan keamanan</div>
        </div>
      </div>

      {/* Tab Navigasi Pusat Audit */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('system_audit')}
          className={`flex items-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'system_audit'
              ? 'bg-[#1D9B7E] text-white shadow-2xs'
              : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-emerald-900'
          }`}
        >
          <Activity className={`h-4 w-4 ${activeTab === 'system_audit' ? 'text-white' : 'text-emerald-700'}`} />
          <span>Log Audit Aktivitas & CRUD Sistem</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold tabular-nums ${
            activeTab === 'system_audit' ? 'bg-white/20 text-white' : 'bg-[#EAF7F2] text-emerald-800'
          }`}>
            {auditLogs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('file_logs')}
          className={`flex items-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'file_logs'
              ? 'bg-[#1D9B7E] text-white shadow-2xs'
              : 'text-slate-600 hover:bg-[#EFF8F4] hover:text-emerald-900'
          }`}
        >
          <HardDrive className={`h-4 w-4 ${activeTab === 'file_logs' ? 'text-white' : 'text-emerald-700'}`} />
          <span>Audit Akses Berkas Dokumen</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold tabular-nums ${
            activeTab === 'file_logs' ? 'bg-white/20 text-white' : 'bg-[#F2F7F5] text-slate-700'
          }`}>
            {fileLogs.length}
          </span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: AUDIT AKSES BERKAS DOKUMEN */}
      {/* ==================================================================== */}
      {activeTab === 'file_logs' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-emerald-900">
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Watermark dinamis aktif pada seluruh pratinjau dokumen: <b>{settings.pengaturan_file.format_watermark}</b>
              </span>
            </div>
            <div className="text-[11px] font-semibold text-emerald-800 bg-white px-2.5 py-1 rounded-lg border border-[#E4ECE8] shadow-2xs">
              Maksimum Ukuran Berkas: {settings.aturan_bisnis.maks_ukuran_file_mb} MB
            </div>
          </div>

          <DataTable
            data={fileLogs}
            columns={fileColumns}
            searchPlaceholder="Cari nama file, pengguna, atau alamat IP..."
            searchKeys={['file_name', 'user_name', 'ip_address']}
            filters={[
              {
                key: 'aksi',
                label: 'Aksi',
                options: [
                  { label: 'Unggah', value: 'unggah' },
                  { label: 'Lihat', value: 'lihat' },
                  { label: 'Unduh', value: 'unduh' },
                  { label: 'Ditolak', value: 'ditolak' },
                ],
              },
              {
                key: 'role',
                label: 'Peran',
                options: [
                  { label: 'Super Admin', value: 'super_admin' },
                  { label: 'Admin Kantor', value: 'admin_kantor' },
                  { label: 'Admin Biro', value: 'admin_biro' },
                  { label: 'Psikolog', value: 'psikolog' },
                  { label: 'Pegawai', value: 'pegawai' },
                ],
              },
            ]}
          />
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: LOG AUDIT TATA KELOLA SISTEM */}
      {/* ==================================================================== */}
      {activeTab === 'system_audit' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#F7FBF9] border border-[#E4ECE8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Log audit merekam seluruh mutasi data sensitif, perubahan pengaturan, dan intervensi administratif multi-kantor.
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              Total Log Terekam: {auditLogs.length}
            </span>
          </div>

          <DataTable
            data={auditLogs}
            columns={auditColumns}
            searchPlaceholder="Cari aktor, modul bagian, aksi, atau IP..."
            searchKeys={['user_name', 'section', 'action', 'ip_address']}
            filters={[
              {
                key: 'action',
                label: 'Tindakan',
                options: [
                  { label: 'Update', value: 'update' },
                  { label: 'Create', value: 'create' },
                  { label: 'Delete', value: 'delete' },
                ],
              },
            ]}
          />
        </div>
      )}
    </div>
  );
};
export default AdminAktivitasFile;

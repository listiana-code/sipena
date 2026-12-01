// ====================================================================
// ADMIN DASHBOARD
// Pusat kendali layanan konseling psikologis BASARNAS
// ====================================================================

import React from 'react';
import {
  Users,
  Calendar,
  Clock,
  FileCheck,
  AlertTriangle,
  ArrowRight,
  Video,
  MapPin,
  ClipboardList,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';

interface AdminDashboardProps {
  onNavigate: (module: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const { currentUser, currentRole, currentKantor, currentBiro, selectedKantorFilter } = useApp();

  const requests = db.getScopedRequests(currentUser, selectedKantorFilter);
  const sessions = db.getScopedSessions(currentUser, selectedKantorFilter);
  const followups = db.getFollowups().filter((f) => db.canAccessEntity(currentUser, f, selectedKantorFilter));
  const referrals = db.getReferrals().filter((r) => db.canAccessEntity(currentUser, r, selectedKantorFilter));
  const files = db.getFiles().filter((f) => db.canAccessEntity(currentUser, f, selectedKantorFilter));
  const reports = db.getScopedReports(currentUser, selectedKantorFilter);

  const pendingRequests = requests.filter((r) => r.status === 'menunggu');
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySessions = sessions.filter((s) => s.tanggal === todayStr && s.status === 'dikonfirmasi');
  const pendingFollowups = followups.filter((f) => f.status === 'menunggu');
  const pendingReferrals = referrals.filter((r) => r.status === 'menunggu_persetujuan');
  const pendingReports = reports.filter((r) => r.status === 'diunggah');

  const scopeTitle =
    currentRole === 'super_admin'
      ? selectedKantorFilter && selectedKantorFilter !== 'semua'
        ? `Wilayah Terpilih: ${db.getKantors().find((k) => k.id === selectedKantorFilter)?.nama || 'Kantor Terpilih'}`
        : 'Pusat Kendali Nasional (Semua Kantor SAR)'
      : currentRole === 'admin_kantor'
      ? `Kantor SAR: ${currentKantor?.nama || 'Wilayah'}`
      : currentRole === 'admin_biro'
      ? `Biro: ${currentBiro?.nama || 'Biro'} (${currentKantor?.nama || ''})`
      : 'Pusat Kendali Layanan Psikologi SAR';

  const summaryMetrics = [
    {
      title: 'Pengajuan Menunggu',
      count: pendingRequests.length,
      icon: Clock,
      target: 'pengajuan',
      note: pendingRequests.length > 0 ? 'Perlu verifikasi' : 'Semua terproses',
      highlight: pendingRequests.length > 0 ? 'text-amber-700' : 'text-slate-500',
    },
    {
      title: 'Sesi Hari Ini',
      count: todaySessions.length,
      icon: Calendar,
      target: 'kalender',
      note: todaySessions.length > 0 ? 'Agenda terkonfirmasi' : 'Belum ada sesi',
      highlight: todaySessions.length > 0 ? 'text-emerald-700' : 'text-slate-500',
    },
    {
      title: 'Usulan Sesi Lanjutan',
      count: pendingFollowups.length,
      icon: AlertTriangle,
      target: 'sesi_lanjutan',
      note: pendingFollowups.length > 0 ? 'Menunggu persetujuan' : 'Tidak ada usulan',
      highlight: pendingFollowups.length > 0 ? 'text-amber-700' : 'text-slate-500',
    },
    {
      title: 'Rujukan Klinis',
      count: pendingReferrals.length,
      icon: FileCheck,
      target: 'rujukan',
      note: pendingReferrals.length > 0 ? 'Perlu pengesahan' : 'Tidak ada antrean',
      highlight: pendingReferrals.length > 0 ? 'text-rose-700' : 'text-slate-500',
    },
    {
      title: 'Laporan Psikologi',
      count: reports.length,
      icon: ClipboardList,
      target: 'laporan',
      note: pendingReports.length > 0 ? `${pendingReports.length} belum ditinjau` : 'Semua ditinjau',
      highlight: pendingReports.length > 0 ? 'text-emerald-700' : 'text-slate-500',
    },
    {
      title: 'Berkas Dokumen',
      count: files.length,
      icon: Users,
      target: 'aktivitas_file',
      note: 'Arsip terenkripsi',
      highlight: 'text-slate-500',
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto text-slate-900">
      {/* Header Institusional */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E4ECE8]">
        <div>
          <p className="text-xs font-semibold text-emerald-700">
            {scopeTitle}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-1">
            Ringkasan Operasional Konseling BASARNAS
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Pantau antrean permohonan konseling, penjadwalan psikolog, pengesahan rujukan medis, dan laporan klinis personel secara terpusat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="#laporan"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('laporan');
            }}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold border border-[#E4ECE8] transition-colors cursor-pointer"
          >
            <ClipboardList className="h-4 w-4 text-slate-500" />
            <span className="tabular-nums">Laporan Psikologi ({reports.length})</span>
          </a>
          <a
            href="#kalender"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('kalender');
            }}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Calendar className="h-4 w-4" />
            <span>Kalender Konseling</span>
          </a>
        </div>
      </header>

      {/* Strip Metrik KPI Unified */}
      <section aria-label="Ringkasan indikator operasional">
        <div className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[#E4ECE8] overflow-hidden">
          {summaryMetrics.map((metric, idx) => {
            const Icon = metric.icon;
            return (
              <a
                key={metric.target}
                href={`#${metric.target}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(metric.target);
                }}
                className={`group p-4 sm:p-5 transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                  idx === 0 ? 'bg-[#EAF7F2]/75 hover:bg-[#EAF7F2]' : 'hover:bg-[#F4F8F6]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 group-hover:text-slate-900 transition-colors truncate">
                    {metric.title}
                  </span>
                  <Icon className={`h-4 w-4 shrink-0 transition-colors ${idx === 0 ? 'text-emerald-700' : 'text-slate-400 group-hover:text-emerald-700'}`} />
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums tracking-tight">
                    {metric.count}
                  </div>
                  <div className={`text-[11px] font-medium mt-1 truncate ${metric.highlight}`}>
                    {metric.note}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Dua Kolom Operasional: Antrean Verifikasi & Agenda Hari Ini */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kolom 1: Permohonan Menunggu Konfirmasi */}
        <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <h2 className="text-sm font-bold text-slate-900 tabular-nums">
                Permohonan Menunggu Konfirmasi ({pendingRequests.length})
              </h2>
            </div>
            <a
              href="#pengajuan"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('pengajuan');
              }}
              className="text-xs text-emerald-700 font-semibold hover:text-emerald-800 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Kelola Semua</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="divide-y divide-[#E4ECE8] flex-1">
            {pendingRequests.length === 0 ? (
              <div className="py-10 px-5 text-center text-xs text-slate-500">
                Semua pengajuan konseling telah diproses.
              </div>
            ) : (
              pendingRequests.slice(0, 4).map((req) => (
                <a
                  key={req.id}
                  href="#pengajuan"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('pengajuan');
                  }}
                  className="block px-5 py-4 hover:bg-[#F4F8F6] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate">
                        {req.pegawai?.nama_lengkap}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">
                        {req.pegawai?.unit_kerja} &middot; {req.kategori_keluhan?.label}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 shrink-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                      {req.tingkat_urgensi?.label || 'Biasa'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    "{req.deskripsi_keluhan}"
                  </p>
                </a>
              ))
            )}
          </div>
        </section>

        {/* Kolom 2: Jadwal Konseling Hari Ini */}
        <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-700 shrink-0" />
              <h2 className="text-sm font-bold text-slate-900 tabular-nums">
                Jadwal Konseling Hari Ini ({todaySessions.length})
              </h2>
            </div>
            <a
              href="#kalender"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('kalender');
              }}
              className="text-xs text-emerald-700 font-semibold hover:text-emerald-800 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <span>Lihat Kalender</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="divide-y divide-[#E4ECE8] flex-1">
            {todaySessions.length === 0 ? (
              <div className="py-10 px-5 text-center text-xs text-slate-500">
                Tidak ada agenda konseling terjadwal untuk hari ini.
              </div>
            ) : (
              todaySessions.map((ses) => (
                <a
                  key={ses.id}
                  href="#kalender"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('kalender');
                  }}
                  className="px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#F4F8F6] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-xl bg-[#EAF7F2] text-emerald-700 border border-[#BCE5D4] shrink-0">
                      {ses.metode === 'online' ? (
                        <Video className="h-4 w-4 text-emerald-700" />
                      ) : (
                        <MapPin className="h-4 w-4 text-emerald-700" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate">
                        {ses.pegawai?.nama_lengkap}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        Psikolog: {ses.psikolog?.nama_lengkap}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono font-semibold text-xs text-emerald-700 tabular-nums">
                      {ses.jam_mulai} - {ses.jam_selesai} WIB
                    </div>
                    <div className="text-[11px] text-slate-500 capitalize mt-0.5">
                      {ses.metode}
                    </div>
                  </div>
                </a>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Tabel Laporan Psikologi Masuk dari Psikolog */}
      <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 tabular-nums">
              Laporan Psikologi Masuk ({reports.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dokumen evaluasi klinis resmi dan rekomendasi kedinasan personel SAR
            </p>
          </div>
          <a
            href="#laporan"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('laporan');
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 border border-[#E4ECE8] text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Buka Seluruh Laporan</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[960px]">
            <thead>
              <tr className="bg-[#F7FBF9] text-[11px] font-semibold text-slate-600 border-b border-[#E4ECE8]">
                <th className="py-3 px-3.5 w-12 text-center">No</th>
                <th className="py-3 px-3.5">Nomor Laporan</th>
                <th className="py-3 px-3.5">Judul Laporan</th>
                <th className="py-3 px-3.5">Jenis</th>
                <th className="py-3 px-3.5">NIP</th>
                <th className="py-3 px-3.5">Pegawai</th>
                <th className="py-3 px-3.5">Unit Kerja</th>
                <th className="py-3 px-3.5">Psikolog Penyusun</th>
                <th className="py-3 px-3.5 text-center">Tanggal</th>
                <th className="py-3 px-3.5 text-center">Status</th>
                <th className="py-3 px-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4ECE8] text-xs text-slate-800">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-slate-500">
                    Belum ada laporan psikologi yang dibuat oleh psikolog.
                  </td>
                </tr>
              ) : (
                reports.slice(0, 5).map((rep, idx) => (
                  <tr key={rep.id} className="hover:bg-[#F4F8F6] transition-colors">
                    <td className="py-3 px-3.5 text-center font-medium text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-3.5 font-mono font-semibold text-slate-700 whitespace-nowrap tabular-nums">
                      {rep.nomor_laporan || '-'}
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-slate-900 max-w-xs truncate" title={rep.judul}>
                      {rep.judul}
                    </td>
                    <td className="py-3 px-3.5 text-slate-600 whitespace-nowrap">
                      {rep.jenis_laporan || 'Umum'}
                    </td>
                    <td className="py-3 px-3.5 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {rep.pegawai?.nip || '-'}
                    </td>
                    <td className="py-3 px-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {rep.pegawai?.nama_lengkap || '-'}
                    </td>
                    <td className="py-3 px-3.5 text-slate-600 whitespace-nowrap">
                      {rep.pegawai?.unit_kerja || '-'}
                    </td>
                    <td className="py-3 px-3.5 font-medium text-slate-800 whitespace-nowrap">
                      {rep.psikolog?.nama_lengkap || 'Psikolog BASARNAS'}
                    </td>
                    <td className="py-3 px-3.5 text-center font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {rep.created_at ? rep.created_at.split('T')[0] : '-'}
                    </td>
                    <td className="py-3 px-3.5 text-center whitespace-nowrap">
                      {rep.status === 'diunggah' ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
                          Siap Ditinjau
                        </span>
                      ) : rep.status === 'ditinjau' ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                          Selesai Ditinjau
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <a
                        href="#laporan"
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate('laporan');
                        }}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                      >
                        <span>Buka</span>
                        <ArrowRight className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

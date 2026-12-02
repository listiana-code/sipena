// ====================================================================
// PEGAWAI DASHBOARD
// Pusat kendali pendampingan psikologis & konseling personel BASARNAS
// ====================================================================

import React from 'react';
import {
  Calendar,
  Clock,
  PlusCircle,
  FileText,
  CheckCircle2,
  Video,
  MapPin,
  ExternalLink,
  Phone,
  Shield,
  ArrowRight,
  BookOpen,
  Lock,
  Stethoscope,
  PhoneCall,
  History,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { Session } from '../../lib/types';

interface PegawaiDashboardProps {
  onNavigate: (module: string) => void;
}

export const PegawaiDashboard: React.FC<PegawaiDashboardProps> = ({ onNavigate }) => {
  const { currentUser, openReferralModal, settings } = useApp();

  const myRequests = db.getRequests().filter((r) => r.pegawai_id === currentUser.id);
  const mySessions = db.getSessions().filter((s) => s.pegawai_id === currentUser.id);
  const myReferrals = db.getReferrals().filter((r) => r.pegawai_id === currentUser.id);
  const myHistories = db.getEmployeeHistories(currentUser.id);

  const pendingRequests = myRequests.filter((r) => r.status === 'menunggu');
  const todayStr = new Date().toISOString().split('T')[0];

  const upcomingSessions = mySessions
    .filter((s) => (s.status === 'dikonfirmasi' || s.status === 'menunggu_konfirmasi') && s.tanggal >= todayStr)
    .sort((a, b) => (a.tanggal + a.jam_mulai).localeCompare(b.tanggal + b.jam_mulai));

  const nextSession: Session | undefined = upcomingSessions[0];
  const completedSessions = mySessions.filter((s) => s.status === 'selesai');

  const myVisibleNotes = db
    .getNotes()
    .filter((n) => {
      if (!n.visible_to_pegawai) return false;
      const s = mySessions.find((ses) => ses.id === n.session_id);
      return !!s;
    })
    .map((n) => ({
      ...n,
      session: mySessions.find((ses) => ses.id === n.session_id),
      psikolog: db.getProfileById(n.psikolog_id),
    }));

  const adminWa = (
    (typeof window !== 'undefined' ? localStorage.getItem('basarnas_admin_wa') : null) ||
    settings.identitas?.kontak_bantuan ||
    '6281234567890'
  ).replace(/[^0-9]/g, '');

  const processSteps = [
    {
      num: '01',
      title: 'Ajukan Konseling',
      desc: 'Pilih preferensi tanggal, jam, metode pertemuan (tatap muka atau online), dan uraikan keluhan Anda.',
    },
    {
      num: '02',
      title: 'Verifikasi & Penjadwalan',
      desc: 'Admin Kantor/Biro SAR memverifikasi pengajuan dan menugaskan psikolog klinis pendamping.',
    },
    {
      num: '03',
      title: 'Pelaksanaan Sesi',
      desc: 'Sesi berlangsung di ruang konseling Kantor SAR atau melalui tautan pertemuan online.',
    },
    {
      num: '04',
      title: 'Evaluasi & Rekomendasi',
      desc: 'Psikolog menyusun catatan pemulihan atau surat rujukan medis lanjutan bila diperlukan.',
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto text-slate-900">
      {/* Header Personel */}
      <header className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                <span className="text-xs font-medium text-emerald-700">
                  &middot; Personel SAR
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                <span>
                  NIP: <strong className="font-mono font-semibold text-slate-700 tabular-nums">{currentUser.nip}</strong>
                </span>
                <span>&middot;</span>
                <span>
                  Unit: <strong className="font-medium text-slate-700">{currentUser.unit_kerja}</strong>
                </span>
                <span>&middot;</span>
                <span>
                  Jabatan: <strong className="font-medium text-slate-700">{currentUser.jabatan}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="#riwayat"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('riwayat');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-[#EFF8F4] text-slate-700 font-semibold text-xs border border-[#E4ECE8] transition-colors cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-slate-500" />
              <span className="tabular-nums">Riwayat ({myHistories.length})</span>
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
              href="#pengajuan_saya"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('pengajuan_saya');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Ajukan Konseling</span>
            </a>
          </div>
        </div>
      </header>

      {/* Strip Metrik KPI */}
      <section aria-label="Ringkasan layanan personel">
        <div className="bg-[#E4ECE8] rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px overflow-hidden">
          <a
            href="#kalender"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('kalender');
            }}
            className="group p-4 bg-[#EAF7F2] hover:bg-[#DFF3EB] transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Sesi Mendatang</span>
              <Calendar className="h-4 w-4 text-emerald-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{upcomingSessions.length}</div>
              <div className="text-[11px] text-slate-600 mt-0.5 truncate tabular-nums">
                {nextSession ? `Berikutnya: ${nextSession.tanggal}` : 'Belum ada jadwal'}
              </div>
            </div>
          </a>

          <a
            href="#pengajuan_saya"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('pengajuan_saya');
            }}
            className="group p-4 bg-white hover:bg-[#F4F8F6] transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Pengajuan Diproses</span>
              <Clock className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{pendingRequests.length}</div>
              <div className={`text-[11px] mt-0.5 font-medium ${pendingRequests.length > 0 ? 'text-amber-700' : 'text-slate-500'}`}>
                {pendingRequests.length > 0 ? 'Menunggu verifikasi' : 'Tidak ada antrean'}
              </div>
            </div>
          </a>

          <a
            href="#pengajuan_saya"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('pengajuan_saya');
            }}
            className="group p-4 bg-white hover:bg-[#F4F8F6] transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Sesi Selesai</span>
              <CheckCircle2 className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{completedSessions.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Total sesi terlaksana</div>
            </div>
          </a>

          <a
            href="#pengajuan_saya"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('pengajuan_saya');
            }}
            className="group p-4 bg-white hover:bg-[#F4F8F6] transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Catatan Psikolog</span>
              <FileText className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{myVisibleNotes.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Rekomendasi klinis</div>
            </div>
          </a>

          <a
            href="#pengajuan_saya"
            onClick={(e) => {
              e.preventDefault();
              if (myReferrals.length > 0) {
                openReferralModal(myReferrals[0]);
              } else {
                onNavigate('pengajuan_saya');
              }
            }}
            className="group p-4 bg-white hover:bg-[#F4F8F6] transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Surat Rujukan</span>
              <Shield className="h-4 w-4 text-slate-400 group-hover:text-emerald-700" />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{myReferrals.length}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {myReferrals.length > 0 ? 'Siap diunduh' : 'Belum ada rujukan'}
              </div>
            </div>
          </a>

          <a
            href={`https://wa.me/${adminWa}?text=${encodeURIComponent('Halo Admin Layanan Konseling BASARNAS, saya memerlukan informasi terkait jadwal atau pengajuan konseling.')}`}
            target="_blank"
            rel="noreferrer"
            className="group p-4 bg-[#F4F8F6] hover:bg-emerald-50 transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-800">Bantuan Admin WA</span>
              <Phone className="h-4 w-4 text-emerald-700" />
            </div>
            <div>
              <div className="text-xs font-mono font-bold text-slate-900 truncate tabular-nums">
                {settings.identitas?.kontak_bantuan || '0812-3456-7890'}
              </div>
              <div className="text-[11px] text-emerald-700 font-medium mt-1 inline-flex items-center gap-1">
                <span>Buka WhatsApp</span>
                <ExternalLink className="h-3 w-3" />
              </div>
            </div>
          </a>
        </div>
      </section>

      {/* Grid Utama */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri (2 Span) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Agenda Konseling Terdekat */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">Agenda Konseling Terdekat</h2>
                <p className="text-xs text-slate-500 mt-0.5">Jadwal intervensi konseling psikologis aktif Anda</p>
              </div>
              <a
                href="#kalender"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('kalender');
                }}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Lihat Kalender Lengkap</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="p-5">
              {nextSession ? (
                <div className="p-5 rounded-xl bg-[#F4F8F6] border border-[#E4ECE8] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          nextSession.status === 'menunggu_konfirmasi' ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            nextSession.status === 'menunggu_konfirmasi' ? 'bg-amber-500' : 'bg-emerald-600'
                          }`}
                        />
                        {nextSession.status === 'menunggu_konfirmasi'
                          ? 'Menunggu Konfirmasi Admin / Psikolog'
                          : 'Sesi Terkonfirmasi'}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-1">
                        {nextSession.kode_sesi
                          ? `Sesi Konseling ${nextSession.kode_sesi}`
                          : 'Sesi Konseling Psikologis BASARNAS'}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E4ECE8] text-xs font-semibold text-slate-800 font-mono tabular-nums">
                        {nextSession.tanggal}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E4ECE8] text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                        {nextSession.jam_mulai} - {nextSession.jam_selesai} WIB
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E4ECE8]">
                    <div className="flex items-center gap-3 min-w-0">
                      {nextSession.psikolog?.foto_url ? (
                        <img
                          src={nextSession.psikolog.foto_url}
                          alt={nextSession.psikolog.nama_lengkap}
                          className="h-10 w-10 rounded-xl object-cover border border-[#E4ECE8] shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-xl bg-emerald-700 text-white font-bold flex items-center justify-center text-sm shrink-0">
                          {nextSession.psikolog?.nama_lengkap ? nextSession.psikolog.nama_lengkap.charAt(0) : 'P'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-500 block">Psikolog Pendamping</span>
                        <span className="text-xs font-semibold text-slate-900 block truncate">
                          {nextSession.psikolog?.nama_lengkap || 'Psikolog Klinis BASARNAS'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-xl bg-white border border-[#E4ECE8] text-slate-600 shrink-0">
                        {nextSession.metode === 'online' ? (
                          <Video className="h-4 w-4 text-emerald-700" />
                        ) : (
                          <MapPin className="h-4 w-4 text-emerald-700" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] text-slate-500 block">Metode Pertemuan</span>
                        <span className="text-xs font-semibold text-slate-900 block capitalize truncate">
                          {nextSession.metode === 'online'
                            ? 'Konseling Online (Google Meet)'
                            : nextSession.lokasi_offline || nextSession.ruangan || 'Ruang Konseling Kantor SAR'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4ECE8]">
                    <span className="text-xs text-slate-600 tabular-nums">
                      Durasi Sesi: <strong className="font-semibold text-slate-900">{nextSession.durasi_menit || 60} Menit</strong>
                    </span>
                    <div>
                      {nextSession.metode === 'online' &&
                      (nextSession.link_meeting || (nextSession as any).tautan_online) ? (
                        <a
                          href={nextSession.link_meeting || (nextSession as any).tautan_online || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Masuk Sesi Google Meet</span>
                        </a>
                      ) : (
                        <a
                          href="#kalender"
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate('kalender');
                          }}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                        >
                          <span>Lihat Petunjuk Ruangan</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 px-4 text-center rounded-xl bg-[#F4F8F6] border border-dashed border-[#BCE5D4] space-y-3">
                  <div className="h-10 w-10 mx-auto rounded-xl bg-white border border-[#E4ECE8] text-slate-500 flex items-center justify-center">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Belum Ada Sesi Konseling Terjadwal</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                      Apabila Anda membutuhkan evaluasi atau pendampingan psikologis pasca operasi evakuasi, silakan ajukan sesi baru.
                    </p>
                  </div>
                  <a
                    href="#pengajuan_saya"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('pengajuan_saya');
                    }}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>Ajukan Konseling Baru</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Status Alur Pengajuan Konseling */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm">Status Alur Pengajuan Konseling</h2>
                <p className="text-xs text-slate-500 mt-0.5">Pantau proses persetujuan admin dan penugasan psikolog</p>
              </div>
              <a
                href="#pengajuan_saya"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('pengajuan_saya');
                }}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>Kelola Semua</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {myRequests.length > 0 ? (
              <div className="divide-y divide-[#E4ECE8]">
                {myRequests.slice(0, 4).map((req) => (
                  <div
                    key={req.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F4F8F6] transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {req.kode_pengajuan}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${
                            req.status === 'dikonfirmasi'
                              ? 'text-emerald-700'
                              : req.status === 'menunggu'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              req.status === 'dikonfirmasi'
                                ? 'bg-emerald-600'
                                : req.status === 'menunggu'
                                ? 'bg-amber-500'
                                : 'bg-rose-600'
                            }`}
                          />
                          {req.status === 'dikonfirmasi'
                            ? 'Disetujui'
                            : req.status === 'menunggu'
                            ? 'Diproses Admin'
                            : 'Ditolak / Dibatalkan'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 line-clamp-1 font-medium">
                        {req.deskripsi_keluhan || 'Konseling dukungan psikologis rutin'}
                      </p>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        Diajukan {new Date(req.created_at).toLocaleDateString('id-ID', { dateStyle: 'medium' })} &middot; Preferensi: {req.metode === 'online' ? 'Online' : 'Tatap Muka'}
                      </div>
                    </div>

                    <a
                      href="#pengajuan_saya"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('pengajuan_saya');
                      }}
                      className="inline-flex items-center h-8 px-3 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold self-start sm:self-auto cursor-pointer shrink-0 transition-colors"
                    >
                      Buka Rincian
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada pengajuan konseling yang dibuat.
              </div>
            )}
          </section>

          {/* Riwayat Penugasan & Misi SAR */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-slate-900 text-sm tabular-nums">
                  Riwayat Penugasan & Misi SAR ({myHistories.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Catatan operasi lapangan, evaluasi, dan misi kedinasan resmi Anda
                </p>
              </div>
              <a
                href="#riwayat"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('riwayat');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer shrink-0"
              >
                <span>Buka Halaman Riwayat</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {myHistories.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4ECE8] bg-[#F4F8F6] text-slate-600 text-[11px] font-semibold">
                      <th className="py-2.5 px-3.5 w-10 text-center">No</th>
                      <th className="py-2.5 px-3.5 w-28">Tanggal</th>
                      <th className="py-2.5 px-3.5 w-36">Jenis</th>
                      <th className="py-2.5 px-3.5">Judul & Misi</th>
                      <th className="py-2.5 px-3.5">Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4ECE8]">
                    {myHistories.slice(0, 5).map((h, idx) => (
                      <tr key={h.id} className="hover:bg-[#F4F8F6] transition-colors">
                        <td className="py-3 px-3.5 text-center text-slate-400 tabular-nums">{idx + 1}</td>
                        <td className="py-3 px-3.5 text-slate-600 font-mono whitespace-nowrap tabular-nums">
                          {new Date(h.tanggal_kejadian).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3 px-3.5">
                          <span
                            className={`text-[11px] font-semibold ${
                              h.jenis_riwayat.includes('Operasi')
                                ? 'text-rose-700'
                                : h.jenis_riwayat.includes('Latihan')
                                ? 'text-slate-700'
                                : h.jenis_riwayat.includes('Evaluasi')
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {h.jenis_riwayat}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 font-semibold text-slate-900">{h.judul}</td>
                        <td className="py-3 px-3.5 text-slate-600 leading-relaxed">{h.keterangan || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada riwayat operasi atau penugasan yang tercatat oleh Administrator.
              </div>
            )}
          </section>

          {/* Catatan & Rekomendasi Psikolog */}
          {myVisibleNotes.length > 0 && (
            <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9]">
                <h2 className="font-bold text-slate-900 text-sm">Catatan & Rekomendasi Psikolog</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rangkuman hasil sesi konseling yang dibagikan untuk Anda
                </p>
              </div>
              <div className="divide-y divide-[#E4ECE8]">
                {myVisibleNotes.map((note) => (
                  <div key={note.id} className="p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Psikolog: {note.psikolog?.nama_lengkap || 'Psikolog Klinis BASARNAS'}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {note.session?.tanggal || 'Sesi Terkini'}
                      </span>
                    </div>
                    {note.rekomendasi && (
                      <p className="text-xs text-slate-700 leading-relaxed bg-[#F4F8F6] p-3.5 rounded-xl border border-[#E4ECE8]">
                        {note.rekomendasi}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Kolom Kanan */}
        <aside className="space-y-6">
          {/* Alur 4 Tahap */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-700 shrink-0" />
              <h2 className="font-bold text-slate-900 text-sm">Alur Layanan Konseling</h2>
            </div>
            <ol className="divide-y divide-[#E4ECE8]">
              {processSteps.map((step) => (
                <li key={step.num} className="p-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums pt-0.5 shrink-0">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{step.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Surat Rujukan Medis Saya */}
          {myReferrals.length > 0 && (
            <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-emerald-700 shrink-0" />
                  <h2 className="font-bold text-slate-900 text-sm">Surat Rujukan Medis</h2>
                </div>
                <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                  {myReferrals.length} Surat
                </span>
              </div>
              <div className="divide-y divide-[#E4ECE8]">
                {myReferrals.map((ref) => (
                  <div key={ref.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 font-mono truncate tabular-nums">
                        {ref.nomor_surat}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        Tujuan: {ref.tujuan_rujukan}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openReferralModal(ref)}
                      className="h-8 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer transition-colors shrink-0"
                    >
                      Buka Surat
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Kerahasiaan Rekam Medis */}
          <section className="bg-[#12382F] text-white rounded-2xl p-5 space-y-3 border border-[#1E4D42]">
            <div className="flex items-center gap-2 text-emerald-300">
              <Lock className="h-4 w-4 shrink-0" />
              <span className="text-xs font-semibold">Kerahasiaan Kode Etik HIMPSI</span>
            </div>
            <h2 className="text-sm font-bold text-white">Privasi Data Personel Terjamin</h2>
            <p className="text-xs text-emerald-100/80 leading-relaxed">
              Seluruh data pengajuan, keluhan, dan catatan sesi dilindungi kode etik profesi psikologi serta tidak memengaruhi penilaian kinerja kedinasan Anda.
            </p>
          </section>

          {/* Kontak Siaga SAR 115 */}
          <section className="bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] p-5 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <PhoneCall className="h-4 w-4 text-emerald-700 shrink-0" />
              <h2>Kontak Siaga & Bantuan</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Untuk konsultasi darurat atau koordinasi penjadwalan segera, hubungi saluran resmi berikut:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href="tel:115"
                className="min-h-10 sm:min-h-9 py-2 px-3 inline-flex items-center justify-center text-center bg-white border border-[#E4ECE8] rounded-xl text-slate-800 font-semibold text-xs hover:bg-[#EFF8F4] transition-colors"
              >
                Hotline SAR 115
              </a>
              <a
                href={`https://wa.me/${adminWa}`}
                target="_blank"
                rel="noreferrer"
                className="min-h-10 sm:min-h-9 py-2 px-3 inline-flex items-center justify-center text-center bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold text-xs transition-colors"
              >
                WhatsApp Admin
              </a>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};

// ====================================================================
// NOTIFICATION BELL (LONCENG NOTIFIKASI REAL-TIME & NAVIGASI TERARAH)
// Klik notifikasi langsung tertuju ke halaman/modul kegiatan terkait
// ====================================================================

import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Clock,
  ArrowRight,
  PlusCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NotificationItem, UserRole } from '../../lib/types';
import { db } from '../../lib/storage';

export const NotificationBell: React.FC = () => {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    currentRole,
    currentUser,
    navigateToModule,
    reloadNotifications,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Tutup dropdown jika klik di luar elemen atau menekan ESC
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Menentukan modul target navigasi berdasarkan konten notifikasi dan role yang aktif
  const getTargetModule = (notif: NotificationItem, role: UserRole): { module: string; label: string } => {
    const text = `${notif.judul} ${notif.pesan} ${notif.tautan || ''}`.toLowerCase();

    // 1. Khusus Super Admin
    if (role === 'super_admin') {
      if (text.includes('kantor') || text.includes('tenant') || text.includes('wilayah')) {
        return { module: 'kelola_kantor', label: 'Kelola Kantor SAR' };
      }
      if (text.includes('admin') || text.includes('akun')) {
        return { module: 'kelola_admin_kantor', label: 'Kelola Admin Kantor' };
      }
      if (text.includes('laporan') || text.includes('evaluasi')) {
        return { module: 'laporan', label: 'Buka Laporan Terpadu' };
      }
      if (text.includes('file') || text.includes('keamanan') || text.includes('audit')) {
        return { module: 'aktivitas_file', label: 'Audit Dokumen & Log' };
      }
      return { module: 'kalender', label: 'Buka Jadwal Nasional' };
    }

    // 2. Khusus Admin Kantor
    if (role === 'admin_kantor') {
      if (text.includes('biro') || text.includes('seksi') || text.includes('struktur')) {
        return { module: 'kelola_biro', label: 'Kelola Struktur Biro' };
      }
      if (text.includes('admin') || text.includes('penanggung')) {
        return { module: 'kelola_admin_biro', label: 'Kelola Admin Biro' };
      }
      if (text.includes('laporan')) {
        return { module: 'laporan', label: 'Laporan Kantor SAR' };
      }
      return { module: 'kalender', label: 'Jadwal Konseling Kantor' };
    }

    // 3. Khusus Admin Biro / Admin
    if (role === 'admin_biro' || role === 'admin') {
      if (text.includes('pengajuan') || text.includes('permohonan')) {
        return { module: 'pengajuan', label: 'Kelola Pengajuan' };
      }
      if (text.includes('rujukan')) {
        return { module: 'rujukan', label: 'Kelola Surat Rujukan' };
      }
      if (text.includes('lanjutan')) {
        return { module: 'sesi_lanjutan', label: 'Persetujuan Sesi' };
      }
      if (text.includes('pegawai') || text.includes('psikolog') || text.includes('akun') || text.includes('personel')) {
        return { module: 'akun', label: 'Kelola Personel' };
      }
      if (text.includes('file') || text.includes('audit')) {
        return { module: 'aktivitas_file', label: 'Audit Berkas' };
      }
      if (text.includes('laporan')) {
        return { module: 'laporan', label: 'Laporan Konseling' };
      }
      return { module: 'kalender', label: 'Buka Kalender' };
    }

    // 4. Khusus Psikolog
    if (role === 'psikolog') {
      if (text.includes('sesi') || text.includes('penugasan') || text.includes('konseling')) {
        return { module: 'sesi_saya', label: 'Buka Sesi Saya' };
      }
      if (text.includes('rujukan')) {
        return { module: 'rujukan', label: 'Surat Rujukan Medis' };
      }
      return { module: 'kalender', label: 'Kalender Saya' };
    }

    // 5. Khusus Pegawai
    if (text.includes('jadwal') || text.includes('kalender') || text.includes('konfirmasi')) {
      return { module: 'kalender', label: 'Lihat Jadwal Saya' };
    }
    return { module: 'pengajuan_saya', label: 'Buka Pengajuan Saya' };
  };

  const handleNotificationClick = (notif: NotificationItem) => {
    // 1. Tandai sebagai dibaca
    markNotificationRead(notif.id);

    // 2. Dapatkan modul tujuan yang sah sesuai hak akses role
    const target = getTargetModule(notif, currentRole);

    // 3. Arahkan pengguna ke halaman kegiatan yang tepat
    navigateToModule(target.module);

    // 4. Tutup panel notifikasi
    setIsOpen(false);
  };

  // Fungsi membuat notifikasi uji coba secara langsung
  const handleCreateTestNotification = (e: React.MouseEvent) => {
    e.stopPropagation();
    const testItem: NotificationItem = {
      id: `notif-test-${Date.now()}`,
      user_id: currentUser?.id || 'user-admin-01',
      judul: 'Pemberitahuan Sistem Baru',
      pesan: `Notifikasi uji coba operasional berhasil diterima pada ${new Date().toLocaleTimeString('id-ID')}.`,
      tipe: 'info',
      tautan: '/kalender',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    db.saveNotification(testItem);
    reloadNotifications();
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        aria-expanded={isOpen}
        aria-label="Buka Notifikasi"
        className={`relative p-2.5 sm:p-2 min-h-10 min-w-10 sm:min-h-0 sm:min-w-0 flex items-center justify-center rounded-xl text-slate-600 hover:text-emerald-800 transition-colors select-none ${
          isOpen ? 'bg-[#EFF8F4] text-emerald-800' : 'hover:bg-[#EFF8F4]'
        }`}
        title={unreadNotificationCount > 0 ? `${unreadNotificationCount} notifikasi belum dibaca` : 'Notifikasi Masuk'}
      >
        <Bell className={`h-5 w-5 ${unreadNotificationCount > 0 ? 'text-emerald-800' : ''}`} />

        {unreadNotificationCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-md bg-rose-600 text-[10px] font-bold tabular-nums text-white ring-2 ring-white">
            {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="fixed left-3 right-3 top-[4.5rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-2xl bg-white border border-[#E4ECE8] shadow-lg z-[100] overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#E4ECE8] bg-[#F2F7F5]">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-sm text-slate-900">Pemberitahuan</span>
              <span className="text-slate-300">·</span>
              {unreadNotificationCount > 0 ? (
                <span className="font-semibold text-emerald-800 tabular-nums">
                  {unreadNotificationCount} belum dibaca
                </span>
              ) : (
                <span className="text-slate-500">Semua terbaca</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {unreadNotificationCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead()}
                  className="inline-flex items-center gap-1 text-xs text-emerald-800 font-semibold hover:underline"
                  title="Tandai seluruh pesan telah dibaca"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Tandai dibaca</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Tutup Panel Pemberitahuan"
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-[#E4ECE8]"
                title="Tutup Panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-[65dvh] sm:max-h-96 overflow-y-auto overscroll-contain divide-y divide-[#E4ECE8] bg-white">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="h-10 w-10 mx-auto rounded-xl bg-[#F2F7F5] flex items-center justify-center text-slate-400 mb-2">
                  <Bell className="h-5 w-5" />
                </div>
                <div className="font-semibold text-slate-800 text-xs">Belum Ada Notifikasi</div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pemberitahuan aktivitas konseling akan ditampilkan di sini.
                </p>
              </div>
            ) : (
              notifications.map((notif: NotificationItem) => {
                const target = getTargetModule(notif, currentRole);
                const isUnread = !notif.is_read;

                return (
                  <a
                    key={notif.id}
                    href={`#${target.module}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNotificationClick(notif);
                    }}
                    className={`block p-3.5 hover:bg-[#F4F8F6] transition-colors group text-left ${
                      isUnread ? 'bg-emerald-50/55' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {notif.tipe === 'peringatan' ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                        ) : notif.tipe === 'sukses' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                        ) : (
                          <Info className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                        )}
                        <h4 className={`text-xs leading-snug truncate group-hover:text-emerald-800 transition-colors ${isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>
                          {notif.judul}
                        </h4>
                      </div>

                      {isUnread && (
                        <span className="text-[11px] font-semibold text-emerald-800 shrink-0">
                          Baru
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                      {notif.pesan}
                    </p>

                    <div className="flex items-center justify-between mt-2 text-[11px] text-slate-500 tabular-nums">
                      <div className="flex items-center gap-1 text-slate-400">
                        <Clock className="h-3 w-3" />
                        <span>
                          {new Date(notif.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 group-hover:underline">
                        <span>{target.label}</span>
                        <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </a>
                );
              })
            )}
          </div>

          <div className="px-3 py-2.5 bg-[#F2F7F5] border-t border-[#E4ECE8] flex items-center justify-between">
            <button
              type="button"
              onClick={handleCreateTestNotification}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:text-emerald-800 hover:bg-[#E4ECE8]/60 rounded-lg transition-colors"
              title="Kirim notifikasi simulasi"
            >
              <PlusCircle className="h-3.5 w-3.5 text-emerald-700" />
              <span>Uji Notifikasi</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

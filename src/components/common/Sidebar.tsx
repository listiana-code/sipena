// ====================================================================
// SIDEBAR NAVIGASI DINAMIS (ADMIN, PSIKOLOG, PEGAWAI)
// Rapi, terpisah sesuai kategori dengan menu dropdown / akordion collapsible
// Indikator aktif konsisten, badge notifikasi terpadu, dan hotline SAR 115
// ====================================================================

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Calendar,
  FileCheck2,
  GitPullRequest,
  FileText,
  FolderLock,
  Users,
  Settings,
  PhoneCall,
  X,
  LogOut,
  ClipboardList,
  History,
  ChevronDown,
  HeartHandshake,
  ShieldCheck,
  Building2,
  Landmark,
  UserCog,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/storage';
import { ConfirmModal } from './ConfirmModal';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeModule: string;
  onNavigate: (module: string) => void;
}

interface MenuItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface MenuGroup {
  id: string;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  isDropdown: boolean;
  items: MenuItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  activeModule,
  onNavigate,
}) => {
  const { currentRole, currentUser, kantors, selectedKantorFilter, setSelectedKantorFilter, logout } = useApp();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [badgeVersion, setBadgeVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setBadgeVersion((v) => v + 1);
    window.addEventListener('basarnas_report_updated', handleUpdate);
    window.addEventListener('basarnas_request_updated', handleUpdate);
    window.addEventListener('basarnas_session_updated', handleUpdate);
    window.addEventListener('basarnas_activity_logged', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('basarnas_report_updated', handleUpdate);
      window.removeEventListener('basarnas_request_updated', handleUpdate);
      window.removeEventListener('basarnas_session_updated', handleUpdate);
      window.removeEventListener('basarnas_activity_logged', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  // Badges dinamis sesuai hak akses & cakupan peran saat ini
  const pendingRequestsCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return db.getScopedRequests(currentUser, selectedKantorFilter).filter((r) => r.status === 'menunggu').length;
  }, [currentUser?.id, currentUser?.role, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, badgeVersion]);

  const pendingFollowupsCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return db.getFollowups().filter((f) => db.canAccessEntity(currentUser, f, selectedKantorFilter) && f.status === 'menunggu').length;
  }, [currentUser?.id, currentUser?.role, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, badgeVersion]);

  const unreviewedReportsCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return db.getScopedReports(currentUser, selectedKantorFilter).filter((r) => r.status === 'diunggah').length;
  }, [currentUser?.id, currentUser?.role, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, badgeVersion]);

  const todayStr = new Date().toISOString().split('T')[0];
  const psikologPendingNotesCount = currentUser
    ? db.getSessions().filter((s) => {
        if (s.psikolog_id !== currentUser.id) return false;
        const hasNote = db.getNotes().some((n) => n.session_id === s.id);
        return !hasNote && (s.status === 'selesai' || s.tanggal <= todayStr);
      }).length
    : 0;

  const pegawaiPendingRequestsCount = currentUser
    ? db.getRequests().filter((r) => r.pegawai_id === currentUser.id && r.status === 'menunggu').length
    : 0;

  const pegawaiUpcomingCount = currentUser
    ? db.getSessions().filter((s) => s.pegawai_id === currentUser.id && s.status === 'dikonfirmasi' && s.tanggal >= todayStr).length
    : 0;

  const pegawaiHistoriesCount = currentUser
    ? db.getEmployeeHistories(currentUser.id).length
    : 0;

  // 1. MENU SUPER ADMIN NASIONAL
  const superAdminGroups: MenuGroup[] = [
    {
      id: 'utama',
      title: 'Menu Utama',
      isDropdown: false,
      items: [
        { key: 'dashboard', label: 'Dashboard Nasional', icon: LayoutDashboard },
        { key: 'kalender', label: 'Kalender Nasional', icon: Calendar },
      ],
    },
    {
      id: 'persetujuan_konseling',
      title: 'Layanan & Persetujuan',
      icon: HeartHandshake,
      isDropdown: true,
      items: [
        {
          key: 'pengajuan',
          label: 'Persetujuan Pengajuan',
          icon: GitPullRequest,
          badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
        },
        {
          key: 'sesi_lanjutan',
          label: 'Usulan Sesi Lanjutan',
          icon: FileCheck2,
          badge: pendingFollowupsCount > 0 ? pendingFollowupsCount : undefined,
        },
        { key: 'rujukan', label: 'Surat Rujukan Medis', icon: FileText },
      ],
    },
    {
      id: 'kelola_tenant',
      title: 'Multi-Kantor & Personel',
      icon: Building2,
      isDropdown: true,
      items: [
        { key: 'kelola_kantor', label: 'Kelola Kantor SAR', icon: Building2 },
        { key: 'kelola_admin_kantor', label: 'Kelola Admin Kantor', icon: UserCog },
        { key: 'akun', label: 'Kelola Pegawai & Psikolog', icon: Users },
      ],
    },
    {
      id: 'kelola_sistem',
      title: 'Pengawasan & Sistem',
      icon: ShieldCheck,
      isDropdown: true,
      items: [
        { key: 'laporan', label: 'Laporan Rekap Nasional', icon: ClipboardList, badge: unreviewedReportsCount > 0 ? unreviewedReportsCount : undefined },
        { key: 'aktivitas_file', label: 'Aktivitas Berkas (Audit)', icon: FolderLock },
        { key: 'pengaturan', label: 'Pengaturan Sistem Global', icon: Settings },
      ],
    },
  ];

  // 2. MENU ADMIN KANTOR SAR (HANYA KANTOR SENDIRI, TIDAK MENGELOLA PEGAWAI/PSIKOLOG LANGSUNG)
  const adminKantorGroups: MenuGroup[] = [
    {
      id: 'utama',
      title: 'Menu Utama',
      isDropdown: false,
      items: [
        { key: 'dashboard', label: 'Dashboard Kantor SAR', icon: LayoutDashboard },
        { key: 'kalender', label: 'Kalender Kantor SAR', icon: Calendar },
      ],
    },
    {
      id: 'kelola_biro_kantor',
      title: 'Biro & Kedeputian',
      icon: Landmark,
      isDropdown: true,
      items: [
        { key: 'kelola_biro', label: 'Kelola Biro / Bagian', icon: Landmark },
        { key: 'kelola_admin_biro', label: 'Kelola Admin Biro', icon: Users },
      ],
    },
    {
      id: 'pantau_kantor',
      title: 'Laporan & Berkas',
      icon: ClipboardList,
      isDropdown: true,
      items: [
        { key: 'laporan', label: 'Laporan Kantor SAR', icon: ClipboardList, badge: unreviewedReportsCount > 0 ? unreviewedReportsCount : undefined },
        { key: 'aktivitas_file', label: 'Berkas & Arsip Kantor', icon: FolderLock },
      ],
    },
  ];

  // 3. MENU ADMIN BIRO (MENGELOLA PEGAWAI & PSIKOLOG DI BIRO SENDIRI)
  const adminBiroGroups: MenuGroup[] = [
    {
      id: 'utama',
      title: 'Menu Utama',
      isDropdown: false,
      items: [
        { key: 'dashboard', label: 'Dashboard Biro', icon: LayoutDashboard },
        { key: 'kalender', label: 'Kalender Konseling Biro', icon: Calendar },
      ],
    },
    {
      id: 'personel_biro',
      title: 'Personel & Tenaga Ahli',
      isDropdown: false,
      items: [
        { key: 'akun', label: 'Kelola Pegawai & Psikolog', icon: Users },
      ],
    },
    {
      id: 'layanan_admin',
      title: 'Layanan Konseling Biro',
      icon: HeartHandshake,
      isDropdown: true,
      items: [
        {
          key: 'pengajuan',
          label: 'Pengajuan Masuk',
          icon: GitPullRequest,
          badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
        },
        {
          key: 'sesi_lanjutan',
          label: 'Usulan Sesi Lanjutan',
          icon: FileCheck2,
          badge: pendingFollowupsCount > 0 ? pendingFollowupsCount : undefined,
        },
        { key: 'rujukan', label: 'Surat Rujukan Medis', icon: FileText },
        {
          key: 'laporan',
          label: 'Laporan Konseling Biro',
          icon: ClipboardList,
          badge: unreviewedReportsCount > 0 ? unreviewedReportsCount : undefined,
        },
      ],
    },
  ];

  // 2. MENU PSIKOLOG: Dikelompokkan rapi ke dalam Kategori & Dropdown
  const psikologGroups: MenuGroup[] = [
    {
      id: 'utama',
      title: 'Menu Utama',
      isDropdown: false,
      items: [
        { key: 'dashboard', label: 'Dashboard Psikolog', icon: LayoutDashboard },
        { key: 'kalender', label: 'Kalender Pribadi', icon: Calendar },
      ],
    },
    {
      id: 'klinis_psikolog',
      title: 'Layanan Klinis & Sesi',
      icon: HeartHandshake,
      isDropdown: true,
      items: [
        {
          key: 'sesi_saya',
          label: 'Penugasan Sesi Saya',
          icon: FileCheck2,
          badge: psikologPendingNotesCount > 0 ? psikologPendingNotesCount : undefined,
        },
        { key: 'laporan', label: 'Laporan Psikologis', icon: ClipboardList },
        { key: 'rujukan', label: 'Surat Rujukan', icon: FileText },
      ],
    },
  ];

  // 3. MENU PEGAWAI: Dikelompokkan rapi ke dalam Kategori & Dropdown
  const pegawaiGroups: MenuGroup[] = [
    {
      id: 'utama',
      title: 'Menu Utama',
      isDropdown: false,
      items: [
        { key: 'dashboard', label: 'Dashboard Pegawai', icon: LayoutDashboard },
      ],
    },
    {
      id: 'layanan_pegawai',
      title: 'Layanan Konseling SAR',
      icon: HeartHandshake,
      isDropdown: true,
      items: [
        {
          key: 'pengajuan_saya',
          label: 'Konseling & Pengajuan',
          icon: GitPullRequest,
          badge: pegawaiPendingRequestsCount > 0 ? pegawaiPendingRequestsCount : undefined,
        },
        {
          key: 'kalender',
          label: 'Jadwal Konseling Saya',
          icon: Calendar,
          badge: pegawaiUpcomingCount > 0 ? pegawaiUpcomingCount : undefined,
        },
        {
          key: 'riwayat',
          label: 'Riwayat Saya',
          icon: History,
          badge: pegawaiHistoriesCount > 0 ? pegawaiHistoriesCount : undefined,
        },
      ],
    },
  ];

  const currentGroups: MenuGroup[] =
    currentRole === 'super_admin'
      ? superAdminGroups
      : currentRole === 'admin_kantor'
      ? adminKantorGroups
      : currentRole === 'admin_biro' || currentRole === 'admin'
      ? adminBiroGroups
      : currentRole === 'psikolog'
      ? psikologGroups
      : pegawaiGroups;

  // State status buka/tutup kategori dropdown
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    persetujuan_konseling: true,
    kelola_tenant: true,
    kelola_biro_kantor: true,
    pantau_kantor: true,
    layanan_admin: true,
    kelola_sistem: true,
    klinis_psikolog: true,
    layanan_pegawai: true,
  });

  // Otomatis buka kategori jika modul aktif berada di dalamnya
  useEffect(() => {
    currentGroups.forEach((group) => {
      if (group.isDropdown && group.items.some((item) => item.key === activeModule)) {
        setOpenCategories((prev) => (prev[group.id] ? prev : { ...prev, [group.id]: true }));
      }
    });
  }, [activeModule, currentRole]);

  const toggleCategory = (groupId: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <>
      {/* Backdrop di Layar Mobile (< 768px) */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 top-16 z-40 bg-slate-900/40 md:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container: Menyatu & Tetap Kokoh (Fixed/Sticky Docked), tidak ikut tergulung saat konten di-scroll */}
      <aside
        className={`fixed md:relative top-16 md:top-0 bottom-0 left-0 z-40 shrink-0 flex flex-col h-[calc(100dvh-4rem)] md:h-full bg-white border-r border-[#E4ECE8] transition-[transform,opacity] md:transition-[width,opacity] duration-200 ease-out select-none ${
          isOpen
            ? 'w-64 translate-x-0 opacity-100 shadow-lg md:shadow-none'
            : 'w-64 md:w-0 -translate-x-full md:translate-x-0 border-r-0 opacity-0 overflow-hidden pointer-events-none'
        }`}
      >
        <div className="w-64 flex flex-col h-full shrink-0 overflow-hidden">
          <div className="flex md:hidden items-center justify-between px-4 py-2.5 border-b border-[#E4ECE8]">
            <span className="font-semibold text-xs text-slate-700">Menu Navigasi</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Menu Navigasi"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-[#EFF8F4]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Wilayah Super Admin untuk Mobile (< md) */}
          {currentRole === 'super_admin' && (
            <div className="md:hidden px-3 py-2.5 border-b border-[#E4ECE8] bg-[#F7FBF9]">
              <label htmlFor="mobileWilayahFilter" className="block text-[11px] font-semibold text-slate-500 mb-1">
                Filter Wilayah Kantor SAR
              </label>
              <select
                id="mobileWilayahFilter"
                value={selectedKantorFilter}
                onChange={(e) => setSelectedKantorFilter(e.target.value)}
                className="w-full rounded-xl border border-[#E4ECE8] bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700"
              >
                <option value="semua">Nasional (Semua Kantor SAR)</option>
                {kantors.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama} ({k.kode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <nav aria-label="Navigasi Utama" className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-4">
            {currentGroups.map((group) => {
              const isCategoryOpen = !!openCategories[group.id];
              const hasActiveChild = group.items.some((item) => item.key === activeModule);
              const groupTotalBadge = group.items.reduce((sum, item) => sum + (item.badge || 0), 0);

              if (group.isDropdown) {
                return (
                  <div key={group.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => toggleCategory(group.id)}
                      className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        hasActiveChild
                          ? 'text-slate-900'
                          : 'text-slate-500 hover:text-emerald-800 hover:bg-[#EFF8F4]'
                      }`}
                    >
                      <span className="truncate">{group.title}</span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {groupTotalBadge > 0 && !isCategoryOpen && (
                          <span className="font-mono tabular-nums text-[11px] font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded-md">
                            {groupTotalBadge}
                          </span>
                        )}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-150 ${
                            isCategoryOpen ? 'rotate-180 text-slate-700' : 'text-slate-400'
                          }`}
                        />
                      </div>
                    </button>

                    {isCategoryOpen && (
                      <div className="space-y-1 pl-2">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          const isActive = activeModule === item.key;

                          return (
                            <a
                              key={item.key}
                              href={`#${item.key}`}
                              onClick={(e) => {
                                e.preventDefault();
                                onNavigate(item.key);
                                if (window.innerWidth < 768) onClose();
                              }}
                              className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs transition-colors ${
                                isActive
                                  ? 'bg-[#23B091] text-white font-semibold shadow-xs'
                                  : 'text-slate-600 font-medium hover:bg-[#EFF8F4] hover:text-emerald-800'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Icon
                                  className={`h-4 w-4 shrink-0 ${
                                    isActive ? 'text-white' : 'text-slate-400'
                                  }`}
                                />
                                <span className="truncate">{item.label}</span>
                              </div>

                              {item.badge !== undefined && (
                                <span
                                  className={`font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                                    isActive
                                      ? 'bg-white/20 text-white'
                                      : 'bg-[#F2F7F5] text-slate-700'
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={group.id} className="space-y-1">
                  <div className="px-2.5 pb-0.5 text-[11px] font-semibold text-slate-400">
                    {group.title}
                  </div>

                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeModule === item.key;

                    return (
                      <a
                        key={item.key}
                        href={`#${item.key}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.key);
                          if (window.innerWidth < 768) onClose();
                        }}
                        className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs transition-colors ${
                          isActive
                            ? 'bg-[#23B091] text-white font-semibold shadow-xs'
                            : 'text-slate-600 font-medium hover:bg-[#EFF8F4] hover:text-emerald-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-white' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {item.badge !== undefined && (
                          <span
                            className={`font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-[#F2F7F5] text-slate-700'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          <div className="px-3.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#E4ECE8] text-xs space-y-2.5 shrink-0 bg-white">
            <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                <PhoneCall className="h-3.5 w-3.5 text-emerald-700" />
                <span>SAR 115</span>
              </span>
              <span className="tabular-nums">Siaga 24 Jam</span>
            </div>

            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl border border-[#E4ECE8] bg-white hover:bg-rose-50/70 hover:text-rose-700 text-slate-700 font-medium text-xs transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Confirmation Modal Logout */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Konfirmasi Keluar Akun"
        message="Apakah Anda yakin ingin keluar dari portal konseling BASARNAS?"
        confirmLabel="Ya, Keluar Akun"
        cancelLabel="Batal"
        variant="danger"
        onConfirm={() => {
          setIsLogoutModalOpen(false);
          db.logActivity({
            actor: currentUser,
            section: 'AUTENTIKASI',
            action: 'LOGOUT_AKUN',
            keterangan: `Pengguna ${currentUser.nama_lengkap} (${currentUser.role.toUpperCase()}) keluar dari sesi aplikasi`,
          });
          logout();
        }}
        onCancel={() => setIsLogoutModalOpen(false)}
      />
    </>
  );
};

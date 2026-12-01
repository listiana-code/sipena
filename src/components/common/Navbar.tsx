import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  LogOut,
  Phone,
  ChevronDown,
  User,
  Shield,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NotificationBell } from './NotificationBell';
import { Kantor } from '../../lib/types';

interface NavbarProps {
  onToggleSidebar: () => void;
  onNavigateProfile: (tab?: 'pribadi' | 'keamanan') => void;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  admin_kantor: 'Admin Kantor',
  admin_biro: 'Admin Biro',
  admin: 'Admin Biro',
  psikolog: 'Psikolog',
  pegawai: 'Pegawai',
};

export const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, onNavigateProfile }) => {
  const {
    currentUser,
    currentRole,
    setActiveModule,
    logout,
    settings,
    kantors,
    currentKantor,
    currentBiro,
    selectedKantorFilter,
    setSelectedKantorFilter,
  } = useApp();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
      }
    }

    if (isProfileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileOpen]);

  const scopeText =
    currentRole === 'admin_kantor'
      ? currentKantor?.nama || currentUser.nama_kantor || 'Kantor SAR'
      : currentRole === 'admin_biro' || currentRole === 'admin'
      ? `${currentKantor?.nama || currentUser.nama_kantor || 'Kantor SAR'} / ${currentBiro?.nama || currentUser.nama_biro || 'Biro'}`
      : currentKantor?.nama || currentUser.nama_kantor || currentUser.unit_kerja;

  const roleLabel = ROLE_LABELS[currentUser?.role || 'pegawai'] || currentUser?.role;

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between gap-4 px-3 sm:px-6 bg-white border-b border-[#E4ECE8] select-none shrink-0">
      {/* Zona Kiri: Toggle Sidebar, Wordmark SAR SIPENA (kembali ke dashboard), dan Lingkup Kerja */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-2.5 sm:p-2 min-h-10 min-w-10 sm:min-h-0 sm:min-w-0 flex items-center justify-center rounded-xl text-slate-600 hover:text-emerald-800 hover:bg-[#EFF8F4] transition-colors shrink-0 cursor-pointer"
          aria-label="Toggle Sidebar Menu"
          title="Buka atau sembunyikan navigasi"
        >
          <Menu className="h-5 w-5" />
        </button>

        <a
          href="#dashboard"
          onClick={(e) => {
            e.preventDefault();
            setActiveModule('dashboard');
          }}
          className="flex items-center gap-2.5 shrink-0 group whitespace-nowrap"
          title="Kembali ke Dashboard Utama"
          aria-label="Kembali ke Dashboard Utama"
        >
          {settings.identitas?.logo_url ? (
            <img
              src={settings.identitas.logo_url}
              alt={settings.identitas?.nama_aplikasi || 'SIPENA'}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-xl object-contain shrink-0 bg-white border border-[#E4ECE8] p-0.5"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#23B091] text-white font-bold text-xs tracking-wider shrink-0 group-hover:bg-emerald-700 transition-colors">
              {settings.identitas?.logo_teks || 'SAR'}
            </div>
          )}
          <span className="text-sm font-bold tracking-tight text-slate-900 group-hover:text-emerald-800 transition-colors whitespace-nowrap">
            {settings.identitas?.nama_aplikasi || 'SIPENA'}
          </span>
        </a>

        {/* Pemisah & Konteks Wilayah Tanpa Kotak Kapsul */}
        <div className="hidden md:flex items-center gap-3 pl-3 border-l border-[#E4ECE8] min-w-0 text-xs text-slate-600">
          {currentRole === 'super_admin' ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-slate-400 font-medium whitespace-nowrap">Wilayah:</span>
              <select
                value={selectedKantorFilter}
                onChange={(e) => setSelectedKantorFilter(e.target.value)}
                aria-label="Filter wilayah Kantor SAR"
                className="bg-transparent text-slate-900 font-semibold text-xs rounded-lg focus-visible:ring-2 focus-visible:ring-emerald-700 hover:text-emerald-800 truncate max-w-[240px] py-1"
                title="Pilih cakupan Kantor SAR"
              >
                <option value="semua">Nasional (Semua Kantor SAR)</option>
                {kantors.map((k: Kantor) => (
                  <option key={k.id} value={k.id}>
                    {k.nama} ({k.kode})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="truncate max-w-[260px] font-medium text-slate-600">
              {scopeText}
            </span>
          )}
        </div>
      </div>

      {/* Zona Kanan: Bantuan WA, Lonceng Notifikasi, dan Dropdown Profil */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {currentRole !== 'admin' && currentRole !== 'super_admin' && (
          <a
            href={`https://wa.me/${((typeof window !== 'undefined' ? localStorage.getItem('basarnas_admin_wa') : null) || settings.identitas?.kontak_bantuan || '6281234567890').replace(/[^0-9]/g, '')}?text=${encodeURIComponent('Halo Admin Konseling BASARNAS, saya memerlukan bantuan terkait layanan konseling psikologis.')}`}
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-emerald-800 hover:bg-[#EFF8F4] transition-colors whitespace-nowrap"
            title="Hubungi Admin Konseling via WhatsApp"
            aria-label="Hubungi Admin Konseling via WhatsApp"
          >
            <Phone className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            <span className="hidden lg:inline">Bantuan WA</span>
          </a>
        )}

        <NotificationBell />

        <div className="h-5 w-px bg-[#E4ECE8] hidden sm:block" />

        {/* Dropdown Profil Pengguna */}
        <div className="relative" ref={profileDropdownRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className={`flex items-center gap-2 py-1 px-1.5 sm:pr-2 rounded-xl transition-colors group text-left shrink-0 cursor-pointer ${
              isProfileOpen ? 'bg-[#EFF8F4]' : 'hover:bg-[#EFF8F4]'
            }`}
            title="Menu Profil"
          >
            {currentUser?.foto_url ? (
              <img
                src={currentUser.foto_url}
                alt={currentUser.nama_lengkap}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-xl object-cover border border-[#E4ECE8] shrink-0"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-white font-semibold text-xs shrink-0">
                {currentUser?.nama_lengkap ? currentUser.nama_lengkap.charAt(0) : 'U'}
              </div>
            )}
            <div className="hidden lg:block text-left text-xs leading-tight shrink-0">
              <div className="font-semibold text-slate-900 truncate max-w-[120px] group-hover:text-emerald-800 transition-colors">
                {currentUser?.nama_lengkap ? currentUser.nama_lengkap.split(' ')[0] : 'Pengguna'}
              </div>
              <div className="text-[11px] text-slate-500">
                {roleLabel}
              </div>
            </div>
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 group-hover:text-emerald-800 transition-transform duration-150 ${
                isProfileOpen ? 'rotate-180 text-emerald-800' : ''
              }`}
            />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Menu Profil Pengguna"
              className="absolute right-0 mt-2 w-60 rounded-2xl bg-white border border-[#E4ECE8] shadow-[0_12px_32px_rgba(16,42,36,0.12)] z-50 overflow-hidden py-1.5"
            >
              {/* Ringkasan Identitas Pengguna */}
              <div className="px-3.5 py-2.5 border-b border-[#E4ECE8] bg-[#F7FBF9]/70">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {currentUser?.nama_lengkap || 'Pengguna'}
                </div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5 tabular-nums">
                  {currentUser?.nip ? `NIP ${currentUser.nip} · ` : ''}
                  {roleLabel}
                </div>
              </div>

              <div className="p-1.5 space-y-0.5">
                <a
                  href="#profil"
                  role="menuitem"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsProfileOpen(false);
                    onNavigateProfile('pribadi');
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#EFF8F4] hover:text-emerald-900 transition-colors cursor-pointer"
                >
                  <User className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Profil Saya</span>
                </a>

                <a
                  href="#profil"
                  role="menuitem"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsProfileOpen(false);
                    onNavigateProfile('keamanan');
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#EFF8F4] hover:text-emerald-900 transition-colors cursor-pointer"
                >
                  <Shield className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Keamanan</span>
                </a>
              </div>

              <div className="border-t border-[#E4ECE8] mx-1.5 my-1" />

              <div className="px-1.5 pb-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsProfileOpen(false);
                    logout();
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer text-left"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

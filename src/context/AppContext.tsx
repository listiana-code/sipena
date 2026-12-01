import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, ReactNode } from 'react';
import {
  UserProfile,
  UserRole,
  NotificationItem,
  AppSettings,
  StoredFile,
  Referral,
  Kantor,
  Biro,
} from '../../lib/types';
import { db } from '../../lib/storage';
import { notify } from '../../lib/notify';
import { TemplateContext } from '../../lib/template';

interface AppContextType {
  isAuthenticated: boolean;
  login: (userId: string) => void;
  logout: () => void;
  currentUser: UserProfile;
  currentRole: UserRole;
  kantors: Kantor[];
  biros: Biro[];
  currentKantor: Kantor | undefined;
  currentBiro: Biro | undefined;
  selectedKantorFilter: string;
  setSelectedKantorFilter: (kantorId: string) => void;
  refreshKantors: () => void;
  refreshBiros: () => void;
  switchRole: (role: UserRole) => void;
  switchUser: (userId: string) => void;
  activeModule: string;
  setActiveModule: (module: string) => void;
  navigateToModule: (module: string) => void;
  navigateBack: () => void;
  canGoBack: boolean;
  theme: 'terang' | 'gelap' | 'sistem';
  setTheme: (theme: 'terang' | 'gelap' | 'sistem') => void;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  settings: AppSettings;
  refreshSettings: () => void;
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  reloadNotifications: () => void;
  activeViewerFile: StoredFile | null;
  openFileViewer: (file: StoredFile) => void;
  closeFileViewer: () => void;
  activeReferralModal: Referral | null;
  openReferralModal: (referral: Referral) => void;
  closeReferralModal: () => void;
  triggerNotify: (eventKey: string, context: TemplateContext, targets?: { userId: string; role: UserRole; phone?: string }[]) => Promise<void>;
  updateCurrentUserPhoto: (photoUrl: string) => void;
  refreshProfiles: () => void;
  t: (key: string, fallback?: string) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const APP_TEXTS: Record<string, string> = {
  dashboard_title: 'SIPENA - Sistem Informasi Pelayanan, Aman Dan Nyaman',
  counseling_confidential_notice: 'Layanan konseling ini menjamin kerahasiaan penuh data pribadi dan catatan psikologis Anda.',
  empty_requests: 'Belum ada permohonan konseling.',
  empty_sessions: 'Tidak ada jadwal sesi konseling pada rentang tanggal ini.',
};

// Fallback aman: profil tamu tanpa hak akses (BUKAN Super Admin) yang referensialnya stabil
const GUEST_USER: UserProfile = {
  id: 'guest',
  nip: '',
  nama_lengkap: 'Tamu',
  email: '',
  no_wa: '',
  no_wa_terverifikasi: false,
  role: 'pegawai',
  unit_kerja: 'BASARNAS',
  pangkat_golongan: '',
  jabatan: '',
  status_akun: 'dinonaktifkan',
  custom_data: {},
  preferensi_tampilan: {
    tema: 'terang',
    kurangi_animasi: false,
    kepadatan: 'nyaman',
    baris_per_halaman: 10,
    format_tanggal: 'DD/MM/YYYY',
    format_jam: '24',
    zona_waktu: 'Asia/Jakarta',
    awal_pekan: 1,
    pintasan_keyboard: false,
  },
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [profiles, setProfiles] = useState<UserProfile[]>(() => db.getProfiles());

  // Autentikasi: Login / Logout State (Default true agar aplikasi langsung terbuka ke sistem)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const explicitLogout = sessionStorage.getItem('basarnas_auth_logged_out');
        if (explicitLogout === 'true') return false;
      }
      return true;
    } catch {
      return true;
    }
  });

  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('basarnas_auth_user_id');
        const activeProfiles = db.getProfiles();
        if (stored && activeProfiles.some((p) => p.id === stored && p.status_akun === 'aktif')) {
          return stored;
        }
        const fallbackAdmin = activeProfiles.find((p) => p.role === 'super_admin' || p.id === 'user-admin-01') || activeProfiles[0];
        if (fallbackAdmin) {
          localStorage.setItem('basarnas_auth_user_id', fallbackAdmin.id);
          return fallbackAdmin.id;
        }
      }
      return 'user-admin-01';
    } catch {
      return 'user-admin-01';
    }
  });

  const currentUser = useMemo(() => {
    if (!isAuthenticated) return GUEST_USER;
    const found = profiles.find((p: UserProfile) => p.id === currentUserId) || (currentUserId ? db.getProfileById(currentUserId) : undefined);
    if (found && found.status_akun === 'aktif') return found;
    // Fallback ke profil Super Admin aktif
    const defaultSuperAdmin = profiles.find((p: UserProfile) => p.role === 'super_admin' || p.id === 'user-admin-01');
    return defaultSuperAdmin || found || GUEST_USER;
  }, [isAuthenticated, profiles, currentUserId]);

  const currentRole = currentUser?.role || 'pegawai';

  // Multi-Tenant: Kantor & Biro States
  const [kantors, setKantors] = useState<Kantor[]>(() => db.getKantors());
  const [biros, setBiros] = useState<Biro[]>(() => db.getBiros());
  const [selectedKantorFilter, setSelectedKantorFilter] = useState<string>('semua');

  const currentKantor = useMemo(
    () => kantors.find((k: Kantor) => k.id === currentUser?.kantor_id),
    [kantors, currentUser?.kantor_id]
  );
  const currentBiro = useMemo(
    () => biros.find((b: Biro) => b.id === currentUser?.biro_id),
    [biros, currentUser?.biro_id]
  );

  const refreshKantors = useCallback(() => setKantors(db.getKantors()), []);
  const refreshBiros = useCallback(() => setBiros(db.getBiros()), []);

  // Global Active Module Navigation & History Stack dengan Hash URL Sync (Status Bar URL Preview)
  const [activeModule, setActiveModuleState] = useState<string>(() => {
    try {
      if (typeof window !== 'undefined') {
        const hash = window.location.hash.replace(/^#/, '');
        if (hash) return hash;
      }
    } catch {}
    return 'dashboard';
  });
  const [moduleHistory, setModuleHistory] = useState<string[]>(['dashboard']);

  const navigateToModule = useCallback((mod: string) => {
    setActiveModuleState(mod);
    setModuleHistory((prev) => {
      if (prev[prev.length - 1] === mod) return prev;
      return prev.length >= 30 ? [...prev.slice(-29), mod] : [...prev, mod];
    });
    try {
      if (typeof window !== 'undefined' && window.location.hash !== `#${mod}`) {
        window.history.replaceState(null, '', `#${mod}`);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash) {
        setActiveModuleState((prev) => (hash !== prev ? hash : prev));
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const setActiveModule = navigateToModule;

  const navigateBack = useCallback(() => {
    setModuleHistory((prev) => {
      if (prev.length > 1) {
        const nextHist = prev.slice(0, -1);
        const prevMod = nextHist[nextHist.length - 1] || 'dashboard';
        setActiveModuleState(prevMod);
        try {
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', `#${prevMod}`);
          }
        } catch {}
        return nextHist;
      } else {
        setActiveModuleState('dashboard');
        try {
          if (typeof window !== 'undefined') {
            window.history.replaceState(null, '', '#dashboard');
          }
        } catch {}
        return ['dashboard'];
      }
    });
  }, []);

  const canGoBack = activeModule !== 'dashboard' || moduleHistory.length > 1;

  const [settings, setSettings] = useState<AppSettings>(() => db.getSettings());
  const [theme, setThemeState] = useState<'terang' | 'gelap' | 'sistem'>('terang');
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  // Sync notifikasi secara murni tanpa efek samping yang memicu loop
  const [notifVersion, setNotifVersion] = useState(0);
  const reloadNotifications = useCallback(() => setNotifVersion((v) => v + 1), []);

  const notifications = useMemo(() => {
    if (isAuthenticated && currentUserId && currentUserId !== 'guest') {
      return db.getNotifications(currentUserId);
    }
    return [];
  }, [isAuthenticated, currentUserId, notifVersion]);

  const unreadNotificationCount = useMemo(
    () => notifications.reduce((acc, n: NotificationItem) => (n.is_read ? acc : acc + 1), 0),
    [notifications]
  );

  const [activeViewerFile, setActiveViewerFile] = useState<StoredFile | null>(null);
  const [activeReferralModal, setActiveReferralModal] = useState<Referral | null>(null);

  // Sync reaktif jika ada data profil yang diperbarui oleh Admin
  useEffect(() => {
    const handleSyncProfiles = () => {
      setProfiles(db.getProfiles());
      setKantors(db.getKantors());
      setBiros(db.getBiros());
    };
    window.addEventListener('basarnas_profile_updated', handleSyncProfiles);
    window.addEventListener('storage', handleSyncProfiles);
    return () => {
      window.removeEventListener('basarnas_profile_updated', handleSyncProfiles);
      window.removeEventListener('storage', handleSyncProfiles);
    };
  }, []);

  // Efek penerapan tema & CSS Variables dinamis (Mode Terang Cerah)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');

    // Terapkan palet warna CSS variables Mint-Sage
    root.style.setProperty('--bg-main', '#F4F8F6');
    root.style.setProperty('--bg-card', '#FFFFFF');
    root.style.setProperty('--border-color', '#E4ECE8');
    root.style.setProperty('--text-primary', '#0F172A');
    root.style.setProperty('--text-secondary', '#64748B');
    root.style.setProperty('--primary-color', '#1D9B7E');
    root.style.setProperty('--primary-hover', '#157D65');
    root.style.setProperty('--accent-color', '#23B091');
    root.style.setProperty('--app-radius', settings.tema_palet?.radius || '12px');
  }, [theme, settings?.tema_palet?.radius]);

  const login = useCallback(
    (userId: string) => {
      setCurrentUserId(userId);
      setIsAuthenticated(true);
      try {
        sessionStorage.removeItem('basarnas_auth_logged_out');
        localStorage.setItem('basarnas_auth_logged_in', 'true');
        localStorage.setItem('basarnas_auth_user_id', userId);
      } catch {
        // ignore
      }

      navigateToModule('dashboard');
    },
    [navigateToModule]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    try {
      sessionStorage.setItem('basarnas_auth_logged_out', 'true');
      localStorage.setItem('basarnas_auth_logged_in', 'false');
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback(
    (newTheme: 'terang' | 'gelap' | 'sistem') => {
      setThemeState(newTheme);
      if (currentUser && currentUser.id !== 'guest') {
        currentUser.preferensi_tampilan.tema = newTheme;
        db.saveProfile(currentUser);
        setProfiles(db.getProfiles());
      }
    },
    [currentUser]
  );

  const switchRole = useCallback(
    (role: UserRole) => {
      const freshProfiles = db.getProfiles();
      setProfiles(freshProfiles);
      let targetUser = freshProfiles.find((p) => p.role === role && p.status_akun === 'aktif');
      if (!targetUser) {
        if (role === 'super_admin' || role === 'admin') {
          targetUser = freshProfiles.find((p) => p.role === 'super_admin' && p.status_akun === 'aktif') || freshProfiles[0];
        } else if (role === 'admin_kantor') {
          targetUser = freshProfiles.find((p) => p.role === 'admin_kantor' && p.status_akun === 'aktif');
        } else if (role === 'admin_biro') {
          targetUser = freshProfiles.find((p) => p.role === 'admin_biro' && p.status_akun === 'aktif');
        }
      }
      if (targetUser) {
        setCurrentUserId(targetUser.id);
        try {
          localStorage.setItem('basarnas_auth_user_id', targetUser.id);
        } catch {
          // ignore
        }

        // Pastikan modul yang aktif valid untuk role yang baru
        if (role === 'pegawai') {
          const allowedPegawai = ['dashboard', 'dashboard_pegawai', 'pengajuan_saya', 'kalender', 'profil'];
          if (!allowedPegawai.includes(activeModule)) {
            navigateToModule('dashboard');
          }
        } else if (role === 'psikolog') {
          const allowedPsikolog = ['dashboard', 'dashboard_psikolog', 'sesi_saya', 'kalender', 'rujukan', 'profil'];
          if (!allowedPsikolog.includes(activeModule)) {
            navigateToModule('dashboard');
          }
        } else if (role === 'super_admin') {
          const allowedSuperAdmin = ['dashboard', 'kelola_kantor', 'kelola_admin_kantor', 'kalender', 'laporan', 'aktivitas_file', 'pengaturan', 'profil'];
          if (!allowedSuperAdmin.includes(activeModule)) {
            navigateToModule('dashboard');
          }
        } else if (role === 'admin_kantor') {
          const allowedAdminKantor = ['dashboard', 'kelola_biro', 'kelola_admin_biro', 'kalender', 'laporan', 'profil'];
          if (!allowedAdminKantor.includes(activeModule)) {
            navigateToModule('dashboard');
          }
        } else {
          const allowedAdminBiro = ['dashboard', 'kalender', 'pengajuan', 'sesi_lanjutan', 'rujukan', 'aktivitas_file', 'akun', 'laporan', 'profil'];
          if (!allowedAdminBiro.includes(activeModule)) {
            navigateToModule('dashboard');
          }
        }
      }
    },
    [activeModule, navigateToModule]
  );

  const switchUser = useCallback((userId: string) => {
    const freshProfiles = db.getProfiles();
    setProfiles(freshProfiles);
    const user = freshProfiles.find((p) => p.id === userId);
    if (user) {
      setCurrentUserId(user.id);
      try {
        localStorage.setItem('basarnas_auth_user_id', user.id);
      } catch {
        // ignore
      }
    }
  }, []);

  const refreshProfiles = useCallback(() => {
    setProfiles(db.getProfiles());
  }, []);

  const updateCurrentUserPhoto = useCallback(
    (photoUrl: string) => {
      if (currentUser && currentUser.id !== 'guest') {
        const updated: UserProfile = {
          ...currentUser,
          foto_url: photoUrl,
        };
        db.saveProfile(updated);
        setProfiles(db.getProfiles());
      }
    },
    [currentUser]
  );

  const refreshSettings = useCallback(() => {
    setSettings(db.getSettings());
  }, []);

  const markNotificationRead = useCallback(
    (id: string) => {
      db.markNotificationAsRead(id);
      reloadNotifications();
    },
    [reloadNotifications]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (currentUser) {
      db.markAllNotificationsAsRead(currentUser.id);
      reloadNotifications();
    }
  }, [currentUser, reloadNotifications]);

  const openFileViewer = useCallback(
    (file: StoredFile) => {
      setActiveViewerFile(file);
      if (currentUser) {
        db.logFileAccess({
          file_id: file.id,
          file_name: file.nama_file,
          user_id: currentUser.id,
          user_name: currentUser.nama_lengkap,
          role: currentUser.role,
          aksi: 'lihat',
          ip_address: '10.20.4.15',
          user_agent: navigator.userAgent,
          detail: { mode: 'preview_viewer' },
        });
      }
    },
    [currentUser]
  );

  const closeFileViewer = useCallback(() => {
    setActiveViewerFile(null);
  }, []);

  const openReferralModal = useCallback(
    (referral: Referral) => {
      setActiveReferralModal(referral);
      if (currentUser) {
        db.logFileAccess({
          file_id: referral.file_id || referral.id,
          file_name: `Surat_Rujukan_${referral.nomor_surat}.pdf`,
          user_id: currentUser.id,
          user_name: currentUser.nama_lengkap,
          role: currentUser.role,
          aksi: 'lihat',
          ip_address: '10.20.4.15',
          user_agent: navigator.userAgent,
          detail: { mode: 'preview_surat_rujukan' },
        });
      }
    },
    [currentUser]
  );

  const closeReferralModal = useCallback(() => {
    setActiveReferralModal(null);
  }, []);

  const triggerNotify = useCallback(
    async (
      eventKey: string,
      context: TemplateContext,
      customTargets?: { userId: string; role: UserRole; phone?: string }[]
    ) => {
      let targets = customTargets;
      if (!targets || targets.length === 0) {
        targets = [
          {
            userId: currentUser.id,
            role: currentUser.role,
            phone: currentUser.no_wa,
          },
        ];
      }

      await notify(eventKey, targets, context, {
        onNotificationCreated: (notif) => {
          db.saveNotification(notif);
          reloadNotifications();
        },
        onWaLogged: (walog) => {
          db.saveWaLog(walog);
        },
      });
    },
    [currentUser.id, currentUser.role, currentUser.no_wa, reloadNotifications]
  );

  const t = useCallback((key: string, fallback = ''): string => {
    return APP_TEXTS[key] || fallback || key;
  }, []);

  const contextValue = useMemo<AppContextType>(
    () => ({
      isAuthenticated,
      login,
      logout,
      currentUser,
      currentRole,
      kantors,
      biros,
      currentKantor,
      currentBiro,
      selectedKantorFilter,
      setSelectedKantorFilter,
      refreshKantors,
      refreshBiros,
      switchRole,
      switchUser,
      activeModule,
      setActiveModule,
      navigateToModule,
      navigateBack,
      canGoBack,
      theme,
      setTheme,
      reducedMotion,
      setReducedMotion,
      settings,
      refreshSettings,
      notifications,
      unreadNotificationCount,
      markNotificationRead,
      markAllNotificationsRead,
      reloadNotifications,
      activeViewerFile,
      openFileViewer,
      closeFileViewer,
      activeReferralModal,
      openReferralModal,
      closeReferralModal,
      triggerNotify,
      updateCurrentUserPhoto,
      refreshProfiles,
      t,
    }),
    [
      isAuthenticated,
      login,
      logout,
      currentUser,
      currentRole,
      kantors,
      biros,
      currentKantor,
      currentBiro,
      selectedKantorFilter,
      refreshKantors,
      refreshBiros,
      switchRole,
      switchUser,
      activeModule,
      setActiveModule,
      navigateToModule,
      navigateBack,
      canGoBack,
      theme,
      setTheme,
      reducedMotion,
      settings,
      refreshSettings,
      notifications,
      unreadNotificationCount,
      markNotificationRead,
      markAllNotificationsRead,
      reloadNotifications,
      activeViewerFile,
      openFileViewer,
      closeFileViewer,
      activeReferralModal,
      openReferralModal,
      closeReferralModal,
      triggerNotify,
      updateCurrentUserPhoto,
      refreshProfiles,
      t,
    ]
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp harus digunakan di dalam AppProvider');
  }
  return context;
};

// ====================================================================
// SISTEM MANAJEMEN KONSELING PEGAWAI BASARNAS
// Komponen Utama Aplikasi (App.tsx) — Route-level Code Splitting
// ====================================================================

import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { PageTransition } from './components/common/PageTransition';
import { LoginPageSkeleton, PageSkeleton } from './components/common/Skeleton';
import { ShieldAlert, ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';

// Helper lazy-load dengan retry otomatis & pemulihan aman jika server dev/chunk diperbarui
function lazyWithRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    const delays = [250, 600];
    let lastError: unknown;
    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < delays.length) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
        }
      }
    }

    // Jika masih gagal karena cache chunk/Vite dep hash berubah setelah restart server, reload sekali dengan aman
    try {
      const key = 'sipena_chunk_reload_ts';
      const lastReload = Number(sessionStorage.getItem(key) || '0');
      const now = Date.now();
      if (!lastReload || now - lastReload > 10000) {
        sessionStorage.setItem(key, String(now));
        window.location.reload();
        return new Promise<{ default: T }>(() => {});
      }
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }

    throw lastError;
  });
}

class RouteErrorBoundary extends Component<
  { children: React.ReactNode; resetKey?: string; onFallbackHome?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; resetKey?: string; onFallbackHome?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey?: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E4ECE8] text-center space-y-4">
          <div className="h-11 w-11 mx-auto rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <RefreshCw className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">Halaman Perlu Dimuat Ulang</h2>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed max-w-md mx-auto">
              Modul halaman tidak dapat dimuat karena koneksi terputus atau sesi server baru saja diperbarui.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            {this.props.onFallbackHome && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  this.props.onFallbackHome?.();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Ke Dashboard</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy Views & Heavy Modals (dimuat sesuai kebutuhan / on-demand)
const LoginPage = lazyWithRetry(() => import('./components/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const FileViewer = lazyWithRetry(() => import('./components/file/FileViewer').then((m) => ({ default: m.FileViewer })));
const SuratRujukanModal = lazyWithRetry(() =>
  import('./components/referral/SuratRujukanModal').then((m) => ({ default: m.SuratRujukanModal }))
);

const AdminDashboard = lazyWithRetry(() =>
  import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminPengajuan = lazyWithRetry(() =>
  import('./components/admin/AdminPengajuan').then((m) => ({ default: m.AdminPengajuan }))
);
const AdminSesiLanjutan = lazyWithRetry(() =>
  import('./components/admin/AdminSesiLanjutan').then((m) => ({ default: m.AdminSesiLanjutan }))
);
const AdminRujukan = lazyWithRetry(() =>
  import('./components/admin/AdminSesiLanjutan').then((m) => ({ default: m.AdminRujukan }))
);
const AdminAktivitasFile = lazyWithRetry(() =>
  import('./components/admin/AdminAktivitasFile').then((m) => ({ default: m.AdminAktivitasFile }))
);
const AdminAkun = lazyWithRetry(() => import('./components/admin/AdminAkun').then((m) => ({ default: m.AdminAkun })));
const AdminPengaturan = lazyWithRetry(() =>
  import('./components/admin/AdminPengaturan').then((m) => ({ default: m.AdminPengaturan }))
);
const SchedulerCalendar = lazyWithRetry(() =>
  import('./components/calendar/SchedulerCalendar').then((m) => ({ default: m.SchedulerCalendar }))
);
const PsikologSesi = lazyWithRetry(() =>
  import('./components/psikolog/PsikologSesi').then((m) => ({ default: m.PsikologSesi }))
);
const PegawaiPengajuan = lazyWithRetry(() =>
  import('./components/pegawai/PegawaiPengajuan').then((m) => ({ default: m.PegawaiPengajuan }))
);
const ProfileSettings = lazyWithRetry(() =>
  import('./components/profile/ProfileSettings').then((m) => ({ default: m.ProfileSettings }))
);
const PegawaiDashboard = lazyWithRetry(() =>
  import('./components/pegawai/PegawaiDashboard').then((m) => ({ default: m.PegawaiDashboard }))
);
const PegawaiRiwayat = lazyWithRetry(() =>
  import('./components/pegawai/PegawaiRiwayat').then((m) => ({ default: m.PegawaiRiwayat }))
);
const PsikologDashboard = lazyWithRetry(() =>
  import('./components/psikolog/PsikologDashboard').then((m) => ({ default: m.PsikologDashboard }))
);
const LaporanModule = lazyWithRetry(() =>
  import('./components/report/LaporanModule').then((m) => ({ default: m.LaporanModule }))
);
const SuperAdminKantor = lazyWithRetry(() =>
  import('./components/admin/SuperAdminKantor').then((m) => ({ default: m.SuperAdminKantor }))
);
const AdminKantorBiro = lazyWithRetry(() =>
  import('./components/admin/AdminKantorBiro').then((m) => ({ default: m.AdminKantorBiro }))
);

const MainAppContent: React.FC = () => {
  const {
    isAuthenticated,
    login,
    currentRole,
    activeModule,
    setActiveModule,
    activeViewerFile,
    activeReferralModal,
    closeReferralModal,
    currentKantor,
  } = useApp();

  // Responsive sidebar open state: default open on desktop & tablet (>= 768px) dan sinkron saat rotasi layar
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return true;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (e: MediaQueryListEvent) => setSidebarOpen(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const [profileTabRequest, setProfileTabRequest] = useState<{
    tab: 'pribadi' | 'keamanan';
    seq: number;
  }>({ tab: 'pribadi', seq: 0 });

  const handleNavigateProfile = (tab: 'pribadi' | 'keamanan' = 'pribadi') => {
    setProfileTabRequest((prev) => ({ tab, seq: prev.seq + 1 }));
    setActiveModule('profil');
  };

  // Jika belum login, tampilkan Halaman Login Resmi
  if (!isAuthenticated) {
    return (
      <RouteErrorBoundary resetKey="login">
        <Suspense fallback={<LoginPageSkeleton />}>
          <LoginPage onLogin={login} />
        </Suspense>
      </RouteErrorBoundary>
    );
  }

  // Komponen Penolakan Akses (Access Denied Guard)
  const AccessDeniedCard = ({ title, message, target }: { title: string; message: string; target?: string }) => (
    <div className="p-6 max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E4ECE8] text-center space-y-4">
      <div className="h-11 w-11 mx-auto rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-700">
        <ShieldAlert className="h-5 w-5" />
      </div>
      <div>
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed max-w-md mx-auto">{message}</p>
      </div>
      <div className="pt-1">
        <a
          href={`#${target || 'dashboard'}`}
          onClick={(e) => {
            e.preventDefault();
            setActiveModule(target || 'dashboard');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Halaman Utama</span>
        </a>
      </div>
    </div>
  );

  // Render view berdasarkan activeModule dan role
  const renderActiveView = () => {
    switch (activeModule) {
      // General / Universal
      case 'kalender':
        return <SchedulerCalendar />;
      case 'profil':
        return (
          <ProfileSettings
            requestedTab={profileTabRequest.tab}
            requestSeq={profileTabRequest.seq}
          />
        );
      case 'laporan':
        return <LaporanModule />;

      // Dashboard Utama Per Peran (Role-Based Dashboards)
      case 'dashboard':
        if (currentRole === 'psikolog') {
          return <PsikologDashboard onNavigate={setActiveModule} />;
        }
        if (currentRole === 'pegawai') {
          return <PegawaiDashboard onNavigate={setActiveModule} />;
        }
        return <AdminDashboard onNavigate={setActiveModule} />;

      case 'dashboard_psikolog':
        return <PsikologDashboard onNavigate={setActiveModule} />;

      case 'dashboard_pegawai':
        return <PegawaiDashboard onNavigate={setActiveModule} />;

      // Super Admin: Kelola Kantor SAR & Admin Kantor
      case 'kelola_kantor':
      case 'kelola_admin_kantor':
        if (currentRole !== 'super_admin' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Terbatas: Khusus Super Admin"
              message="Halaman pengelolaan Kantor SAR dan Admin Kantor hanya dapat diakses oleh akun dengan tingkat kewenangan Super Admin Nasional."
            />
          );
        }
        return <SuperAdminKantor initialTab={activeModule === 'kelola_admin_kantor' ? 'admin_kantor' : 'kantor'} />;

      // Admin Kantor: Kelola Biro & Admin Biro
      case 'kelola_biro':
      case 'kelola_admin_biro':
        if (currentRole !== 'admin_kantor' && currentRole !== 'super_admin' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Terbatas: Khusus Admin Kantor"
              message="Halaman pengelolaan Biro dan Admin Biro hanya dapat diakses oleh Admin Kantor SAR terkait."
            />
          );
        }
        return <AdminKantorBiro initialTab={activeModule === 'kelola_admin_biro' ? 'admin_biro' : 'biro'} />;

      // Admin Biro / Admin: Kelola Akun Pegawai & Psikolog
      case 'akun':
        // Jika Admin Kantor mencoba membuka kelola pegawai secara langsung
        if (currentRole === 'admin_kantor') {
          return (
            <div className="p-6 max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E4ECE8] text-center space-y-4">
              <div className="h-11 w-11 mx-auto rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">Kewenangan Berjenjang Admin Kantor</h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed max-w-md mx-auto">
                  Sesuai tata kelola berjenjang, <b>Admin Kantor tidak mengelola Pegawai dan Psikolog secara langsung</b>. Admin Kantor mengelola akun <b>Admin Biro</b> di kantor {currentKantor?.nama || 'Anda'}, yang membina Pegawai dan Psikolog pada bironya masing-masing.
                </p>
              </div>
              <div className="pt-1">
                <a
                  href="#kelola_admin_biro"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveModule('kelola_admin_biro');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Buka Kelola Admin Biro</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          );
        }
        return <AdminAkun />;

      // Admin views
      case 'pengajuan':
        if (currentRole !== 'super_admin' && currentRole !== 'admin_biro' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Dibatasi: Pengajuan Konseling"
              message="Modul pengelolaan pengajuan konseling hanya dapat diakses oleh Administrator Biro Kepegawaian atau Super Admin."
            />
          );
        }
        return <AdminPengajuan />;

      case 'sesi_lanjutan':
        if (currentRole !== 'super_admin' && currentRole !== 'admin_biro' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Dibatasi: Usulan Sesi Lanjutan"
              message="Modul persetujuan sesi lanjutan hanya dapat diakses oleh Administrator Biro Kepegawaian atau Super Admin."
            />
          );
        }
        return <AdminSesiLanjutan />;

      case 'rujukan':
        if (currentRole !== 'super_admin' && currentRole !== 'admin_biro' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Dibatasi: Surat Rujukan Medis"
              message="Modul penerbitan surat rujukan medis hanya dapat diakses oleh Administrator Biro Kepegawaian atau Super Admin."
            />
          );
        }
        return <AdminRujukan />;

      case 'aktivitas_file':
        if (currentRole !== 'super_admin' && currentRole !== 'admin_kantor' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Dibatasi: Audit Keamanan & Berkas"
              message="Log audit keamanan dan jejak dokumen hanya dapat diakses oleh Super Admin dan Admin Kantor SAR."
            />
          );
        }
        return <AdminAktivitasFile />;

      case 'pengaturan':
        if (currentRole !== 'super_admin' && currentRole !== 'admin') {
          return (
            <AccessDeniedCard
              title="Akses Dibatasi: Pengaturan Sistem Global"
              message="Pengaturan sistem, integrasi WhatsApp, dan konfigurasi basis data hanya dapat diakses oleh Super Admin Nasional."
            />
          );
        }
        return <AdminPengaturan />;

      // Psikolog views
      case 'sesi_saya':
        if (currentRole !== 'psikolog' && currentRole !== 'super_admin') {
          return (
            <AccessDeniedCard
              title="Akses Dibatasi: Khusus Psikolog Klinis"
              message="Modul penugasan sesi klinis hanya dapat diakses oleh akun Psikolog Klinis terdaftar."
            />
          );
        }
        return <PsikologSesi />;

      // Pegawai views
      case 'pengajuan_saya':
        return <PegawaiPengajuan />;
      case 'riwayat':
      case 'riwayat_saya':
        return <PegawaiRiwayat onNavigate={setActiveModule} />;

      default:
        return <SchedulerCalendar />;
    }
  };

  return (
    <div className="flex flex-col h-dvh w-full max-w-full overflow-hidden bg-[#F4F8F6] text-slate-900 font-sans">
      {/* Top Navbar */}
      <Navbar
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        onNavigateProfile={handleNavigateProfile}
      />

      {/* Main Container with Sidebar */}
      <div className="flex flex-1 min-w-0 w-full h-[calc(100dvh-4rem)] overflow-hidden">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeModule={activeModule}
          onNavigate={setActiveModule}
        />

        {/* Dynamic Main Body Content: Halaman utama yang di-scroll tanpa menggeser sidebar */}
        <main className="flex-1 min-w-0 max-w-full h-full overflow-y-auto overflow-x-hidden overscroll-contain flex flex-col pb-[env(safe-area-inset-bottom)]">
          <div className="flex-1">
            <PageTransition key={activeModule}>
              <RouteErrorBoundary resetKey={activeModule} onFallbackHome={() => setActiveModule('dashboard')}>
                <Suspense fallback={<PageSkeleton module={activeModule} role={currentRole} />}>
                  {renderActiveView()}
                </Suspense>
              </RouteErrorBoundary>
            </PageTransition>
          </div>
        </main>
      </div>

      {/* Surat Rujukan Modal (Dimuat hanya saat dibuka) */}
      {activeReferralModal && (
        <Suspense fallback={null}>
          <SuratRujukanModal referral={activeReferralModal} onClose={closeReferralModal} />
        </Suspense>
      )}

      {/* Confidential File Viewer Modal (Dimuat hanya saat dibuka) */}
      {activeViewerFile && (
        <Suspense fallback={null}>
          <FileViewer />
        </Suspense>
      )}
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}

export default App;

import React from 'react';

interface SkeletonProps {
  className?: string;
  count?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = 'h-4 w-full', count = 1 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`relative overflow-hidden rounded-lg bg-[#E4ECE8]/80 before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.5s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/75 before:to-transparent ${className}`}
        />
      ))}
    </>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 5, cols = 4 }) => {
  return (
    <div className="w-full space-y-2 p-4" aria-hidden="true">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 py-2.5 border-b border-[#E4ECE8]/70 last:border-b-0">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton
              key={c}
              className={`h-4 ${c === 0 ? 'w-10 shrink-0' : c === 1 ? 'w-1/4' : 'flex-1'}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

/** Skeleton untuk Halaman Login (Header + 5-col Brief + 7-col Auth Card) */
export const LoginPageSkeleton: React.FC = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Memuat halaman masuk"
    className="min-h-dvh bg-[#F4F8F6] flex flex-col justify-between"
  >
    <span className="sr-only">Memuat halaman masuk SIPENA...</span>
    <div className="h-16 border-b border-[#E4ECE8] bg-white px-4 sm:px-8 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="hidden sm:block h-3.5 w-52" />
      </div>
      <Skeleton className="h-4 w-24" />
    </div>

    <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Kolom Kiri */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
          <div className="bg-white border border-[#E4ECE8] rounded-2xl p-4 space-y-3">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>

        {/* Kolom Kanan */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E4ECE8] overflow-hidden">
          <div className="grid grid-cols-2 gap-1 p-1.5 bg-[#F2F7F5] border-b border-[#E4ECE8]">
            <Skeleton className="h-10 rounded-xl" />
            <Skeleton className="h-10 rounded-xl" />
          </div>
          <div className="p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-3.5 w-64" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-10 rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>

    <div className="h-12 border-t border-[#E4ECE8] bg-white flex items-center justify-center px-4">
      <Skeleton className="h-3.5 w-64" />
    </div>
  </div>
);

/** Skeleton untuk Dashboard Admin (6-KPI Strip + 2-Col Cards + Bottom Table) atau Pegawai/Psikolog (6-KPI Strip + 2/3 Left + 1/3 Right) */
export const DashboardPageSkeleton: React.FC<{ variant: 'admin' | 'split' }> = ({ variant }) => (
  <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
    {/* Page Header */}
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-7 w-64 sm:w-80" />
        <Skeleton className="h-3.5 w-72 sm:w-96 max-w-full" />
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <Skeleton className="h-10 w-32 rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
    </div>

    {/* 6-Column Unified KPI Strip */}
    <div className="bg-[#E4ECE8] rounded-2xl border border-[#E4ECE8] grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-px overflow-hidden">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className={`p-4 sm:p-5 space-y-3 ${idx === 0 ? 'bg-[#EAF7F2]/60' : 'bg-white'}`}>
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-4 w-4 rounded-md shrink-0" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      ))}
    </div>

    {variant === 'admin' ? (
      <>
        {/* 2-Column Operational Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, cardIdx) => (
            <div key={cardIdx} className="bg-white rounded-2xl border border-[#E4ECE8] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-3 w-56" />
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
              <div className="divide-y divide-[#E4ECE8]">
                {Array.from({ length: 3 }).map((_, rowIdx) => (
                  <div key={rowIdx} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-3 w-56 max-w-full" />
                      </div>
                    </div>
                    <Skeleton className="h-8 w-20 rounded-xl shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Summary Table Card */}
        <div className="bg-white rounded-2xl border border-[#E4ECE8] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-4 w-24" />
          </div>
          <TableSkeleton rows={4} cols={5} />
        </div>
      </>
    ) : (
      /* Pegawai & Psikolog 2/3 Left + 1/3 Right Split */
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {Array.from({ length: 2 }).map((_, cardIdx) => (
            <div key={cardIdx} className="bg-white rounded-2xl border border-[#E4ECE8] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4ECE8] bg-[#F7FBF9] flex items-center justify-between">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-64 max-w-full" />
                </div>
                <Skeleton className="h-4 w-24 shrink-0" />
              </div>
              <div className="p-5 space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-[#E4ECE8] p-5 space-y-4">
            <Skeleton className="h-4 w-40" />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="h-5 w-6 rounded-md shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#E4ECE8] p-5 space-y-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Skeleton className="h-9 rounded-xl" />
              <Skeleton className="h-9 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    )}
  </div>
);

/** Skeleton untuk Halaman Kalender (Header + Toolbar + 8-Col Grid 7x5 + 4-Col Agenda) */
export const CalendarPageSkeleton: React.FC = () => (
  <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
    {/* Header + Switcher */}
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-3.5 w-72 max-w-full" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-10 w-40 rounded-xl" />
        <Skeleton className="h-10 w-64 rounded-xl" />
      </div>
    </div>

    {/* Toolbar */}
    <div className="p-4 bg-white rounded-2xl border border-[#E4ECE8] flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Skeleton className="h-9 w-36 rounded-xl" />
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-48 rounded-xl" />
        <Skeleton className="h-9 w-44 rounded-xl" />
        <Skeleton className="h-9 w-48 rounded-xl" />
      </div>
    </div>

    {/* 8-Col Calendar Grid + 4-Col Agenda Sidebar */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4ECE8] p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-4 mx-auto w-10" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px bg-[#E4ECE8] border border-[#E4ECE8] rounded-xl overflow-hidden">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="bg-white p-2 min-h-[76px] sm:min-h-[96px] space-y-2">
              <Skeleton className="h-4 w-5" />
              {i % 4 === 1 && <Skeleton className="h-4 w-full rounded-md" />}
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E4ECE8] space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-36 rounded-md" />
            <Skeleton className="h-5 w-14 rounded-md" />
          </div>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E4ECE8] space-y-3">
          <Skeleton className="h-4 w-36" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

/** Skeleton untuk Halaman Tabel & Modul Data (Optional 4 Stat Cards + Tabs + DataTable) */
export const TablePageSkeleton: React.FC<{ showStats?: boolean; showTabs?: boolean }> = ({
  showStats = false,
  showTabs = true,
}) => (
  <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
    {/* Header */}
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-6 w-56 sm:w-72" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      <Skeleton className="h-10 w-40 rounded-xl shrink-0" />
    </div>

    {/* Optional 4 Stat Cards */}
    {showStats && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-4 bg-white rounded-2xl border border-[#E4ECE8] space-y-2.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-7 rounded-xl" />
            </div>
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    )}

    {/* Optional Tabs Bar */}
    {showTabs && (
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-36 rounded-xl" />
        <Skeleton className="h-9 w-40 rounded-xl" />
        <Skeleton className="h-9 w-32 rounded-xl" />
      </div>
    )}

    {/* DataTable Card */}
    <div className="bg-white rounded-2xl border border-[#E4ECE8] overflow-hidden">
      <div className="p-4 border-b border-[#E4ECE8] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <Skeleton className="h-9 w-full sm:w-64 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
        <Skeleton className="h-9 w-24 rounded-xl shrink-0" />
      </div>

      <TableSkeleton rows={6} cols={5} />

      <div className="px-4 py-3 border-t border-[#E4ECE8] flex flex-col sm:flex-row items-center justify-between gap-3">
        <Skeleton className="h-4 w-44" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-16 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
      </div>
    </div>
  </div>
);

/** Skeleton untuk Halaman Form, Profil, dan Pengaturan */
export const FormPageSkeleton: React.FC<{ maxWidth?: '5xl' | '7xl' }> = ({ maxWidth = '5xl' }) => (
  <div className={`p-4 sm:p-6 ${maxWidth === '7xl' ? 'max-w-7xl' : 'max-w-5xl'} mx-auto space-y-6`}>
    {/* Header */}
    <div className="space-y-2">
      <Skeleton className="h-6 w-56 sm:w-72" />
      <Skeleton className="h-3.5 w-80 max-w-full" />
    </div>

    {/* Horizontal Tabs */}
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-9 w-32 rounded-xl shrink-0" />
      ))}
    </div>

    {/* Main Form Card */}
    <div className="bg-white rounded-2xl border border-[#E4ECE8] p-5 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-[#E4ECE8]">
        <Skeleton className="h-16 w-16 rounded-2xl shrink-0" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>

      <div className="pt-4 border-t border-[#E4ECE8] flex justify-end gap-2">
        <Skeleton className="h-10 w-24 rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
    </div>
  </div>
);

/** Router pemilih skeleton kontekstual sesuai modul & peran aktif */
export const PageSkeleton: React.FC<{ module: string; role: string }> = ({ module, role }) => {
  const renderSkeleton = () => {
    if (module === 'kalender') {
      return <CalendarPageSkeleton />;
    }

    if (module === 'dashboard' || module === 'dashboard_pegawai' || module === 'dashboard_psikolog') {
      const isSplit =
        module === 'dashboard_pegawai' ||
        module === 'dashboard_psikolog' ||
        role === 'pegawai' ||
        role === 'psikolog';
      return <DashboardPageSkeleton variant={isSplit ? 'split' : 'admin'} />;
    }

    if (module === 'profil' || module === 'pengajuan_saya') {
      return <FormPageSkeleton maxWidth="5xl" />;
    }

    if (module === 'pengaturan') {
      return <FormPageSkeleton maxWidth="7xl" />;
    }

    if (
      module === 'aktivitas_file' ||
      module === 'riwayat' ||
      module === 'riwayat_saya' ||
      module === 'kelola_kantor' ||
      module === 'kelola_admin_kantor' ||
      module === 'kelola_biro' ||
      module === 'kelola_admin_biro'
    ) {
      return <TablePageSkeleton showStats showTabs />;
    }

    return <TablePageSkeleton showStats={false} showTabs />;
  };

  return (
    <div role="status" aria-busy="true" aria-label="Memuat konten halaman">
      <span className="sr-only">Memuat konten halaman...</span>
      {renderSkeleton()}
    </div>
  );
};

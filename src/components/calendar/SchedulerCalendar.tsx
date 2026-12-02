// ====================================================================
// SCHEDULER CALENDAR (SESUAI DESAIN PERSIS SCREENSHOT BASARNAS)
// Header pill, kalender interaktif bulanan, kartu agenda tanggal terpilih,
// ringkasan bulanan 2x2, kartu kerahasiaan terjamin, dan tabel rekapitulasi
// ====================================================================

import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  Table as TableIcon,
  ChevronLeft,
  ChevronRight,
  Search,
  Video,
  MapPin,
  Shield,
  Plus,
  Clock,
  ExternalLink,
  CheckCircle2,
  CalendarCheck,
  Download,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Session, SessionMethod } from '../../lib/types';
import { DataTable, ColumnDef } from '../common/DataTable';
import { QuickCreatePopover } from './QuickCreatePopover';
import { EventPopover } from './EventPopover';
import { SessionDetailModal } from './SessionDetailModal';
import { downloadIcsFile } from '../../lib/ics';
import { db } from '../../lib/storage';
import { ConfirmModal } from '../common/ConfirmModal';
import { syncSessionToSupabase } from '../../lib/supabase';

export const SchedulerCalendar: React.FC = () => {
  const { currentUser, currentRole, triggerNotify, selectedKantorFilter } = useApp();
  const isAdminUser = ['super_admin', 'admin', 'admin_kantor', 'admin_biro'].includes(currentRole);

  // State Modal Konfirmasi Alert Terpadu
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'primary' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'primary',
    onConfirm: () => {},
  });

  // Mode Tampilan Utama: 'kalender' atau 'tabel_rekapitulasi'
  const [mainTab, setMainTab] = useState<'kalender' | 'tabel'>('kalender');

  // View Mode di dalam Kalender: 'bulan' | 'minggu' | 'agenda'
  const [viewMode, setViewMode] = useState<'bulan' | 'minggu' | 'agenda'>('bulan');

  // Filter Metode: 'semua' | 'online' | 'offline'
  const [methodFilter, setMethodFilter] = useState<'semua' | 'online' | 'offline'>('semua');

  // Tanggal aktif & tanggal terpilih (Default: Hari ini secara dinamis)
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  // Pencarian
  const [searchQuery, setSearchQuery] = useState('');

  // Sessions Data (Scoped Sesuai Daerah Kerja & Unit Kerja)
  const [dataVersion, setDataVersion] = useState(0);
  const sessions = useMemo(
    () => db.getScopedSessions(currentUser, selectedKantorFilter),
    [currentUser?.id, currentUser?.kantor_id, currentUser?.biro_id, selectedKantorFilter, dataVersion]
  );
  const refreshSessions = () => setDataVersion((v) => v + 1);

  // Modal State
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [detailedSessionForModal, setDetailedSessionForModal] = useState<Session | null>(null);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [reschedulingSession, setReschedulingSession] = useState<Session | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTimeStart, setRescheduleTimeStart] = useState('09:00');
  const [rescheduleDuration, setRescheduleDuration] = useState(60);

  const handleOpenReschedule = (s: Session) => {
    setActiveSession(null);
    setDetailedSessionForModal(null);
    setReschedulingSession(s);
    setRescheduleDate(s.tanggal);
    setRescheduleTimeStart(s.jam_mulai);
    setRescheduleDuration(s.durasi_menit || 60);
  };

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      // Role filtering
      if (currentRole === 'pegawai' && s.pegawai_id !== currentUser.id) return false;
      if (currentRole === 'psikolog' && s.psikolog_id !== currentUser.id) return false;

      // Method filter
      if (methodFilter === 'online' && s.metode !== 'online') return false;
      if (methodFilter === 'offline' && s.metode !== 'offline') return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const empName = s.pegawai?.nama_lengkap.toLowerCase() || '';
        const psiName = s.psikolog?.nama_lengkap.toLowerCase() || '';
        const code = s.kode_sesi.toLowerCase();
        return empName.includes(q) || psiName.includes(q) || code.includes(q);
      }

      return true;
    });
  }, [sessions, currentRole, currentUser.id, methodFilter, searchQuery]);

  // Sesi pada tanggal yang sedang terpilih
  const selectedDaySessions = useMemo(() => {
    return filteredSessions.filter((s) => s.tanggal === selectedDate);
  }, [filteredSessions, selectedDate]);

  // Statistik Ringkasan Bulan Berjalan
  const monthStats = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthSessions = filteredSessions.filter((s) => {
      const d = new Date(s.tanggal);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    const total = monthSessions.length;
    const terjadwal = monthSessions.filter((s) => s.status === 'dikonfirmasi').length;
    const menunggu = monthSessions.filter((s) => s.status === 'menunggu_konfirmasi').length;
    const online = monthSessions.filter((s) => s.metode === 'online').length;
    const offline = monthSessions.filter((s) => s.metode === 'offline').length;
    const selesai = monthSessions.filter((s) => s.status === 'selesai').length;

    return { total, terjadwal, menunggu, online, offline, selesai };
  }, [filteredSessions, currentDate]);

  // Navigasi Bulan
  const handlePrevMonth = () => {
    const prev = new Date(currentDate);
    prev.setMonth(prev.getMonth() - 1);
    setCurrentDate(prev);
  };

  const handleNextMonth = () => {
    const next = new Date(currentDate);
    next.setMonth(next.getMonth() + 1);
    setCurrentDate(next);
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today.toISOString().split('T')[0]);
  };

  // Formatter Nama Bulan & Tahun
  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const currentMonthName = monthNames[currentDate.getMonth()];
  const currentYear = currentDate.getFullYear();

  // Grid Tanggal 7 Hari x 5-6 Pekan (Dimulai dari SENIN)
  const calendarGridDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Hitung hari awal (0=Minggu, 1=Senin ... 6=Sabtu)
    // Di kalender Indonesia, Senin adalah kolom 0, Minggu kolom 6
    let startDayIdx = firstDayOfMonth.getDay() - 1;
    if (startDayIdx === -1) startDayIdx = 6; // Minggu jadi indeks 6

    const prevMonthLastDay = new Date(year, month, 0).getDate();
    const totalDaysInMonth = lastDayOfMonth.getDate();

    const toYmd = (y: number, m: number, d: number) => {
      const mm = String(m + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      return `${y}-${mm}-${dd}`;
    };

    const days: {
      dayNumber: number;
      dateStr: string;
      isCurrentMonth: boolean;
      isWeekend: boolean;
    }[] = [];

    // Hari bulan sebelumnya (padding)
    for (let i = startDayIdx - 1; i >= 0; i--) {
      const dNum = prevMonthLastDay - i;
      const prevDate = new Date(year, month - 1, dNum);
      const dayOfWeek = prevDate.getDay();
      days.push({
        dayNumber: dNum,
        dateStr: toYmd(prevDate.getFullYear(), prevDate.getMonth(), dNum),
        isCurrentMonth: false,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
    }

    // Hari bulan ini
    for (let i = 1; i <= totalDaysInMonth; i++) {
      const curDate = new Date(year, month, i);
      const dayOfWeek = curDate.getDay();
      days.push({
        dayNumber: i,
        dateStr: toYmd(year, month, i),
        isCurrentMonth: true,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
    }

    // Hari bulan berikutnya (padding sampai total tepat 42 slot / 6 pekan sesuai screenshot)
    let nextDayNum = 1;
    while (days.length < 42) {
      const nextDate = new Date(year, month + 1, nextDayNum);
      const dayOfWeek = nextDate.getDay();
      days.push({
        dayNumber: nextDayNum,
        dateStr: toYmd(nextDate.getFullYear(), nextDate.getMonth(), nextDayNum),
        isCurrentMonth: false,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      });
      nextDayNum++;
    }

    return days;
  }, [currentDate]);

  // Formatter Tanggal Terpilih (contoh: "Kamis, 15 Okt 2026")
  const formattedSelectedDate = useMemo(() => {
    try {
      const d = new Date(selectedDate);
      return d.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return selectedDate;
    }
  }, [selectedDate]);

  // Kolom untuk Tabel Rekapitulasi
  const tableColumns: ColumnDef<Session>[] = [
    {
      key: 'kode_sesi',
      header: 'KODE SESI',
      sortable: true,
      className: 'font-mono text-xs font-semibold text-slate-700',
    },
    {
      key: 'pegawai',
      header: 'PEMOHON & UNIT KERJA',
      sortable: true,
      render: (s) => (
        <div className="min-w-0 py-0.5">
          <div className="font-semibold text-slate-900 text-xs sm:text-sm truncate max-w-[200px]">
            {s.pegawai?.nama_lengkap || '-'}
          </div>
          <div className="text-[11px] text-slate-500 font-sans truncate max-w-[160px] mt-0.5">
            {s.pegawai?.unit_kerja || '-'}
          </div>
        </div>
      ),
    },
    {
      key: 'psikolog',
      header: 'PSIKOLOG',
      sortable: true,
      render: (s) => (
        <span className="text-xs text-slate-800 font-medium">
          {s.psikolog?.nama_lengkap || '-'}
        </span>
      ),
    },
    {
      key: 'tanggal',
      header: 'WAKTU PELAKSANAAN',
      sortable: true,
      render: (s) => (
        <div className="text-xs">
          <div className="font-medium text-slate-800 whitespace-nowrap">
            {new Date(s.tanggal).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
          </div>
          <div className="text-[11px] text-slate-500 font-mono mt-0.5 whitespace-nowrap">
            {s.jam_mulai} - {s.jam_selesai} WIB
          </div>
        </div>
      ),
    },
    {
      key: 'metode',
      header: 'METODE',
      sortable: true,
      render: (s) => (
        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
          {s.metode === 'online' ? <Video className="h-3 w-3" /> : <MapPin className="h-3 w-3" />}
          <span>{s.metode === 'online' ? 'Online (Meet)' : 'Tatap Muka'}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortable: true,
      render: (s) => {
        if (s.status === 'menunggu_konfirmasi') {
          return (
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Menunggu Konfirmasi
            </span>
          );
        }
        if (s.status === 'selesai') {
          return (
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              Selesai
            </span>
          );
        }
        if (s.status === 'dibatalkan') {
          return (
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200">
              Dibatalkan
            </span>
          );
        }
        return (
          <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            Terjadwal
          </span>
        );
      },
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5 bg-[#F4F8F6] min-h-screen text-slate-800 select-none w-full max-w-full min-w-0">
      {/* 1. TOP HEADER: BADGE, JUDUL & TABS REKAPITULASI */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#E4ECE8]">
        <div className="space-y-1">
          {/* Mint Pill Badge */}
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EAF7F2] border border-emerald-200/80 text-emerald-800 text-xs font-bold uppercase tracking-wider">
            MANAJEMEN JADWAL KONSELING
          </div>

          {/* Heading Title */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Jadwal & Kalender Sesi Konseling
          </h1>

          {/* Subtitle */}
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
            Pantau seluruh jadwal konseling pegawai terkonfirmasi, kalender interaktif bulanan, status penerimaan psikolog klinis, dan ekspor file kalender .ICS.
          </p>
        </div>

        {/* Top-Right: Tombol Tambah Jadwal (Admin & Super Admin) & Toggle Tabs */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {isAdminUser && (
            <button
              type="button"
              onClick={() => setIsQuickCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white font-bold text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>+ Jadwal Konseling Baru</span>
            </button>
          )}

          <div className="flex flex-wrap items-center bg-[#F2F7F5] p-1 rounded-xl border border-[#E4ECE8] gap-1 max-w-full">
            <button
              onClick={() => setMainTab('kalender')}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mainTab === 'kalender'
                  ? 'bg-white text-emerald-800 border border-[#E4ECE8] shadow-2xs'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
              }`}
            >
              <CalendarIcon className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Kalender Interaktif</span>
            </button>

            <button
              onClick={() => setMainTab('tabel')}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                mainTab === 'tabel'
                  ? 'bg-white text-emerald-800 border border-[#E4ECE8] shadow-2xs'
                  : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
              }`}
            >
              <TableIcon className="h-4 w-4 text-slate-500 shrink-0" />
              <span>Tabel Rekapitulasi ({filteredSessions.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* JIKA MEMILIH TAB TABEL REKAPITULASI */}
      {mainTab === 'tabel' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 bg-white p-4 rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
            <span className="text-sm font-bold text-slate-800">
              Daftar Rekapitulasi Sesi Konseling Terjadwal
            </span>
            <button
              onClick={() => downloadIcsFile(filteredSessions)}
              className="inline-flex items-center self-start sm:self-auto gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-xl border border-[#E4ECE8] bg-[#F7FBF9] hover:bg-[#EFF8F4] text-xs font-semibold text-slate-700 shadow-2xs cursor-pointer transition-colors shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-emerald-700" />
              <span>Ekspor File .ICS</span>
            </button>
          </div>
          <DataTable
            data={filteredSessions}
            columns={tableColumns}
            searchPlaceholder="Cari nama pegawai, NIP, atau kode sesi..."
          />
        </div>
      ) : (
        /* JIKA MEMILIH TAB KALENDER INTERAKTIF */
        <div className="space-y-4">
          {/* 2. TOOLBAR BARU: HARI INI, BULAN TAHUN, VIEW SWITCHER & FILTER METODE */}
          <div className="p-4 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
            {/* Sisi Kiri: Tombol Navigasi & Judul Periode */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Pill Navigasi: < Hari Ini > */}
              <div className="inline-flex items-center bg-[#F2F7F5] border border-[#E4ECE8] rounded-xl p-0.5">
                <button
                  onClick={handlePrevMonth}
                  aria-label="Bulan Sebelumnya"
                  className="p-2 sm:p-1.5 hover:bg-white rounded-lg text-slate-600 transition-colors cursor-pointer"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={handleToday}
                  className="px-3 py-1.5 sm:py-1 text-xs font-bold text-slate-800 hover:bg-white rounded-lg transition-colors cursor-pointer"
                >
                  Hari Ini
                </button>
                <button
                  onClick={handleNextMonth}
                  aria-label="Bulan Berikutnya"
                  className="p-2 sm:p-1.5 hover:bg-white rounded-lg text-slate-600 transition-colors cursor-pointer"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Judul Bulan */}
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  {currentMonthName} {currentYear}
                </h2>
              </div>
            </div>

            {/* Sisi Kanan: Tampilan View, Filter Metode & Pencarian */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Tampilan View: Bulan / Minggu / Agenda */}
              <div className="inline-flex flex-wrap bg-[#F2F7F5] p-1 rounded-xl text-xs font-medium border border-[#E4ECE8] max-w-full">
                <button
                  onClick={() => setViewMode('bulan')}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'bulan'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <CalendarIcon className="h-3.5 w-3.5" />
                  <span>Bulan</span>
                </button>
                <button
                  onClick={() => setViewMode('minggu')}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'minggu'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Minggu</span>
                </button>
                <button
                  onClick={() => setViewMode('agenda')}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'agenda'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Agenda ({filteredSessions.length})</span>
                </button>
              </div>

              {/* Filter Metode: Semua / Online / Tatap Muka */}
              <div className="inline-flex flex-wrap bg-[#F2F7F5] p-1 rounded-xl text-xs font-medium border border-[#E4ECE8] max-w-full">
                <button
                  onClick={() => setMethodFilter('semua')}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    methodFilter === 'semua'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua
                </button>
                <button
                  onClick={() => setMethodFilter('online')}
                  className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    methodFilter === 'online'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Video className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Online</span>
                </button>
                <button
                  onClick={() => setMethodFilter('offline')}
                  className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    methodFilter === 'offline'
                      ? 'bg-white text-emerald-800 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  <span>Tatap Muka</span>
                </button>
              </div>

              {/* Input Pencarian */}
              <div className="relative flex-1 sm:flex-none min-w-0 w-full sm:w-52">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari pegawai / psikolog..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
                />
              </div>
            </div>
          </div>

          {/* 3. DUA KOLOM: KALENDER GRID BULANAN (KIRI) & PANEL AGENDA + RINGKASAN (KANAN) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* ==================================================================== */}
            {/* KOLOM KIRI: GRID BULANAN RESMI (8 KOLOM) */}
            {/* ==================================================================== */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] p-3 sm:p-5 overflow-x-auto">
              <div className="min-w-[520px] sm:min-w-0">
              {/* Header Nama Hari: SENIN, SELASA, RABU, KAMIS, JUMAT, SABTU, MINGGU */}
              <div className="grid grid-cols-7 pb-3 text-center text-[11px] sm:text-xs font-bold tracking-wider">
                <span className="text-slate-600"><span className="sm:hidden">SEN</span><span className="hidden sm:inline">SENIN</span></span>
                <span className="text-slate-600"><span className="sm:hidden">SEL</span><span className="hidden sm:inline">SELASA</span></span>
                <span className="text-slate-600"><span className="sm:hidden">RAB</span><span className="hidden sm:inline">RABU</span></span>
                <span className="text-slate-600"><span className="sm:hidden">KAM</span><span className="hidden sm:inline">KAMIS</span></span>
                <span className="text-slate-600"><span className="sm:hidden">JUM</span><span className="hidden sm:inline">JUMAT</span></span>
                <span className="text-amber-700"><span className="sm:hidden">SAB</span><span className="hidden sm:inline">SABTU</span></span>
                <span className="text-amber-700"><span className="sm:hidden">MIN</span><span className="hidden sm:inline">MINGGU</span></span>
              </div>

              {/* Grid Tanggal-Tanggal (42 Slot / 6 Pekan) */}
              <div className="grid grid-cols-7 border-t border-l border-[#E4ECE8] rounded-2xl overflow-hidden bg-white">
                {calendarGridDays.map((item, idx) => {
                  const isSelected = item.dateStr === selectedDate;
                  const daySessions = filteredSessions.filter((s) => s.tanggal === item.dateStr);
                  const hasSessions = daySessions.length > 0;

                  return (
                    <div
                      key={`grid-cell-${item.dateStr}-${idx}`}
                      onClick={() => setSelectedDate(item.dateStr)}
                      className={`relative min-h-[95px] sm:min-h-[105px] p-2 transition-colors cursor-pointer flex flex-col justify-between border-r border-b border-[#E4ECE8] ${
                        isSelected
                          ? 'border-2! border-[#1D9B7E]! rounded-lg relative z-10 bg-[#EAF7F2]/55 shadow-2xs'
                          : 'bg-white hover:bg-[#F7FBF9]'
                      }`}
                    >
                      {/* Baris Atas Cell: Nomor Tanggal & Badge Jumlah Sesi */}
                      <div className="flex items-center justify-between">
                        {/* Nomor Tanggal */}
                        {isSelected ? (
                          <div className="h-5 w-6 rounded bg-[#1D9B7E] text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                            {item.dayNumber}
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-bold ${
                              !item.isCurrentMonth
                                ? 'text-slate-300'
                                : item.isWeekend
                                ? 'text-amber-700'
                                : 'text-slate-700'
                            }`}
                          >
                            {item.dayNumber}
                          </span>
                        )}

                        {/* Badge Sesi di pojok kanan atas cell */}
                        {hasSessions && (
                          <span className="text-[10px] font-semibold px-1 py-0.5 rounded bg-[#EDFDF5] text-emerald-700 border border-emerald-200/80 leading-none">
                            {daySessions.length} sesi
                          </span>
                        )}
                      </div>

                      {/* Chip Sesi di Dalam Tanggal */}
                      <div className="space-y-1 mt-1">
                        {daySessions.slice(0, 2).map((s, sIdx) => {
                          const isPending = s.status === 'menunggu_konfirmasi';
                          const isFinished = s.status === 'selesai';
                          return (
                            <div
                              key={s.id || `chip-${s.kode_sesi || sIdx}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveSession(s);
                              }}
                              className={`flex items-center gap-1 px-1.5 py-1 rounded border text-[10px] font-semibold truncate hover:brightness-95 transition-colors ${
                                isPending
                                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                                  : isFinished
                                  ? 'border-slate-300 bg-slate-100 text-slate-700'
                                  : 'border-emerald-300 bg-[#EAFBF3] text-emerald-800'
                              }`}
                              title={`${s.jam_mulai} WIB: ${s.pegawai?.nama_lengkap || 'Pegawai'} (${isPending ? 'Menunggu Konfirmasi' : isFinished ? 'Selesai' : 'Terjadwal'})`}
                            >
                              {s.metode === 'online' ? (
                                <Video className={`h-3 w-3 flex-shrink-0 ${isPending ? 'text-amber-600' : 'text-emerald-600'}`} />
                              ) : (
                                <MapPin className={`h-3 w-3 flex-shrink-0 ${isPending ? 'text-amber-600' : 'text-teal-600'}`} />
                              )}
                              <span className="truncate">
                                {(s.jam_mulai || '').replace(':', '.')} {isPending ? '[Menunggu] ' : ''}{(s.pegawai?.nama_lengkap || 'Pegawai').split(' ')[0]}...
                              </span>
                            </div>
                          );
                        })}

                        {daySessions.length > 2 && (
                          <span className="text-[9px] font-bold text-emerald-700 pl-1">
                            +{daySessions.length - 2} lainnya
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>
            </div>

            {/* ==================================================================== */}
            {/* KOLOM KANAN: 3 KARTU PERSIS SCREENSHOT (4 KOLOM) */}
            {/* ==================================================================== */}
            <div className="lg:col-span-4 space-y-4">
              {/* KARTU 1: AGENDA TANGGAL TERPILIH */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-3">
                {/* Header Card: Label + Jumlah Sesi */}
                <div className="flex items-center justify-between">
                  <div className="px-2.5 py-0.5 rounded-md bg-[#EAF7F2] text-emerald-800 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                    AGENDA TANGGAL TERPILIH
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#F7FBF9] text-slate-700 border border-[#E4ECE8] text-xs font-mono tabular-nums font-semibold">
                    {selectedDaySessions.length} Sesi
                  </span>
                </div>

                {/* Judul Tanggal Terpilih */}
                <h3 className="text-sm sm:text-base font-bold text-slate-900 capitalize">
                  {formattedSelectedDate}
                </h3>

                {/* Daftar Kartu Sesi Terpilih */}
                {selectedDaySessions.length === 0 ? (
                  <div className="py-6 text-center bg-[#F7FBF9] rounded-xl border border-dashed border-[#CFDCD6] p-4 space-y-2">
                    <p className="text-xs text-slate-500">
                      Tidak ada jadwal sesi pada tanggal ini.
                    </p>
                    {isAdminUser && (
                      <button
                        onClick={() => setIsQuickCreateOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Jadwalkan Sesi</span>
                      </button>
                    )}
                  </div>
                ) : (
                  selectedDaySessions.map((session, sIdx) => (
                    <div
                      key={session.id || `agenda-ses-${session.kode_sesi || sIdx}`}
                      onClick={() => setActiveSession(session)}
                      className="p-3.5 rounded-xl border border-[#E4ECE8] bg-white hover:border-[#23B091] hover:bg-[#F7FBF9] transition-all cursor-pointer space-y-2"
                    >
                      {/* Baris 1: Jam & Badge Terjadwal / Menunggu */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-sm text-slate-900">
                          {session.jam_mulai.replace(':', '.')} - {session.jam_selesai.replace(':', '.')} WIB
                        </span>
                        {session.status === 'menunggu_konfirmasi' ? (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Menunggu Konfirmasi</span>
                          </div>
                        ) : session.status === 'selesai' ? (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Selesai</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 bg-[#EDFDF5] text-xs font-semibold text-emerald-700">
                            <CalendarCheck className="h-3.5 w-3.5" />
                            <span>Terjadwal</span>
                          </div>
                        )}
                      </div>

                      {/* Baris 2: Nama Pegawai */}
                      <div className="font-bold text-slate-900 text-sm">
                        {session.pegawai?.nama_lengkap || 'Personel SAR'}
                      </div>

                      {/* Baris 3: Metode & Tautan */}
                      <div className="flex items-center justify-between text-xs text-emerald-600 font-medium">
                        <div className="flex items-center gap-1.5">
                          {session.metode === 'online' ? (
                            <>
                              <Video className="h-3.5 w-3.5" />
                              <span>Konseling Online</span>
                            </>
                          ) : (
                            <>
                              <MapPin className="h-3.5 w-3.5" />
                              <span>Konseling Tatap Muka</span>
                            </>
                          )}
                        </div>

                        {session.metode === 'online' && session.link_meeting && (
                          <a
                            href={session.link_meeting}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline"
                          >
                            <span>Buka Meet</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* KARTU 2: RINGKASAN BULANAN (PERSIS SCREENSHOT) */}
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] space-y-3.5">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <CalendarIcon className="h-4 w-4 text-emerald-700" />
                  <span>Ringkasan {currentMonthName} {currentYear}</span>
                </div>

                {/* Grid 2x2 Stat Boxes */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                    <span className="text-slate-500 font-medium block">Total Sesi</span>
                    <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                      {monthStats.total}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                    <span className="text-slate-500 font-medium block">Terjadwal</span>
                    <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                      {monthStats.terjadwal}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                    <span className="text-slate-500 font-medium block">Online (Meet)</span>
                    <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                      {monthStats.online}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F7FBF9] border border-[#E4ECE8]">
                    <span className="text-slate-500 font-medium block">Tatap Muka</span>
                    <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                      {monthStats.offline}
                    </span>
                  </div>
                </div>

                {/* Keterangan Kalender */}
                <div className="pt-2.5 border-t border-[#E4ECE8] space-y-2 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    KETERANGAN KALENDER
                  </span>

                  <div className="flex items-center justify-between text-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span>Online (Telekonseling)</span>
                    </div>
                    <span className="font-semibold text-slate-800 tabular-nums">{monthStats.online}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-sky-500" />
                      <span>Tatap Muka (Kantor)</span>
                    </div>
                    <span className="font-semibold text-slate-800 tabular-nums">{monthStats.offline}</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-slate-400" />
                      <span>Selesai Dilaksanakan</span>
                    </div>
                    <span className="font-semibold text-slate-800 tabular-nums">{monthStats.selesai}</span>
                  </div>
                </div>
              </div>

              {/* KARTU 3: KERAHASIAAN TERJAMIN (CALM FOREST EMERALD) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#12382F] border border-[#1E4D42] text-white shadow-[0_1px_2px_rgba(16,42,36,0.06)] space-y-2">
                <div className="flex items-center gap-2 font-bold text-sm text-white">
                  <Shield className="h-4 w-4 text-emerald-300" />
                  <span>Kerahasiaan Terjamin</span>
                </div>
                <p className="text-xs text-emerald-100/90 leading-relaxed text-justify">
                  Seluruh rekaman jadwal dan konsultasi dilindungi di bawah Kode Etik Psikologi Indonesia dan Peraturan Kerahasiaan Internal BASARNAS.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Popover Event Detail */}
      {activeSession && (
        <EventPopover
          session={activeSession}
          currentUserRole={currentRole}
          onClose={() => setActiveSession(null)}
          onViewDetails={(s) => {
            setActiveSession(null);
            setDetailedSessionForModal(s);
          }}
          onRescheduleSession={handleOpenReschedule}
          onConfirmSession={(s) => {
            setConfirmModal({
              isOpen: true,
              title: 'Konfirmasi Penetapan Jadwal Konseling',
              message: `Apakah Anda yakin ingin mengonfirmasi jadwal sesi ${s.kode_sesi} untuk "${s.pegawai?.nama_lengkap || 'Personel'}" pada ${s.tanggal} pukul ${s.jam_mulai} - ${s.jam_selesai} WIB? Notifikasi resmi akan langsung dikirimkan ke pegawai dan psikolog pendamping.`,
              confirmLabel: 'Ya, Konfirmasi Jadwal',
              cancelLabel: 'Batal',
              variant: 'primary',
              onConfirm: () => {
                s.status = 'dikonfirmasi';
                s.updated_at = new Date().toISOString();
                db.saveSession(s);

                if (s.request_id) {
                  const req = db.getRequests().find((r) => r.id === s.request_id);
                  if (req) {
                    req.status = 'dikonfirmasi';
                    req.disetujui_pada = new Date().toISOString();
                    db.saveRequest(req);
                  }
                }

                const emp = db.getProfileById(s.pegawai_id);
                const psi = db.getProfileById(s.psikolog_id);

                syncSessionToSupabase(s, emp).catch(() => {});

                db.logActivity({
                  actor: currentUser,
                  section: 'KALENDER_SESI',
                  action: 'KONFIRMASI_SESI',
                  keterangan: `Mengonfirmasi jadwal sesi konseling ${s.kode_sesi} (${emp?.nama_lengkap || 'Personel'}) bersama ${psi?.nama_lengkap || 'Psikolog'}`,
                  new_value: { kode: s.kode_sesi, status: 'dikonfirmasi', tanggal: s.tanggal },
                });

                // Notifikasi ke Pegawai
                db.saveNotification({
                  id: `notif_emp_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                  user_id: s.pegawai_id,
                  tipe: 'sukses',
                  judul: 'Jadwal Konseling Dikonfirmasi',
                  pesan: `Permohonan jadwal konseling Anda (${s.kode_sesi}) telah dikonfirmasi untuk tanggal ${s.tanggal} pukul ${s.jam_mulai} - ${s.jam_selesai} WIB.`,
                  tautan: '/kalender',
                  is_read: false,
                  created_at: new Date().toISOString(),
                });

                // Notifikasi ke Psikolog
                db.saveNotification({
                  id: `notif_psi_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                  user_id: s.psikolog_id,
                  tipe: 'info',
                  judul: 'Penugasan Konseling Terkonfirmasi',
                  pesan: `Jadwal konseling ${s.kode_sesi} bersama ${emp?.nama_lengkap || 'Personel SAR'} telah dikonfirmasi untuk tanggal ${s.tanggal} pukul ${s.jam_mulai} WIB.`,
                  tautan: '/kalender',
                  is_read: false,
                  created_at: new Date().toISOString(),
                });

                triggerNotify(
                  'jadwal_konseling_disetujui',
                  {
                    nama_pegawai: emp?.nama_lengkap || 'Personel SAR',
                    nama_psikolog: psi?.nama_lengkap || 'Psikolog Klinis',
                    tanggal: s.tanggal,
                    jam_mulai: s.jam_mulai,
                    jam_selesai: s.jam_selesai,
                    metode: s.metode,
                    lokasi: s.metode === 'offline' ? (s.lokasi_offline || 'Kantor BASARNAS') : (s.link_meeting || 'Google Meet'),
                    kode_sesi: s.kode_sesi,
                    unit_kerja: emp?.unit_kerja || 'Kantor SAR',
                  },
                  [
                    { userId: s.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
                    { userId: s.psikolog_id, role: 'psikolog', phone: psi?.no_wa },
                  ]
                ).catch(() => {});

                refreshSessions();
                setActiveSession(null);
              },
            });
          }}
          onMarkCompleted={(s) => {
            setConfirmModal({
              isOpen: true,
              title: 'Konfirmasi Selesaikan Sesi Konseling',
              message: `Apakah Anda yakin ingin menandai sesi ${s.kode_sesi} untuk ${s.pegawai?.nama_lengkap || 'Personel'} sebagai Selesai dilaksanakan?`,
              confirmLabel: 'Ya, Tandai Selesai',
              cancelLabel: 'Batal',
              variant: 'primary',
              onConfirm: () => {
                s.status = 'selesai';
                db.saveSession(s);
                db.logActivity({
                  actor: currentUser,
                  section: 'KALENDER_SESI',
                  action: 'SELESAIKAN_SESI',
                  keterangan: `Menandai sesi konseling ${s.kode_sesi} (${s.pegawai?.nama_lengkap || 'Personel'}) sebagai Selesai dilaksanakan`,
                  new_value: { kode: s.kode_sesi, status: 'selesai', tanggal: s.tanggal },
                });
                refreshSessions();
                setActiveSession(null);
              },
            });
          }}
          onCancelSession={(s) => {
            setConfirmModal({
              isOpen: true,
              title: 'Konfirmasi Pembatalan Sesi Konseling',
              message: `Apakah Anda yakin ingin membatalkan sesi ${s.kode_sesi} untuk ${s.pegawai?.nama_lengkap || 'Personel'}? Notifikasi pembatalan akan dikirim ke pegawai dan psikolog.`,
              confirmLabel: 'Ya, Batalkan Sesi',
              cancelLabel: 'Kembali',
              variant: 'danger',
              onConfirm: () => {
                s.status = 'dibatalkan';
                db.saveSession(s);
                db.logActivity({
                  actor: currentUser,
                  section: 'KALENDER_SESI',
                  action: 'BATALKAN_SESI',
                  keterangan: `Membatalkan sesi konseling ${s.kode_sesi} (${s.pegawai?.nama_lengkap || 'Personel'}) pada ${s.tanggal}`,
                  new_value: { kode: s.kode_sesi, status: 'dibatalkan', tanggal: s.tanggal },
                });
                refreshSessions();
                setActiveSession(null);

                const emp = db.getProfileById(s.pegawai_id);
                const psi = db.getProfileById(s.psikolog_id);
                triggerNotify(
                  'jadwal_dibatalkan',
                  {
                    nama_pegawai: emp?.nama_lengkap || 'Personel SAR',
                    nama_psikolog: psi?.nama_lengkap || 'Psikolog Klinis',
                    tanggal: s.tanggal,
                    jam_mulai: s.jam_mulai,
                    jam_selesai: s.jam_selesai,
                    kode_sesi: s.kode_sesi,
                    alasan_penolakan: 'Sesi dibatalkan oleh Admin Konseling BASARNAS.',
                    unit_kerja: emp?.unit_kerja || 'Kantor SAR',
                  },
                  [
                    { userId: s.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
                    { userId: s.psikolog_id, role: 'psikolog', phone: psi?.no_wa },
                  ]
                ).catch(() => {});
              },
            });
          }}
        />
      )}

      {/* Modal Dokumen Lengkap Sesi Konseling Resmi */}
      {detailedSessionForModal && (
        <SessionDetailModal
          session={detailedSessionForModal}
          currentUserRole={currentRole}
          onClose={() => setDetailedSessionForModal(null)}
          onRescheduleSession={handleOpenReschedule}
          onConfirmSession={(s) => {
            setConfirmModal({
              isOpen: true,
              title: 'Konfirmasi Penetapan Jadwal Konseling',
              message: `Apakah Anda yakin ingin mengonfirmasi jadwal sesi ${s.kode_sesi} untuk "${s.pegawai?.nama_lengkap || 'Personel'}" pada ${s.tanggal} pukul ${s.jam_mulai} - ${s.jam_selesai} WIB? Notifikasi resmi akan langsung dikirimkan ke pegawai dan psikolog.`,
              confirmLabel: 'Ya, Konfirmasi Jadwal',
              cancelLabel: 'Batal',
              variant: 'primary',
              onConfirm: () => {
                s.status = 'dikonfirmasi';
                s.updated_at = new Date().toISOString();
                db.saveSession(s);

                if (s.request_id) {
                  const req = db.getRequests().find((r) => r.id === s.request_id);
                  if (req) {
                    req.status = 'dikonfirmasi';
                    req.disetujui_pada = new Date().toISOString();
                    db.saveRequest(req);
                  }
                }

                const emp = db.getProfileById(s.pegawai_id);
                const psi = db.getProfileById(s.psikolog_id);

                syncSessionToSupabase(s, emp).catch(() => {});

                db.logActivity({
                  actor: currentUser,
                  section: 'KALENDER_SESI',
                  action: 'KONFIRMASI_SESI',
                  keterangan: `Mengonfirmasi jadwal sesi konseling ${s.kode_sesi} (${emp?.nama_lengkap || 'Personel'}) bersama ${psi?.nama_lengkap || 'Psikolog'}`,
                  new_value: { kode: s.kode_sesi, status: 'dikonfirmasi', tanggal: s.tanggal },
                });

                // Notifikasi ke Pegawai
                db.saveNotification({
                  id: `notif_emp_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                  user_id: s.pegawai_id,
                  tipe: 'sukses',
                  judul: 'Jadwal Konseling Dikonfirmasi',
                  pesan: `Permohonan jadwal konseling Anda (${s.kode_sesi}) telah dikonfirmasi untuk tanggal ${s.tanggal} pukul ${s.jam_mulai} - ${s.jam_selesai} WIB.`,
                  tautan: '/kalender',
                  is_read: false,
                  created_at: new Date().toISOString(),
                });

                // Notifikasi ke Psikolog
                db.saveNotification({
                  id: `notif_psi_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                  user_id: s.psikolog_id,
                  tipe: 'info',
                  judul: 'Penugasan Konseling Terkonfirmasi',
                  pesan: `Jadwal konseling ${s.kode_sesi} bersama ${emp?.nama_lengkap || 'Personel SAR'} telah dikonfirmasi untuk tanggal ${s.tanggal} pukul ${s.jam_mulai} WIB.`,
                  tautan: '/kalender',
                  is_read: false,
                  created_at: new Date().toISOString(),
                });

                refreshSessions();
                setDetailedSessionForModal(null);
              },
            });
          }}
          onMarkCompleted={(s) => {
            setConfirmModal({
              isOpen: true,
              title: 'Konfirmasi Selesaikan Sesi Konseling',
              message: `Apakah Anda yakin ingin menandai sesi ${s.kode_sesi} sebagai Selesai?`,
              confirmLabel: 'Ya, Selesaikan',
              cancelLabel: 'Batal',
              variant: 'primary',
              onConfirm: () => {
                s.status = 'selesai';
                db.saveSession(s);
                db.logActivity({
                  actor: currentUser,
                  section: 'KALENDER_SESI',
                  action: 'SELESAIKAN_SESI',
                  keterangan: `Menandai sesi konseling ${s.kode_sesi} sebagai Selesai dilaksanakan`,
                  new_value: { kode: s.kode_sesi, status: 'selesai' },
                });
                refreshSessions();
                setDetailedSessionForModal(null);
              },
            });
          }}
        />
      )}

      {/* Quick Create Modal */}
      {isQuickCreateOpen && (
        <QuickCreatePopover
          initialDate={selectedDate}
          initialTime="09:00"
          employees={
            (currentRole === 'admin_biro' || currentRole === 'admin') && currentUser.kantor_id
              ? db.getProfiles().filter((p) => p.role === 'pegawai' && p.kantor_id === currentUser.kantor_id)
              : db.getProfiles().filter((p) => p.role === 'pegawai')
          }
          psychologists={db.getProfiles().filter((p) => p.role === 'psikolog')}
          locations={db.getLocations().filter((l) => l.aktif !== false)}
          onClose={() => setIsQuickCreateOpen(false)}
          onSave={(payload) => {
            setConfirmModal({
              isOpen: true,
              title: 'Konfirmasi Penjadwalan Sesi Konseling',
              message: `Apakah Anda yakin ingin menetapkan dan menjadwalkan sesi konseling ini pada ${payload.tanggal} pukul ${payload.jam_mulai} - ${payload.jam_selesai} WIB?`,
              confirmLabel: 'Ya, Jadwalkan Sekarang',
              cancelLabel: 'Batal',
              variant: 'primary',
              onConfirm: () => {
                const saved = db.saveSession(payload as Session);
                const emp = db.getProfileById(saved.pegawai_id);
                const psi = db.getProfileById(saved.psikolog_id);
                syncSessionToSupabase(saved, emp).catch(() => {});
                const detailLokasi = saved.metode === 'offline'
                  ? `Tatap Muka di ${saved.lokasi_offline || 'Kantor BASARNAS'}, ${saved.lantai || '-'}, ${saved.ruangan || '-'}`
                  : `Daring (Google Meet: ${saved.link_meeting || 'Tautan Resmi'})`;

                // Simpan ke riwayat pegawai
                db.saveEmployeeHistory({
                  id: `hist_${Date.now()}`,
                  pegawai_id: saved.pegawai_id,
                  kantor_id: saved.kantor_id || emp?.kantor_id || null,
                  biro_id: saved.biro_id || emp?.biro_id || null,
                  jenis_riwayat: 'Konseling Terjadwal',
                  judul: `Jadwal Konseling Ditetapkan (${saved.kode_sesi})`,
                  keterangan: `Sesi bersama Psikolog ${psi?.nama_lengkap || 'Klinis'} pada ${saved.tanggal} pukul ${saved.jam_mulai} - ${saved.jam_selesai} WIB. Lokasi: ${detailLokasi}.`,
                  tanggal_kejadian: saved.tanggal,
                  tercatat_oleh: currentUser.nama_lengkap,
                  created_at: new Date().toISOString(),
                });

                db.logActivity({
                  actor: currentUser,
                  section: 'KALENDER_SESI',
                  action: 'JADWALKAN_SESI',
                  keterangan: `Menjadwalkan sesi konseling ${saved.kode_sesi} untuk "${emp?.nama_lengkap || 'Personel'}" bersama ${psi?.nama_lengkap || 'Psikolog'} pada ${saved.tanggal} pukul ${saved.jam_mulai} WIB`,
                  new_value: { kode: saved.kode_sesi, tanggal: saved.tanggal, pegawai: emp?.nama_lengkap, psikolog: psi?.nama_lengkap },
                });

                refreshSessions();
                setIsQuickCreateOpen(false);

                // Notifikasi instan ke akun Pegawai
                db.saveNotification({
                  id: `notif_emp_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                  user_id: saved.pegawai_id,
                  tipe: 'info',
                  judul: 'Jadwal Konseling Ditetapkan oleh Admin',
                  pesan: `Admin telah menetapkan sesi konseling Anda (${saved.kode_sesi}) pada ${saved.tanggal} pukul ${saved.jam_mulai} - ${saved.jam_selesai} WIB bersama Psikolog ${psi?.nama_lengkap || 'BASARNAS'}. Lokasi: ${detailLokasi}.`,
                  tautan: '/kalender',
                  is_read: false,
                  created_at: new Date().toISOString(),
                });

                // Notifikasi instan ke akun Psikolog
                db.saveNotification({
                  id: `notif_psi_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                  user_id: saved.psikolog_id,
                  tipe: 'info',
                  judul: 'Penugasan Jadwal Konseling Baru dari Admin',
                  pesan: `Anda telah ditugaskan mendampingi ${emp?.nama_lengkap || 'Personel SAR'} (${emp?.nip || '-'}) pada ${saved.tanggal} pukul ${saved.jam_mulai} - ${saved.jam_selesai} WIB. Lokasi: ${detailLokasi}.`,
                  tautan: '/kalender',
                  is_read: false,
                  created_at: new Date().toISOString(),
                });

                triggerNotify(
                  'jadwal_konseling_disetujui',
                  {
                    nama_pegawai: emp?.nama_lengkap || 'Personel SAR',
                    nama_psikolog: psi?.nama_lengkap || 'Psikolog Klinis',
                    tanggal: saved.tanggal,
                    jam_mulai: saved.jam_mulai,
                    jam_selesai: saved.jam_selesai,
                    metode: saved.metode,
                    link_meeting: saved.link_meeting,
                    ruangan: saved.ruangan,
                    lantai: saved.lantai,
                    gedung: saved.gedung,
                    lokasi: detailLokasi,
                    kode_sesi: saved.kode_sesi,
                    unit_kerja: emp?.unit_kerja || 'Kantor SAR',
                  },
                  [
                    { userId: saved.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
                    { userId: saved.psikolog_id, role: 'psikolog', phone: psi?.no_wa },
                  ]
                ).catch(() => {});
              },
            });
          }}
        />
      )}

      {/* Modal Reschedule / Jadwalkan Ulang */}
      {reschedulingSession && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl shadow-xl border border-[#E4ECE8] w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain">
            <div className="px-5 py-4 border-b border-[#E4ECE8] flex items-center justify-between bg-[#F7FBF9] sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-700" />
                <h3 className="font-bold text-sm text-slate-900">Jadwalkan Ulang Sesi Konseling</h3>
              </div>
              <button
                type="button"
                aria-label="Tutup modal jadwalkan ulang"
                onClick={() => setReschedulingSession(null)}
                className="p-2 sm:p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-[#EAF3EE] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const s = reschedulingSession;
                if (!s) return;

                const [h, m] = rescheduleTimeStart.split(':').map(Number);
                const totalMin = h * 60 + m + rescheduleDuration;
                const endH = Math.floor(totalMin / 60) % 24;
                const endM = totalMin % 60;
                const timeEnd = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

                setConfirmModal({
                  isOpen: true,
                  title: 'Konfirmasi Penyesuaian Jadwal',
                  message: `Apakah Anda yakin ingin mengubah jadwal sesi ${s.kode_sesi} untuk "${s.pegawai?.nama_lengkap || 'Personel'}" menjadi tanggal ${rescheduleDate} pukul ${rescheduleTimeStart} - ${timeEnd} WIB? Notifikasi resmi akan langsung dikirimkan ke WhatsApp pegawai dan psikolog.`,
                  confirmLabel: 'Ya, Perbarui Jadwal',
                  cancelLabel: 'Batal',
                  variant: 'primary',
                  onConfirm: () => {
                    s.tanggal = rescheduleDate;
                    s.jam_mulai = rescheduleTimeStart;
                    s.jam_selesai = timeEnd;
                    s.durasi_menit = rescheduleDuration;
                    s.status = 'dikonfirmasi';
                    s.updated_at = new Date().toISOString();
                    db.saveSession(s);

                    const emp = db.getProfileById(s.pegawai_id);
                    const psi = db.getProfileById(s.psikolog_id);

                    syncSessionToSupabase(s, emp).catch(() => {});

                    // Simpan ke riwayat rekam jejak pegawai
                    db.saveEmployeeHistory({
                      id: `hist_${Date.now()}`,
                      pegawai_id: s.pegawai_id,
                      kantor_id: s.kantor_id || emp?.kantor_id || null,
                      biro_id: s.biro_id || emp?.biro_id || null,
                      jenis_riwayat: 'Penyesuaian Jadwal',
                      judul: `Jadwal Konseling Disesuaikan (${s.kode_sesi})`,
                      keterangan: `Jadwal baru ditetapkan pada ${rescheduleDate} pukul ${rescheduleTimeStart} - ${timeEnd} WIB (${s.metode === 'online' ? 'Daring Meet' : (s.ruangan || 'Tatap Muka')}).`,
                      tanggal_kejadian: rescheduleDate,
                      tercatat_oleh: currentUser.nama_lengkap,
                      created_at: new Date().toISOString(),
                    });

                    db.logActivity({
                      actor: currentUser,
                      section: 'KALENDER_SESI',
                      action: 'JADWALKAN_ULANG_SESI',
                      keterangan: `Menjadwalkan ulang sesi konseling ${s.kode_sesi} (${emp?.nama_lengkap || 'Personel'}) ke ${rescheduleDate} pukul ${rescheduleTimeStart} WIB`,
                      new_value: { kode: s.kode_sesi, tanggal: rescheduleDate, jam: rescheduleTimeStart },
                    });

                    // Notifikasi ke Pegawai
                    db.saveNotification({
                      id: `notif_emp_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                      user_id: s.pegawai_id,
                      tipe: 'info',
                      judul: 'Penyesuaian Jadwal Konseling',
                      pesan: `Jadwal sesi konseling Anda (${s.kode_sesi}) telah disesuaikan menjadi tanggal ${rescheduleDate} pukul ${rescheduleTimeStart} - ${timeEnd} WIB.`,
                      tautan: '/kalender',
                      is_read: false,
                      created_at: new Date().toISOString(),
                    });

                    // Notifikasi ke Psikolog
                    db.saveNotification({
                      id: `notif_psi_${Date.now()}_${Math.random().toString(36).substring(7)}`,
                      user_id: s.psikolog_id,
                      tipe: 'info',
                      judul: 'Penyesuaian Jadwal Penugasan',
                      pesan: `Jadwal sesi pendampingan ${s.kode_sesi} bersama ${emp?.nama_lengkap || 'Personel SAR'} disesuaikan ke tanggal ${rescheduleDate} pukul ${rescheduleTimeStart} WIB.`,
                      tautan: '/kalender',
                      is_read: false,
                      created_at: new Date().toISOString(),
                    });

                    // Kirim WhatsApp ke Pegawai & Psikolog
                    triggerNotify(
                      'jadwal_diubah',
                      {
                        nama_pegawai: emp?.nama_lengkap || 'Personel SAR',
                        nama_psikolog: psi?.nama_lengkap || 'Psikolog Klinis',
                        tanggal: rescheduleDate,
                        jam_mulai: rescheduleTimeStart,
                        jam_selesai: timeEnd,
                        kode_sesi: s.kode_sesi,
                        unit_kerja: emp?.unit_kerja || 'Kantor SAR',
                        lokasi: s.metode === 'online' ? (s.link_meeting || 'Google Meet') : (s.ruangan || 'Ruang Konseling'),
                      },
                      [
                        { userId: s.pegawai_id, role: 'pegawai', phone: emp?.no_wa },
                        { userId: s.psikolog_id, role: 'psikolog', phone: psi?.no_wa },
                      ]
                    ).catch(() => {});

                    refreshSessions();
                    setReschedulingSession(null);
                  },
                });
              }}
              className="p-5 space-y-4"
            >
              <div className="bg-[#F7FBF9] p-3.5 rounded-xl border border-[#E4ECE8] text-xs space-y-1">
                <div className="font-bold text-slate-800">{reschedulingSession.kode_sesi}</div>
                <div className="text-slate-600">Pemohon: <span className="font-semibold text-slate-900">{reschedulingSession.pegawai?.nama_lengkap || 'Personel'}</span></div>
                <div className="text-slate-600">Psikolog: <span className="font-semibold text-emerald-700">{reschedulingSession.psikolog?.nama_lengkap || 'Psikolog'}</span></div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Baru Pelaksanaan</label>
                <input
                  type="date"
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl focus:border-emerald-700 focus:bg-white focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jam Mulai</label>
                  <input
                    type="time"
                    required
                    value={rescheduleTimeStart}
                    onChange={(e) => setRescheduleTimeStart(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl focus:border-emerald-700 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Durasi</label>
                  <select
                    value={rescheduleDuration}
                    onChange={(e) => setRescheduleDuration(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl focus:border-emerald-700 focus:bg-white focus:outline-none transition-colors"
                  >
                    <option value={30}>30 Menit</option>
                    <option value={45}>45 Menit</option>
                    <option value={60}>60 Menit</option>
                    <option value={90}>90 Menit</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E4ECE8]">
                <button
                  type="button"
                  onClick={() => setReschedulingSession(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-[#E4ECE8] hover:bg-[#EFF8F4] rounded-xl cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1D9B7E] hover:bg-[#157D65] rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Simpan & Kirim Notifikasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Terpadu Anti-Kesalahan */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmLabel={confirmModal.confirmLabel}
        cancelLabel={confirmModal.cancelLabel}
        variant={confirmModal.variant}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

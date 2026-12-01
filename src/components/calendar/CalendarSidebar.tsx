// ====================================================================
// CALENDAR SIDEBAR (GOOGLE STYLE)
// Tombol + Buat, Mini-Kalender, Checklist Psikolog, Filter Status & Legenda
// ====================================================================

import React from 'react';
import { Plus, Users, Check, Filter } from 'lucide-react';
import { MiniCalendar } from './MiniCalendar';
import { UserProfile, UserRole } from '../../lib/types';

interface CalendarSidebarProps {
  currentDate: Date;
  onSelectDate: (date: Date) => void;
  sessionDates: string[];
  currentUserRole: UserRole;
  onCreateClick: () => void;
  psychologists: UserProfile[];
  selectedPsychologistIds: string[];
  onTogglePsychologist: (id: string) => void;
  onToggleAllPsychologists: () => void;
  selectedStatus: string;
  onSelectStatus: (status: string) => void;
  selectedMethod: string;
  onSelectMethod: (method: string) => void;
  className?: string;
}

export const CalendarSidebar: React.FC<CalendarSidebarProps> = ({
  currentDate,
  onSelectDate,
  sessionDates,
  currentUserRole,
  onCreateClick,
  psychologists,
  selectedPsychologistIds,
  onTogglePsychologist,
  onToggleAllPsychologists,
  selectedStatus,
  onSelectStatus,
  selectedMethod,
  onSelectMethod,
  className = '',
}) => {
  const getButtonText = () => {
    if (currentUserRole === 'admin') return '+ Jadwalkan Sesi';
    if (currentUserRole === 'psikolog') return '+ Sesi / Blokir Waktu';
    return '+ Ajukan Konseling';
  };

  const isAllPsychologistsSelected =
    psychologists.length > 0 && selectedPsychologistIds.length === psychologists.length;

  return (
    <div className={`w-full lg:w-64 flex flex-col gap-4 p-3 bg-white border-b lg:border-b-0 lg:border-r border-[#E4ECE8] ${className}`}>
      {/* Tombol + Buat Utama */}
      <button
        onClick={onCreateClick}
        className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-[#1D9B7E] hover:bg-[#157D65] active:scale-[0.98] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        <span>{getButtonText()}</span>
      </button>

      {/* Mini-Calendar */}
      <div className="rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)]">
        <MiniCalendar
          currentDate={currentDate}
          onSelectDate={onSelectDate}
          sessionDates={sessionDates}
        />
      </div>

      {/* Filter Psikolog (Terutama untuk Admin) */}
      {currentUserRole === 'admin' && (
        <div className="space-y-2 pt-2 border-t border-[#E4ECE8]">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              Jadwal Psikolog
            </span>
            <button
              onClick={onToggleAllPsychologists}
              className="text-[11px] text-emerald-700 hover:underline cursor-pointer"
            >
              {isAllPsychologistsSelected ? 'Sembunyikan' : 'Semua'}
            </button>
          </div>

          <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
            {psychologists.map((psikolog, idx) => {
              const isChecked = selectedPsychologistIds.includes(psikolog.id);
              const colorDot = idx % 2 === 0 ? 'bg-[#1D9B7E]' : 'bg-teal-600';

              return (
                <label
                  key={psikolog.id}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-[#F7FBF9] cursor-pointer text-xs text-slate-700 transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onTogglePsychologist(psikolog.id)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                  />
                  <span className={`h-2.5 w-2.5 rounded-full ${colorDot} flex-shrink-0`} />
                  <span className="truncate">{psikolog.nama_lengkap.split(',')[0]}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter Status Sesi */}
      <div className="space-y-2 pt-2 border-t border-[#E4ECE8]">
        <span className="text-xs font-semibold text-slate-700 px-1 flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-slate-400" />
          Filter Sesi
        </span>
        <div className="flex flex-col gap-1.5 px-1">
          <select
            value={selectedStatus}
            onChange={(e) => onSelectStatus(e.target.value)}
            className="text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
          >
            <option value="">Status: Semua Sesi</option>
            <option value="dikonfirmasi">Dikonfirmasi</option>
            <option value="menunggu_konfirmasi">Menunggu Konfirmasi</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>

          <select
            value={selectedMethod}
            onChange={(e) => onSelectMethod(e.target.value)}
            className="text-xs bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl px-2.5 py-1.5 text-slate-700 outline-none focus:border-emerald-700 focus:bg-white transition-colors"
          >
            <option value="">Metode: Semua (Online & Offline)</option>
            <option value="online">Online (Google Meet / Zoom)</option>
            <option value="offline">Offline (Tatap Muka di Kantor)</option>
          </select>
        </div>
      </div>

      {/* Legenda Status Sesi */}
      <div className="mt-auto pt-3 border-t border-[#E4ECE8] text-[11px] text-slate-500 space-y-1.5 px-1">
        <span className="font-semibold text-slate-700 text-xs">Legenda Status</span>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 flex-shrink-0" />
          <span>Dikonfirmasi</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500 flex-shrink-0" />
          <span>Menunggu Konfirmasi</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-500 flex-shrink-0" />
          <span>Selesai</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500 flex-shrink-0" />
          <span>Dibatalkan</span>
        </div>
      </div>
    </div>
  );
};

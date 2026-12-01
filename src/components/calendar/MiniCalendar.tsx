// ====================================================================
// MINI-CALENDAR GOOGLE STYLE
// Penanda hari bersesi, tanggal aktif, navigasi bulan, dan lompat tanggal
// ====================================================================

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MiniCalendarProps {
  currentDate: Date;
  onSelectDate: (date: Date) => void;
  sessionDates: string[]; // ['YYYY-MM-DD']
  className?: string;
}

export const MiniCalendar: React.FC<MiniCalendarProps> = ({
  currentDate,
  onSelectDate,
  sessionDates,
  className = '',
}) => {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  // Hari pertama dalam minggu (0: Minggu, 1: Senin, dst)
  const startingDayIndex = firstDay.getDay();
  const totalDays = lastDay.getDate();

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const handlePrevMonth = () => {
    onSelectDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    onSelectDate(new Date(year, month + 1, 1));
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const selectedStr = currentDate.toISOString().split('T')[0];

  return (
    <div className={`p-3 bg-white rounded-2xl select-none ${className}`}>
      {/* Header Bulan & Panah */}
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-semibold text-slate-800">
          {monthNames[month]} {year}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={handlePrevMonth}
            className="p-1 rounded-lg hover:bg-[#EFF8F4] text-slate-500 cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleNextMonth}
            className="p-1 rounded-lg hover:bg-[#EFF8F4] text-slate-500 cursor-pointer transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Header Hari Singkat */}
      <div className="grid grid-cols-7 text-center text-[10px] font-medium text-slate-400 mb-1">
        <span>M</span>
        <span>S</span>
        <span>S</span>
        <span>R</span>
        <span>K</span>
        <span>J</span>
        <span>S</span>
      </div>

      {/* Grid Tanggal */}
      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {/* Slot kosong sebelum hari pertama */}
        {Array.from({ length: startingDayIndex }).map((_, i) => (
          <div key={`empty-${i}`} className="h-7 w-7" />
        ))}

        {/* Tanggal Bulan Berjalan */}
        {Array.from({ length: totalDays }).map((_, i) => {
          const dayNum = i + 1;
          const dayDate = new Date(year, month, dayNum);
          const dateStr = dayDate.toISOString().split('T')[0];

          const isToday = dateStr === todayStr;
          const isSelected = dateStr === selectedStr;
          const hasSession = sessionDates.includes(dateStr);

          return (
            <button
              key={dayNum}
              onClick={() => onSelectDate(dayDate)}
              className={`relative mx-auto h-7 w-7 rounded-full flex items-center justify-center text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#1D9B7E] text-white shadow-xs'
                  : isToday
                  ? 'border border-[#1D9B7E] text-emerald-800 font-semibold'
                  : 'text-slate-700 hover:bg-[#EFF8F4]'
              }`}
            >
              <span>{dayNum}</span>
              {hasSession && !isSelected && (
                <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[#1D9B7E]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

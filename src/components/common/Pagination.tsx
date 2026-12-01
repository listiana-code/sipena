// ====================================================================
// REUSABLE PAGINATION CONTROLS
// Pertama, Sebelumnya, Nomor + Elipsis, Berikutnya, Terakhir, Ke Halaman, Baris
// ====================================================================

import React, { useState } from 'react';
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';
import { getPageNumbers } from '../../lib/pagination';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className = '',
}) => {
  const [jumpInput, setJumpInput] = useState('');

  const from = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const to = Math.min(currentPage * pageSize, totalItems);

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPage = parseInt(jumpInput, 10);
    if (!isNaN(targetPage) && targetPage >= 1 && targetPage <= totalPages) {
      onPageChange(targetPage);
      setJumpInput('');
    }
  };

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 py-3 px-4 bg-white border-t border-[#E4ECE8] text-xs text-slate-600 tabular-nums ${className}`}>
      <div className="flex items-center gap-3">
        <span>
          Menampilkan <span className="font-semibold text-slate-900">{from}-{to}</span> dari{' '}
          <span className="font-semibold text-slate-900">{totalItems}</span> data
        </span>

        <div className="hidden sm:flex items-center gap-1.5 ml-2">
          <span className="text-slate-300">|</span>
          <label htmlFor="pageSizeSelect" className="text-xs text-slate-500">Per halaman:</label>
          <select
            id="pageSizeSelect"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            className="rounded-lg border border-[#E4ECE8] bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-emerald-700"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          title="Halaman Pertama"
          aria-label="Halaman Pertama"
          className="p-2 sm:p-1.5 min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 flex items-center justify-center rounded-lg border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-slate-600"
        >
          <ChevronsLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          title="Halaman Sebelumnya"
          aria-label="Halaman Sebelumnya"
          className="p-2 sm:p-1.5 min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 flex items-center justify-center rounded-lg border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-slate-600"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="hidden md:flex items-center gap-1 mx-1">
          {pageNumbers.map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`ellipsis-${idx}`} className="px-2 text-slate-400 select-none">
                  ...
                </span>
              );
            }
            const isCurrent = p === currentPage;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(Number(p))}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-colors ${
                  isCurrent
                    ? 'bg-[#23B091] text-white'
                    : 'border border-[#E4ECE8] hover:bg-[#EFF8F4] text-slate-700 bg-white'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <div className="md:hidden text-xs px-2 font-medium text-slate-700">
          {currentPage} / {totalPages || 1}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          title="Halaman Berikutnya"
          aria-label="Halaman Berikutnya"
          className="p-2 sm:p-1.5 min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 flex items-center justify-center rounded-lg border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-slate-600"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          title="Halaman Terakhir"
          aria-label="Halaman Terakhir"
          className="p-2 sm:p-1.5 min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 flex items-center justify-center rounded-lg border border-[#E4ECE8] bg-white hover:bg-[#EFF8F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors text-slate-600"
        >
          <ChevronsRight className="h-4 w-4" />
        </button>

        {totalPages > 3 && (
          <form onSubmit={handleJumpSubmit} className="hidden lg:flex items-center gap-1.5 ml-3">
            <span className="text-xs text-slate-500">Ke:</span>
            <input
              type="number"
              min="1"
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Hal"
              className="w-14 rounded-lg border border-[#E4ECE8] bg-white px-2 py-1 text-xs text-center text-slate-800 outline-none focus:border-emerald-700"
            />
          </form>
        )}
      </div>
    </div>
  );
};

// ====================================================================
// REUSABLE DATA TABLE COMPONENT
// Tampilan tabel rapi bergaris kisi (grid), pencarian, filter & paginasi
// ====================================================================

import React, { useState, useMemo } from 'react';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, X, Download } from 'lucide-react';
import { Pagination } from './Pagination';
import { TableSkeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { paginateArray } from '../../lib/pagination';

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  render?: (item: T, index?: number) => React.ReactNode;
  className?: string;
}

interface FilterOption {
  label: string;
  value: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  searchPlaceholder?: string;
  searchKeys?: (keyof T | string)[];
  filters?: {
    key: keyof T | string;
    label: string;
    options: FilterOption[];
  }[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (item: T) => void;
  headerActions?: React.ReactNode;
  exportable?: boolean;
  onExport?: (filteredData: T[]) => void;
  selectable?: boolean;
  onSelectionChange?: (selectedItems: T[]) => void;
  defaultPageSize?: number;
  className?: string;
  showRowNumber?: boolean;
}

export function DataTable<T extends { id?: string | number }>({
  data,
  columns,
  searchPlaceholder = 'Cari data...',
  searchKeys = [],
  filters = [],
  loading = false,
  emptyTitle = 'Tidak ada data ditemukan',
  emptyDescription = 'Coba sesuaikan kata kunci pencarian atau filter Anda.',
  onRowClick,
  headerActions,
  exportable = false,
  onExport,
  selectable = false,
  onSelectionChange,
  defaultPageSize = 10,
  className = '',
  showRowNumber = true,
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // 1. Filter & Search
  const filteredData = useMemo(() => {
    let result = [...data];

    // Search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter((item: any) => {
        if (searchKeys.length > 0) {
          return searchKeys.some((k) => {
            const val = item[k];
            return val !== undefined && val !== null && String(val).toLowerCase().includes(term);
          });
        }
        // Fallback search in all string properties
        return Object.values(item).some((val) =>
          val !== undefined && val !== null && String(val).toLowerCase().includes(term)
        );
      });
    }

    // Facet filters
    Object.entries(activeFilters).forEach(([filterKey, filterValue]) => {
      if (filterValue) {
        result = result.filter((item: any) => String(item[filterKey]) === filterValue);
      }
    });

    // Sorting
    if (sortKey) {
      result.sort((a: any, b: any) => {
        const valA = a[sortKey];
        const valB = b[sortKey];
        if (valA === valB) return 0;
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;

        const cmp = String(valA).localeCompare(String(valB), undefined, { numeric: true });
        return sortDirection === 'asc' ? cmp : -cmp;
      });
    }

    return result;
  }, [data, searchTerm, activeFilters, sortKey, sortDirection, searchKeys]);

  // Reset page saat filter/search berubah
  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    setPage(1);
  };

  const handleFilterChange = (key: string, val: string) => {
    setActiveFilters((prev) => {
      const updated = { ...prev, [key]: val };
      if (!val) delete updated[key];
      return updated;
    });
    setPage(1);
  };

  const resetAllFilters = () => {
    setSearchTerm('');
    setActiveFilters({});
    setSortKey(null);
    setPage(1);
  };

  const hasActiveFilters = searchTerm !== '' || Object.keys(activeFilters).length > 0;

  // Sorting Handler
  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortKey(null);
        setSortDirection('asc');
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  // Pagination
  const paginatedResult = paginateArray(filteredData, page, pageSize);

  // Selection
  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedResult.data.length && paginatedResult.data.length > 0) {
      setSelectedIds(new Set());
      onSelectionChange?.([]);
    } else {
      const newSelected = new Set(paginatedResult.data.map((item) => item.id!));
      setSelectedIds(newSelected);
      onSelectionChange?.(paginatedResult.data);
    }
  };

  const toggleSelectRow = (item: T) => {
    if (!item.id) return;
    const newSelected = new Set(selectedIds);
    if (newSelected.has(item.id)) {
      newSelected.delete(item.id);
    } else {
      newSelected.add(item.id);
    }
    setSelectedIds(newSelected);
    const selectedList = data.filter((d) => newSelected.has(d.id!));
    onSelectionChange?.(selectedList);
  };

  // Sisipkan kolom NO secara otomatis jika belum didefinisikan secara manual
  const effectiveColumns: ColumnDef<T>[] = useMemo(() => {
    const hasCustomNo = columns.some((c) => c.key.toLowerCase() === 'no' || c.key.toLowerCase() === 'index');
    if (showRowNumber && !hasCustomNo) {
      const noCol: ColumnDef<T> = {
        key: '__auto_no__',
        header: 'NO',
        align: 'center',
        className: 'w-14 text-center font-normal text-slate-600',
        render: (_item: T, idx?: number) => {
          const rowNumber = (page - 1) * pageSize + (idx ?? 0) + 1;
          return <span>{rowNumber}</span>;
        },
      };
      return [noCol, ...columns];
    }
    return columns;
  }, [columns, showRowNumber, page, pageSize]);

  return (
    <div className={`flex flex-col bg-white rounded-2xl border border-[#E4ECE8] shadow-[0_1px_2px_rgba(16,42,36,0.03)] overflow-hidden w-full max-w-full min-w-0 ${className}`}>
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 bg-white border-b border-[#E4ECE8]">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px] max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-9 pl-9 pr-8 text-xs sm:text-sm bg-[#F4F8F6] border border-[#E4ECE8] rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:bg-white focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {filters.map((f) => (
            <div key={String(f.key)} className="relative">
              <select
                value={activeFilters[String(f.key)] || ''}
                onChange={(e) => handleFilterChange(String(f.key), e.target.value)}
                aria-label={f.label}
                className="h-9 text-xs sm:text-sm bg-white border border-[#E4ECE8] rounded-xl px-3 py-1.5 text-slate-800 outline-none focus:border-emerald-700 focus:ring-1 focus:ring-emerald-700 transition-colors cursor-pointer"
              >
                <option value="">Semua {f.label}</option>
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}

          <button
            type="button"
            onClick={() => setPage(1)}
            className="h-9 px-4 bg-[#1D9B7E] hover:bg-[#157D65] text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center cursor-pointer shrink-0 whitespace-nowrap"
          >
            Terapkan
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs text-rose-700 hover:underline px-2 py-1 rounded-xl font-medium cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset filter</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 self-stretch sm:self-end md:self-auto shrink-0">
          {exportable && (
            <button
              type="button"
              onClick={() => onExport?.(filteredData)}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-[#EFF8F4] hover:text-emerald-800 border border-[#E4ECE8] rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              title="Ekspor Data"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor</span>
            </button>
          )}
          {headerActions}
        </div>
      </div>

      <div className="overflow-x-auto min-h-[260px] bg-white">
        {loading ? (
          <TableSkeleton rows={pageSize > 10 ? 10 : pageSize} cols={effectiveColumns.length} />
        ) : paginatedResult.data.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionText={hasActiveFilters ? 'Bersihkan Filter' : undefined}
            onAction={hasActiveFilters ? resetAllFilters : undefined}
          />
        ) : (
          <table className="w-full text-left border-collapse border-b border-[#E4ECE8] text-xs sm:text-sm bg-white tabular-nums">
            <thead>
              <tr className="border-b border-[#E4ECE8] bg-[#F7FBF9] text-slate-600 text-[11px] font-semibold tracking-wide select-none">
                {selectable && (
                  <th className="py-2.5 px-3 w-10 border-r border-[#E4ECE8] text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedResult.data.length > 0 &&
                        selectedIds.size === paginatedResult.data.length
                      }
                      onChange={toggleSelectAll}
                      aria-label="Pilih semua baris"
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                    />
                  </th>
                )}
                {effectiveColumns.map((col) => {
                  const alignClass =
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'right'
                      ? 'text-right'
                      : 'text-left';

                  return (
                    <th
                      key={col.key}
                      onClick={() => col.sortable && handleSort(col.key)}
                      className={`py-2.5 px-3.5 border-r border-[#E4ECE8] last:border-r-0 ${alignClass} ${col.className || ''} ${
                        col.sortable ? 'cursor-pointer hover:bg-[#E4ECE8]/60 transition-colors' : ''
                      }`}
                    >
                      <div className={`flex items-center gap-1.5 ${col.align === 'center' ? 'justify-center' : col.align === 'right' ? 'justify-end' : 'justify-start'}`}>
                        <span>{col.header}</span>
                        {col.sortable && (
                          <span className="text-slate-400">
                            {sortKey === col.key ? (
                              sortDirection === 'asc' ? (
                                <ArrowUp className="h-3.5 w-3.5 text-emerald-700" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5 text-emerald-700" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3.5 w-3.5 opacity-45" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-[#E4ECE8]">
              {paginatedResult.data.map((item: any, rowIdx) => {
                const isSelected = item.id && selectedIds.has(item.id);
                return (
                  <tr
                    key={item.id || rowIdx}
                    onClick={() => onRowClick?.(item)}
                    className={`hover:bg-[#F7FBF9] transition-colors ${
                      onRowClick ? 'cursor-pointer' : ''
                    } ${isSelected ? 'bg-emerald-50/70' : 'bg-white'}`}
                  >
                    {selectable && (
                      <td
                        className="py-2.5 px-3 w-10 border-r border-[#E4ECE8] text-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectRow(item);
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          aria-label="Pilih baris"
                          className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                        />
                      </td>
                    )}
                    {effectiveColumns.map((col) => {
                      const alignClass =
                        col.align === 'center'
                          ? 'text-center'
                          : col.align === 'right'
                          ? 'text-right'
                          : 'text-left';

                      return (
                        <td
                          key={col.key}
                          className={`py-2.5 px-3.5 text-slate-800 border-r border-[#E4ECE8] last:border-r-0 align-middle ${alignClass} ${col.className || ''}`}
                        >
                          {col.render ? col.render(item, rowIdx) : String(item[col.key] ?? '-')}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      {!loading && (
        <Pagination
          currentPage={paginatedResult.page}
          totalPages={paginatedResult.totalPages}
          totalItems={paginatedResult.total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
    </div>
  );
}

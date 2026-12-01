// ====================================================================
// HELPER PAGINATION SISI SERVER & CLIENT
// Standar pagination untuk semua tabel dan daftar di sistem
// ====================================================================

export interface PaginationParams {
  page: number; // 1-indexed
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, any>;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  from: number;
  to: number;
}

/**
 * Menghitung rentang index Postgres (offset & limit)
 */
export function getPaginationRange(page: number, pageSize: number): { from: number; to: number } {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { from, to };
}

/**
 * Menghasilkan metadata pagination lengkap dari data
 */
export function paginateArray<T>(items: T[], page: number, pageSize: number): PaginatedResult<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const start = (safePage - 1) * pageSize;
  const end = Math.min(start + pageSize, total);
  const data = items.slice(start, end);

  return {
    data,
    total,
    page: safePage,
    pageSize,
    totalPages,
    from: total === 0 ? 0 : start + 1,
    to: end,
  };
}

/**
 * Menghasilkan urutan nomor halaman dengan elipsis (misal: 1, 2, '...', 7, 8, 9, '...', 25)
 */
export function getPageNumbers(currentPage: number, totalPages: number): (number | string)[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | string)[] = [];
  pages.push(1);

  if (currentPage > 3) {
    pages.push('...');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 2) {
    pages.push('...');
  }

  pages.push(totalPages);
  return pages;
}

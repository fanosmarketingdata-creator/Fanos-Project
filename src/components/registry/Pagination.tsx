'use client';

import Select from '@/components/ui/Select';
import { useEffect, useMemo, useRef, useState } from 'react';

// Pilihan baris per halaman: minimal 50 (default), lalu 100, 300, 500.
export const ROWS_OPTIONS = [50, 100, 300, 500];
export const DEFAULT_ROWS = 50;

// Padanan getPagedData() di index.html: default 50 baris/halaman,
// halaman otomatis kembali ke 1 saat hasil pencarian berubah.
export function usePaged<T>(items: T[], resetKey: string, initialRows = DEFAULT_ROWS) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(ROWS_OPTIONS.includes(initialRows) ? initialRows : DEFAULT_ROWS);

  useEffect(() => setPage(1), [resetKey, rowsPerPage]);

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / rowsPerPage));
  const current = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => items.slice((current - 1) * rowsPerPage, current * rowsPerPage),
    [items, current, rowsPerPage]
  );

  return { pageItems, total, page: current, totalPages, rowsPerPage, setPage, setRowsPerPage };
}

export default function Pagination({
  total,
  page,
  totalPages,
  rowsPerPage,
  onPage,
  onRows,
}: {
  total: number;
  page: number;
  totalPages: number;
  rowsPerPage: number;
  onPage: (p: number) => void;
  onRows: (n: number) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const prevPage = useRef(page);

  // Pindah halaman -> daftar kembali ke posisi paling atas.
  useEffect(() => {
    if (prevPage.current === page) return;
    prevPage.current = page;
    const root = rootRef.current;
    if (!root) return;
    const scrollable = (el: HTMLElement) => {
      const oy = getComputedStyle(el).overflowY;
      return (oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight;
    };
    const reset = (el: HTMLElement) => { if (scrollable(el)) el.scrollTo({ top: 0 }); };
    let node: HTMLElement | null = root.parentElement;
    while (node && node !== document.body) {
      reset(node);
      Array.from(node.children).forEach((c) => { if (c !== root && c instanceof HTMLElement) { reset(c); c.querySelectorAll<HTMLElement>('*').forEach((d) => { if (d.scrollTop > 0) reset(d); }); } });
      node = node.parentElement;
    }
    if (window.scrollY > 0 && root.closest('main')) {
      const top = root.closest('main')!.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, top) });
    }
  }, [page]);

  const start = total === 0 ? 0 : (page - 1) * rowsPerPage + 1;
  const end = Math.min(page * rowsPerPage, total);
  const info = (
    <div className="pagination-info">
      {`Menampilkan ${total === 0 ? '0' : `${start}-${end}`} dari ${total} data`}
    </div>
  );

  // Pilihan baris/halaman: selalu sertakan nilai yang sedang dipakai (mis. 24) agar label tidak kosong.
  const rowOptions = ROWS_OPTIONS.includes(rowsPerPage) ? ROWS_OPTIONS : [...ROWS_OPTIONS, rowsPerPage].sort((a, b) => a - b);
  const rowsSelect = (
    <Select className="pagination-rows-select" value={rowsPerPage} onChange={(e) => onRows(Number(e.target.value))}>
      {rowOptions.map((v) => (
        <option key={v} value={v}>
          {v}
        </option>
      ))}
    </Select>
  );

  // Satu halaman saja: tombol halaman disembunyikan, tapi pilihan baris/halaman tetap ada
  // (supaya user bisa kembali dari 100 ke jumlah yang lebih kecil).
  if (totalPages <= 1) {
    return (
      <div className="pagination-container" ref={rootRef}>
        {info}
        {total > Math.min(...rowOptions) && <div className="pagination-controls">{rowsSelect}</div>}
      </div>
    );
  }

  const maxPages = 5;
  let startPage = Math.max(1, page - Math.floor(maxPages / 2));
  const endPage = Math.min(totalPages, startPage + maxPages - 1);
  if (endPage - startPage < maxPages - 1) startPage = Math.max(1, endPage - maxPages + 1);
  const numbers: number[] = [];
  for (let i = startPage; i <= endPage; i++) numbers.push(i);

  return (
    <div className="pagination-container" ref={rootRef}>
      {info}
      <div className="pagination-controls">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ‹
        </button>
        <div className="page-numbers">
          {startPage > 1 && (
            <>
              <button type="button" onClick={() => onPage(1)}>1</button>
              {startPage > 2 && <span style={{ padding: '0 4px', color: '#9ca3af' }}>…</span>}
            </>
          )}
          {numbers.map((n) => (
            <button key={n} type="button" className={n === page ? 'active' : ''} onClick={() => onPage(n)}>
              {n}
            </button>
          ))}
          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && <span style={{ padding: '0 4px', color: '#9ca3af' }}>…</span>}
              <button type="button" onClick={() => onPage(totalPages)}>{totalPages}</button>
            </>
          )}
        </div>
        <button type="button" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          ›
        </button>
        {rowsSelect}
      </div>
    </div>
  );
}

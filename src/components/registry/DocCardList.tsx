'use client';

// Daftar dokumen (Sales & Purchase) dengan model yang SAMA seperti Client Master:
// RegistryCard (judul + search + tombol) → header kolom bisa diurutkan → baris berupa kartu → pagination.
import { useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import RegistryCard from './RegistryCard';
import Pagination, { usePaged } from './Pagination';
import SortHeader, { useSorted, type SortCol } from './SortHeader';

export type DocCol<T> = SortCol<T> & { render?: (r: T) => ReactNode };

export default function DocCardList<T>({
  title, icon, rows, rowKey, searchText, searchPlaceholder, addLabel, addHref, addChoices, onAdd, extra, filters,
  idCol, mainCol, cols, href, onRowClick, actions, emptyText, beforeList, afterList,
}: {
  title: string;
  icon: string;
  rows: T[];
  rowKey: (r: T) => string;
  /** teks yang dicari oleh kolom pencarian */
  searchText: (r: T) => string;
  searchPlaceholder?: string;
  addLabel?: string;
  addHref?: string;
  addChoices?: { id: string; label: string; icon: string }[];
  onAdd?: () => void;
  extra?: ReactNode | ((filtered: T[]) => ReactNode);
  filters?: ReactNode;
  /** kolom kode dokumen (kiri) */
  idCol: DocCol<T>;
  /** kolom utama (nama client / vendor / project) */
  mainCol: DocCol<T>;
  /** kolom-kolom lain (termasuk status) */
  cols: DocCol<T>[];
  /** halaman tujuan saat baris diklik */
  href?: (r: T) => string | null;
  onRowClick?: (r: T) => void;
  actions?: (r: T) => ReactNode;
  emptyText: string;
  /** ditampilkan di atas daftar (mis. kartu ringkasan total); menerima baris hasil pencarian */
  beforeList?: ReactNode | ((filtered: T[]) => ReactNode);
  afterList?: ReactNode;
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => searchText(r).toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search]);

  const sortCols: SortCol<T>[] = [mainCol, idCol, ...cols];
  const { sorted, sort, toggle } = useSorted(filtered, sortCols);
  const paged = usePaged(sorted, search);
  const style = { ['--cols' as string]: cols.length } as React.CSSProperties;
  const show = (c: DocCol<T>, r: T): ReactNode => {
    if (c.render) return c.render(r);
    const v = c.get(r);
    return v == null || v === '' ? '-' : v;
  };

  return (
    <RegistryCard
      title={title}
      icon={icon}
      search={search}
      onSearch={setSearch}
      searchPlaceholder={searchPlaceholder}
      info={search.trim() ? `${filtered.length} hasil` : undefined}
      addLabel={addLabel}
      addIcon="fi fi-rr-plus"
      addHref={addHref}
      addChoices={addChoices}
      onAdd={onAdd}
      filters={filters}
      extra={typeof extra === 'function' ? extra(filtered) : extra}
      footer={
        <Pagination
          total={paged.total}
          page={paged.page}
          totalPages={paged.totalPages}
          rowsPerPage={paged.rowsPerPage}
          onPage={paged.setPage}
          onRows={paged.setRowsPerPage}
        />
      }
    >
      <div className="product-grid-wrap doc-list" style={style}>
        {typeof beforeList === 'function' ? beforeList(filtered) : beforeList}
        <SortHeader main={mainCol} idCol={idCol} cols={cols} sort={sort} onSort={toggle} />
        <div className="client-card-list">
          {paged.pageItems.length === 0 && <div className="no-data-grid">{emptyText}</div>}
          {paged.pageItems.map((r) => {
            const target = href?.(r) ?? null;
            const clickable = !!(target || onRowClick);
            return (
              <div
                key={rowKey(r)}
                className="client-card"
                style={clickable ? undefined : { cursor: 'default' }}
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('a,button,input,select,[role=menu]')) return;
                  if (onRowClick) onRowClick(r);
                  else if (target) router.push(target);
                }}
              >
                <div className="client-card-id"><span>{show(idCol, r)}</span></div>
                <div className="client-card-avatar">{String(mainCol.get(r) ?? '?').trim().charAt(0).toUpperCase() || '?'}</div>
                <div className="client-card-main has-id">
                  <div className="name"><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{show(mainCol, r)}</span></div>
                </div>
                <div className="client-card-meta">
                  {cols.map((c) => (
                    <div key={c.key} className="item"><div className="lbl">{c.label}</div><div className="val">{show(c, r)}</div></div>
                  ))}
                </div>
                <div className="client-card-actions" onClick={(e) => e.stopPropagation()}>{actions?.(r)}</div>
              </div>
            );
          })}
        </div>
        {afterList}
      </div>
    </RegistryCard>
  );
}

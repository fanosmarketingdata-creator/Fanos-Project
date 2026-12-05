'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

// Kerangka halaman registry seperti di index.html:
// card-header (judul + search + info + tombol New) lalu isi, lalu pagination.
export default function RegistryCard({
  title,
  icon,
  search,
  onSearch,
  info,
  addLabel,
  addIcon,
  onAdd,
  addHref,
  searchPlaceholder,
  filters,
  extra,
  children,
  footer,
}: {
  title: string;
  icon: string;
  search: string;
  onSearch: (v: string) => void;
  info?: string;
  addLabel?: string;
  addIcon?: string;
  onAdd?: () => void;
  addHref?: string;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  extra?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  // Penunjuk scroll: garis biru di bawah judul — memanjang saat isi di-scroll ke bawah, mengecil saat kembali ke atas.
  // (Menggantikan scrollbar di sisi kanan.) null = isi muat satu layar, garis disembunyikan.
  const bodyRef = useRef<HTMLDivElement>(null);
  const [prog, setProg] = useState<number | null>(null);
  const update = () => {
    const el = bodyRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    const next = max > 2 ? Math.min(1, Math.max(0, el.scrollTop / max)) : null;
    setProg((cur) => (cur === next || (cur !== null && next !== null && Math.abs(cur - next) < 0.002) ? cur : next));
  };
  useEffect(update); // setiap render (isi/filter berubah)
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    Array.from(el.children).forEach((c) => ro.observe(c));
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);
  return (
    <div className="card reg-card">
      <div className="card-header">
        <h3>
          <i className={icon} style={{ fontSize: 16, color: '#2563eb' }} /> {title}
        </h3>
        <div className="flex-wrap">
          {filters}
          <div className="search-box">
            <span className="search-icon">
              <i className="fa-solid fa-search" />
            </span>
            <input type="text" placeholder={searchPlaceholder || 'Cari...'} value={search} onChange={(e) => onSearch(e.target.value)} />
          </div>
          {info && <span className="search-info">{info}</span>}
          {extra}
          {addHref ? (
            <Link href={addHref} className="btn btn-primary">
              <i className={addIcon || 'fi fi-rr-plus'} /> {addLabel}
            </Link>
          ) : onAdd ? (
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <i className={addIcon} /> {addLabel}
            </button>
          ) : null}
        </div>
      </div>
      <div className="scroll-line" data-on={prog !== null ? '1' : undefined} aria-hidden="true">
        <i style={{ transform: `scaleX(${prog ?? 0})` }} />
      </div>
      <div className="reg-body" ref={bodyRef}>{children}</div>
      {footer}
    </div>
  );
}

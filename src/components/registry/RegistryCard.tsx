'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SourceChoice, { type SourceOption } from './SourceChoice';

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
  addChoices,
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
  addChoices?: SourceOption[];
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  extra?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  // Penunjuk scroll: garis biru di bawah judul — memanjang saat isi di-scroll ke bawah, mengecil saat kembali ke atas.
  // (Menggantikan scrollbar di sisi kanan.) null = isi muat satu layar, garis disembunyikan.
  const router = useRouter();
  const [pick, setPick] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLElement>(null);
  // Langsung menulis ke DOM (tanpa state React) agar garis bergerak seketika saat scroll, tanpa jeda render.
  const update = () => {
    const el = bodyRef.current;
    const line = lineRef.current;
    const fill = fillRef.current;
    if (!el || !line || !fill) return;
    const max = el.scrollHeight - el.clientHeight;
    const on = max > 2 && el.scrollTop > 2;
    if (on) line.setAttribute('data-on', '1'); else line.removeAttribute('data-on');
    const p = max > 2 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0;
    fill.style.width = `${p * 100}%`;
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
          {addHref && addChoices?.length ? (
            <button type="button" className="btn btn-primary" onClick={() => setPick(true)}>
              <i className={addIcon || 'fi fi-rr-plus'} /> {addLabel}
            </button>
          ) : addHref ? (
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
      <div className="scroll-line" ref={lineRef} aria-hidden="true">
        <i ref={fillRef} />
      </div>
      <div className="reg-body" ref={bodyRef}>{children}</div>
      {footer}
      {pick && addHref && addChoices && (
        <SourceChoice options={addChoices} onClose={() => setPick(false)} onPick={(id) => { setPick(false); router.push(`${addHref}?src=${id}`); }} />
      )}
    </div>
  );
}

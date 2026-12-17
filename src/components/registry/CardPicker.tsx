'use client';

import { useMemo, useState } from 'react';
import { FormModal } from './RegistryModal';
import { dateLong } from '@/lib/format';

// Nilai tanggal ISO (2026-12-17) ditampilkan sebagai 17 Desember 2026.
const fmtMeta = (v: string) => (/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(v || '') ? dateLong(v) : v);

export type PickItem = {
  id: string;
  title: string;
  idText?: string;
  meta?: { label: string; value: string }[];
  disabled?: boolean;
  badge?: string;
};

// Pemilih berbentuk pop up kartu (tampilan kartu seperti tabel master), dipakai untuk Project & Client.
export function CardPickButton({
  items, value, displayText, placeholder, title, icon, searchPlaceholder, onSelect, onAdd, addLabel,
}: {
  items: PickItem[];
  value: string;
  displayText?: string; // teks tombol bila value tidak ada di items (mis. nama lama)
  placeholder: string;
  title: string;
  icon: string;
  searchPlaceholder?: string;
  onSelect: (id: string) => void;
  onAdd?: () => void;
  addLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const sel = items.find((i) => i.id === value);
  const text = sel?.title ?? displayText ?? '';
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`pp-trigger${text ? '' : ' is-empty'}`}>
        <i className="fi fi-rr-search" />
        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{text || placeholder}</span>
      </button>
      {open && (
        <CardPickModal
          items={items} selectedId={value} title={title} icon={icon} searchPlaceholder={searchPlaceholder}
          onClose={() => setOpen(false)}
          onAdd={onAdd ? () => { setOpen(false); onAdd(); } : undefined} addLabel={addLabel}
          onPick={(id) => { onSelect(id); setOpen(false); }}
        />
      )}
    </>
  );
}

export function CardPickModal({
  items, selectedId, title, icon, searchPlaceholder, onPick, onClose, onAdd, addLabel, onClear, wideId,
}: {
  items: PickItem[]; selectedId: string; title: string; icon: string; searchPlaceholder?: string;
  onPick: (id: string) => void; onClose: () => void; onAdd?: () => void; addLabel?: string;
  onClear?: () => void; wideId?: boolean;
}) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((i) => [i.title, i.idText, ...(i.meta ?? []).map((m) => m.value)].some((v) => (v || '').toLowerCase().includes(s)));
  }, [items, q]);
  return (
    <FormModal title={title} icon={icon} maxWidth={980} onClose={onClose}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <div className="fv2-field" style={{ flex: 1, minWidth: 200 }}>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder ?? 'Cari...'} />
        </div>
        {onClear && (
          <button type="button" className="btn btn-secondary" onClick={onClear} style={{ whiteSpace: 'nowrap' }}>
            <i className="fi fi-rr-cross-small" /> Kosongkan pilihan
          </button>
        )}
        {onAdd && (
          <button type="button" className="btn btn-primary" onClick={onAdd} style={{ whiteSpace: 'nowrap' }}>
            <i className="fi fi-rr-plus" /> {addLabel ?? 'Baru'}
          </button>
        )}
      </div>
      <div style={{ fontSize: 11.5, color: '#9ca3af', marginBottom: 8 }}>{`${list.length} data`}</div>
      <div className={`client-card-list cp-modal${wideId || items.some((i) => i.badge) ? " cl-wide-id" : ""}`} style={{ padding: 0 }}>
        {list.length === 0 && <div className="no-data-grid">Data tidak ditemukan</div>}
        {list.map((i) => (
          <div
            key={i.id}
            className="client-card"
            role="button"
            tabIndex={0}
            onClick={() => !i.disabled && onPick(i.id)}
            onKeyDown={(e) => e.key === 'Enter' && !i.disabled && onPick(i.id)}
            style={{ cursor: i.disabled ? 'not-allowed' : 'pointer', opacity: i.disabled ? 0.5 : 1, ...(i.id === selectedId ? { outline: '2px solid #2563eb' } : {}) }}
          >
            {i.idText !== undefined && <div className="client-card-id"><span style={{ flex: (i.idText || '').length > 8 ? '0 0 auto' : '0 0 62px', overflow: 'visible' }}>{i.idText || '-'}</span>{i.badge && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600" style={{ flex: 'none' }}>{i.badge}</span>}</div>}
            <div className="client-card-avatar">{i.title.trim().charAt(0).toUpperCase() || '?'}</div>
            <div className="client-card-main has-id">
              <div className="name" title={i.title}>{i.title}</div>
              <div className="sub">{i.idText || '-'}</div>
            </div>
            <div className={`client-card-meta cp-meta-${(i.meta ?? []).length}`}>
              {(i.meta ?? []).map((m) => (
                <div className="item" key={m.label}><div className="lbl">{m.label}</div><div className="val" title={fmtMeta(m.value)}>{fmtMeta(m.value) || '-'}</div></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </FormModal>
  );
}

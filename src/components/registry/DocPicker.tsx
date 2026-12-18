'use client';

import { useMemo, useState } from 'react';
import type { SearchOption } from './SearchSelect';
import { CardPickModal, type PickItem } from './CardPicker';

// Pemilih dokumen sumber (Quotation, Sales Order, Invoice, PO, dst.) dalam bentuk pop up.
// API sama dengan SearchSelect supaya mudah dipertukarkan.
export default function DocPicker({
  value,
  onChange,
  options,
  placeholder = 'Cari...',
  disabled,
  title,
  clearable,
}: {
  value: string;
  onChange: (value: string, option: SearchOption) => void;
  options: SearchOption[];
  placeholder?: string;
  disabled?: boolean;
  title?: string;
  clearable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const heading = title ?? (/^Cari /i.test(placeholder) ? 'Pilih ' + placeholder.replace(/^Cari\s+/i, '').replace(/\.{3}$/, '') : 'Pilih data');

  // Bentuk kartu: "NO-DOK — Nama" dipecah menjadi kode (kiri) dan nama; info tambahan menjadi kolom meta.
  const items = useMemo<PickItem[]>(() => options.map((o) => {
    // "NO-DOK — Nama" atau "NO-DOK · Nama · Status": bagian pertama = kode, kedua = nama, sisanya = info.
    const dot = o.label.includes(' · ');
    const parts = dot ? o.label.split(' · ') : (() => { const k = o.label.indexOf(' — '); return k > 0 ? [o.label.slice(0, k), o.label.slice(k + 3)] : [o.label]; })();
    const idText = parts[0];
    const title = parts.length > 1 ? parts[1] : parts[0];
    const meta = o.meta ?? (parts.length > 2 ? [{ label: 'Status', value: parts.slice(2).join(' · ') }] : o.sub ? [{ label: 'Info', value: o.sub }] : []);
    return { id: o.value, title, idText, meta, disabled: o.disabled, badge: o.badge };
  }), [options]);

  function pick(o: SearchOption) {
    if (o.disabled) return;
    onChange(o.value, o);
    setOpen(false);
  }

  return (
    <>
      <button type="button" className={`dp-trigger${selected ? ' has' : ''}`} disabled={disabled} onClick={() => setOpen(true)}>
        <span className="dp-trigger-text">
          {selected ? (
            <>
              <span className="dp-trigger-main">{selected.label}</span>
              {selected.sub && <span className="dp-trigger-sub">{selected.sub}</span>}
            </>
          ) : (
            <span className="dp-trigger-ph">{placeholder}</span>
          )}
        </span>
        <i className="fi fi-rr-search" />
      </button>
      {open && (
        <CardPickModal
          items={items}
          selectedId={value}
          title={heading}
          icon="fi fi-rr-document"
          searchPlaceholder={placeholder}
          wideId
          onClose={() => setOpen(false)}
          onClear={clearable && value ? () => { onChange('', { value: '', label: '' }); setOpen(false); } : undefined}
          onPick={(id) => { const o = options.find((x) => x.value === id); if (o) pick(o); }}
        />
      )}
    </>
  );
}

'use client';

import { useState } from 'react';
import Select from '@/components/ui/Select';
import DocCardList from '@/components/registry/DocCardList';
import { REF_LABEL } from '@/lib/stock';

type Row = { id: string; date: string; sku: string; name: string; qty: number; ref_type: string; ref_no: string; warehouse: string; reason: string; notes: string };
const fmt = (d: string) => new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

export default function StockMovementTable({ rows, warehouses }: { rows: Row[]; warehouses: { id: string; name: string }[] }) {
  const [wh, setWh] = useState('');
  const [type, setType] = useState('');
  const shown = rows.filter((r) => (!wh || r.warehouse === wh) && (!type || r.ref_type === type));

  return (
    <DocCardList<Row>
      title="Stock Movement"
      icon="fi fi-rr-arrows-repeat"
      rows={shown}
      rowKey={(r) => r.id}
      searchText={(r) => [r.sku, r.name, r.ref_no, r.reason, r.notes].map((v) => v || '').join(' ')}
      searchPlaceholder="Cari SKU, produk, no dokumen, alasan..."
      emptyText="Belum terdapat pergerakan stok"
      filters={
        <>
          <div style={{ minWidth: 170 }}>
            <Select value={wh} onChange={(e) => setWh(e.target.value)}>
              <option value="">Semua Gudang</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </div>
          <div style={{ minWidth: 170 }}>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Semua Tipe Dokumen</option>
              {Object.entries(REF_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
        </>
      }
      beforeList={(filtered) => (
        <div className="mb-3 flex flex-wrap gap-3" style={{ padding: '0 4px' }}>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs font-semibold text-slate-400">Total Masuk</div><div className="mt-1 text-lg font-bold text-emerald-600">{filtered.filter((r) => r.qty > 0).reduce((s, r) => s + r.qty, 0)}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs font-semibold text-slate-400">Total Keluar</div><div className="mt-1 text-lg font-bold text-red-600">{filtered.filter((r) => r.qty < 0).reduce((s, r) => s - r.qty, 0)}</div></div>
        </div>
      )}
      idCol={{ key: 'ref_no', label: 'No. Dokumen', get: (r) => r.ref_no }}
      mainCol={{ key: 'name', label: 'Nama Produk', get: (r) => r.name || r.sku }}
      cols={[
        { key: 'sku', label: 'SKU', get: (r) => r.sku },
        { key: 'date', label: 'Tanggal', get: (r) => r.date, render: (r) => fmt(r.date) },
        { key: 'ref_type', label: 'Tipe Dokumen', get: (r) => REF_LABEL[r.ref_type] ?? r.ref_type },
        { key: 'warehouse', label: 'Gudang', get: (r) => r.warehouse },
        { key: 'in', label: 'Masuk', get: (r) => (r.qty > 0 ? r.qty : null), render: (r) => (r.qty > 0 ? <span className="font-semibold text-emerald-600">+{r.qty}</span> : '-') },
        { key: 'out', label: 'Keluar', get: (r) => (r.qty < 0 ? -r.qty : null), render: (r) => (r.qty < 0 ? <span className="font-semibold text-red-600">{r.qty}</span> : '-') },
        { key: 'reason', label: 'Keterangan', get: (r) => [r.reason, r.notes].filter(Boolean).join(' — ') },
      ]}
    />
  );
}

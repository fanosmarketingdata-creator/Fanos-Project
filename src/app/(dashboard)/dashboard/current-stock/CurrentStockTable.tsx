'use client';

import { useMemo, useState } from 'react';
import Select from '@/components/ui/Select';
import DocCardList from '@/components/registry/DocCardList';

type P = { sku: string; name: string; brand: string | null; uom: string; category: string | null };
type R = P & { qty: number; transit: number };

export default function CurrentStockTable({ warehouses, products, onHand, inTransit }: {
  warehouses: { id: string; name: string }[]; products: P[]; onHand: Record<string, Record<string, number>>; inTransit: Record<string, number>;
}) {
  const [wh, setWh] = useState('');
  const [onlyStock, setOnlyStock] = useState(false);

  const rows = useMemo<R[]>(() => {
    return products
      .map((p) => {
        const per = onHand[p.sku] ?? {};
        const qty = wh ? per[wh] ?? 0 : Object.values(per).reduce((s, n) => s + n, 0);
        return { ...p, qty, transit: inTransit[p.sku] ?? 0 };
      })
      .filter((r) => !onlyStock || r.qty !== 0 || r.transit > 0);
  }, [products, onHand, inTransit, wh, onlyStock]);

  return (
    <DocCardList<R>
      title="Current Stock"
      icon="fa-solid fa-cubes"
      rows={rows}
      rowKey={(r) => r.sku}
      searchText={(r) => [r.sku, r.name, r.brand].map((v) => v || '').join(' ')}
      searchPlaceholder="Cari SKU, produk, brand..."
      emptyText="Belum terdapat data stok"
      filters={
        <>
          <div style={{ minWidth: 180 }}>
            <Select value={wh} onChange={(e) => setWh(e.target.value)}>
              <option value="">Semua Gudang</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </Select>
          </div>
          <label className="flex items-center gap-2 text-[12.5px] text-slate-600"><input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} /> Hanya yang ada stok</label>
        </>
      }
      beforeList={(filtered) => (
        <div className="mb-3 flex flex-wrap gap-3" style={{ padding: '0 4px' }}>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs font-semibold text-slate-400">Total Stok (On Hand)</div><div className="mt-1 text-lg font-bold text-slate-800">{filtered.reduce((s, r) => s + r.qty, 0)}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs font-semibold text-slate-400">Dalam Perjalanan (In Transit)</div><div className="mt-1 text-lg font-bold text-amber-600">{filtered.reduce((s, r) => s + r.transit, 0)}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="text-xs font-semibold text-slate-400">Jumlah SKU</div><div className="mt-1 text-lg font-bold text-slate-800">{filtered.length}</div></div>
        </div>
      )}
      idCol={{ key: 'sku', label: 'SKU', get: (r) => r.sku }}
      mainCol={{ key: 'name', label: 'Nama Produk', get: (r) => r.name || r.sku }}
      cols={[
        { key: 'brand', label: 'Brand', get: (r) => r.brand },
        { key: 'uom', label: 'Satuan', get: (r) => r.uom },
        { key: 'qty', label: 'Stok', get: (r) => r.qty, render: (r) => <span className={`font-semibold ${r.qty < 0 ? 'text-red-600' : r.qty === 0 ? 'text-slate-400' : 'text-emerald-700'}`}>{r.qty}</span> },
        { key: 'transit', label: 'In Transit', get: (r) => r.transit, render: (r) => <span className="text-amber-600">{r.transit || '-'}</span> },
      ]}
    />
  );
}

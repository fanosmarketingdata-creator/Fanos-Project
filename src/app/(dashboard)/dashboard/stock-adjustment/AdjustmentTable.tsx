'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import DocCardList from '@/components/registry/DocCardList';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deleteAdjustment } from './actions';

export type AdjRow = { id: string; doc_no: string | null; adj_date: string; adj_type: string; reason: string; warehouse: string; item_count: number; net: number };
export const TYPE_LABEL: Record<string, string> = { IN: 'Stock In', OUT: 'Stock Out', OPNAME: 'Koreksi Selisih' };
const TYPE_CLS: Record<string, string> = { IN: 'bg-emerald-100 text-emerald-700', OUT: 'bg-red-100 text-red-700', OPNAME: 'bg-amber-100 text-amber-700' };

export default function AdjustmentTable({ rows }: { rows: AdjRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<AdjRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!target) return;
    setDeleting(true);
    try {
      const r = await deleteAdjustment(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data Stock Adjustment berhasil dihapus', 'success');
      setTarget(null);
      router.refresh();
    } catch (e) {
      toast('Data gagal dihapus: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const fmt = (d: string) => new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  return (
    <>
      <DocCardList<AdjRow>
        title="Stock Adjustment"
        icon="fi fi-rr-edit"
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.reason, r.warehouse].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari dokumen, alasan, gudang..."
        addLabel="New Adjustment"
        addHref="/dashboard/stock-adjustment/new"
        emptyText="Belum terdapat data stock adjustment"
        href={(r) => `/dashboard/stock-adjustment/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'warehouse', label: 'Gudang', get: (r) => r.warehouse }}
        cols={[
          { key: 'adj_date', label: 'Tanggal', get: (r) => r.adj_date, render: (r) => fmt(r.adj_date) },
          { key: 'adj_type', label: 'Tipe', get: (r) => TYPE_LABEL[r.adj_type] ?? r.adj_type, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${TYPE_CLS[r.adj_type] || ''}`}>{TYPE_LABEL[r.adj_type] ?? r.adj_type}</span> },
          { key: 'reason', label: 'Alasan / Kategori', get: (r) => r.reason },
          { key: 'item_count', label: 'Item', get: (r) => r.item_count },
          { key: 'net', label: 'Efek Stok', get: (r) => r.net, render: (r) => <span className={`font-semibold ${r.net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>{r.net > 0 ? '+' : ''}{r.net}</span> },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/stock-adjustment/${r.id}/view` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || target.reason} busy={deleting} onConfirm={handleDelete} onClose={() => setTarget(null)} />}
    </>
  );
}

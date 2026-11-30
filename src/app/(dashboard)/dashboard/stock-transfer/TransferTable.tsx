'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import DocCardList from '@/components/registry/DocCardList';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deleteTransfer, receiveTransfer, shipTransfer } from './actions';

export type TrfRow = { id: string; doc_no: string | null; transfer_date: string; received_date: string | null; status: string; from: string; to: string; item_count: number; total_qty: number };
export const STATUS_LABEL: Record<string, string> = { DRAFT: 'Draft', SHIPPED: 'Shipped', COMPLETED: 'Completed' };
export const STATUS_CLS: Record<string, string> = { DRAFT: 'bg-slate-100 text-slate-600', SHIPPED: 'bg-amber-100 text-amber-700', COMPLETED: 'bg-emerald-100 text-emerald-700' };
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');

export default function TransferTable({ rows }: { rows: TrfRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState<TrfRow | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = status ? rows.filter((r) => r.status === status) : rows;

  async function run(fn: () => Promise<{ error?: string }>, ok: string) {
    setBusy(true);
    try {
      const r = await fn();
      if (r.error) return toast(r.error, 'error');
      toast(ok, 'success');
      setTarget(null);
      router.refresh();
    } catch (e) {
      toast('Proses gagal: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DocCardList<TrfRow>
        title="Stock Transfer"
        icon="fi fi-rr-exchange"
        rows={shown}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.from, r.to].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari dokumen, gudang..."
        addLabel="New Transfer"
        addHref="/dashboard/stock-transfer/new"
        emptyText="Belum terdapat data stock transfer"
        href={(r) => `/dashboard/stock-transfer/${r.id}/view`}
        filters={
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none">
            <option value="">Semua Status</option>
            <option value="DRAFT">Draft</option><option value="SHIPPED">Shipped</option><option value="COMPLETED">Completed</option>
          </select>
        }
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'from', label: 'Gudang Asal', get: (r) => r.from }}
        cols={[
          { key: 'to', label: 'Gudang Tujuan', get: (r) => r.to },
          { key: 'transfer_date', label: 'Tgl Kirim', get: (r) => r.transfer_date, render: (r) => fmt(r.transfer_date) },
          { key: 'received_date', label: 'Tgl Terima', get: (r) => r.received_date, render: (r) => fmt(r.received_date) },
          { key: 'item_count', label: 'Item', get: (r) => r.item_count, render: (r) => `${r.item_count} (${r.total_qty})` },
          { key: 'status', label: 'Status', get: (r) => STATUS_LABEL[r.status] ?? r.status, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${STATUS_CLS[r.status] || ''}`}>{STATUS_LABEL[r.status] ?? r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/stock-transfer/${r.id}/view` },
            ...(r.status === 'DRAFT' ? [{ label: 'Kirim (Transfer Out)', icon: 'fi fi-rr-paper-plane', onClick: () => run(() => shipTransfer(r.id), 'Transfer dikirim. Stok gudang asal berkurang (In-Transit)') }] : []),
            ...(r.status === 'SHIPPED' ? [{ label: 'Terima (Transfer In)', icon: 'fi fi-rr-check', onClick: () => run(() => receiveTransfer(r.id), 'Transfer diterima. Stok gudang tujuan bertambah') }] : []),
            ...(r.status === 'DRAFT' ? [{ label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) }] : []),
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || 'Transfer'} busy={busy} onConfirm={() => run(() => deleteTransfer(target.id), 'Data Stock Transfer berhasil dihapus')} onClose={() => setTarget(null)} />}
    </>
  );
}

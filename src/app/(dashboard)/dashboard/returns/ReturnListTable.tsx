'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deleteReturn } from './actions';

export type ReturnRow = {
  id: string; doc_no: string | null; return_date: string; reason: string | null; status: string;
  client_name: string; invoice_no: string; total: number; cn_no: string | null;
};

const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

export default function ReturnListTable({ kind, rows }: { kind: 'order' | 'invoice'; rows: ReturnRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const base = `/dashboard/returns/${kind}`;
  const [target, setTarget] = useState<ReturnRow | null>(null);
  const [deleting, setDeleting] = useState(false);


  async function handleDelete() {
    if (!target) return;
    setDeleting(true);
    try {
      const r = await deleteReturn(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data retur berhasil dihapus', 'success');
      setTarget(null);
      router.refresh();
    } catch (e) {
      toast('Data gagal dihapus: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <DocCardList<ReturnRow>
        title={kind === 'order' ? 'Return Order' : 'Return Invoice'}
        icon={kind === 'order' ? 'fi fi-rr-undo' : 'fi fi-rr-receipt'}
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.client_name, r.invoice_no, r.cn_no, r.reason].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari retur, client, invoice..."
        addLabel={kind === 'order' ? 'New Return Order' : 'New Return Invoice'}
        addHref={`${base}/new`}
        emptyText="Belum terdapat data retur"
        href={(r) => `${base}/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'client_name', label: 'Client', get: (r) => r.client_name }}
        cols={[
          { key: 'invoice_no', label: 'Invoice', get: (r) => r.invoice_no },
          { key: 'return_date', label: 'Tanggal', get: (r) => r.return_date, render: (r) => dateShort(r.return_date) },
          { key: 'total', label: 'Nilai Retur', get: (r) => r.total, render: (r) => rp(r.total) },
          ...(kind === 'invoice' ? [{ key: 'cn_no', label: 'Credit Note', get: (r: ReturnRow) => r.cn_no }] : []),
          { key: 'reason', label: 'Alasan', get: (r) => r.reason },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">{r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `${base}/${r.id}/view` },
            { label: 'Cetak', icon: 'fi fi-rr-print', href: `${base}/${r.id}/print` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || target.client_name} busy={deleting} onConfirm={handleDelete} onClose={() => setTarget(null)} />}
    </>
  );
}

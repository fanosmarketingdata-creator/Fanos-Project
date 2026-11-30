'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deletePackingList } from './actions';

export type PLRow = { id: string; doc_no: string | null; pl_date: string; status: string; client_name: string; so_no: string; qty: number; colli: number; weight: number };

export default function PackingListTable({ rows }: { rows: PLRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<PLRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!target) return;
    setDeleting(true);
    try {
      const r = await deletePackingList(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data Packing List berhasil dihapus', 'success');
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
      <DocCardList<PLRow>
        title="Packing List"
        icon="fi fi-rr-box-open"
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.client_name, r.so_no].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari packing list, client, SO..."
        addLabel="New Packing List"
        addHref="/dashboard/packing-list/new"
        emptyText="Belum terdapat data packing list"
        href={(r) => `/dashboard/packing-list/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'client_name', label: 'Client', get: (r) => r.client_name }}
        cols={[
          { key: 'so_no', label: 'Sales Order', get: (r) => r.so_no },
          { key: 'pl_date', label: 'Tanggal', get: (r) => r.pl_date, render: (r) => dateShort(r.pl_date) },
          { key: 'qty', label: 'Total Qty', get: (r) => r.qty },
          { key: 'colli', label: 'Jumlah Kemasan', get: (r) => r.colli },
          { key: 'weight', label: 'Berat Kotor (Kg)', get: (r) => r.weight },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/packing-list/${r.id}/view` },
            { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/packing-list/${r.id}/print` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || target.client_name} busy={deleting} onConfirm={handleDelete} onClose={() => setTarget(null)} />}
    </>
  );
}

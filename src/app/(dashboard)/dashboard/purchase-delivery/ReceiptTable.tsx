'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deletePurchaseDelivery } from './actions';

export type GRRow = { id: string; doc_no: string | null; gr_date: string; vendor_do_no: string | null; po_no: string; vendor: string; warehouse: string; item_count: number; total_qty: number };

export default function ReceiptTable({ rows }: { rows: GRRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<GRRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!target) return;
    setBusy(true);
    try {
      const r = await deletePurchaseDelivery(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data Purchase Delivery berhasil dihapus. Stok dikembalikan', 'success');
      setTarget(null);
      router.refresh();
    } catch (e) {
      toast('Data gagal dihapus: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DocCardList<GRRow>
        title="Purchase Delivery"
        icon="fa-solid fa-dolly"
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.po_no, r.vendor, r.vendor_do_no, r.warehouse].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari dokumen, PO, vendor..."
        addLabel="New Purchase Delivery"
        addHref="/dashboard/purchase-delivery/new"
        emptyText="Belum terdapat data purchase delivery"
        href={(r) => `/dashboard/purchase-delivery/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'vendor', label: 'Vendor', get: (r) => r.vendor }}
        cols={[
          { key: 'po_no', label: 'PO', get: (r) => r.po_no },
          { key: 'gr_date', label: 'Tanggal Terima', get: (r) => r.gr_date, render: (r) => dateShort(r.gr_date) },
          { key: 'vendor_do_no', label: 'SJ Vendor', get: (r) => r.vendor_do_no },
          { key: 'warehouse', label: 'Gudang', get: (r) => r.warehouse },
          { key: 'item_count', label: 'Item', get: (r) => r.item_count, render: (r) => `${r.item_count} (${r.total_qty})` },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/purchase-delivery/${r.id}/view` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || 'Purchase Delivery'} busy={busy} onConfirm={handleDelete} onClose={() => setTarget(null)} />}
    </>
  );
}

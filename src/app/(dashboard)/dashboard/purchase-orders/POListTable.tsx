'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import RowActions from '@/components/ui/RowActions';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { deletePurchaseOrder, advancePOStatus } from './actions';

export type PORow = {
  id: string;
  doc_no: string | null;
  po_date: string;
  status: string;
  vendor_name: string;
  total: number;
};

const statusBadge: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600',
  ORDERED: 'bg-blue-100 text-blue-700',
  RECEIVED: 'bg-emerald-100 text-emerald-700',
};

export default function POListTable({ initialRows }: { initialRows: PORow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<PORow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [advancingId, setAdvancingId] = useState<string | null>(null);

  async function handleAdvance(row: PORow) {
    setAdvancingId(row.id);
    const result = await advancePOStatus(row.id);
    setAdvancingId(null);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast(result.status === 'ORDERED' ? 'PO ditandai telah di-order' : 'PO ditandai telah diterima', 'success');
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deletePurchaseOrder(deleteTarget.id);
    setDeleting(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data PO berhasil dihapus', 'success');
    setDeleteTarget(null);
  }

  return (
    <>
      <DocCardList<PORow>
        title="Purchase Orders"
        icon="fa-solid fa-truck-loading"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.vendor_name} ${r.doc_no ?? ''}`}
        searchPlaceholder="Cari vendor..."
        addLabel="Buat PO"
        addHref="/dashboard/purchase-orders/new"
        emptyText="Belum terdapat data Purchase Order"
        href={(r) => `/dashboard/purchase-orders/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'vendor_name', label: 'Vendor', get: (r) => r.vendor_name }}
        cols={[
          { key: 'po_date', label: 'Tanggal', get: (r) => r.po_date, render: (r) => dateShort(r.po_date) },
          { key: 'total', label: 'Total', get: (r) => r.total, render: (r) => `Rp ${r.total.toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusBadge[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions
            actions={[
              { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/purchase-orders/${r.id}/print` },
              { label: 'Edit', icon: 'fi fi-rr-pencil', href: `/dashboard/purchase-orders/${r.id}`, hidden: r.status !== 'DRAFT' },
              { label: 'Order ke Vendor', icon: 'fi fi-rr-paper-plane', onClick: () => handleAdvance(r), disabled: advancingId === r.id, hidden: r.status !== 'DRAFT' },
              { label: 'Buat Invoice', icon: 'fi fi-rr-file-invoice-dollar', href: `/dashboard/purchase-invoice/new?po=${r.id}`, hidden: r.status === 'DRAFT' },
              { label: 'Terima Barang', icon: 'fi fi-rr-check', href: `/dashboard/purchase-delivery/new?po=${r.id}`, hidden: r.status !== 'ORDERED' },
              { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setDeleteTarget(r), hidden: r.status === 'RECEIVED' },
            ]}
          />
        )}
      />

      {deleteTarget && (
        <Modal
          title="Hapus Purchase Order"
          onClose={() => setDeleteTarget(null)}
          footer={
            <>
              <button
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </>
          }
        >
          <p className="text-sm text-slate-600">
            Apakah Anda yakin ingin menghapus PO ke <strong>{deleteTarget.vendor_name}</strong>?
          </p>
        </Modal>
      )}
    </>
  );
}

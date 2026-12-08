'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort, rupiah } from '@/lib/format';
import RowActions from '@/components/ui/RowActions';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { deleteInvoice } from './actions';

export type InvoiceRow = {
  id: string;
  doc_no: string | null;
  inv_date: string;
  status: string;
  grand_total: number;
  total_paid: number;
  remaining: number;
  so_no: string;
  client_name: string;
};

const statusBadge: Record<string, string> = {
  UNPAID: 'bg-red-100 text-red-700',
  PARTIAL: 'bg-amber-100 text-amber-700',
  PAID: 'bg-emerald-100 text-emerald-700',
};

export default function InvoiceListTable({ initialRows }: { initialRows: InvoiceRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<InvoiceRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteInvoice(deleteTarget.id);
    setDeleting(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data Invoice berhasil dihapus', 'success');
    setDeleteTarget(null);
  }

  return (
    <>
      <DocCardList<InvoiceRow>
        title="Invoices"
        icon="fi fi-rr-receipt"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.client_name} ${r.doc_no ?? ''} ${r.so_no}`}
        searchPlaceholder="Cari client..."
        addLabel="Buat Invoice"
        addHref="/dashboard/invoices/new"
        emptyText="Belum terdapat data invoice"
        href={(r) => `/dashboard/invoices/${r.id}`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'client_name', label: 'Client', get: (r) => r.client_name }}
        cols={[
          { key: 'so_no', label: 'ID SO', get: (r) => r.so_no, render: (r) => r.so_no || '-' },
          { key: 'inv_date', label: 'Tanggal', get: (r) => r.inv_date, render: (r) => dateShort(r.inv_date) },
          { key: 'grand_total', label: 'Grand Total', get: (r) => r.grand_total, render: (r) => rupiah(r.grand_total) },
          { key: 'total_paid', label: 'Terbayar', get: (r) => r.total_paid, render: (r) => rupiah(r.total_paid) },
          { key: 'remaining', label: 'Sisa', get: (r) => r.remaining, render: (r) => rupiah(r.remaining) },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusBadge[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions
            actions={[
              { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/invoices/${r.id}/print` },
              { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/invoices/${r.id}` },
              { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setDeleteTarget(r), hidden: r.status !== 'UNPAID' },
            ]}
          />
        )}
      />

      {deleteTarget && (
        <Modal
          title="Hapus Invoice"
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
            Apakah Anda yakin ingin menghapus invoice untuk <strong>{deleteTarget.client_name}</strong>?
          </p>
        </Modal>
      )}
    </>
  );
}

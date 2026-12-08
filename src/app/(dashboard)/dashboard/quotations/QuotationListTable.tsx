'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import RowActions from '@/components/ui/RowActions';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { deleteQuotation, acceptQuotationAndCreateSO } from './actions';

export type QuotationRow = {
  id: string;
  doc_no: string | null;
  quote_date: string;
  status: string;
  total_amount: number;
  client_name: string;
};

const statusBadge: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600',
  ACCEPTED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function QuotationListTable({ initialRows }: { initialRows: QuotationRow[] }) {
  const toast = useToast();
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<QuotationRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteQuotation(deleteTarget.id);
    setDeleting(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data Quotation berhasil dihapus', 'success');
    setDeleteTarget(null);
  }

  async function handleAccept(id: string) {
    setAcceptingId(id);
    const result = await acceptQuotationAndCreateSO(id);
    setAcceptingId(null);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data Quotation diterima dan Sales Order berhasil dibuat', 'success');
    router.push(`/dashboard/sales-orders/${result.soId}`);
  }

  return (
    <>
      <DocCardList<QuotationRow>
        title="Quotations"
        icon="fi fi-rr-file-invoice"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.client_name} ${r.doc_no ?? ''}`}
        searchPlaceholder="Cari project..."
        addLabel="Tambah Quotation"
        addHref="/dashboard/quotations/new"
        addChoices={[{ id: 'boq', label: 'Dari BOQ Project', icon: 'fi fi-rr-document' }, { id: 'manual', label: 'Input Manual', icon: 'fi fi-rr-edit' }]}
        emptyText="Belum terdapat data quotation"
        href={(r) => `/dashboard/quotations/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'client_name', label: 'Project Name', get: (r) => r.client_name }}
        cols={[
          { key: 'quote_date', label: 'Tanggal', get: (r) => r.quote_date, render: (r) => dateShort(r.quote_date) },
          { key: 'total_amount', label: 'Total', get: (r) => r.total_amount, render: (r) => `Rp ${r.total_amount.toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusBadge[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions
            actions={[
              { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/quotations/${r.id}/print` },
              { label: 'Edit', icon: 'fi fi-rr-pencil', href: `/dashboard/quotations/${r.id}`, hidden: r.status !== 'DRAFT' },
              { label: acceptingId === r.id ? 'Memproses...' : 'Accept → SO', icon: 'fi fi-rr-check', onClick: () => handleAccept(r.id), disabled: acceptingId === r.id, hidden: r.status !== 'DRAFT' },
              { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setDeleteTarget(r), hidden: r.status !== 'DRAFT' },
            ]}
          />
        )}
      />

      {deleteTarget && (
        <Modal
          title="Hapus Quotation"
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
            Apakah Anda yakin ingin menghapus quotation untuk <strong>{deleteTarget.client_name}</strong>?
          </p>
        </Modal>
      )}
    </>
  );
}

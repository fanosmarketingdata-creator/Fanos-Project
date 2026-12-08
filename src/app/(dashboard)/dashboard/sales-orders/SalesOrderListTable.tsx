'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import RowActions from '@/components/ui/RowActions';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { ConfirmModal } from '@/components/registry/RegistryModal';
import { deleteSalesOrder, changeSalesOrderStatus } from './actions';
import BulkImportButton from '@/components/registry/BulkImportButton';
import SalesOrderExportButton from '@/components/registry/SalesOrderExportButton';
import { SO_COLUMNS } from '@/lib/import-columns';
import { importSalesOrders } from './import-actions';

export type SalesOrderRow = {
  id: string;
  doc_no: string | null;
  so_date: string;
  status: string;
  total_amount: number;
  client_name: string;
  project_name: string;
};

const statusBadge: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600',
  VERIFIED: 'bg-blue-100 text-blue-700',
  ONGOING: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function SalesOrderListTable({ initialRows }: { initialRows: SalesOrderRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<SalesOrderRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteSalesOrder(deleteTarget.id);
    setDeleting(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data Sales Order berhasil dihapus', 'success');
    setDeleteTarget(null);
  }

  const [statusTarget, setStatusTarget] = useState<{ row: SalesOrderRow; to: 'VERIFIED' | 'COMPLETED' } | null>(null);

  async function handleStatus(r: SalesOrderRow, to: 'VERIFIED' | 'COMPLETED') {
    const label = to === 'VERIFIED' ? 'Verified' : 'Completed';
    setBusyId(r.id);
    try {
      const res = await changeSalesOrderStatus(r.id, to);
      if (res.error) return toast(res.error, 'error');
      toast(`Sales Order ditandai ${label}`, 'success');
      setStatusTarget(null);
      router.refresh();
    } catch (e) {
      toast('Status gagal diubah: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <DocCardList<SalesOrderRow>
        title="Sales Orders"
        icon="fi fi-rr-shopping-cart"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.client_name} ${r.project_name} ${r.doc_no ?? ''}`}
        searchPlaceholder="Cari client atau project..."
        addLabel="Tambah Sales Order"
        addHref="/dashboard/sales-orders/new"
        addChoices={[{ id: 'quotation', label: 'Dari Quotation', icon: 'fi fi-rr-document' }, { id: 'manual', label: 'Input Manual', icon: 'fi fi-rr-edit' }]}
        emptyText="Belum terdapat data Sales Order"
        href={(r) => `/dashboard/sales-orders/${r.id}/view`}
        extra={(filtered) => (
          <>
            <SalesOrderExportButton ids={filtered.map((r) => r.id)} />
        <BulkImportButton title="Import Sales Order" fileName="template-import-sales-order" columns={SO_COLUMNS} run={importSalesOrders}
          notes={['Satu baris = satu item. Baris dengan SO No sama digabung menjadi satu Sales Order.', 'Sales Order lama hanya dapat ditimpa bila berstatus DRAFT; Sales Order baru selalu berstatus DRAFT.', 'Diskon, pajak, dan biaya tambahan tidak diimpor (SO lama tetap memakai yang sudah ada).']}
          templateRows={[{ so_no: '', so_date: '2026-11-13', client_no: 'CL-0001', client_name: '', global_notes: 'Contoh catatan', sku: 'FAN-00001', qty: '10', unit_price: '150000', item_notes: '' }, { so_no: '', so_date: '2026-11-13', client_no: 'CL-0001', client_name: '', global_notes: '', sku: 'FAN-00002', qty: '5', unit_price: '', item_notes: 'Harga ikut Price List' }]} />
          </>
        )}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'client_name', label: 'Client', get: (r) => r.client_name }}
        cols={[
          { key: 'project_name', label: 'Nama Project', get: (r) => r.project_name },
          { key: 'so_date', label: 'Tanggal', get: (r) => r.so_date, render: (r) => dateShort(r.so_date) },
          { key: 'total_amount', label: 'Total', get: (r) => r.total_amount, render: (r) => `Rp ${r.total_amount.toLocaleString('id-ID')}` },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusBadge[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions
            actions={[
              { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/sales-orders/${r.id}/print` },
              { label: 'Mark as Verified', icon: 'fi fi-rr-badge-check', onClick: () => setStatusTarget({ row: r, to: 'VERIFIED' }), disabled: busyId === r.id, hidden: r.status !== 'DRAFT' },
              { label: 'Mark as Completed', icon: 'fi fi-rr-check', onClick: () => setStatusTarget({ row: r, to: 'COMPLETED' }), disabled: busyId === r.id, hidden: r.status !== 'VERIFIED' },
              { label: 'Edit', icon: 'fi fi-rr-pencil', href: `/dashboard/sales-orders/${r.id}`, hidden: r.status !== 'DRAFT' },
              { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setDeleteTarget(r), hidden: r.status === 'COMPLETED' },
            ]}
          />
        )}
      />

      {deleteTarget && (
        <Modal
          title="Hapus Sales Order"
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
            Apakah Anda yakin ingin menghapus Sales Order untuk <strong>{deleteTarget.client_name}</strong>? Delivery Order
            terkait akan turut terhapus.
          </p>
        </Modal>
      )}
      {statusTarget && (
        <ConfirmModal
          title={statusTarget.to === 'VERIFIED' ? 'Mark as Verified' : 'Mark as Completed'}
          icon={statusTarget.to === 'VERIFIED' ? 'fi fi-rr-badge-check' : 'fi fi-rr-check'}
          tone={statusTarget.to === 'VERIFIED' ? 'blue' : 'green'}
          question={statusTarget.to === 'VERIFIED' ? 'Tandai Sales Order ini sebagai Verified?' : 'Tandai Sales Order ini sebagai Completed?'}
          itemName={statusTarget.row.doc_no ?? statusTarget.row.client_name}
          note={statusTarget.to === 'VERIFIED' ? 'Sales Order yang sudah Verified dapat diproses ke Delivery Order dan Packing List.' : 'Sales Order yang sudah Completed dianggap selesai.'}
          confirmLabel={statusTarget.to === 'VERIFIED' ? 'Ya, Verified' : 'Ya, Completed'}
          busy={busyId === statusTarget.row.id}
          onConfirm={() => handleStatus(statusTarget.row, statusTarget.to)}
          onClose={() => setStatusTarget(null)}
        />
      )}
    </>
  );
}

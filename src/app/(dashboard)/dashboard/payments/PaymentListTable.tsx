'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deletePayment } from './actions';

export type PaymentRow = {
  id: string; doc_no: string | null; pay_date: string; amount: number; discount: number;
  method: string | null; reference_no: string | null; invoice_no: string; client_name: string;
};

const rp = (n: number) => 'Rp ' + n.toLocaleString('id-ID');

export default function PaymentListTable({ initialRows }: { initialRows: PaymentRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<PaymentRow | null>(null);
  const [deleting, setDeleting] = useState(false);


  async function handleDelete() {
    if (!target) return;
    setDeleting(true);
    try {
      const r = await deletePayment(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data Payment berhasil dihapus', 'success');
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
      <DocCardList<PaymentRow>
        title="Payment"
        icon="fi fi-rr-money-bill-wave"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.client_name, r.invoice_no, r.reference_no, r.method].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari payment, client, invoice..."
        addLabel="New Payment"
        addHref="/dashboard/payments/new"
        emptyText="Belum terdapat data pembayaran"
        href={(r) => `/dashboard/payments/${r.id}/view`}
        beforeList={(filtered) => (
          <div className="mb-3 flex flex-wrap gap-3" style={{ padding: '0 4px' }}>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-400">Total Diterima</div>
              <div className="mt-1 text-lg font-bold text-emerald-600">{rp(filtered.reduce((s, r) => s + r.amount, 0))}</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-slate-400">Total Discount</div>
              <div className="mt-1 text-lg font-bold text-amber-600">{rp(filtered.reduce((s, r) => s + r.discount, 0))}</div>
            </div>
          </div>
        )}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'client_name', label: 'Client', get: (r) => r.client_name }}
        cols={[
          { key: 'invoice_no', label: 'Invoice', get: (r) => r.invoice_no },
          { key: 'pay_date', label: 'Tanggal', get: (r) => r.pay_date, render: (r) => dateShort(r.pay_date) },
          { key: 'amount', label: 'Jumlah', get: (r) => r.amount, render: (r) => rp(r.amount) },
          { key: 'discount', label: 'Discount', get: (r) => r.discount, render: (r) => rp(r.discount) },
          { key: 'method', label: 'Metode', get: (r) => r.method },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/payments/${r.id}/view` },
            { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/payments/${r.id}/print` },
            { label: 'Edit', icon: 'fi fi-rr-pencil', href: `/dashboard/payments/${r.id}` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />

      {target && (
        <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || target.client_name} busy={deleting} onConfirm={handleDelete} onClose={() => setTarget(null)} />
      )}
    </>
  );
}

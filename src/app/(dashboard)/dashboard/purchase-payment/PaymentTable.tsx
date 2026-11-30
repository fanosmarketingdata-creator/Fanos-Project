'use client';

import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import { DeleteModal } from '@/components/registry/RegistryModal';
import { useToast } from '@/components/Toast';
import { deletePurchasePayment } from './actions';

export type PPRow = { id: string; doc_no: string | null; pay_date: string; amount: number; discount: number; method: string | null; reference_no: string | null; invoice_no: string; vendor: string };
const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

export default function PaymentTable({ rows }: { rows: PPRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [target, setTarget] = useState<PPRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!target) return;
    setBusy(true);
    try {
      const r = await deletePurchasePayment(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data Purchase Payment berhasil dihapus', 'success');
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
      <DocCardList<PPRow>
        title="Purchase Payment"
        icon="fi fi-rr-wallet"
        rows={rows}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.invoice_no, r.vendor, r.method, r.reference_no].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari payment, invoice, vendor..."
        addLabel="New Purchase Payment"
        addHref="/dashboard/purchase-payment/new"
        emptyText="Belum terdapat data purchase payment"
        href={(r) => `/dashboard/purchase-payment/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'vendor', label: 'Vendor', get: (r) => r.vendor }}
        cols={[
          { key: 'invoice_no', label: 'Invoice', get: (r) => r.invoice_no },
          { key: 'pay_date', label: 'Tanggal', get: (r) => r.pay_date, render: (r) => dateShort(r.pay_date) },
          { key: 'method', label: 'Metode', get: (r) => r.method },
          { key: 'amount', label: 'Jumlah', get: (r) => r.amount, render: (r) => rp(r.amount) },
          { key: 'discount', label: 'Diskon', get: (r) => r.discount, render: (r) => rp(r.discount) },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/purchase-payment/${r.id}/view` },
            { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/purchase-payment/${r.id}/print` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || 'Purchase Payment'} busy={busy} onConfirm={handleDelete} onClose={() => setTarget(null)} />}
    </>
  );
}

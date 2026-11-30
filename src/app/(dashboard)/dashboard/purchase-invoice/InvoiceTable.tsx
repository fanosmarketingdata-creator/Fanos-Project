'use client';
import DocCardList from '@/components/registry/DocCardList';
import { todayLocal } from '@/lib/dates';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RowActions from '@/components/ui/RowActions';
import { DeleteModal } from '@/components/registry/RegistryModal';
import StatusBadge from '@/components/registry/StatusBadge';
import { useToast } from '@/components/Toast';
import { deletePurchaseInvoice } from './actions';

export type PIRow = { id: string; doc_no: string | null; inv_date: string; due_date: string | null; vendor_invoice_no: string | null; status: string; grand_total: number; total_paid: number; remaining: number; vendor: string; po_no: string };
const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-');

export default function InvoiceTable({ rows }: { rows: PIRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState<PIRow | null>(null);
  const [busy, setBusy] = useState(false);
  const totalDebt = rows.reduce((s, r) => s + r.remaining, 0);
  const today = todayLocal();

  async function handleDelete() {
    if (!target) return;
    setBusy(true);
    try {
      const r = await deletePurchaseInvoice(target.id);
      if (r.error) return toast(r.error, 'error');
      toast('Data Purchase Invoice berhasil dihapus', 'success');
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
      <DocCardList<PIRow>
        title="Purchase Invoice"
        icon="fi fi-rr-file-invoice-dollar"
        rows={rows.filter((r) => !status || r.status === status)}
        rowKey={(r) => r.id}
        searchText={(r) => [r.doc_no, r.vendor, r.po_no, r.vendor_invoice_no].map((v) => v || '').join(' ')}
        searchPlaceholder="Cari invoice, vendor, PO..."
        addLabel="New Purchase Invoice"
        addHref="/dashboard/purchase-invoice/new"
        emptyText="Belum terdapat data purchase invoice"
        href={(r) => `/dashboard/purchase-invoice/${r.id}/view`}
        filters={
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none">
            <option value="">Semua Status</option><option value="UNPAID">UNPAID</option><option value="PARTIAL">PARTIAL</option><option value="PAID">PAID</option>
          </select>
        }
        beforeList={
          <div className="mb-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm" style={{ margin: '0 4px 12px' }}><span className="text-slate-500">Total Utang ke Vendor (Outstanding): </span><b className="text-red-600">{rp(totalDebt)}</b></div>
        }
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'vendor', label: 'Vendor', get: (r) => r.vendor }}
        cols={[
          { key: 'po_no', label: 'PO', get: (r) => r.po_no },
          { key: 'inv_date', label: 'Tanggal', get: (r) => r.inv_date, render: (r) => fmt(r.inv_date) },
          {
            key: 'due_date', label: 'Jatuh Tempo', get: (r) => r.due_date,
            render: (r) => {
              const overdue = r.status !== 'PAID' && r.due_date && r.due_date < today;
              return <span className={overdue ? 'font-semibold text-red-600' : ''}>{fmt(r.due_date)}</span>;
            },
          },
          { key: 'grand_total', label: 'Total', get: (r) => r.grand_total, render: (r) => rp(r.grand_total) },
          { key: 'total_paid', label: 'Sudah Dibayar', get: (r) => r.total_paid, render: (r) => rp(r.total_paid) },
          { key: 'remaining', label: 'Sisa', get: (r) => r.remaining, render: (r) => <b>{rp(r.remaining)}</b> },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Detail', icon: 'fi fi-rr-eye', href: `/dashboard/purchase-invoice/${r.id}/view` },
            { label: 'Bayar', icon: 'fi fi-rr-wallet', href: `/dashboard/purchase-payment/new?invoice=${r.id}`, hidden: r.status === 'PAID' },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setTarget(r) },
          ]} />
        )}
      />
      {target && <DeleteModal title="Konfirmasi Hapus" itemName={target.doc_no || 'Purchase Invoice'} busy={busy} onConfirm={handleDelete} onClose={() => setTarget(null)} />}
    </>
  );
}

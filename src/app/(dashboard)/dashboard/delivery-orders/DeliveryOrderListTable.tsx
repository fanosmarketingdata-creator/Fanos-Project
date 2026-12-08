'use client';

import RowActions from '@/components/ui/RowActions';
import DocCardList from '@/components/registry/DocCardList';
import { dateShort } from '@/lib/format';

export type DeliveryOrderRow = {
  id: string;
  doc_no: string | null;
  do_date: string;
  status: string;
  so_id: string;
  so_no: string;
  client_name: string;
  item_count: number;
};

export default function DeliveryOrderListTable({ rows }: { rows: DeliveryOrderRow[] }) {
  return (
    <DocCardList<DeliveryOrderRow>
      title="Delivery Orders"
      icon="fi fi-rr-shipping-fast"
      rows={rows}
      rowKey={(r) => r.id}
      searchText={(r) => `${r.client_name} ${r.doc_no ?? ''} ${r.so_no}`}
      searchPlaceholder="Cari client..."
      addLabel="New Delivery Order"
      addHref="/dashboard/delivery-orders/new"
      addChoices={[{ id: 'so', label: 'Dari Sales Order', icon: 'fi fi-rr-document' }, { id: 'manual', label: 'Input Manual', icon: 'fi fi-rr-edit' }]}
      emptyText="Belum terdapat data pengiriman"
      href={(r) => `/dashboard/delivery-orders/${r.id}`}
      idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
      mainCol={{ key: 'client_name', label: 'Client', get: (r) => r.client_name }}
      cols={[
        { key: 'so_no', label: 'ID SO', get: (r) => r.so_no, render: (r) => r.so_no || '-' },
        { key: 'do_date', label: 'Tanggal Kirim', get: (r) => r.do_date, render: (r) => dateShort(r.do_date) },
        { key: 'item_count', label: 'Jumlah Item', get: (r) => r.item_count },
        { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">{r.status}</span> },
      ]}
      actions={(r) => (
        <RowActions
          actions={[
            { label: 'Lihat Detail', icon: 'fi fi-rr-eye', href: `/dashboard/delivery-orders/${r.id}` },
            { label: 'Cetak', icon: 'fi fi-rr-print', href: `/dashboard/delivery-orders/${r.id}/print` },
          ]}
        />
      )}
    />
  );
}

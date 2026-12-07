import DeliveryOrderListTable from './DeliveryOrderListTable';
import { createClient } from '@/lib/supabase/server';
import { orThrow } from '@/lib/query';

export default async function DeliveryOrdersPage() {
  const supabase = createClient();
  const { data: dos } = orThrow(await supabase
    .from('delivery_orders')
    .select('id, doc_no, do_date, status, client_id, clients(project_name), sales_orders(id, doc_no, clients(project_name)), delivery_order_items(count)')
    .order('do_date', { ascending: false }));

  const rows = (dos ?? []).map((d) => {
    const so = d.sales_orders as unknown as { id: string; doc_no: string | null; clients: { project_name: string } | null } | null;
    return {
      id: d.id,
      doc_no: d.doc_no,
      do_date: d.do_date,
      status: d.status,
      so_id: so?.id ?? '',
      so_no: so?.doc_no ?? '',
      client_name: so?.clients?.project_name ?? (d.clients as unknown as { project_name: string } | null)?.project_name ?? '-',
      item_count: (d.delivery_order_items as unknown as { count: number }[])?.[0]?.count ?? 0,
    };
  });

  return <DeliveryOrderListTable rows={rows} />;
}

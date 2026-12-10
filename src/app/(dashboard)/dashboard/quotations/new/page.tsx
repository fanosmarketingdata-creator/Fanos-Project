import { createClient } from '@/lib/supabase/server';
import { fetchAll } from '@/lib/fetch-all';
import QuotationForm from '../QuotationForm';

export default async function NewQuotationPage() {
  const supabase = createClient();
  const [{ data: clients }, { data: products }, { data: boqProjects }] = await Promise.all([
    fetchAll(() => supabase.from('clients').select('id, project_name').order('project_name')),
    fetchAll(() => supabase.from('products').select('id, sku, name, uom, image_url, brand, category, price, cost_price').eq('is_active', true).eq('price_listed', true).order('sku')),
    supabase.from('boq_projects').select('id, doc_no, project_name, boq_date, status, clients(project_name)').order('boq_date', { ascending: false }),
  ]);

  return (
    <QuotationForm clients={clients ?? []} products={products ?? []} boqProjects={(boqProjects ?? []).map((b) => ({ id: b.id as string, project_name: b.project_name as string, doc_no: (b.doc_no as string | null) ?? '', boq_date: (b.boq_date as string | null) ?? '', status: (b.status as string | null) ?? '', client_name: (b.clients as unknown as { project_name: string } | null)?.project_name ?? '' }))} />
  );
}

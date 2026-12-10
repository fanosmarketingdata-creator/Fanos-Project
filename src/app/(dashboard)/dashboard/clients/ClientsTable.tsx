'use client';

import { PhoneText } from '@/components/PhoneInput';
import { useEffect, useMemo, useState } from 'react';
import { useToast } from '@/components/Toast';
import RegistryCard from '@/components/registry/RegistryCard';
import Pagination, { usePaged } from '@/components/registry/Pagination';
import SortHeader, { useSorted, type SortCol } from '@/components/registry/SortHeader';
import { FormModal, DetailModal, DeleteModal, DvCard, FvField } from '@/components/registry/RegistryModal';
import FvSelect from '@/components/registry/FvSelect';
import FinanceSelect from '@/components/registry/FinanceSelect';
import { CREDIT_LIMIT_OPTIONS } from '@/lib/master-options';
import ContactsEditor from '@/components/registry/ContactsEditor';
import { contactsOf, type ContactInfo } from '@/lib/client-contacts';
import { saveClient, deleteClient, getClientProjects, type ClientInput, type ClientProjectInfo } from './actions';
import BulkImportButton from '@/components/registry/BulkImportButton';
import ExportButton from '@/components/registry/ExportButton';
import { clientColumns } from '@/lib/import-columns';
import ClientCategorySelect from '@/components/registry/ClientCategorySelect';
import { importClients } from './import-actions';

export type ClientRow = {
  id: string;
  client_no: string | null;
  company: string;
  contact_name: string | null;
  position: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  credit_limit: number | null;
  status: string | null;
  category?: string | null;
  contacts?: ContactInfo[] | null;
};

const STATUSES = ['Active', 'Inactive', 'Blacklist', 'Unverified'] as const;
const STATUS_META: Record<string, { icon: string; color: string; bg: string }> = {
  Active: { icon: 'fi fi-rr-badge-check', color: '#16a34a', bg: '#dcfce7' },
  Inactive: { icon: 'fi fi-rr-pause-circle', color: '#64748b', bg: '#f1f5f9' },
  Blacklist: { icon: 'fi fi-rr-ban', color: '#dc2626', bg: '#fee2e2' },
  Unverified: { icon: 'fi fi-rr-time-quarter-to', color: '#d97706', bg: '#fef3c7' },
};

function StatusBadge({ status, withLabel }: { status: string | null; withLabel?: boolean }) {
  const st = status && STATUS_META[status] ? status : 'Unverified';
  const m = STATUS_META[st];
  return (
    <span
      title={st}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: m.bg, color: m.color, borderRadius: 999, padding: withLabel ? '2px 9px 2px 6px' : 0, width: withLabel ? undefined : 20, height: 20, justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}
    >
      <i className={m.icon} style={{ fontSize: 12, lineHeight: 1 }} />
      {withLabel && st}
    </span>
  );
}

const emptyForm: ClientInput = { company: '', contact_name: '', position: '', phone: '', email: '', address: '', credit_limit: null, status: 'Unverified', category: '', contacts: [{ name: '', position: '', phone: '', email: '' }] };

const creditLabel = (n: number | null) =>
  n == null ? '-' : CREDIT_LIMIT_OPTIONS.find((o) => o.value === Number(n))?.label ?? 'Rp ' + Number(n).toLocaleString('id-ID');

export default function ClientsTable({ initialClients, categories = [] }: { initialClients: ClientRow[]; categories?: string[] }) {
  const CLIENT_COLUMNS = useMemo(() => clientColumns(categories), [categories]);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ClientInput>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<ClientRow | null>(null);
  const [cProjects, setCProjects] = useState<ClientProjectInfo[] | null>(null);
  useEffect(() => {
    setCProjects(null);
    if (!detail) return;
    let alive = true;
    getClientProjects(detail.id).then((r) => { if (alive) setCProjects(r); }).catch(() => { if (alive) setCProjects([]); });
    return () => { alive = false; };
  }, [detail]);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialClients;
    return initialClients.filter((c) =>
      [c.client_no, c.company, c.contact_name, c.position, c.email, c.address].some((v) => (v || '').toLowerCase().includes(q))
    );
  }, [initialClients, search]);

  const sortCols: SortCol<ClientRow>[] = [
    { key: 'company', label: 'Client', get: (c) => c.company },
    { key: 'client_no', label: 'ID', get: (c) => c.client_no },
    { key: 'contact', label: 'Contact', get: (c) => c.contact_name },
    { key: 'phone', label: 'Phone', get: (c) => c.phone },
    { key: 'email', label: 'Email', get: (c) => c.email },
    { key: 'credit', label: 'Credit Limit', get: (c) => (c.credit_limit == null ? null : Number(c.credit_limit)) },
  ];
  const { sorted, sort, toggle } = useSorted(filtered, sortCols);
  const paged = usePaged(sorted, search);

  function openAdd() {
    setForm(emptyForm);
    setModalOpen(true);
  }
  function openEdit(c: ClientRow) {
    setForm({
      id: c.id,
      company: c.company,
      contact_name: c.contact_name || '',
      position: c.position || '',
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      credit_limit: c.credit_limit == null ? null : Number(c.credit_limit),
      status: c.status || 'Unverified',
      category: c.category || '',
      contacts: contactsOf(c),
    });
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const result = await saveClient(form);
      if (result.error) return toast(result.error, 'error');
      toast(form.id ? 'Data Client berhasil diperbarui' : 'Data Client berhasil ditambahkan', 'success');
      setModalOpen(false);
    } catch (e) {
      toast('Data gagal disimpan: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await deleteClient(deleteTarget.id);
      if (result.error) return toast(result.error, 'error');
      toast('Data Client berhasil dihapus', 'success');
      setDeleteTarget(null);
    } catch (e) {
      toast('Data gagal dihapus: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <RegistryCard
      title="Client Registry"
      icon="fa-solid fa-users"
      search={search}
      onSearch={setSearch}
      info={search.trim() ? `${filtered.length} hasil` : undefined}
      addLabel="New Client"
      addIcon="fa-solid fa-user-plus"
      onAdd={openAdd}
      extra={<><ExportButton rows={filtered} fileName="export-client" sheetName="Client" columns={[
        { label: 'Client ID', get: (r) => r.client_no },
        { label: 'Company Name', get: (r) => r.company },
        { label: 'Company Address', get: (r) => r.address },
        { label: 'Category', get: (r) => r.category },
        { label: 'Status', get: (r) => r.status },
        { label: 'Credit Limit', get: (r) => (r.credit_limit == null ? '' : Number(r.credit_limit)) },
        ...Array.from({ length: 2 }).flatMap((_, i) => [
          { label: i ? `Contact Person ${i + 1}` : 'Contact Person', get: (r: ClientRow) => contactsOf(r)[i]?.name },
          { label: i ? `Position ${i + 1}` : 'Position', get: (r: ClientRow) => contactsOf(r)[i]?.position },
          { label: i ? `Phone ${i + 1}` : 'Phone', get: (r: ClientRow) => contactsOf(r)[i]?.phone },
          { label: i ? `Email ${i + 1}` : 'Email', get: (r: ClientRow) => contactsOf(r)[i]?.email },
        ]),
      ]} />
      <BulkImportButton title="Import Client" fileName="template-import-client" columns={CLIENT_COLUMNS} run={importClients} /></>}
      footer={
        <Pagination
          total={paged.total}
          page={paged.page}
          totalPages={paged.totalPages}
          rowsPerPage={paged.rowsPerPage}
          onPage={paged.setPage}
          onRows={paged.setRowsPerPage}
        />
      }
    >
      <div className="product-grid-wrap cl-wide-id">
        <SortHeader main={sortCols[0]} idCol={sortCols[1]} cols={sortCols.slice(2)} sort={sort} onSort={toggle} />
        <div className="client-card-list">
          {paged.pageItems.length === 0 && <div className="no-data-grid">Belum terdapat data client</div>}
          {paged.pageItems.map((c) => (
            <div key={c.id} className="client-card" onClick={() => setDetail(c)}>
              <div className="client-card-id"><span style={{ flex: '0 0 62px' }}>{c.client_no || '-'}</span><StatusBadge status={c.status} /></div>
              <div className="client-card-avatar">{c.company.trim().charAt(0).toUpperCase() || '?'}</div>
              <div className="client-card-main has-id">
                <div className="name" style={{ display: 'flex', alignItems: 'center', gap: 7 }}><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.company}</span></div>
                <div className="sub">{c.client_no || '-'}</div>
              </div>
              <div className="client-card-meta">
                <div className="item"><div className="lbl">Contact</div><div className="val">{c.contact_name || '-'}{c.position ? ` · ${c.position}` : ''}{contactsOf(c).length > 1 ? ` (+${contactsOf(c).length - 1})` : ''}</div></div>
                <div className="item"><div className="lbl">Phone</div><div className="val"><PhoneText value={c.phone} /></div></div>
                <div className="item"><div className="lbl">Email</div><div className="val">{c.email || '-'}</div></div>
                <div className="item"><div className="lbl">Credit Limit</div><div className="val">{creditLabel(c.credit_limit)}</div></div>
              </div>
              <div className="client-card-actions" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="btn-action-icon btn-edit btn-xs" onClick={() => openEdit(c)} title="Edit">
                  <i className="fi fi-rr-pencil" />
                </button>
                <button type="button" className="btn-action-icon btn-delete btn-xs" onClick={() => setDeleteTarget(c)} title="Hapus">
                  <i className="fi fi-rr-trash" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {detail && (
        <DetailModal title="Client Detail" onClose={() => setDetail(null)} onEdit={() => { const d = detail; setDetail(null); openEdit(d); }}>
          <div className="dv2">
            <div className="dv2-topbar">
              <div>
                <div className="dv2-topbar-id">{detail.client_no || 'Client'}</div>
                <div className="dv2-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><StatusBadge status={detail.status} /> {detail.company}</div>
              </div>
            </div>
            <div className="dv2-grid">
              <DvCard icon="fi fi-rr-apps" label="Category" value={detail.category || '-'} />
              <DvCard icon="fi fi-rr-shield-check" label="Status" value={detail.status || 'Unverified'} color={STATUS_META[detail.status || 'Unverified']?.color} />
              <DvCard icon="fi fi-rr-credit-card" label="Credit Limit" value={creditLabel(detail.credit_limit)} color="#16a34a" />
            </div>
            <div className="dv2-section-title"><i className="fi fi-rr-user" /> Kontak ({contactsOf(detail).length})</div>
            {contactsOf(detail).map((c, i) => (
              <div key={i} className="dv2-grid dv2-contact">
                <DvCard icon="fi fi-rr-user" label="Contact Person" value={c.name || '-'} />
                <DvCard icon="fi fi-rr-briefcase" label="Position" value={c.position || '-'} />
                <DvCard icon="fi fi-rr-envelope" label="Email" value={c.email || '-'} />
                <DvCard icon="fi fi-rr-phone-call" label="Phone" value={<PhoneText value={c.phone} />} />
              </div>
            ))}
            <div className="dv2-section-title"><i className="fi fi-rr-marker" /> Company Address</div>
            <div className="dv2-card">
              <div className="dv2-card-icon"><i className="fi fi-rr-home" /></div>
              <div><div className="dv2-card-value" style={{ fontWeight: 500 }}>{detail.address || '-'}</div></div>
            </div>
            <div className="dv2-section-title"><i className="fi fi-rr-briefcase" /> Project</div>
            {cProjects === null ? (
              <div className="dv2-card"><div><div className="dv2-card-value" style={{ fontWeight: 500, color: '#94a3b8' }}>Memuat project...</div></div></div>
            ) : cProjects.length === 0 ? (
              <div className="dv2-card"><div><div className="dv2-card-value" style={{ fontWeight: 500, color: '#94a3b8' }}>Belum ada project untuk client ini.</div></div></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {cProjects.map((p) => {
                  const c = p.stage === 'Berjalan' ? { bg: '#e8f7f1', fg: '#059669' } : p.stage === 'Selesai' ? { bg: '#eaf1ff', fg: '#3563e9' } : { bg: '#fff4e3', fg: '#b45309' };
                  return (
                    <div key={p.id} className="dv2-card" style={{ alignItems: 'center', gap: 12 }}>
                      <div className="dv2-card-icon"><i className="fi fi-rr-building" /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="dv2-card-value" style={{ fontWeight: 700 }}>{p.name}</div>
                        <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                          {[p.project_no, p.location].filter(Boolean).join(' · ') || '-'}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                          <span>BOQ: {p.boq}</span><span>·</span><span>Quotation: {p.quotations}</span><span>·</span><span>Sales Order: {p.salesOrders}</span>
                        </div>
                      </div>
                      <span style={{ background: c.bg, color: c.fg, fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 999, whiteSpace: 'nowrap' }}>{p.stage}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </DetailModal>
      )}

      {modalOpen && (
        <FormModal full
          title={form.id ? 'Edit Client' : 'New Client'}
          icon={form.id ? 'fa-solid fa-pencil' : 'fa-solid fa-user-plus'}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
                <i className="fa-solid fa-floppy-disk" /> {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Batal
              </button>
            </>
          }
        >
          <div className="fv2-section">
            <div className="fv2-section-title"><i className="fi fi-rr-building" /> Informasi Perusahaan</div>
            <div className="fv2-grid">
              <FvField label="Client No">
                <input value={form.id ? initialClients.find((c) => c.id === form.id)?.client_no || '' : ''} placeholder="Dibuat otomatis oleh sistem" readOnly />
              </FvField>
              <FvField label="Company Name" required>
                <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="PT Contoh Sejahtera" />
              </FvField>
            </div>
            <div style={{ marginTop: 14 }}>
              <FvField label="Company Address">
                <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Alamat lengkap perusahaan" />
              </FvField>
            </div>
            <div style={{ marginTop: 14 }}>
              <FvField label="Category">
                <ClientCategorySelect value={form.category || ''} onChange={(v) => setForm({ ...form, category: v })} />
              </FvField>
            </div>
            <div style={{ marginTop: 14 }}>
              <FvField label="Status">
                <FvSelect value={form.status || 'Unverified'} onChange={(v) => setForm({ ...form, status: v })} options={STATUSES.map((x) => ({ value: x, label: x }))} placeholder="Status" />
              </FvField>
            </div>
            <div style={{ marginTop: 14 }}>
              <FvField label="Credit Limit">
                <FinanceSelect kind="credit_limit" useAmount value={form.credit_limit == null ? '' : String(form.credit_limit)} onChange={(v) => setForm({ ...form, credit_limit: v === '' ? null : Number(v) })} />
              </FvField>
            </div>
          </div>
          <ContactsEditor value={form.contacts ?? []} onChange={(v) => setForm({ ...form, contacts: v })} />
        </FormModal>
      )}

      {deleteTarget && (
        <DeleteModal
          title="Konfirmasi Hapus"
          itemName={deleteTarget.company}
          busy={deleting}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </RegistryCard>
  );
}

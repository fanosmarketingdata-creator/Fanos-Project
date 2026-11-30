'use client';

import PhoneInput from '@/components/PhoneInput';
import { useState } from 'react';
import DocCardList from '@/components/registry/DocCardList';
import RowActions from '@/components/ui/RowActions';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { saveTeamMember, deleteTeamMember, type TeamMemberInput } from './actions';

export type TeamMemberRow = {
  id: string;
  name: string;
  role_title: string | null;
  email: string | null;
  phone: string | null;
  has_account: boolean;
  photo_url: string | null;
};

const emptyForm: TeamMemberInput = { name: '', role_title: '', email: '', phone: '' };

export default function TeamMembersTable({ initialRows }: { initialRows: TeamMemberRow[] }) {
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TeamMemberInput>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeamMemberRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openAdd() {
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(r: TeamMemberRow) {
    setForm({ id: r.id, name: r.name, role_title: r.role_title || '', email: r.email || '', phone: r.phone || '' });
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    const result = await saveTeamMember(form);
    setSaving(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast(form.id ? 'Data Team member berhasil diperbarui' : 'Data Team member berhasil ditambahkan', 'success');
    setModalOpen(false);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteTeamMember(deleteTarget.id);
    setDeleting(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data Team member berhasil dihapus', 'success');
    setDeleteTarget(null);
  }

  return (
    <>
      <DocCardList<TeamMemberRow>
        title="Master Team Member"
        icon="fi fi-rr-users-alt"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.name} ${r.role_title || ''} ${r.email || ''} ${r.phone || ''}`}
        searchPlaceholder="Cari nama / jabatan..."
        addLabel="Tambah Team Member"
        onAdd={openAdd}
        emptyText="Belum terdapat data team member"
        onRowClick={openEdit}
        idCol={{ key: 'role_title', label: 'Jabatan', get: (r) => r.role_title }}
        mainCol={{ key: 'name', label: 'Nama', get: (r) => r.name }}
        cols={[
          { key: 'phone', label: 'Telepon', get: (r) => r.phone },
          { key: 'email', label: 'Email', get: (r) => r.email },
          { key: 'has_account', label: 'Akun Login', get: (r) => (r.has_account ? 'Punya akun' : 'Belum'), render: (r) => r.has_account
            ? <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase text-emerald-700">Punya akun</span>
            : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-500">Belum</span> },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Edit', icon: 'fi fi-rr-pencil', onClick: () => openEdit(r) },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setDeleteTarget(r) },
          ]} />
        )}
      />

      {modalOpen && (
        <Modal
          title={form.id ? 'Edit Team Member' : 'Tambah Team Member'}
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
                Batal
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </>
          }
        >
          <div className="space-y-3">
            <Field label="Nama *" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
            <Field label="Jabatan" value={form.role_title || ''} onChange={(v) => setForm({ ...form, role_title: v })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Email" value={form.email || ''} onChange={(v) => setForm({ ...form, email: v })} />
              <div><label className="mb-1 block text-xs font-semibold text-slate-500">Phone</label><PhoneInput inputClassName="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10" value={form.phone || ''} onChange={(v) => setForm({ ...form, phone: v })} /></div>
            </div>
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title="Hapus Team Member"
          onClose={() => setDeleteTarget(null)}
          footer={
            <>
              <button onClick={() => setDeleteTarget(null)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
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
            Apakah Anda yakin ingin menghapus <strong>{deleteTarget.name}</strong>?
            {deleteTarget.has_account && ' Akun login-nya tidak ikut terhapus, hanya tautan ke team member ini yang dilepas.'}
          </p>
        </Modal>
      )}
    </>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-slate-500">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10"
      />
    </div>
  );
}

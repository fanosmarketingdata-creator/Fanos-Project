'use client';

import RowActions from '@/components/ui/RowActions';
import { useState } from 'react';
import DocCardList from '@/components/registry/DocCardList';
import Modal from '@/components/Modal';
import { useToast } from '@/components/Toast';
import ProgressChip from '@/components/ProgressChip';
import { deleteBOQProject, updateBOQProgress } from './actions';

export type BOQProjectRow = {
  id: string;
  doc_no: string | null;
  project_name: string;
  boq_date: string;
  status: string;
  progress: string;
  client_name: string;
  item_count: number;
};

const statusBadge: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-600',
  APPROVED: 'bg-emerald-100 text-emerald-700',
};

export default function BOQProjectListTable({ initialRows }: { initialRows: BOQProjectRow[] }) {
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<BOQProjectRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [prog, setProg] = useState<Record<string, string>>({});

  async function changeProgress(r: BOQProjectRow, next: string) {
    const before = prog[r.id] ?? r.progress;
    setProg((p) => ({ ...p, [r.id]: next }));
    const res = await updateBOQProgress(r.id, next as 'Pending' | 'InProgress' | 'Completed');
    if (res.error) {
      setProg((p) => ({ ...p, [r.id]: before }));
      toast(res.error, 'error');
    } else {
      toast('Progress berhasil diperbarui', 'success');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteBOQProject(deleteTarget.id);
    setDeleting(false);
    if (result.error) {
      toast(result.error, 'error');
      return;
    }
    toast('Data BOQ Project berhasil dihapus', 'success');
    setDeleteTarget(null);
  }

  const fmt = (d: string) => new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  return (
    <>
      <DocCardList<BOQProjectRow>
        title="BOQ Project"
        icon="fa-solid fa-layer-group"
        rows={initialRows}
        rowKey={(r) => r.id}
        searchText={(r) => `${r.project_name} ${r.client_name} ${r.doc_no || ''}`}
        searchPlaceholder="Cari project / client..."
        addLabel="Tambah BOQ Project"
        addHref="/dashboard/boq-project/new"
        emptyText="Belum terdapat data BOQ Project"
        href={(r) => `/dashboard/boq-project/${r.id}/view`}
        idCol={{ key: 'doc_no', label: 'Kode', get: (r) => r.doc_no }}
        mainCol={{ key: 'project_name', label: 'Project', get: (r) => r.project_name }}
        cols={[
          { key: 'client_name', label: 'Client', get: (r) => r.client_name },
          { key: 'boq_date', label: 'Tanggal', get: (r) => r.boq_date, render: (r) => fmt(r.boq_date) },
          { key: 'item_count', label: 'Items', get: (r) => r.item_count },
          { key: 'progress', label: 'Progress', get: (r) => prog[r.id] ?? r.progress, render: (r) => <ProgressChip value={prog[r.id] ?? r.progress} onChange={(v) => changeProgress(r, v)} /> },
          { key: 'status', label: 'Status', get: (r) => r.status, render: (r) => <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${statusBadge[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status}</span> },
        ]}
        actions={(r) => (
          <RowActions actions={[
            { label: 'Edit', icon: 'fi fi-rr-pencil', href: `/dashboard/boq-project/${r.id}` },
            { label: 'Hapus', icon: 'fi fi-rr-trash', danger: true, onClick: () => setDeleteTarget(r) },
          ]} />
        )}
      />
      {deleteTarget && (
        <Modal
          title="Hapus BOQ Project"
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
            Apakah Anda yakin ingin menghapus BOQ Project <strong>{deleteTarget.project_name}</strong>? Seluruh item terkait akan turut terhapus.
          </p>
        </Modal>
      )}
    </>
  );
}

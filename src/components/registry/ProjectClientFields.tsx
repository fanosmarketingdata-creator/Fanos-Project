'use client';

import { useEffect, useState } from 'react';
import { CardPickButton, type PickItem } from '@/components/registry/CardPicker';
import { FvField } from '@/components/registry/RegistryModal';
import { ClientQuickModal, ProjectQuickModal } from '@/components/registry/QuickAddModals';
import { getProjectClientLookups } from '@/lib/quick-add-actions';

type Proj = { id: string; name: string; client_id: string | null; project_no?: string | null; client_company?: string | null; project_type?: string | null; trigger_source?: string | null; top?: string | null };
type Cli = { id: string; company: string; status?: string | null; client_no?: string | null; contact_name?: string | null; phone?: string | null; email?: string | null };

// Pilih Project (dari Master Project) dan Client, masing-masing dengan tombol tambah baru
// yang membuka form lengkap seperti di Master Data. Dipakai di BOQ Project dan Quotation manual.
export default function ProjectClientFields({
  projectName,
  clientId,
  onProjectName,
  onClientId,
  fallbackClients = [],
  hideProject,
}: {
  projectName: string;
  clientId: string;
  onProjectName: (name: string) => void;
  onClientId: (id: string) => void;
  fallbackClients?: { id: string; project_name: string }[];
  hideProject?: boolean; // Quotation dari BOQ: project mengikuti BOQ, hanya Client yang tampil
}) {
  const [projects, setProjects] = useState<Proj[]>([]);
  const [clients, setClients] = useState<Cli[]>(fallbackClients.map((c) => ({ id: c.id, company: c.project_name })));
  const [addProject, setAddProject] = useState(false);
  const [addClient, setAddClient] = useState(false);

  useEffect(() => {
    getProjectClientLookups()
      .then((d) => { setProjects(d.projects); setClients(d.clients.map((c) => ({ id: c.id, company: c.company, status: c.status, client_no: c.client_no, contact_name: c.contact_name, phone: c.phone, email: c.email }))); })
      .catch(() => {});
  }, []);

  const current = projects.find((p) => p.name.trim().toLowerCase() === projectName.trim().toLowerCase());
  const projItems: PickItem[] = projects.map((p) => ({
    id: p.id, title: p.name, idText: p.project_no || '',
    meta: [{ label: 'Client', value: p.client_company || '' }, { label: 'Type', value: p.project_type || '' }, { label: 'Trigger', value: p.trigger_source || '' }, { label: 'TOP', value: p.top || '' }],
  }));
  const cliItems: PickItem[] = clients.map((c) => ({
    id: c.id, title: c.company, idText: c.client_no || '',
    badge: c.status && c.status !== 'Active' ? c.status : undefined,
    disabled: !!c.status && c.status !== 'Active' && c.id !== clientId,
    meta: [{ label: 'Contact', value: c.contact_name || '' }, { label: 'Phone', value: c.phone || '' }, { label: 'Email', value: c.email || '' }],
  }));

  return (
    <>
      {!hideProject && (
      <FvField label="Nama Project" required>
        <div>
          <div>
            <CardPickButton
              items={projItems}
              value={current?.id ?? ''}
              displayText={projectName.trim()}
              placeholder="Pilih project..."
              title="Pilih Project"
              icon="fi fi-rr-briefcase"
              searchPlaceholder="Cari nama atau kode project..."
              onSelect={(v) => {
                const p = projects.find((x) => x.id === v);
                onProjectName(p?.name ?? '');
                if (p?.client_id) onClientId(p.client_id);
              }}
              onAdd={() => setAddProject(true)}
              addLabel="Project Baru"
            />
          </div>
          <button type="button" className="qa-link" onClick={() => setAddProject(true)}>
            <i className="fi fi-rr-plus" /> Tambah project baru
          </button>
        </div>
      </FvField>
      )}
      <FvField label="Client" required>
        <div>
          <div>
            <CardPickButton
              items={cliItems}
              value={clientId}
              placeholder="Pilih client..."
              title="Pilih Client"
              icon="fi fi-rr-users"
              searchPlaceholder="Cari nama, kode, atau kontak client..."
              onSelect={(v) => onClientId(v)}
              onAdd={() => setAddClient(true)}
              addLabel="Client Baru"
            />
          </div>
          <button type="button" className="qa-link" onClick={() => setAddClient(true)}>
            <i className="fi fi-rr-plus" /> Tambah client baru
          </button>
        </div>
      </FvField>

      {addProject && (
        <ProjectQuickModal
          defaultClientId={clientId}
          onClose={() => setAddProject(false)}
          onSaved={(p) => {
            setProjects((prev) => [{ id: p.id, name: p.name, client_id: p.client_id }, ...prev]);
            setAddProject(false);
          }}
        />
      )}
      {addClient && (
        <ClientQuickModal
          onClose={() => setAddClient(false)}
          onSaved={(c) => {
            setClients((prev) => [...prev, { id: c.id, company: c.company }]);
            setAddClient(false);
          }}
        />
      )}
    </>
  );
}

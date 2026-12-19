'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/Toast';
import Select from '@/components/ui/Select';
import { FormModal, DeleteModal, FvField } from '@/components/registry/RegistryModal';
import FvSelect from '@/components/registry/FvSelect';
import GlassFolder, { type FolderFile } from '@/components/ui/glass-folder-cards';
import { AvatarStack, Avatar, StatusPill, PriorityPill, Progress, fmtDate, type Member } from './pm-ui';
import { pmHealth } from '@/lib/pm-health';
import { savePmProject, deletePmProject, savePmFolder, deletePmFolder, deletePmUnfiled, type PmStatus, type PmPriority } from './actions';

export type PmProjectRow = {
  id: string; name: string; description: string; status: PmStatus; priority: PmPriority;
  start_date: string; end_date: string; owner_id: string; folder_id: string; created_at: string;
  task_total: number; task_done: number; member_ids: string[]; overdue_tasks: number;
};

const STATUSES: PmStatus[] = ['Planning', 'In Progress', 'Completed', 'On Hold'];
const PRIORITIES: PmPriority[] = ['High', 'Medium', 'Low'];
type Form = { id?: string; name: string; description: string; status: PmStatus; priority: PmPriority; start_date: string; end_date: string; owner_id: string; member_ids: string[]; folder_id: string };
export type PmFolder = { id: string; name: string; color: string };
const COLOR_PRESETS = ['#2563eb', '#0ea5a4', '#8b5cf6', '#16a34a', '#f59e0b', '#ec4899', '#ef4444', '#64748b'];
const DEFAULT_FOLDER_BG = 'linear-gradient(135deg, #2f6bff 0%, #14b8a6 100%)';
function mixHex(hex: string, to: string, t: number) {
  const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [n(hex), n(to)];
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// Warna folder -> gradasi latar panel belakang (sedikit lebih gelap di dark mode).
function folderBg(color: string, dark: boolean) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return DEFAULT_FOLDER_BG;
  return dark
    ? `linear-gradient(135deg, ${color} 0%, ${mixHex(color, '#000000', 0.55)} 100%)`
    : `linear-gradient(135deg, ${mixHex(color, '#ffffff', 0.35)} 0%, ${color} 55%, ${mixHex(color, '#000000', 0.25)} 100%)`;
}
const empty: Form = { name: '', description: '', status: 'Planning', priority: 'Medium', start_date: '', end_date: '', owner_id: '', member_ids: [], folder_id: '' };

function CardMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return (
    <div className="pm-dots" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Menu">•••</button>
      {open && (
        <div className="pm-menu">
          <button type="button" onClick={() => { setOpen(false); onEdit(); }}><i className="fi fi-rr-pencil" /> Edit</button>
          <button type="button" className="danger" onClick={() => { setOpen(false); onDelete(); }}><i className="fi fi-rr-trash" /> Hapus</button>
        </div>
      )}
    </div>
  );
}

export default function ProjectListClient({ rows, folders: folderList, members, today }: { rows: PmProjectRow[]; folders: PmFolder[]; members: Member[]; today: string }) {
  const router = useRouter();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fPrio, setFPrio] = useState('');
  const [sort, setSort] = useState('added');
  const [fHealth, setFHealth] = useState<'' | 'track' | 'risk' | 'overdue'>('');
  const [view, setView] = useState<'folder' | 'grid' | 'list'>('folder');
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<PmProjectRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [sel, setSel] = useState<string | null>(null); // folder yang sedang dibuka ('none' = Tanpa Folder)
  const [fform, setFform] = useState<{ id?: string; name: string; color: string } | null>(null);
  const [fdel, setFdel] = useState<{ id: string; name: string; count?: number } | null>(null);
  const [fbusy, setFbusy] = useState(false);
  const [dark, setDark] = useState(false);
  const [fw, setFw] = useState(340);
  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setDark(el.classList.contains('dark'));
    const size = () => setFw(window.innerWidth < 420 ? 130 : 140);
    sync(); size();
    const mo = new MutationObserver(sync);
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', size);
    return () => { mo.disconnect(); window.removeEventListener('resize', size); };
  }, []);

  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const healthOf = (p: PmProjectRow) => pmHealth({ status: p.status, end_date: p.end_date || null, total: p.task_total, done: p.task_done, overdueTasks: p.overdue_tasks }, today);
  const counts = useMemo(() => {
    const c = { all: rows.length, track: 0, risk: 0, overdue: 0 };
    rows.forEach((p) => { const h = healthOf(p); if (h === 'track' || h === 'risk' || h === 'overdue') c[h]++; });
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, today]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let r = rows.filter((p) => (!s || p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s)) && (!fStatus || p.status === fStatus) && (!fPrio || p.priority === fPrio) && (!fHealth || healthOf(p) === fHealth) && (sel === null || (p.folder_id || 'none') === sel));
    if (sort === 'name') r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'due') r = [...r].sort((a, b) => (a.end_date || '9999').localeCompare(b.end_date || '9999'));
    else if (sort === 'progress') r = [...r].sort((a, b) => (b.task_total ? b.task_done / b.task_total : 0) - (a.task_total ? a.task_done / a.task_total : 0));
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, fStatus, fPrio, sort, fHealth, sel, today]);

  // Folder buatan pengguna + "Tanpa Folder" (virtual, hanya bila ada project tanpa folder).
  const folders = useMemo(() => {
    const defs = [
      ...folderList.map((f) => ({ id: f.id, name: f.name, color: f.color, real: true })),
      ...(rows.some((p) => !p.folder_id) ? [{ id: 'none', name: 'Tanpa Folder', color: '', real: false }] : []),
    ];
    return defs.map((f) => {
      const items = list.filter((p) => (p.folder_id || 'none') === f.id).reverse();
      const files: FolderFile[] = items.map((p) => {
        const pct = p.task_total ? Math.round((p.task_done / p.task_total) * 100) : 0;
        return { name: p.name, meta: `${pct}% · ${p.priority}` };
      });
      return { ...f, items, files };
    });
  }, [list, rows, folderList]);

  async function saveFolder() {
    if (!fform) return;
    setFbusy(true);
    try {
      const r = await savePmFolder(fform);
      if (r.error) return toast(r.error, 'error');
      toast(fform.id ? 'Folder berhasil diperbarui' : 'Folder berhasil dibuat', 'success');
      setFform(null);
      router.refresh();
    } catch (e) {
      toast('Data gagal disimpan: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally { setFbusy(false); }
  }
  async function removeFolder() {
    if (!fdel) return;
    setFbusy(true);
    try {
      const r = fdel.id === 'none' ? await deletePmUnfiled() : await deletePmFolder(fdel.id);
      if (r.error) return toast(r.error, 'error');
      toast('Folder berhasil dihapus', 'success');
      setFdel(null);
      router.refresh();
    } finally { setFbusy(false); }
  }

  function openEdit(p: PmProjectRow) {
    setForm({ id: p.id, name: p.name, description: p.description, status: p.status, priority: p.priority, start_date: p.start_date, end_date: p.end_date, owner_id: p.owner_id, member_ids: p.member_ids, folder_id: p.folder_id });
  }

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      const r = await savePmProject(form);
      if (r.error) return toast(r.error, 'error');
      toast(form.id ? 'Project berhasil diperbarui' : 'Project berhasil dibuat', 'success');
      setForm(null);
      if (!form.id && r.id) router.push(`/dashboard/project-management/${r.id}`);
      else router.refresh();
    } catch (e) {
      toast('Data gagal disimpan: ' + (e instanceof Error ? e.message : 'terjadi kendala pada server'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!del) return;
    setDeleting(true);
    try {
      const r = await deletePmProject(del.id);
      if (r.error) return toast(r.error, 'error');
      toast('Project berhasil dihapus', 'success');
      setDel(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const toggleMember = (id: string) =>
    setForm((f) => (f ? { ...f, member_ids: f.member_ids.includes(id) ? f.member_ids.filter((x) => x !== id) : [...f.member_ids, id] } : f));

  return (
    <div>
      <div className="card-header">
        <h3>
          {sel !== null && view !== 'folder' ? (
            <>
              <button type="button" className="pm-fback" onClick={() => { setView('folder'); setSel(null); }} title="Kembali ke folder">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                <span>Folder</span>
              </button>
              <i className="fi fi-rr-folder-open" style={{ fontSize: 16, color: '#2563eb' }} /> {sel === 'none' ? 'Tanpa Folder' : folderList.find((f) => f.id === sel)?.name ?? 'Project'}
            </>
          ) : (
            <><i className="fi fi-rr-chart-tree" style={{ fontSize: 16, color: '#2563eb' }} /> Project Management</>
          )}
        </h3>
        <div className="flex-wrap">
          <div className="search-box"><span className="search-icon"><i className="fa-solid fa-search" /></span><input type="text" placeholder="Cari project..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <button type="button" className="btn btn-primary" onClick={() => (view === 'folder' ? setFform({ name: '', color: COLOR_PRESETS[0] }) : setForm({ ...empty, folder_id: sel && sel !== 'none' ? sel : '' }))}><i className={'fi fi-rr-plus'} /> {view === 'folder' ? 'New Archive' : 'New Project'}</button>
        </div>
      </div>

      {view !== 'folder' && (
        <>
      <div className="pm-tiles">
        {([
          ['', 'Total Project', counts.all, 'var(--c-text-strong)'],
          ['track', 'On Track', counts.track, '#10b981'],
          ['risk', 'At Risk', counts.risk, '#f59e0b'],
          ['overdue', 'Terlambat', counts.overdue, '#ef4444'],
        ] as const).map(([k, label, v, c]) => (
          <button key={label} type="button" className={`pm-tile ${fHealth === k ? 'on' : ''}`} onClick={() => setFHealth(fHealth === k ? '' : k)}>
            <span>{label}</span><b style={{ color: c }}>{v}</b>
          </button>
        ))}
      </div>

      <div className="pm-toolbar">
        <div className="left">
          <Select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="added">Terbaru Ditambahkan</option>
            <option value="name">Nama A–Z</option>
            <option value="due">Deadline Terdekat</option>
            <option value="progress">Progres Tertinggi</option>
          </Select>
          <Select value={fStatus} onChange={(e) => setFStatus(e.target.value)}>
            <option value="">Semua Status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={fPrio} onChange={(e) => setFPrio(e.target.value)}>
            <option value="">Semua Prioritas</option>
            {PRIORITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </div>
        <div className="right">
          <div className="pm-viewtoggle">
            <button type="button" className={view === 'grid' ? 'on' : ''} onClick={() => setView('grid')} title="Grid"><i className="fi fi-rr-apps" /></button>
            <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setView('list')} title="List"><i className="fi fi-rr-list" /></button>
          </div>
        </div>
      </div>
        </>
      )}

      {view !== 'folder' && list.length === 0 ? (
        <div className="pm-empty-page">{rows.length === 0 ? 'Belum ada project. Klik "New Project" untuk memulai.' : 'Tidak ada project yang cocok dengan filter.'}</div>
      ) : view === 'folder' ? (
        <div className="pm-folders">
          {folders.length === 0 && <div className="pm-empty-page" style={{ gridColumn: '1 / -1' }}>Belum ada folder. Klik "New Archive" untuk membuat folder.</div>}
          {folders.map((f) => (
            <GlassFolder
              key={`${f.id}:${f.name}:${dark}:${f.items.map((p) => p.id).join(',')}`}
              label={f.name}
              meta={`${f.items.length} project`}
              tone={dark ? 'dark' : 'light'}
              art="none"
              style={{ '--gf-back': folderBg(f.color, dark) } as React.CSSProperties}
              width={fw}
              files={f.files}
              action="more"
              builtinMenu={false}
              hoverOpen
              labelPlacement="bottom-left"
              onOpenChange={(o) => { if (o) window.setTimeout(() => { setSel(f.id); setView('grid'); }, 420); }}
              menu={f.real ? [
                { label: 'Rename', onSelect: () => setFform({ id: f.id, name: f.name, color: f.color || COLOR_PRESETS[0] }) },
                { label: 'Delete', danger: true, onSelect: () => setFdel({ id: f.id, name: f.name, count: f.items.length }) },
              ] : [
                // Folder bawaan: tidak bisa diganti nama; Delete menghapus semua project di dalamnya.
                { label: 'Rename', disabled: true },
                { label: 'Delete', danger: true, onSelect: () => setFdel({ id: 'none', name: f.name, count: rows.filter((p) => !p.folder_id).length }) },
              ]}
              onFileSelect={(_, i) => { const p = f.items[i]; if (p) router.push(`/dashboard/project-management/${p.id}`); }}
            />
          ))}
        </div>
      ) : (
        <div className={view === 'grid' ? 'pm-grid' : 'pm-list'}>
          {list.map((p) => {
            const owner = byId.get(p.owner_id);
            const pct = p.task_total ? (p.task_done / p.task_total) * 100 : 0;
            const team = p.member_ids.map((id) => byId.get(id)).filter(Boolean) as Member[];
            return (
              <div key={p.id} className="pm-card" onClick={() => router.push(`/dashboard/project-management/${p.id}`)}>
                <div className="pm-card-top">
                  <div className="pm-badges"><StatusPill s={p.status} /><PriorityPill p={p.priority} /></div>
                  <CardMenu onEdit={() => openEdit(p)} onDelete={() => setDel(p)} />
                </div>
                <h3>{p.name}</h3>
                <p>{p.description || 'Belum ada deskripsi.'}</p>
                <div className="pm-prog"><Progress pct={pct} /></div>
                <div className="pm-card-row">
                  <span className="pm-chip"><i className="fi fi-rr-calendar" /> {fmtDate(p.start_date)} – {fmtDate(p.end_date)}</span>
                  {owner && <span className="pm-chip"><i className="fi fi-rr-user" /> {owner.name}</span>}
                </div>
                <div className="pm-card-row">
                  <span className="pm-chip"><i className="fi fi-rr-document" /> {p.task_done}/{p.task_total} task selesai</span>
                  <AvatarStack members={team} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {form && (
        <FormModal
          full
          title={form.id ? 'Edit Project' : 'New Project'}
          icon={form.id ? 'fa-solid fa-pencil' : 'fa-solid fa-folder-plus'}
          onClose={() => setForm(null)}
          footer={
            <>
              <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
                <i className="fa-solid fa-floppy-disk" /> {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setForm(null)}>Batal</button>
            </>
          }
        >
          <div className="fv2-section">
            <div className="fv2-section-title"><i className="fi fi-rr-briefcase" /> Informasi Project</div>
            <div className="fv2-grid cols-1">
              <FvField label="Nama Project" required>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama project" />
              </FvField>
              <FvField label="Deskripsi">
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ringkasan tujuan dan ruang lingkup project" />
              </FvField>
            </div>
            {form.id && (
            <div className="fv2-grid cols-1" style={{ marginTop: 14 }}>
              <FvField label="Folder">
                <FvSelect value={form.folder_id} onChange={(v) => setForm({ ...form, folder_id: v })} options={[{ value: '', label: 'Tanpa Folder' }, ...folderList.map((f) => ({ value: f.id, label: f.name }))]} />
              </FvField>
            </div>
            )}
            <div className="fv2-grid" style={{ marginTop: 14 }}>
              <FvField label="Status">
                <FvSelect value={form.status} onChange={(v) => setForm({ ...form, status: v as PmStatus })} options={STATUSES.map((s) => ({ value: s, label: s }))} />
              </FvField>
              <FvField label="Prioritas">
                <FvSelect value={form.priority} onChange={(v) => setForm({ ...form, priority: v as PmPriority })} options={PRIORITIES.map((s) => ({ value: s, label: s }))} />
              </FvField>
              <FvField label="Tanggal Mulai"><input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></FvField>
              <FvField label="Tanggal Selesai"><input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></FvField>
            </div>
          </div>
          <div className="fv2-section">
            <div className="fv2-section-title"><i className="fi fi-rr-users" /> Tim</div>
            <FvField label="Project Owner">
              <FvSelect value={form.owner_id} onChange={(v) => setForm({ ...form, owner_id: v })} options={members.map((m) => ({ value: m.id, label: m.name }))} placeholder="— Pilih owner —" />
            </FvField>
            <div style={{ marginTop: 14 }}>
              <div className="fv2-field"><label>Anggota Tim</label></div>
              {members.length === 0 ? (
                <p style={{ fontSize: 12, color: '#94a3b8' }}>Belum ada Team Member. Tambahkan di Superuser &gt; Master Team Member.</p>
              ) : (
                <div className="pm-chips" style={{ marginTop: 8 }}>
                  {members.map((m) => {
                    const on = form.member_ids.includes(m.id) || form.owner_id === m.id;
                    return (
                      <button key={m.id} type="button" onClick={() => toggleMember(m.id)} className={`pm-who pm-pick${on ? ' is-on' : ''}`}>
                        <Avatar m={m} /> {m.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </FormModal>
      )}

      {fform && (
        <FormModal
          title={fform.id ? 'Edit Folder' : 'New Archive'}
          icon="fa-solid fa-folder-plus"
          onClose={() => setFform(null)}
          footer={
            <>
              <button type="button" className="btn btn-primary" onClick={saveFolder} disabled={fbusy}>
                <i className="fa-solid fa-floppy-disk" /> {fbusy ? 'Menyimpan...' : 'Simpan'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setFform(null)}>Batal</button>
            </>
          }
        >
          <FvField label="Nama Folder" required>
            <input autoFocus value={fform.name} onChange={(e) => setFform({ ...fform, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') saveFolder(); }} placeholder="Nama folder" />
          </FvField>
          <div style={{ marginTop: 14 }}>
            <div className="fv2-field"><label>Warna Folder</label></div>
            <div className="pm-colorpick">
              <label className="pm-colorpick-custom" title="Warna lain">
                <input type="color" value={fform.color || COLOR_PRESETS[0]} onChange={(e) => setFform({ ...fform, color: e.target.value })} aria-label="Custom color" />
                <i className="sw" style={{ background: fform.color || COLOR_PRESETS[0] }} />
                <span className="tx">
                  <b>Warna lain</b>
                  <em>{(fform.color || COLOR_PRESETS[0]).toUpperCase()}</em>
                </span>
                <svg className="pal" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10.5" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></svg>
              </label>
            </div>
          </div>
        </FormModal>
      )}
      {fdel && <DeleteModal title="Konfirmasi Hapus" itemName={`Folder ${fdel.name} · ${fdel.count ?? 0} project`} note="Semua project di dalamnya ikut terhapus permanen." busy={fbusy} onConfirm={removeFolder} onClose={() => setFdel(null)} />}

      {del && <DeleteModal title="Konfirmasi Hapus" itemName={del.name} busy={deleting} onConfirm={remove} onClose={() => setDel(null)} />}
    </div>
  );
}

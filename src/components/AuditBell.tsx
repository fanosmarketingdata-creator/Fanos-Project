'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useLang } from '@/components/I18nProvider';
import { ACTION_META, actionVerb, entityLabel, recordText, timeAgo, type AuditLog } from '@/lib/audit';

const SEEN_KEY = 'fanos-audit-seen';

// Notifikasi dibaca dari activity_feed (ringkas, tanpa isi perubahan) agar bisa dilihat semua user.
type Feed = Pick<AuditLog, 'id' | 'created_at' | 'user_id' | 'user_name' | 'action' | 'table_name' | 'record_code' | 'record_label'>;
const FEED_COLUMNS = 'id, created_at, user_id, user_name, action, table_name, record_code, record_label';

type Toast = { key: string; color: string; icon: string; who: string; text: string; label: string };

// Lonceng audit (di kiri avatar user) + "dynamic island" di bawah layar setiap ada aktivitas CRUD baru.
// Dipasang untuk semua user. Halaman Audit Log lengkap (dengan isi perubahan) hanya untuk Superuser.
export default function AuditBell({ meId, isSuperuser = false, popClass }: { meId?: string; isSuperuser?: boolean; popClass?: string }) {
  const en = useLang() === 'en';
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [logs, setLogs] = useState<Feed[]>([]);
  const [seen, setSeen] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [leaving, setLeaving] = useState(false);
  const queue = useRef<Feed[]>([]);
  const busy = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [mobile, setMobile] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [prev, setPrev] = useState<{ l: Feed; x: number; y: number; right: boolean } | null>(null);

  // Layar kecil: panel tampil penuh 1 halaman (dengan tombol X), bukan dropdown yang terpotong.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setMobile(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    setMounted(true);
    try { setSeen(Number(localStorage.getItem(SEEN_KEY)) || 0); } catch { /* abaikan */ }
    try { setReadIds(JSON.parse(localStorage.getItem('fanos-audit-read') || '[]')); } catch { /* abaikan */ }
  }, []);

  function hoverItem(l: Feed, e: React.MouseEvent<HTMLDivElement>) {
    if (!readIds.includes(l.id)) {
      const next = [...readIds, l.id].slice(-200);
      setReadIds(next);
      try { localStorage.setItem('fanos-audit-read', JSON.stringify(next)); } catch { /* abaikan */ }
    }
    const r = e.currentTarget.getBoundingClientRect();
    const pr = popRef.current?.getBoundingClientRect();
    const right = !pr || pr.right + 280 < window.innerWidth;
    setPrev({ l, right, x: right ? (pr ? pr.right + 8 : r.right + 8) : (pr ? pr.left - 8 : r.left - 8), y: Math.min(r.top, window.innerHeight - 190) });
  }

  const load = useCallback(async () => {
    const { data } = await supabase.from('activity_feed').select(FEED_COLUMNS).not('user_id', 'is', null).order('created_at', { ascending: false }).limit(15);
    if (data) setLogs(data as Feed[]);
  }, [supabase]);

  // Tampilkan antrean island satu per satu; antrean panjang (mis. import massal) diringkas jadi satu kartu.
  const pump = useCallback(() => {
    if (busy.current || queue.current.length === 0) return;
    busy.current = true;
    let item: Toast;
    if (queue.current.length > 3) {
      const all = queue.current.splice(0);
      const users = Array.from(new Set(all.map((l) => l.user_name || 'System')));
      item = {
        key: all[0].id, color: '#a855f7', icon: 'fi fi-rr-layers', who: users.slice(0, 2).join(', ') + (users.length > 2 ? ` +${users.length - 2}` : ''),
        text: en ? `${all.length} new activities` : `${all.length} aktivitas baru`, label: '',
      };
    } else {
      const l = queue.current.shift()!;
      const m = ACTION_META[l.action];
      item = { key: l.id, color: m.color, icon: m.icon, who: l.user_name || 'System', text: `${actionVerb(l.action, en)} ${entityLabel(l.table_name, en)}`, label: recordText(l) };
    }
    setLeaving(false);
    setToast(item);
    setTimeout(() => setLeaving(true), 4600);
    setTimeout(() => { setToast(null); busy.current = false; pump(); }, 5000);
  }, [en]);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('audit-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_feed' }, (payload) => {
        const l = payload.new as Feed;
        if (!l.user_id) return; // aktivitas sistem (tanpa pengguna) tidak ditampilkan
        setLogs((prev) => [l, ...prev].slice(0, 15));
        if (l.user_id && l.user_id === meId) return; // aksi sendiri sudah punya toast konfirmasi
        queue.current.push(l);
        pump();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [supabase, load, meId, pump]);

  useEffect(() => {
    if (!open) return;
    load();
    const onDown = (e: MouseEvent) => { const t = e.target as Node; if (ref.current && !ref.current.contains(t) && !(popRef.current && popRef.current.contains(t))) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, load]);

  useEffect(() => {
    if (!open || !mobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open, mobile]);

  const unread = logs.filter((l) => Date.parse(l.created_at) > seen && l.user_id !== meId && !readIds.includes(l.id)).length;

  const closeT = useRef<ReturnType<typeof setTimeout> | null>(null);
  function hoverOpen() {
    if (mobile) return;
    if (closeT.current) { clearTimeout(closeT.current); closeT.current = null; }
    setOpen(true);
  }
  function hoverClose() {
    if (mobile) return;
    if (closeT.current) clearTimeout(closeT.current);
    closeT.current = setTimeout(() => {
      closeT.current = null;
      setOpen(false);
      markRead();
    }, 220);
  }
  function toggle() {
    if (!mobile) { hoverOpen(); return; }
    setOpen((o) => {
      if (o && logs[0]) {
        const t = Date.parse(logs[0].created_at);
        setSeen(t);
        try { localStorage.setItem(SEEN_KEY, String(t)); } catch { /* abaikan */ }
      }
      return !o;
    });
  }
  function markRead() {
    if (!logs[0]) return;
    const t = Date.parse(logs[0].created_at);
    setSeen(t);
    try { localStorage.setItem(SEEN_KEY, String(t)); } catch { /* abaikan */ }
  }

  return (
    <div className="relative" ref={ref} onMouseEnter={hoverOpen} onMouseLeave={hoverClose}>
      <button
        type="button"
        onClick={toggle}
        className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-brand-500"
      >
        <span className="sr-only">{en ? 'Activity notifications' : 'Notifikasi aktivitas'}</span>
        <i className="fi fi-rr-bell text-[15px] leading-none" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white" data-no-i18n>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && !mobile && (
        <div role="menu" ref={popRef} className={`ab-pop absolute ${popClass ?? 'right-0 top-full mt-3.5'} z-[700] w-[340px] max-w-[92vw] rounded-xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.12)]`}>
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
            <span className="text-[12px] font-bold text-slate-800">{en ? 'Recent activity' : 'Aktivitas terbaru'}</span>
            <span className="flex items-center gap-3">
              <button type="button" onClick={markRead} className="text-[11px] font-medium text-brand-500 hover:underline">{en ? 'Mark all as read' : 'Tandai sudah dibaca'}</button>
              {mobile && (
                <button type="button" onClick={() => { markRead(); setOpen(false); }} aria-label={en ? 'Close' : 'Tutup'} className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
                  <i className="fi fi-rr-cross-small text-[18px] leading-none" />
                </button>
              )}
            </span>
          </div>
          <div className={`${mobile ? 'min-h-0 flex-1' : 'max-h-[380px]'} overflow-y-auto p-1.5`}>
            {logs.length === 0 && <div className="px-3 py-8 text-center text-[12px] text-slate-400">{en ? 'No activity yet' : 'Belum ada aktivitas'}</div>}
            {logs.map((l) => {
              const m = ACTION_META[l.action];
              const isNew = Date.parse(l.created_at) > seen && l.user_id !== meId && !readIds.includes(l.id);
              return (
                <div key={l.id} onMouseEnter={(e) => hoverItem(l, e)} onMouseLeave={() => setPrev(null)} className="flex gap-2.5 rounded-lg px-2.5 py-2 hover:bg-slate-50">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] text-white" style={{ background: m.color }}>
                    <i className={`${m.icon} leading-none`} />
                  </span>
                  <div className="min-w-0 flex-1" data-no-i18n>
                    <div className="text-[12px] leading-snug text-slate-700">
                      <b>{meId && l.user_id === meId ? (en ? 'You' : 'Anda') : l.user_name || 'System'}</b> {actionVerb(l.action, en)} {entityLabel(l.table_name, en)}
                    </div>
                    {recordText(l) && <div className="truncate text-[11.5px] font-semibold text-slate-800">{recordText(l)}</div>}
                    <div className="text-[10.5px] text-slate-400">{timeAgo(l.created_at, en)}</div>
                  </div>
                  {isNew && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                </div>
              );
            })}
          </div>
          {isSuperuser && (
            <Link href="/dashboard/audit-log" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-3.5 py-2.5 text-center text-[12px] font-semibold text-brand-500 hover:bg-slate-50">
              {en ? 'View full audit log' : 'Lihat seluruh log audit'} →
            </Link>
          )}
        </div>
      )}
      {open && mobile && mounted && createPortal(
        <div role="dialog" aria-modal="true" ref={popRef} className="ab-pop fixed inset-0 z-[1000] flex flex-col bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
            <span className="text-[12px] font-bold text-slate-800">{en ? 'Recent activity' : 'Aktivitas terbaru'}</span>
            <span className="flex items-center gap-3">
              <button type="button" onClick={markRead} className="text-[11px] font-medium text-brand-500 hover:underline">{en ? 'Mark all as read' : 'Tandai sudah dibaca'}</button>
              {mobile && (
                <button type="button" onClick={() => { markRead(); setOpen(false); }} aria-label={en ? 'Close' : 'Tutup'} className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200">
                  <i className="fi fi-rr-cross-small text-[18px] leading-none" />
                </button>
              )}
            </span>
          </div>
          <div className={`${mobile ? 'min-h-0 flex-1' : 'max-h-[380px]'} overflow-y-auto p-1.5`}>
            {logs.length === 0 && <div className="px-3 py-8 text-center text-[12px] text-slate-400">{en ? 'No activity yet' : 'Belum ada aktivitas'}</div>}
            {logs.map((l) => {
              const m = ACTION_META[l.action];
              const isNew = Date.parse(l.created_at) > seen && l.user_id !== meId;
              return (
                <div key={l.id} className="flex gap-2.5 rounded-lg px-2.5 py-2 hover:bg-slate-50">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] text-white" style={{ background: m.color }}>
                    <i className={`${m.icon} leading-none`} />
                  </span>
                  <div className="min-w-0 flex-1" data-no-i18n>
                    <div className="text-[12px] leading-snug text-slate-700">
                      <b>{meId && l.user_id === meId ? (en ? 'You' : 'Anda') : l.user_name || 'System'}</b> {actionVerb(l.action, en)} {entityLabel(l.table_name, en)}
                    </div>
                    {recordText(l) && <div className="truncate text-[11.5px] font-semibold text-slate-800">{recordText(l)}</div>}
                    <div className="text-[10.5px] text-slate-400">{timeAgo(l.created_at, en)}</div>
                  </div>
                  {isNew && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                </div>
              );
            })}
          </div>
          {isSuperuser && (
            <Link href="/dashboard/audit-log" onClick={() => setOpen(false)} className="block border-t border-slate-100 px-3.5 py-2.5 text-center text-[12px] font-semibold text-brand-500 hover:bg-slate-50">
              {en ? 'View full audit log' : 'Lihat seluruh log audit'} →
            </Link>
          )}
        </div>,
        document.body
      )}

      {mounted && open && !mobile && prev && createPortal(
        <div className="ab-prev" data-no-i18n style={{ position: 'fixed', top: prev.y, left: prev.x, transform: prev.right ? undefined : 'translateX(-100%)', width: 260, zIndex: 720, pointerEvents: 'none' }}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-600 text-[13px] font-bold uppercase text-white">{(prev.l.user_name || 'S').trim().charAt(0)}</span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-bold text-slate-800">{meId && prev.l.user_id === meId ? (en ? 'You' : 'Anda') : prev.l.user_name || 'System'}</div>
              <div className="text-[11px] text-slate-500">{new Date(prev.l.created_at).toLocaleString(en ? 'en-GB' : 'id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-[12.5px] text-slate-700">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: ACTION_META[prev.l.action].color }} />
            <span>{actionVerb(prev.l.action, en)} <b>{entityLabel(prev.l.table_name, en)}</b></span>
          </div>
          {recordText(prev.l) && <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[12px] font-semibold leading-snug text-slate-800">{recordText(prev.l)}</div>}
          <div className="mt-2 text-[10.5px] text-slate-400">{timeAgo(prev.l.created_at, en)}</div>
        </div>,
        document.body
      )}

      {mounted && toast && createPortal(
        <div className="ai-wrap" role="status" aria-live="polite">
          <div key={toast.key} className={`ai-card${leaving ? ' ai-leave' : ''}`} data-no-i18n>
            <span className="ai-ic" style={{ background: toast.color }}><i className={`${toast.icon} leading-none`} /></span>
            <span className="ai-txt">
              <span className="ai-line"><b>{toast.who}</b> {toast.text}</span>
              {toast.label && <span className="ai-sub">{toast.label}</span>}
            </span>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

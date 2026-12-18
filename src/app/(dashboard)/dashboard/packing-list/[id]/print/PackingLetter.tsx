'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '@/components/I18nProvider';
import { PACKAGE_TYPE_ID, packageSummary } from '@/lib/packing';

type Lang = 'id' | 'en';
type Row = { no: number; sku: string; name: string; uom: string; package_type: string; packages: number; units: string; qty: string; nw: number; gw: number; l: string; w: string; h: string; cbm: number; remarks: string };

const T = {
  id: { title: 'Packing List', to: 'Kepada Yth,', ship: 'Alamat Pengiriman', no: 'No. Packing List', so: 'No. Sales Order', project: 'Proyek', date: 'Tanggal', up: 'Kontak', phone: 'Telp',
    cols: ['No', 'Kode', 'Barang', 'Kemasan', 'Qty', 'Berat Bersih\n(Kg)', 'Berat Kotor\n(Kg)', 'Dimensi\nP x L x T (cm)'], tPk: 'Total Jumlah Kemasan', tNw: 'Total Berat Bersih', tGw: 'Total Berat Kotor', tCbm: 'Total Volume (Total CBM)', inv: 'No. Invoice', note2: 'Packing List ini tidak memuat harga. Data harus sesuai dengan Commercial Invoice dan B/L / AWB.', notes: 'Catatan', packedBy: 'Dikemas oleh',
    sig: ['Disiapkan (Packing)', 'Diperiksa (Gudang)', 'Pengirim / Ekspedisi', 'Diterima Oleh'], sigName: 'Nama & Tanda Tangan', note1: 'Mohon periksa jumlah dan kondisi barang saat diterima. Keberatan atas kekurangan atau kerusakan barang harap disampaikan paling lambat 2 x 24 jam.', page: (a: number | string, b: number | string) => `hal. ${a} dari ${b}` },
  en: { title: 'Packing List', to: 'To,', ship: 'Ship To', no: 'Packing List No.', so: 'Sales Order No.', project: 'Project', date: 'Date', up: 'Contact', phone: 'Phone',
    cols: ['No', 'Code', 'Item', 'Package', 'Qty', 'Net Weight\n(Kg)', 'Gross Weight\n(Kg)', 'Dimension\nL x W x H (cm)'], tPk: 'Total Packages', tNw: 'Total Net Weight', tGw: 'Total Gross Weight', tCbm: 'Total Volume (Total CBM)', inv: 'Invoice No.', note2: 'This packing list contains no prices. Data must match the Commercial Invoice and B/L / AWB.', notes: 'Notes', packedBy: 'Packed by',
    sig: ['Prepared (Packing)', 'Checked (Warehouse)', 'Carrier / Courier', 'Received By'], sigName: 'Name & Signature', note1: 'Please check the quantity and condition of the goods upon receipt. Claims for shortage or damage must be submitted within 2 x 24 hours.', page: (a: number | string, b: number | string) => `page ${a} of ${b}` },
} as const;

const NAVY = '#1a237e';

// Kolom tabel barang. No dan Barang selalu tampil; sisanya bisa dicentang / tidak di panel kiri.
const COLS: { k: string; i: number; w?: string; lock?: boolean }[] = [
  { k: 'no', i: 0, w: '5%', lock: true },
  { k: 'sku', i: 1, w: '12%' },
  { k: 'name', i: 2, lock: true },
  { k: 'pkg', i: 3, w: '11%' },
  { k: 'qty', i: 4, w: '11%' },
  { k: 'nw', i: 5, w: '10%' },
  { k: 'gw', i: 6, w: '10%' },
  { k: 'dim', i: 7, w: '15%' },
];

// Pratinjau cetak Packing List: panel isian di kiri + halaman A4 (paginasi seperti Word) di kanan, sama seperti Quotation.
export default function PackingLetter(p: {
  packingId: string; docNo: string; dateIso: string; soNo: string; project: string; company: string; contact: string; phone: string;
  shipTo: string; packedBy: string; notes: string; invoiceNo?: string; rows: Row[];
}) {
  const key = `packing-print-v2-${p.packingId}`;
  const dash: Lang = useLang() === 'en' ? 'en' : 'id'; // bahasa antarmuka (panel kiri) mengikuti dashboard
  const [lang, setLang] = useState<Lang>(dash); // bahasa isi surat: pilihan terpisah, awalnya sama dengan dashboard
  const attn = p.contact, phone = p.phone, shipTo = p.shipTo; // hanya lihat; yang bisa diisi hanya Catatan
  const [notes, setNotes] = useState(p.notes);
  const [hidden, setHidden] = useState<string[]>([]); // kolom yang disembunyikan
  const show = (k: string) => !hidden.includes(k);

  useEffect(() => {
    try {
      const l = localStorage.getItem('packing-print-lang'); if (l === 'en' || l === 'id') setLang(l);
      const s = JSON.parse(localStorage.getItem(key) || 'null');
      if (!s) return;
      if (typeof s.notes === 'string') setNotes(s.notes);
      if (Array.isArray(s.hidden)) setHidden(s.hidden.filter((k: unknown) => typeof k === 'string' && COLS.some((c) => c.k === k && !c.lock)));
    } catch {}
  }, [key]);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify({ notes, hidden })); } catch {}
  }, [key, notes, hidden]);
  function sw(l: Lang) { setLang(l); try { localStorage.setItem('packing-print-lang', l); } catch {} }
  function reset() { setNotes(p.notes); setHidden([]); }
  function toggleCol(k: string) { setHidden((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k])); }

  const t = T[lang];
  const tu = T[dash];
  const f = (n: number, d = 2) => (n ? n.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 0, maximumFractionDigits: d }) : '-');
  const tNw = p.rows.reduce((s, r) => s + r.nw, 0);
  const tGw = p.rows.reduce((s, r) => s + r.gw, 0);
  const tCbm = p.rows.reduce((s, r) => s + r.cbm, 0);
  const pkTotal = packageSummary(p.rows.map((r) => ({ package_type: r.package_type, packages: r.packages })), lang);
  const date = new Date(p.dateIso + 'T00:00:00').toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const inputCls = 'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-[13px] font-normal text-slate-800';
  const roCls = inputCls + ' bg-slate-100 text-slate-500';

  const Head = () => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 8, borderBottom: '2px solid #000', marginBottom: 14 }}>
      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color: NAVY, letterSpacing: '-0.3px', lineHeight: 1.1 }}>PT Fanosindo Internusa</div>
        <div style={{ fontSize: 9.5, color: '#555', marginTop: 4, lineHeight: 1.5 }}>
          Komplek Rukan Permata Ancol<br />Jl. R.E. Martadinata Blok C no 10, Pademangan<br />Jakarta Utara - Indonesia
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-fanos.png" alt="FANOS" style={{ height: 40 }} />
    </div>
  );

  // ---- Blok isi dokumen (dipecah per halaman) ----
  type Block = { kind: 'blk' | 'row'; node: React.ReactNode };
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const blocks: Block[] = useMemo(() => {
    if (!mounted) return [];
    const out: Block[] = [];
    const meta: string[][] = [[t.no, p.docNo], [t.date, date], [t.so, p.soNo], ...(p.invoiceNo ? [[t.inv, p.invoiceNo]] : []), ...(p.project ? [[t.project, p.project]] : [])];
    out.push({ kind: 'blk', node: (
      <div>
        <div style={{ textAlign: 'center', fontSize: 15, fontWeight: 700, textDecoration: 'underline', letterSpacing: '1.5px', margin: '8px 0 14px' }}>{t.title}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div>{t.to}</div>
            <div style={{ fontWeight: 700, textDecoration: 'underline' }}>{p.company}</div>
            {attn && <div>{attn}</div>}
            {phone && <div>{phone}</div>}
            <div style={{ marginTop: 6, fontWeight: 600 }}>{t.ship}:</div>
            <div style={{ whiteSpace: 'pre-line' }}>{shipTo || '-'}</div>
          </div>
          <table style={{ fontSize: 10.5, borderCollapse: 'collapse', alignSelf: 'flex-start' }}>
            <tbody>
              {meta.map(([k, v]) => (
                <tr key={k}><td style={{ padding: '1px 8px 1px 0', color: '#555', verticalAlign: 'top' }}>{k}</td><td style={{ padding: '1px 0', fontWeight: 600 }}>: {v}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ height: 12 }} />
      </div>
    ) });
    p.rows.forEach((r) => out.push({ kind: 'row', node: (
      <tr key={`r${r.no}`}>
        <td style={{ textAlign: 'center' }}>{r.no}</td>
        {show('sku') && <td>{r.sku}</td>}
        <td>{r.name}{r.remarks ? <div style={{ fontSize: 7.5, color: '#666' }}>{r.remarks}</div> : null}</td>
        {show('pkg') && <td style={{ textAlign: 'center' }}>{f(r.packages)} {lang === 'id' ? PACKAGE_TYPE_ID[r.package_type] ?? r.package_type : r.package_type}</td>}
        {show('qty') && <td style={{ textAlign: 'center' }}>{r.qty} {r.uom}</td>}
        {show('nw') && <td style={{ textAlign: 'center' }}>{f(r.nw)}</td>}
        {show('gw') && <td style={{ textAlign: 'center' }}>{f(r.gw)}</td>}
        {show('dim') && <td style={{ textAlign: 'center' }}>{r.l} x {r.w} x {r.h}<div style={{ fontSize: 7.5, color: '#555' }}>{r.cbm.toFixed(3)} CBM</div></td>}
      </tr>
    ) }));
    out.push({ kind: 'blk', node: (
      <div style={{ marginTop: 12, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
        <div style={{ flex: 1, minWidth: 0, fontSize: 9, color: '#555', lineHeight: 1.45 }}>
          <div>{t.note1}</div>
          <div style={{ marginTop: 3 }}>{t.note2}</div>
        </div>
        <table style={{ fontSize: 10.5, borderCollapse: 'collapse', flexShrink: 0 }}>
          <tbody>
            {([[t.tPk, pkTotal, 'pkg'], [t.tNw, `${f(tNw)} kg`, 'nw'], [t.tGw, `${f(tGw)} kg`, 'gw'], [t.tCbm, `${tCbm.toFixed(3)} CBM`, 'dim']] as string[][]).filter((x) => show(x[2])).map(([k, v]) => (
              <tr key={k}><td style={{ padding: '2px 14px 2px 0', color: '#333' }}>{k}</td><td style={{ padding: '2px 0', fontWeight: 700 }}>: {v}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    ) });
    out.push({ kind: 'blk', node: (
      <div style={{ marginTop: 10, fontSize: 10.5 }}>
        <div style={{ fontWeight: 700 }}>{t.notes}:</div>
        <div style={{ marginTop: 3, minHeight: 52, border: '1px solid #9ca3af', borderRadius: 3, padding: '5px 7px', whiteSpace: 'pre-line' }}>{notes}</div>
      </div>
    ) });
    out.push({ kind: 'blk', node: (
      <div style={{ marginTop: 18, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        {t.sig.map((s) => (
          <div key={s} style={{ textAlign: 'center', fontSize: 10 }}>
            <div style={{ fontWeight: 600 }}>{s}</div>
            <div style={{ height: 60 }} />
            <div style={{ borderTop: '1px solid #000', paddingTop: 3, fontSize: 9, color: '#555' }}>{t.sigName}</div>
          </div>
        ))}
      </div>
    ) });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, lang, hidden, attn, phone, shipTo, notes, p.rows, p.company, p.docNo, p.soNo, p.project, p.invoiceNo, date]);

  // ---- Paginasi: ukur tiap blok lalu isi halaman A4 satu per satu ----
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][]>([]);
  const computePages = () => {
    const root = measureRef.current;
    if (!root) return;
    const probe = root.querySelector<HTMLElement>('[data-probe]');
    const headEl = root.querySelector<HTMLElement>('[data-head]');
    const theadEl = root.querySelector<HTMLElement>('[data-thead]');
    if (!probe || !headEl || !theadEl) return;
    const pageH = probe.offsetHeight;
    if (!pageH || !theadEl.offsetHeight || window.matchMedia('print').matches) return;
    const mm = pageH / 297;
    const cap = pageH - mm * (12 + 20) - headEl.offsetHeight - 14;
    const theadH = theadEl.offsetHeight;
    const hs = blocks.map((_, i) => root.querySelector<HTMLElement>(`[data-m="${i}"]`)?.getBoundingClientRect().height ?? 0);
    const res: number[][] = [];
    let cur: number[] = [];
    let used = 0;
    const need = (i: number, list: number[]) => hs[i] + (blocks[i].kind === 'row' && (list.length === 0 || blocks[list[list.length - 1]].kind !== 'row') ? theadH : 0);
    for (let i = 0; i < blocks.length; i++) {
      let h = need(i, cur);
      if (cur.length > 0 && used + h > cap) { res.push(cur); cur = []; used = 0; h = need(i, cur); }
      cur.push(i); used += h;
    }
    if (cur.length) res.push(cur);
    setPages((prev) => (JSON.stringify(prev) === JSON.stringify(res) ? prev : res));
  };
  useLayoutEffect(() => { computePages(); });
  useEffect(() => {
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
    fonts?.ready.then(() => computePages());
    const el = measureRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => computePages());
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Skala pratinjau mengikuti ukuran panel kanan (satu halaman pas, seperti pratinjau PDF).
  const rightRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = rightRef.current;
    if (!el) return;
    const upd = () => setScale(Math.min(1, Math.max(0.25, 0.9 * Math.min((el.clientWidth - 32) / 794, (el.clientHeight - 32) / 1123))));
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const visCols = COLS.filter((c) => c.lock || show(c.k));
  const colgroup = (
    <colgroup>{visCols.map((c) => <col key={c.k} style={c.w ? { width: c.w } : undefined} />)}</colgroup>
  );
  const theadNode = (ref?: boolean) => (
    <thead {...(ref ? { 'data-thead': '' } : {})}><tr>{visCols.map((c) => <th key={c.k}>{t.cols[c.i].split('\n').map((x, i) => (i ? <span key={i}><br />{x}</span> : x))}</th>)}</tr></thead>
  );
  const totalPages = Math.max(1, pages.length);
  const en = dash === 'en';
  const ui = (id: string, e: string) => (en ? e : id);

  const [zoomMul, setZoomMul] = useState(1);
  const ZMIN = 0.5, ZMAX = 4;
  const zoomRef = useRef(1);
  zoomRef.current = zoomMul;
  const keep = useRef<{ fx: number; fy: number } | null>(null);
  const applyZoom = (next: number) => {
    const el = rightRef.current;
    const z = Math.min(ZMAX, Math.max(ZMIN, Math.round(next * 100) / 100));
    if (el && z !== zoomRef.current) keep.current = { fx: (el.scrollLeft + el.clientWidth / 2) / Math.max(1, el.scrollWidth), fy: (el.scrollTop + el.clientHeight / 2) / Math.max(1, el.scrollHeight) };
    setZoomMul(z);
  };
  useLayoutEffect(() => {
    const el = rightRef.current, k = keep.current;
    if (!el || !k) return;
    el.scrollLeft = k.fx * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = k.fy * el.scrollHeight - el.clientHeight / 2;
    keep.current = null;
  }, [zoomMul]);
  useEffect(() => {
    const el = rightRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      applyZoom(zoomRef.current * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pan = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  const [cur, setCur] = useState(0);
  const [curText, setCurText] = useState('1');
  const curSafe = Math.min(cur, totalPages - 1);
  useEffect(() => { setCurText(String(curSafe + 1)); }, [curSafe]);
  const goto = (n: number) => setCur(Math.min(totalPages - 1, Math.max(0, n)));

  return (
    <div className="ql pl" style={{ fontFamily: "'Outfit', 'Segoe UI', Arial, sans-serif" }}>
      <style>{`
        .pl .ql-page table.items, .pl .ql-m table.items { font-size: 8px; }
        .pl .ql-page table.items th, .pl .ql-m table.items th { padding: 4px 3px; font-size: 7.5px; white-space: normal; line-height: 1.25; }
        .pl .ql-page table.items td, .pl .ql-m table.items td { padding: 4px 4px; }
        .pl .ql-page table.items tr, .pl .ql-m table.items tr { break-inside: avoid; }
      `}</style>

      <div className="ql-left print:hidden" data-no-cards data-no-i18n>
        <div className="ql-left-bar">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 text-sm font-semibold" title={ui('Bahasa isi surat', 'Document language')}>
              {(['id', 'en'] as Lang[]).map((l) => (
                <button key={l} type="button" onClick={() => sw(l)} className={`px-3 py-1.5 ${lang === l ? 'bg-brand-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>{l === 'id' ? 'Indonesia' : 'English'}</button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={reset} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50">{ui('Reset Default', 'Reset')}</button>
              <button type="button" onClick={() => window.print()} className="rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600">🖨️ {ui('Cetak', 'Print')}</button>
            </div>
          </div>
        </div>
        <div className="ql-left-body">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">{ui('Dokumen', 'Document')}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-[11px] font-semibold uppercase text-slate-500">{tu.no}<input value={p.docNo} readOnly className={roCls} /></label>
            <label className="text-[11px] font-semibold uppercase text-slate-500">{tu.so}<input value={p.soNo} readOnly className={roCls} /></label>
          </div>
          <label className="mt-3 block text-[11px] font-semibold uppercase text-slate-500">{tu.project}<input value={p.project || '-'} readOnly className={roCls} /></label>

          <div className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">{ui('Penerima & Pengiriman', 'Recipient & Shipping')}</div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500">{ui('Perusahaan', 'Company')}<input value={p.company} readOnly className={roCls} /></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-[11px] font-semibold uppercase text-slate-500">{tu.up} ({ui('Nama', 'Name')})<input value={attn} readOnly className={roCls} /></label>
            <label className="text-[11px] font-semibold uppercase text-slate-500">{tu.phone}<input value={phone} readOnly className={roCls} /></label>
          </div>
          <label className="mt-3 block text-[11px] font-semibold uppercase text-slate-500">{tu.ship}
            <textarea value={shipTo} readOnly rows={3} className={roCls} /></label>

          <div className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wide text-slate-400">{ui('Kolom yang ditampilkan', 'Columns to show')}</div>
          <div className="grid gap-x-3 gap-y-1.5 sm:grid-cols-2">
            {COLS.map((c) => (
              <label key={c.k} className={`flex items-center gap-2 text-[13px] ${c.lock ? 'text-slate-400' : 'cursor-pointer text-slate-700'}`}>
                <input type="checkbox" checked={c.lock || show(c.k)} disabled={c.lock} onChange={() => toggleCol(c.k)} className="h-4 w-4 accent-brand-500" />
                {tu.cols[c.i].replace('\n', ' ')}
              </label>
            ))}
          </div>

          <label className="mt-4 block text-[11px] font-semibold uppercase text-slate-500">{tu.notes}
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={inputCls} /></label>
        </div>
      </div>

      <div className="ql-right" data-no-cards data-no-i18n>
        <div
          className={`ql-stage${zoomMul > 1 ? ' ql-pannable' : ''}`}
          ref={rightRef}
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse' || e.button !== 0 || !rightRef.current) return;
            pan.current = { x: e.clientX, y: e.clientY, l: rightRef.current.scrollLeft, t: rightRef.current.scrollTop };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const g = pan.current, el = rightRef.current;
            if (!g || !el) return;
            el.scrollLeft = g.l - (e.clientX - g.x);
            el.scrollTop = g.t - (e.clientY - g.y);
          }}
          onPointerUp={() => { pan.current = null; }}
          onPointerCancel={() => { pan.current = null; }}
          onDoubleClick={() => applyZoom(1)}
        >
          <div className="ql-pages" style={{ zoom: scale * zoomMul }}>
            {pages.map((rawIdxs, pi) => {
              const idxs = rawIdxs.filter((bi) => bi < blocks.length);
              const groups: { row: boolean; items: number[] }[] = [];
              idxs.forEach((bi) => {
                const row = blocks[bi].kind === 'row';
                const last = groups[groups.length - 1];
                if (last && last.row && row) last.items.push(bi);
                else groups.push({ row, items: [bi] });
              });
              return (
                <section key={pi} className={`ql-page paper${pi === curSafe ? '' : ' ql-hidden'}`}>
                  <Head />
                  {groups.map((g, gi) =>
                    g.row ? (
                      <table key={gi} className="items">
                        {colgroup}
                        {theadNode()}
                        <tbody>{g.items.map((bi) => blocks[bi].node)}</tbody>
                      </table>
                    ) : (
                      <div key={gi}>{g.items.map((bi) => <div key={bi} style={{ display: 'flow-root' }}>{blocks[bi].node}</div>)}</div>
                    )
                  )}
                  <div className="ql-foot"><span>PT Fanosindo Internusa — Lighting &amp; Electrical Consultant</span><span>{p.docNo} | {t.page(pi + 1, totalPages)}</span></div>
                </section>
              );
            })}
          </div>
        </div>
        <div className="ql-zoom print:hidden">
          <button type="button" onClick={() => applyZoom(zoomMul / 1.25)} disabled={zoomMul <= ZMIN} aria-label={ui('Perkecil', 'Zoom out')} title={ui('Perkecil', 'Zoom out')}>−</button>
          <button type="button" className="ql-zoom-val" onClick={() => applyZoom(1)} title={ui('Kembali ke ukuran pas', 'Back to fit size')}>{Math.round(zoomMul * 100)}%</button>
          <button type="button" onClick={() => applyZoom(zoomMul * 1.25)} disabled={zoomMul >= ZMAX} aria-label={ui('Perbesar', 'Zoom in')} title={ui('Perbesar (Ctrl + scroll)', 'Zoom in (Ctrl + scroll)')}>+</button>
        </div>
        <div className="ql-pager print:hidden">
          <button type="button" onClick={() => goto(0)} disabled={curSafe === 0} aria-label={ui('Halaman pertama', 'First page')}>«</button>
          <button type="button" onClick={() => goto(curSafe - 1)} disabled={curSafe === 0} aria-label={ui('Sebelumnya', 'Previous')}>‹</button>
          <input
            value={curText}
            inputMode="numeric"
            onChange={(e) => setCurText(e.target.value.replace(/\D/g, ''))}
            onBlur={() => goto((parseInt(curText, 10) || 1) - 1)}
            onKeyDown={(e) => { if (e.key === 'Enter') goto((parseInt(curText, 10) || 1) - 1); }}
            aria-label={ui('Nomor halaman', 'Page number')}
          />
          <span>/ {totalPages}</span>
          <button type="button" onClick={() => goto(curSafe + 1)} disabled={curSafe >= totalPages - 1} aria-label={ui('Berikutnya', 'Next')}>›</button>
          <button type="button" onClick={() => goto(totalPages - 1)} disabled={curSafe >= totalPages - 1} aria-label={ui('Halaman terakhir', 'Last page')}>»</button>
        </div>
      </div>

      {mounted && (
        <div ref={measureRef} className="ql-m" aria-hidden style={{ position: 'absolute', left: -99999, top: 0, visibility: 'hidden', pointerEvents: 'none' }} data-no-cards data-no-i18n>
          <div data-probe style={{ position: 'absolute', width: 1, height: '297mm' }} />
          <div data-head style={{ display: 'flow-root' }}><Head /></div>
          <table className="items">{colgroup}{theadNode(true)}</table>
          {blocks.map((b, i) =>
            b.kind === 'row' ? (
              <table key={i} className="items" data-m={i}>{colgroup}<tbody>{b.node}</tbody></table>
            ) : (
              <div key={i} data-m={i} style={{ display: 'flow-root' }}>{b.node}</div>
            )
          )}
        </div>
      )}
    </div>
  );
}

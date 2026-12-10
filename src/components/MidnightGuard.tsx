'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { DAY_COOKIE, DRAFT_KEY, msToMidnightWIB, wibDay } from '@/lib/wib';

const WARN_MS = 10 * 60 * 1000;
const FIELD_SEL = '.modal input:not([type=password]):not([type=file]):not([type=hidden]), .modal textarea, .modal select';

const readDay = () => {
  const m = document.cookie.match(new RegExp('(?:^|; )' + DAY_COOKIE + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
};

function saveDraft() {
  try {
    const fields = Array.from(document.querySelectorAll<HTMLInputElement>(FIELD_SEL));
    if (!fields.length) return;
    const values = fields.map((f) => ({ t: f.type, v: f.value, c: f.checked }));
    if (!values.some((x) => x.v || x.c)) return;
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ path: location.pathname + location.search, ts: Date.now(), values }));
  } catch {}
}

// Sesi berakhir tiap 00:00 WIB: peringatan 10 menit sebelumnya, lalu logout otomatis (isian form disimpan sebagai draf).
export default function MidnightGuard() {
  const [left, setLeft] = useState<number | null>(null);
  const [restored, setRestored] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const loginDay = readDay() ?? wibDay();
    let out = false;
    const tick = async () => {
      if (out) return;
      const ms = msToMidnightWIB();
      if (wibDay() !== loginDay) {
        out = true;
        saveDraft();
        await createClient().auth.signOut();
        window.location.href = '/login?reason=midnight';
        return;
      }
      setLeft(ms <= WARN_MS ? ms : null);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // Pulihkan draf setelah login ulang (hanya bila halaman & jumlah kolom sama).
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(DRAFT_KEY); } catch {}
    if (!raw) return;
    try {
      const d = JSON.parse(raw) as { path: string; ts: number; values: { t: string; v: string; c: boolean }[] };
      if (d.path !== location.pathname + location.search) return;
      if (Date.now() - d.ts > 12 * 3600 * 1000) { localStorage.removeItem(DRAFT_KEY); return; }
      const t = setTimeout(() => {
        const fields = Array.from(document.querySelectorAll<HTMLInputElement>(FIELD_SEL));
        localStorage.removeItem(DRAFT_KEY);
        if (fields.length !== d.values.length) { setRestored('Draf sebelumnya tidak bisa dipulihkan otomatis karena susunan form berbeda.'); return; }
        fields.forEach((f, i) => {
          const s = d.values[i];
          if (f.type === 'checkbox' || f.type === 'radio') { if (f.checked !== s.c) f.click(); return; }
          if (f.value === s.v || f.type === 'date' && !s.v) return;
          const proto = f instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : f instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
          Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(f, s.v);
          f.dispatchEvent(new Event('input', { bubbles: true }));
          f.dispatchEvent(new Event('change', { bubbles: true }));
        });
        setRestored('Draf form sebelum sesi berakhir telah dipulihkan. Mohon periksa kembali sebelum menyimpan.');
      }, 1800);
      return () => clearTimeout(t);
    } catch {}
  }, [pathname]);

  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(() => setRestored(null), 8000);
    return () => clearTimeout(t);
  }, [restored]);

  const mm = left !== null ? String(Math.floor(left / 60000)).padStart(2, '0') : '';
  const ss = left !== null ? String(Math.floor((left % 60000) / 1000)).padStart(2, '0') : '';
  const box = 'fixed left-1/2 z-[3500] -translate-x-1/2 rounded-xl px-4 py-2.5 text-[12.5px] font-semibold shadow-2xl';
  return (
    <>
      {left !== null && (
        <div role="alert" className={`${box} bottom-5 bg-amber-500 text-white`}>
          <i className="fi fi-rr-clock mr-2" /><span>{`Sesi berakhir pukul 00:00 WIB (${mm}:${ss} lagi). Simpan pekerjaan Anda.`}</span>
        </div>
      )}
      {restored && <div role="status" className={`${box} top-5 bg-brand-500 text-white`}>{restored}</div>}
    </>
  );
}

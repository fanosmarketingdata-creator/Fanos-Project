'use client';

import { useEffect, useState } from 'react';

// Menyambung layar sambutan login ke dashboard: tampilan yang sama muncul sekejap lalu cahaya dan layar memudar bersamaan (0,5 detik) hingga dashboard terlihat.
type WF = { name: string; lang: string; wo: string };

// Dibaca SINKRON saat render pertama (bukan di useEffect) agar layar sambutan sudah menutupi dashboard sejak frame pertama.
// Bila dibaca di useEffect, dashboard sempat tampil satu-dua frame (terasa di HP) sebelum layar sambutan muncul.
function readFlag(): WF | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem('fanos_welcome_fade');
    if (!raw) return null;
    const j = JSON.parse(raw);
    // lanjutkan animasi dari fase layar login (bukan mulai ulang); dihitung sekali
    return { name: j.name, lang: j.lang, wo: `-${Math.max(0, (Date.now() - (j.t || Date.now())) / 1000).toFixed(3)}s` };
  } catch { return null; }
}

export default function WelcomeFade() {
  const [go, setGo] = useState(false);
  const [d, setD] = useState<WF | null>(readFlag);
  useEffect(() => {
    if (!d) return;
    try { sessionStorage.removeItem('fanos_welcome_fade'); } catch {}
    // Layar sambutan bertahan sampai kerangka pemuatan (skeleton) hilang, lalu memudar 0,5 detik.
    const t0 = Date.now();
    let t2: ReturnType<typeof setTimeout>;
    const iv = setInterval(() => {
      if (document.querySelector('.sk-wrap') && Date.now() - t0 < 8000) return;
      clearInterval(iv);
      setGo(true);
      t2 = setTimeout(() => setD(null), 600);
    }, 60);
    return () => { clearInterval(iv); clearTimeout(t2); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!d) return null;
  const en = d.lang === 'en';
  return (
    <div className={`login-page wf-wrap${go ? ' wf-go' : ''}`} aria-hidden="true" data-no-i18n style={{ ['--wo' as string]: d.wo }}>
      <div className="login-welcome">
        <div className="login-welcome-glow"><i /><i /><i /></div>
        <svg className="fl-logo" viewBox="0 0 1848 1853">
          <g transform="rotate(-90 921 450)"><circle className="fl-r fl-r1" pathLength="1" cx="921" cy="450" r="390" /></g>
          <g transform="rotate(-90 1395 925)"><circle className="fl-r fl-r2" pathLength="1" cx="1395" cy="925" r="390" /></g>
          <g transform="rotate(-90 921 1400)"><circle className="fl-r fl-r3" pathLength="1" cx="921" cy="1400" r="390" /></g>
          <g transform="rotate(-90 445 925)"><circle className="fl-r fl-r4" pathLength="1" cx="445" cy="925" r="390" /></g>
          <circle className="fl-dot" cx="921" cy="927" r="102" />
        </svg>
        <div className="login-welcome-hi">{en ? 'Hi' : 'Hai'}, {d.name}</div>
        <div className="login-welcome-sub">{en ? "You're in. Opening your workspace..." : 'Berhasil masuk. Membuka dashboard Anda...'}</div>
        <div className="login-welcome-bar"><span /></div>
      </div>
    </div>
  );
}

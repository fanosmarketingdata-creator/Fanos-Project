'use client';

import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

export type SourceOption = { id: string; label: string; icon: string };

// Pop-up pilihan sumber dokumen saat menekan tombol "New": 1 box besar berisi 2 box (ikon di atas, teks di bawah).
export default function SourceChoice({ title = 'Pilih Sumber Data', options, onPick, onClose }: {
  title?: string; options: SourceOption[]; onPick: (id: string) => void; onClose: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const close = (after: () => void) => { setClosing(true); setTimeout(after, 160); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close(onClose);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className={`sc-back fixed inset-0 z-[3000] flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-sm${closing ? ' sc-out' : ''}`} onMouseDown={() => close(onClose)}>
      <div className="sc-box w-full max-w-[380px] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="mb-3 flex items-center justify-between px-1 text-[13px] font-bold text-slate-700">
          <span>{title}</span>
          <button type="button" aria-label="Close" onClick={() => close(onClose)} className="text-slate-400 hover:text-slate-600"><i className="fi fi-rr-cross-small" /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {options.map((o, i) => (
            <button
              key={o.id}
              type="button"
              onClick={() => close(() => onPick(o.id))}
              style={{ animationDelay: `${90 + i * 70}ms` }}
              className="sc-opt flex flex-col items-center justify-center gap-2.5 rounded-xl border border-slate-200 px-3 py-6 text-center text-[12px] font-semibold text-slate-600 transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-500"
            >
              <i className={`${o.icon} text-[28px] leading-none`} />
              <span>{o.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

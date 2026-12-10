'use client';

import { useEffect } from 'react';

// Tooltip global: menggantikan tooltip bawaan browser untuk SEMUA elemen ber-atribut title (atau data-tt).
// Atribut title dipindah ke data-tt saat disorot supaya tooltip bawaan tidak ikut muncul.
// Tampilan & animasi: lihat .tt di globals.css (otomatis mengikuti dark/light mode).
export default function Tooltip() {
  useEffect(() => {
    const tip = document.createElement('div');
    tip.className = 'tt';
    tip.setAttribute('role', 'tooltip');
    const body = document.createElement('div');
    body.className = 'tt-body';
    const arrow = document.createElement('i');
    arrow.className = 'tt-arrow';
    tip.append(body, arrow);
    document.body.appendChild(tip);

    let cur: HTMLElement | null = null;
    let timer = 0;
    let wide = false;
    let via: 'bubble' | 'cursor' | null = null; // di mana tooltip sedang tampil
    // Bila kursor bernama (FigmaCursor) aktif, tooltip tampil dengan "morphing" pada tag nama kursor, bukan balon terpisah.
    const cursorLive = () => !!document.querySelector('.fc[data-live="true"]');
    const emit = (text: string | null) => window.dispatchEvent(new CustomEvent('fc-tip', { detail: text }));

    const place = (mx?: number) => {
      if (!cur) return;
      const r = cur.getBoundingClientRect();
      const w = tip.offsetWidth;
      const h = tip.offsetHeight;
      const ax = wide && mx !== undefined ? mx : r.left + r.width / 2;
      const left = Math.min(Math.max(ax - w / 2, 8), Math.max(8, window.innerWidth - w - 8));
      let top = r.top - h - 10;
      let side = 'top';
      if (top < 8) { top = r.bottom + 10; side = 'bottom'; }
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
      tip.dataset.side = side;
      arrow.style.left = `${Math.round(Math.min(Math.max(ax - left, 14), w - 14))}px`;
    };
    const hide = () => {
      window.clearTimeout(timer);
      tip.classList.remove('on');
      if (via === 'cursor') emit(null);
      via = null;
      cur = null;
    };

    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const t = e.target as Element | null;
      if (!t || !t.closest || t.closest('.tt')) return;
      let el = t.closest('[title],[data-tt]') as HTMLElement | null;
      // Tombol hanya-ikon tanpa title (mis. titik tiga, tutup) memakai aria-label sebagai tooltip.
      if (!el) {
        const ic = t.closest('button[aria-label], a[aria-label], [role="button"][aria-label]') as HTMLElement | null;
        if (ic && !(ic.textContent || '').trim() && !(ic as HTMLButtonElement).disabled) {
          ic.setAttribute('data-tt', ic.getAttribute('aria-label') || '');
          el = ic;
        }
      }
      // Teks daftar (kode, nama, kolom) yang terpotong "..." otomatis diberi tooltip berisi teks lengkap.
      if (!el) {
        const tr = t.closest('.client-card-main .name, .client-card-main .sub, .client-card-id, .client-card-meta .item .val') as HTMLElement | null;
        if (tr) {
          const target = (tr.closest('.client-card-id') as HTMLElement | null) ?? tr;
          if (target.scrollWidth > target.clientWidth + 1) {
            target.setAttribute('data-tt', (target.textContent || '').trim());
            target.setAttribute('data-tt-ellipsis', '');
            el = target;
          }
        }
      }
      if (!el) { if (cur) hide(); return; }
      // Elemen bertanda data-tt-ellipsis hanya diberi tooltip bila teksnya benar-benar terpotong (...).
      if (el.hasAttribute('data-tt-ellipsis') && el.scrollWidth <= el.clientWidth + 1) { if (cur) hide(); return; }
      if (el === cur) return;
      const native = el.getAttribute('title');
      if (native !== null) {
        if (native.trim()) el.setAttribute('data-tt', native);
        el.removeAttribute('title');
      }
      const text = el.getAttribute('data-tt');
      if (!text) { hide(); return; }
      window.clearTimeout(timer);
      cur = el;
      wide = el.getBoundingClientRect().width > 200;
      const delay = via ? 0 : 220;
      timer = window.setTimeout(() => {
        if (!cur) return;
        if (cursorLive()) {
          if (via === 'bubble') tip.classList.remove('on');
          via = 'cursor';
          emit(text);
          return;
        }
        if (via === 'cursor') emit(null);
        via = 'bubble';
        body.textContent = text;
        place(e.clientX);
        tip.classList.add('on');
      }, delay);
    };
    const out = (e: PointerEvent) => {
      if (cur && !cur.contains(e.relatedTarget as Node | null)) hide();
    };
    const move = (e: PointerEvent) => {
      if (!cur) return;
      if (!cur.isConnected) { hide(); return; }
      if (wide && via === 'bubble') place(e.clientX);
    };

    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', out);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('keydown', hide);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', out);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('keydown', hide);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
      window.clearTimeout(timer);
      tip.remove();
    };
  }, []);
  return null;
}

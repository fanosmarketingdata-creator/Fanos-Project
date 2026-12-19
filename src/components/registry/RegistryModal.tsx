'use client';

import { useEffect } from 'react';

function useEscape(onClose: () => void, full = false) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Modal layar penuh tidak menutup bila ada pop up lain di atasnya (mis. pemilih produk).
      if (full && document.querySelector('.modal-overlay:not(.modal-full-overlay)')) return;
      onClose();
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose, full]);
}

function useBodyLock() {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
}

// Modal form biru (showModal() di index.html).
export function FormModal({
  title,
  icon,
  onClose,
  footer,
  children,
  maxWidth,
  full,
}: {
  title: string;
  icon: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: number;
  full?: boolean;
}) {
  useEscape(onClose);
  useBodyLock();
  return (
    <div className={'modal-overlay' + (full ? ' modal-full-overlay' : '')} onClick={(e) => !full && e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (full ? ' modal-full' : '')} style={!full && maxWidth ? { maxWidth } : undefined}>
        <div className="modal-header">
          <h3>
            <i className={icon} /> {title}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>
        <div className="modal-body">{full ? <div className="modal-inner">{children}</div> : children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// Modal layar penuh (showModalFull() di index.html) — dipakai form tambah/edit & detail dokumen.
export function FullModal({
  title,
  icon,
  onClose,
  footer,
  children,
}: {
  title: string;
  icon: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  useEscape(onClose, true);
  useBodyLock();
  return (
    <div className="modal-overlay modal-full-overlay">
      <div className="modal modal-full" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h3>
            <i className={icon} /> {title}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-inner">{children}</div>
        </div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

// Modal detail (showModalDetail()).
export function DetailModal({ title, onClose, onEdit, children }: { title: string; onClose: () => void; onEdit?: () => void; children: React.ReactNode }) {
  useEscape(onClose);
  useBodyLock();
  return (
    <div className="modal-overlay modal-full-overlay">
      <div className="modal modal-full">
        <div className="modal-header">
          <h3>
            <i className="fa-solid fa-eye" /> {title}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>
        <div className="modal-body">
          <div className="modal-inner">{children}</div>
        </div>
        <div className="modal-footer">
          {onEdit && (
            <button type="button" className="btn btn-primary" onClick={onEdit}>
              <i className="fa-solid fa-pencil" /> Edit
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// Modal konfirmasi hapus merah (showDeleteConfirmation()).
export function DeleteModal({
  title,
  itemName,
  note,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  itemName: string;
  note?: string;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEscape(onClose);
  return (
    <div className="modal-overlay modal-delete" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3>
            <i className="fi fi-rr-trash" /> {title}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center', padding: 24 }}>
          <div className="modal-icon">
            <i className="fi fi-rr-trash" />
          </div>
          <div className="modal-title">Apakah Anda yakin ingin menghapus data ini?</div>
          <div className="modal-subtitle">Anda akan menghapus:</div>
          <div className="modal-item-id">{itemName}</div>
          {note && <div style={{ fontSize: 13, fontWeight: 600, color: '#dc2626', marginTop: 10 }}>{note}</div>}
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 12 }}>Tindakan ini tidak dapat dibatalkan.</div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
            <i className="fi fi-rr-trash" /> {busy ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Kartu info kecil di modal detail (dv2Card()).
export function DvCard({ icon, label, value, color, wide }: { icon: string; label: string; value: React.ReactNode; color?: string; wide?: boolean }) {
  return (
    <div className={`dv2-card${wide ? ' dv2-card-wide' : ''}`}>
      <div className="dv2-card-icon" style={color ? { background: `${color}1a`, color } : undefined}>
        <i className={icon} />
      </div>
      <div>
        <div className="dv2-card-label">{label}</div>
        <div className="dv2-card-value">{value}</div>
      </div>
    </div>
  );
}

// Field form (fv2-field).
export function FvField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="fv2-field">
      <label>
        {label} {required && <span className="req">*</span>}
      </label>
      {children}
    </div>
  );
}

// Modal konfirmasi aksi positif (Mark as Verified / Completed): biru atau hijau.
export function ConfirmModal({
  title,
  icon = 'fi fi-rr-badge-check',
  tone = 'blue',
  question,
  itemName,
  note,
  confirmLabel,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  icon?: string;
  tone?: 'blue' | 'green';
  question: string;
  itemName: string;
  note?: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEscape(onClose);
  return (
    <div className={`modal-overlay modal-delete modal-confirm modal-confirm-${tone}`} onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3>
            <i className={icon} /> {title}
          </h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">
            ✕
          </button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center', padding: 24 }}>
          <div className="modal-icon">
            <i className={icon} />
          </div>
          <div className="modal-title">{question}</div>
          <div className="modal-item-id">{itemName}</div>
          {note && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 12 }}>{note}</div>}
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 12 }}>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Batal
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
            <i className={icon} /> {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

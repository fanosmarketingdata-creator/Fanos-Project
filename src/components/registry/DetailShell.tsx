'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FullModal } from './RegistryModal';

// Modal detail layar penuh (showModalFull + dv2 di index.html) untuk dokumen.
export default function DetailShell({
  title,
  icon,
  backHref,
  printHref,
  editHref,
  children,
}: {
  title: string;
  icon: string;
  backHref: string;
  printHref?: string;
  editHref?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  useEffect(() => { router.prefetch(backHref); }, [router, backHref]);
  const close = () => {
    if (leaving) return;
    setLeaving(true);
    router.push(backHref);
  };
  return (
    <>
    {leaving && <div className="leave-overlay" role="status" aria-live="polite"><span className="il-spin" /> Menutup...</div>}
    <FullModal
      title={title}
      icon={icon}
      onClose={close}
      footer={
        <>
          {printHref && (
            <Link href={printHref} className="btn btn-print">
              <i className="fi fi-rr-print" /> Cetak
            </Link>
          )}
          {editHref && (
            <Link href={editHref} className="btn btn-primary">
              <i className="fi fi-rr-edit" /> Edit
            </Link>
          )}
          <button type="button" className="btn btn-secondary" onClick={close}>
            Tutup
          </button>
        </>
      }
    >
      <div className="dv2">{children}</div>
    </FullModal>
    </>
  );
}

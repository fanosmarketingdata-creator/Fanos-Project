'use client';

import { usePathname } from 'next/navigation';
import NoAccess from '@/components/NoAccess';
import { PermProvider } from '@/components/PermProvider';
import { canAccessPath, canDo, menuKeyForPath, type RoleActions } from '@/lib/menu';

// Izin dihitung di browser dari alamat halaman SAAT INI. Layout server tidak dirender ulang
// saat pindah menu (navigasi sisi-klien), jadi kalau dihitung di server, izin menu pertama yang
// dibuka akan "terbawa" ke menu berikutnya (tombol Add muncul sampai halaman di-refresh).
export default function PermScope({ allowed, roleActions, children }: {
  allowed: string[] | null; roleActions: RoleActions | null; children: React.ReactNode;
}) {
  const pathname = usePathname() ?? '';
  const menuKey = menuKeyForPath(pathname);
  const can = (a: 'create' | 'edit' | 'delete') => (menuKey ? canDo(allowed, roleActions, menuKey, a) : true);
  const rest = menuKey ? pathname.slice(menuKey.length) : '';
  const denied = !canAccessPath(allowed, pathname) || (/\/new(\/|$)/.test(rest) && !can('create')) || (/\/edit(\/|$)/.test(rest) && !can('edit'));
  if (denied) return <NoAccess />;
  return (
    <div
      className="perm-scope"
      data-no-create={can('create') ? undefined : '1'}
      data-no-edit={can('edit') ? undefined : '1'}
      data-no-delete={can('delete') ? undefined : '1'}
    >
      <PermProvider value={{ create: can('create'), edit: can('edit'), delete: can('delete') }}>{children}</PermProvider>
    </div>
  );
}

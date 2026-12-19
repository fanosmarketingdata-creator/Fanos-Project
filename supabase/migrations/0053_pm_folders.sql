-- 0053: Project Management > folder (arsip) buatan pengguna untuk mengelompokkan project.
-- Aman dijalankan ulang. Project tanpa folder tampil di folder "Tanpa Folder".
create table if not exists public.pm_folders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.pm_projects add column if not exists folder_id uuid references public.pm_folders(id) on delete set null;
create index if not exists pm_projects_folder_idx on public.pm_projects(folder_id);

alter table public.pm_folders enable row level security;
drop policy if exists pm_folders_read on public.pm_folders;
create policy pm_folders_read on public.pm_folders for select using (auth.role() = 'authenticated');
drop policy if exists pm_folders_ins_perm on public.pm_folders;
create policy pm_folders_ins_perm on public.pm_folders for insert with check ((select public.can_write(array['/dashboard/project-management']::text[])));
drop policy if exists pm_folders_upd_perm on public.pm_folders;
create policy pm_folders_upd_perm on public.pm_folders for update using ((select public.can_write(array['/dashboard/project-management']::text[]))) with check ((select public.can_write(array['/dashboard/project-management']::text[])));
drop policy if exists pm_folders_del_perm on public.pm_folders;
create policy pm_folders_del_perm on public.pm_folders for delete using ((select public.can_write(array['/dashboard/project-management']::text[])));

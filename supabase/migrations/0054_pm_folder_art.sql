-- 0054: Warna folder Project Management (hex, dipilih user lewat color picker). Aman dijalankan ulang.
alter table public.pm_folders add column if not exists color text;

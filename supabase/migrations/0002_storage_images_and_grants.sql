-- 1) Hak akses tabel untuk role API.
--    Proyek Supabase yang lebih baru TIDAK otomatis memberi GRANT ke service_role,
--    sehingga backend kena "permission denied for table ...". RLS tetap aktif tanpa
--    policy, jadi anon/authenticated tidak mendapat akses apa pun.
grant select, insert, update, delete on all tables in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;

-- 2) Bucket publik untuk gambar admin (QRIS & gambar produk).
--    Tulis/hapus hanya lewat server (service role), jadi tidak ada policy untuk anon/authenticated.
--    Aplikasi juga membuat bucket ini otomatis saat upload pertama bila belum ada.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Faculty and deans manage their own profile photos"
on storage.objects for all to authenticated
using (
  bucket_id = 'profile-photos'
  and name = (select auth.uid())::text || '/avatar'
  and exists (
    select 1 from public.profiles where id = (select auth.uid()) and role in ('FACULTY', 'DEAN')
  )
)
with check (
  bucket_id = 'profile-photos'
  and name = (select auth.uid())::text || '/avatar'
  and exists (
    select 1 from public.profiles where id = (select auth.uid()) and role in ('FACULTY', 'DEAN')
  )
);

commit;

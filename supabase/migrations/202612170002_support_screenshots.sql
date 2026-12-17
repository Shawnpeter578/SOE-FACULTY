begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('support-screenshots', 'support-screenshots', false, 3145728, array['image/jpeg','image/png','image/webp']);

create table public.support_screenshots (
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  object_id uuid not null unique references storage.objects(id) on delete restrict,
  path text not null unique,
  primary key (ticket_id, position)
);
alter table public.support_screenshots enable row level security;
revoke all on public.support_screenshots from public, anon, authenticated;
grant select on public.support_screenshots to authenticated;
create policy "Admins read report screenshots" on public.support_screenshots
for select to authenticated using (
  exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'ADMIN')
);

create policy "Reporters upload screenshots" on storage.objects for insert to authenticated
with check (
  bucket_id = 'support-screenshots' and split_part(name, '/', 1) = (select auth.uid())::text
  and exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('FACULTY','DEAN'))
);
create policy "Reporters and admins read screenshots" on storage.objects for select to authenticated
using (
  bucket_id = 'support-screenshots' and (
    split_part(name, '/', 1) = (select auth.uid())::text or
    exists (select 1 from public.support_screenshots where object_id = storage.objects.id)
  )
);

-- The object foreign key protects files once a ticket has been submitted.
create policy "Reporters clean up staged screenshots" on storage.objects for delete to authenticated
using (bucket_id = 'support-screenshots' and split_part(name, '/', 1) = (select auth.uid())::text);

create function public.submit_report_with_screenshots(
  p_id uuid, p_category text, p_subject text, p_description text, p_page_path text, p_paths text[]
) returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  attached integer;
begin
  if coalesce(cardinality(p_paths), 0) not between 1 and 3 then
    raise exception 'Invalid screenshot count' using errcode = '22023';
  end if;
  perform public.submit_support_ticket(p_id, p_category, p_subject, p_description, p_page_path);
  perform 1 from public.support_tickets where id = p_id for update;
  -- A successful earlier attempt already owns its files. Discard the retry uploads.
  if exists (select 1 from public.support_screenshots where ticket_id = p_id) then
    return false;
  end if;
  insert into public.support_screenshots (ticket_id, position, object_id, path)
  select p_id, f.ordinality, o.id, o.name
  from unnest(p_paths) with ordinality f(path, ordinality)
  join storage.objects o on o.name = f.path and o.bucket_id = 'support-screenshots'
  where split_part(o.name, '/', 1) = auth.uid()::text
    and split_part(o.name, '/', 2) = p_id::text;
  get diagnostics attached = row_count;
  if attached <> cardinality(p_paths) then
    raise exception 'Screenshot unavailable' using errcode = '22023';
  end if;
  return true;
end;
$$;
revoke all on function public.submit_report_with_screenshots(uuid,text,text,text,text,text[]) from public, anon;
grant execute on function public.submit_report_with_screenshots(uuid,text,text,text,text,text[]) to authenticated;

commit;

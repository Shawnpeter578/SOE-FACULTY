begin;

create table public.support_tickets (
  id uuid primary key,
  created_at timestamptz not null default now(),
  reporter_id uuid references public.profiles(id) on delete set null,
  reporter_name text not null,
  reporter_email text,
  reporter_role public.app_role not null check (reporter_role in ('FACULTY', 'DEAN')),
  category text not null check (category in ('App issue', 'Complaint', 'Other')),
  subject text not null check (char_length(trim(subject)) between 1 and 120),
  description text not null check (char_length(trim(description)) between 1 and 4000),
  page_path text not null check (char_length(page_path) <= 500),
  status text not null default 'Open' check (status in ('Open', 'In progress', 'Resolved'))
);

create index support_tickets_recent on public.support_tickets (created_at desc, id desc);
alter table public.support_tickets enable row level security;
revoke all on public.support_tickets from public, anon, authenticated;
grant select, update (status) on public.support_tickets to authenticated;

create policy "Admins review support tickets" on public.support_tickets
for all to authenticated using (
  exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'ADMIN')
);

create function public.submit_support_ticket(
  p_id uuid, p_category text, p_subject text, p_description text, p_page_path text
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  insert into public.support_tickets (
    id, reporter_id, reporter_name, reporter_email, reporter_role, category, subject, description, page_path
  )
  select p_id, p.id, p.full_name, u.email, p.role, p_category, trim(p_subject), trim(p_description), p_page_path
  from public.profiles p join auth.users u on u.id = p.id
  where p.id = actor and p.role in ('FACULTY', 'DEAN')
  on conflict (id) do nothing;

  -- An identical retry after a lost response should return the same receipt.
  if not found and not exists (
    select 1 from public.support_tickets where id = p_id and reporter_id = actor
      and category = p_category and subject = trim(p_subject)
      and description = trim(p_description) and page_path = p_page_path
  ) then
    raise exception 'Unable to submit report' using errcode = '42501';
  end if;
  return p_id;
end;
$$;

revoke all on function public.submit_support_ticket(uuid,text,text,text,text) from public, anon;
grant execute on function public.submit_support_ticket(uuid,text,text,text,text) to authenticated;

commit;

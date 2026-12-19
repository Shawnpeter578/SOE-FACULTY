begin;

alter table public.support_tickets
  add column last_activity_at timestamptz,
  add column unread_reply_id uuid;
update public.support_tickets set last_activity_at = created_at;
alter table public.support_tickets alter column last_activity_at set default now(),
  alter column last_activity_at set not null;
create index support_activity on public.support_tickets(last_activity_at desc, id desc);
create index support_reporter_activity on public.support_tickets(reporter_id, last_activity_at desc);

create policy "Reporters read their own tickets" on public.support_tickets
  for select to authenticated using (reporter_id = (select auth.uid()));

create table public.support_replies (
  id uuid primary key,
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  from_admin boolean not null,
  body text not null check (char_length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default clock_timestamp()
);
create index support_thread on public.support_replies(ticket_id, created_at, id);
alter table public.support_replies enable row level security;
revoke all on public.support_replies from public, anon, authenticated;
grant select (id, ticket_id, from_admin, body, created_at) on public.support_replies to authenticated;
create policy "Participants read replies" on public.support_replies for select to authenticated
  using (exists (select 1 from public.support_tickets t where t.id = ticket_id));

create function public.reply_to_support_ticket(p_ticket uuid, p_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  is_admin boolean;
  owner_id uuid;
begin
  select role = 'ADMIN' into is_admin from public.profiles
    where id = actor and role in ('ADMIN','FACULTY','DEAN');
  select reporter_id into owner_id from public.support_tickets
    where id = p_ticket and (is_admin or reporter_id = actor) for update;
  if is_admin is null or owner_id is null then
    raise exception 'Unavailable ticket' using errcode = '42501';
  end if;
  insert into public.support_replies(id,ticket_id,author_id,from_admin,body)
    values (p_id,p_ticket,actor,is_admin,btrim(p_body)) on conflict (id) do nothing;
  if not found then
    if exists (select 1 from public.support_replies
      where id = p_id and author_id = actor and ticket_id = p_ticket and body = btrim(p_body))
    then return p_id; end if;
    raise exception 'Invalid reply';
  end if;
  update public.support_tickets set
    last_activity_at = clock_timestamp(),
    status = case when is_admin then 'In progress' else 'Open' end,
    unread_reply_id = case when is_admin then p_id else null end
  where id = p_ticket;
  return p_id;
end;
$$;

create function public.read_support_reply(p_ticket uuid, p_reply uuid)
returns void language sql security definer set search_path = ''
as $$
  update public.support_tickets set unread_reply_id = null
  where id = p_ticket and reporter_id = auth.uid() and unread_reply_id = p_reply;
$$;

revoke all on function public.reply_to_support_ticket(uuid,uuid,text), public.read_support_reply(uuid,uuid) from public, anon;
grant execute on function public.reply_to_support_ticket(uuid,uuid,text), public.read_support_reply(uuid,uuid) to authenticated;
commit;

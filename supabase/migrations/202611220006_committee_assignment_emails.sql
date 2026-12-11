begin;

create table public.committee_assignment_emails (
  id uuid primary key default gen_random_uuid(),
  committee_id uuid not null references public.event_committees(id) on delete cascade,
  coordinator_id uuid not null references public.profiles(id) on delete cascade,
  next_attempt_at timestamptz not null default now(),
  sent_at timestamptz,
  cancelled_at timestamptz
);

alter table public.committee_assignment_emails enable row level security;
revoke all on public.committee_assignment_emails from public, anon, authenticated;
grant select, update (sent_at, next_attempt_at) on public.committee_assignment_emails to service_role;

create unique index committee_assignment_email_pending
  on public.committee_assignment_emails (committee_id, coordinator_id)
  where sent_at is null and cancelled_at is null;

create function public.queue_committee_assignment_emails()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.committee_assignment_emails email
  set cancelled_at = now()
  where email.committee_id = new.id and email.sent_at is null and email.cancelled_at is null
    and (new.archived_at is not null or
      (email.coordinator_id is distinct from new.coordinator_id
        and email.coordinator_id is distinct from new.second_coordinator_id));

  if new.archived_at is null then
    insert into public.committee_assignment_emails (committee_id, coordinator_id)
    select new.id, member.id
    from unnest(array[new.coordinator_id, new.second_coordinator_id]) as member(id)
    where member.id is not null and member.id is distinct from old.coordinator_id
      and member.id is distinct from old.second_coordinator_id
    on conflict (committee_id, coordinator_id) where sent_at is null and cancelled_at is null do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.queue_committee_assignment_emails() from public, anon, authenticated;

create trigger queue_committee_assignment_emails
after update of coordinator_id, second_coordinator_id, archived_at on public.event_committees
for each row execute function public.queue_committee_assignment_emails();

create function public.due_committee_assignment_emails()
returns table (
  id uuid, committee_id uuid, email text, coordinator_name text, event_title text,
  committee_name text, responsibilities text, lead_name text, start_date date, end_date date, venue text
)
language sql stable security definer set search_path = ''
as $$
  select delivery.id, c.id, recipient.email::text, coordinator.full_name, e.title,
    c.name, c.responsibilities, lead.full_name, e.start_date, e.end_date, e.venue
  from public.committee_assignment_emails delivery
  join public.event_committees c on c.id = delivery.committee_id
  join public.events e on e.id = c.event_id
  join public.profiles lead on lead.id = e.created_by and lead.role = 'FACULTY'
  join public.profiles coordinator on coordinator.id = delivery.coordinator_id and coordinator.role = 'FACULTY'
  join auth.users recipient on recipient.id = coordinator.id
  where delivery.sent_at is null and delivery.cancelled_at is null and delivery.next_attempt_at <= now()
    and c.archived_at is null and e.status = 'OFFICIALLY_APPROVED' and e.vc_approval_document_path is not null
    and delivery.coordinator_id in (c.coordinator_id, c.second_coordinator_id)
    and nullif(btrim(recipient.email::text), '') is not null and recipient.email_confirmed_at is not null
  order by delivery.next_attempt_at, delivery.id;
$$;

revoke all on function public.due_committee_assignment_emails() from public, anon, authenticated;
grant execute on function public.due_committee_assignment_emails() to service_role;

commit;

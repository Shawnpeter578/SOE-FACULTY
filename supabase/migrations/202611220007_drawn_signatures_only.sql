begin;

-- Retire typed profile marks without altering signatures on existing letters.
update public.profile_preferences
set signature = null
where signature->>'kind' = 'typed';

alter table public.profile_preferences
  add constraint drawn_profile_signature
  check (signature is null or (signature->>'kind' = 'drawn') is true);

create function public.require_drawn_faculty_signature()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  -- The signing RPC stores the timestamp and the mark in separate updates.
  if exists (
    select 1
    from public.events
    where id = new.id
      and letter_faculty_signed_at = new.letter_faculty_signed_at
      and faculty_signature->>'kind' is distinct from 'drawn'
  ) then
    raise exception 'A drawn faculty signature is required' using errcode = '22023';
  end if;
  return null;
end;
$$;

create constraint trigger require_drawn_faculty_signature
after update on public.events
deferrable initially deferred
for each row
when (new.letter_faculty_signed_at is not null
  and old.letter_faculty_signed_at is distinct from new.letter_faculty_signed_at)
execute function public.require_drawn_faculty_signature();

commit;

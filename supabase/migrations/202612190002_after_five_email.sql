-- Keep the existing queue, scheduled job and Vault keys intact.
begin;

create or replace function public.send_committee_assignment_emails()
returns integer language plpgsql security invoker set search_path = ''
as $$
declare
  api_key text;
  sender text;
  origin text;
  item record;
  link text;
  body text;
  html text;
  response extensions.http_response;
  accepted boolean;
  sent integer := 0;
begin
  if not exists (select 1 from public.due_committee_assignment_emails())
    or not public.committee_brevo_ready() then return 0; end if;

  select max(btrim(decrypted_secret)) filter (where name = 'BREVO_API_KEY'),
         max(btrim(decrypted_secret)) filter (where name = 'DAYZMARK_FROM_EMAIL'),
         max(rtrim(btrim(decrypted_secret), '/')) filter (where name = 'DAYZMARK_APP_URL')
  into api_key, sender, origin
  from vault.decrypted_secrets where name in ('BREVO_API_KEY','DAYZMARK_FROM_EMAIL','DAYZMARK_APP_URL');

  for item in
    select due.* from public.due_committee_assignment_emails() due
    join public.committee_assignment_emails q on q.id = due.id
    where q.sent_at is null and q.cancelled_at is null and q.next_attempt_at <= now()
    order by q.next_attempt_at, q.id limit 5 for update of q skip locked
  loop
    link := origin || '/committee-reminders/' || item.committee_id;
    body := format(E'Hi %s,\n\n%s added you as co-faculty for the %s committee at %s.\n\nEvent date: %s\nVenue: %s\nYour responsibilities: %s\n\nIf prompted, sign in with the Faculty account linked to this email.',
      item.coordinator_name, item.lead_name, item.committee_name, item.event_title,
      concat_ws(' to ', item.start_date, nullif(item.end_date, item.start_date)),
      coalesce(nullif(btrim(item.venue), ''), 'To be confirmed'),
      coalesce(nullif(btrim(item.responsibilities), ''), 'Ask your event lead in the committee chat for your duties.'));
    html := '<div style="font:16px/1.6 Arial,sans-serif;color:#152961"><strong>After Five</strong><p>'
      || replace(replace(replace(replace(body, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), E'\n', '<br>')
      || '</p><a style="display:inline-block;padding:12px 20px;background:#152961;color:white;border-radius:8px" href="'
      || link || '">Open my committee</a></div>';
    begin
      response := extensions.http(('POST', 'https://api.brevo.com/v3/smtp/email',
        array[extensions.http_header('api-key', api_key)], 'application/json',
        jsonb_build_object(
          'sender', jsonb_build_object('name', 'After Five', 'email', sender),
          'to', jsonb_build_array(jsonb_build_object('email', item.email)),
          'subject', 'You have been added to an After Five committee',
          'textContent', body || E'\n\nOpen my committee: ' || link || E'\n\nAfter Five',
          'htmlContent', html,
          'headers', jsonb_build_object('idempotencyKey', item.id)
        )::text)::extensions.http_request);
      accepted := (response.status between 200 and 299 and response.content::jsonb ->> 'messageId' is not null)
        or (response.status = 400 and response.content::jsonb ->> 'code' = 'duplicate_parameter'
            and response.content::jsonb ->> 'message' ilike '%idempoten%');
    exception when others then
      -- Do not include request headers or recipient details in job logs.
      accepted := false;
    end;
    if accepted then
      update public.committee_assignment_emails set sent_at = clock_timestamp() where id = item.id;
      sent := sent + 1;
    else
      update public.committee_assignment_emails set next_attempt_at = now() + interval '15 minutes' where id = item.id;
      raise warning 'Committee email % deferred. Check Brevo transactional logs and sender configuration.', item.id;
    end if;
  end loop;
  return sent;
end;
$$;
revoke all on function public.send_committee_assignment_emails() from public, anon, authenticated, service_role;

commit;

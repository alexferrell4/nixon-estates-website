-- Review follow-ups for the lead pipeline.
--
-- 1. A late redelivery of an already-recorded submission must not overwrite the
--    contact with older details: return before touching crm_contacts. The
--    on-conflict on crm_leads.external_ref still guards concurrent duplicates.
-- 2. TRUNCATE bypasses RLS; signed-in users never need it (or REFERENCES/TRIGGER).

create or replace function public.crm_record_inquiry(
  p_external_ref text,
  p_source text,
  p_email text,
  p_first_name text,
  p_last_name text,
  p_phone text,
  p_message text,
  p_how_heard text,
  p_submitted_at timestamptz
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_contact_id uuid;
  v_lead_id uuid;
begin
  if p_external_ref is not null
     and exists (select 1 from public.crm_leads where external_ref = p_external_ref) then
    return null;
  end if;

  insert into public.crm_contacts (email, first_name, last_name, phone, how_heard)
  values (btrim(p_email), nullif(btrim(p_first_name), ''), nullif(btrim(p_last_name), ''),
          nullif(btrim(p_phone), ''), left(nullif(btrim(p_how_heard), ''), 200))
  on conflict (email_normalized) do update
     set first_name = coalesce(excluded.first_name, public.crm_contacts.first_name),
         last_name = coalesce(excluded.last_name, public.crm_contacts.last_name),
         phone = coalesce(excluded.phone, public.crm_contacts.phone),
         how_heard = coalesce(public.crm_contacts.how_heard, excluded.how_heard)
  returning id into v_contact_id;

  insert into public.crm_leads (contact_id, source, external_ref, message, how_heard, created_at, stage_changed_at)
  values (v_contact_id, p_source, p_external_ref, left(p_message, 5000),
          left(nullif(btrim(p_how_heard), ''), 200),
          coalesce(p_submitted_at, now()), coalesce(p_submitted_at, now()))
  on conflict (external_ref) where external_ref is not null do nothing
  returning id into v_lead_id;

  return v_lead_id;
end;
$$;

-- create or replace keeps existing grants; restate them so this file stands alone.
revoke all on function public.crm_record_inquiry(text,text,text,text,text,text,text,text,timestamptz)
  from public, anon, authenticated;
grant execute on function public.crm_record_inquiry(text,text,text,text,text,text,text,text,timestamptz)
  to service_role;

revoke truncate, references, trigger
  on public.crm_contacts, public.crm_leads, public.crm_lead_events
  from authenticated;

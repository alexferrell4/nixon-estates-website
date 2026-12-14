-- Leasing inquiry pipeline for nixon-estates.com.
--
-- Data flow:
--   Jotform contact form -> webhook -> edge function `crm-jotform`
--     -> crm_record_inquiry() -> crm_contacts (one row per person) + crm_leads (one row per inquiry)
--   Staff move a lead through stages; every stage change is logged in crm_lead_events.
--
-- Nothing here is readable or writable by the public (anon) role. The edge
-- function uses the service role; portal managers (public.is_manager()) can
-- read contacts and work leads.

-- ---------------------------------------------------------------------------
-- Contacts: one row per person, unique by normalized email.
-- ---------------------------------------------------------------------------
create table public.crm_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  email_normalized text generated always as (lower(btrim(email))) stored,
  first_name text,
  last_name text,
  phone text,
  how_heard text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_contacts_email_format
    check (length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint crm_contacts_name_length
    check (coalesce(length(first_name), 0) <= 100 and coalesce(length(last_name), 0) <= 100),
  constraint crm_contacts_phone_length check (coalesce(length(phone), 0) <= 40),
  constraint crm_contacts_how_heard_length check (coalesce(length(how_heard), 0) <= 200)
);
create unique index crm_contacts_email_key on public.crm_contacts (email_normalized);

-- ---------------------------------------------------------------------------
-- Leads: one row per inquiry. external_ref is the Jotform submission id, so a
-- webhook delivered twice never creates a duplicate lead.
-- ---------------------------------------------------------------------------
create table public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.crm_contacts (id) on delete cascade,
  stage text not null default 'inquiry',
  source text not null,
  external_ref text,
  message text,
  how_heard text,
  tour_at timestamptz,
  next_follow_up_at timestamptz,
  lost_reason text,
  notes text,
  stage_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_leads_stage_valid
    check (stage in ('inquiry', 'contacted', 'tour_scheduled', 'toured', 'applied', 'approved', 'moved_in', 'lost')),
  constraint crm_leads_source_length check (length(source) <= 50),
  constraint crm_leads_message_length check (coalesce(length(message), 0) <= 5000),
  constraint crm_leads_lost_needs_reason check (stage <> 'lost' or lost_reason is not null)
);
create unique index crm_leads_external_ref_key on public.crm_leads (external_ref) where external_ref is not null;
create index crm_leads_stage_idx on public.crm_leads (stage, stage_changed_at);
create index crm_leads_contact_idx on public.crm_leads (contact_id);

-- Stage history: who moved which lead, from where to where, when.
create table public.crm_lead_events (
  id bigint generated always as identity primary key,
  lead_id uuid not null references public.crm_leads (id) on delete cascade,
  from_stage text,
  to_stage text not null,
  actor text not null default coalesce(auth.jwt() ->> 'email', auth.uid()::text, current_user),
  created_at timestamptz not null default now()
);
create index crm_lead_events_lead_idx on public.crm_lead_events (lead_id, created_at);

-- ---------------------------------------------------------------------------
-- Triggers: updated_at, and stage history on every insert / stage change.
-- ---------------------------------------------------------------------------
create function public.crm_touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger crm_contacts_touch before update on public.crm_contacts
  for each row execute function public.crm_touch_updated_at();
create trigger crm_leads_touch before update on public.crm_leads
  for each row execute function public.crm_touch_updated_at();

create function public.crm_lead_stage_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.crm_lead_events (lead_id, from_stage, to_stage) values (new.id, null, new.stage);
  elsif new.stage is distinct from old.stage then
    new.stage_changed_at := now();
    insert into public.crm_lead_events (lead_id, from_stage, to_stage) values (new.id, old.stage, new.stage);
  end if;
  return new;
end;
$$;
create trigger crm_leads_stage_history_ins after insert on public.crm_leads
  for each row execute function public.crm_lead_stage_history();
create trigger crm_leads_stage_history_upd before update of stage on public.crm_leads
  for each row execute function public.crm_lead_stage_history();

-- ---------------------------------------------------------------------------
-- Record one inquiry. Creates or updates the contact (never overwrites a known
-- name with a blank one) and creates the lead. Returns the new lead id, or
-- null when this submission was already recorded.
-- ---------------------------------------------------------------------------
create function public.crm_record_inquiry(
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

-- ---------------------------------------------------------------------------
-- Pipeline views.
-- ---------------------------------------------------------------------------
create view public.crm_pipeline_summary with (security_invoker = true) as
select stage,
       count(*) as leads,
       count(*) filter (where stage_changed_at < now() - interval '24 hours') as idle_over_24h,
       min(stage_changed_at) as oldest_in_stage
  from public.crm_leads
 group by stage;

-- Open leads, oldest first, with who to call.
create view public.crm_open_leads with (security_invoker = true) as
select l.id as lead_id,
       l.stage,
       l.created_at as inquired_at,
       l.stage_changed_at,
       now() - l.stage_changed_at as time_in_stage,
       l.next_follow_up_at,
       l.tour_at,
       c.first_name,
       c.last_name,
       c.email,
       c.phone,
       l.how_heard,
       l.message,
       l.notes
  from public.crm_leads l
  join public.crm_contacts c on c.id = l.contact_id
 where l.stage not in ('moved_in', 'lost')
 order by l.stage_changed_at;

-- ---------------------------------------------------------------------------
-- Access: the public gets nothing; only the service role records inquiries;
-- portal managers can read contacts and work leads.
-- ---------------------------------------------------------------------------
revoke all on function public.crm_record_inquiry(text,text,text,text,text,text,text,text,timestamptz)
  from public, anon, authenticated;
grant execute on function public.crm_record_inquiry(text,text,text,text,text,text,text,text,timestamptz)
  to service_role;
revoke all on function public.crm_touch_updated_at() from public, anon, authenticated;
revoke all on function public.crm_lead_stage_history() from public, anon, authenticated;

alter table public.crm_contacts enable row level security;
alter table public.crm_leads enable row level security;
alter table public.crm_lead_events enable row level security;

revoke all on public.crm_contacts, public.crm_leads, public.crm_lead_events,
  public.crm_pipeline_summary, public.crm_open_leads from anon;

create policy "crm_contacts: managers read" on public.crm_contacts
  for select to authenticated using (public.is_manager());
create policy "crm_contacts: managers update" on public.crm_contacts
  for update to authenticated using (public.is_manager()) with check (public.is_manager());
create policy "crm_leads: managers manage" on public.crm_leads
  for all to authenticated using (public.is_manager()) with check (public.is_manager());
create policy "crm_lead_events: managers read" on public.crm_lead_events
  for select to authenticated using (public.is_manager());

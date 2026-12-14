-- Newsletter / CRM subscribers collected by the website's email gate.
-- The browser (anon/publishable key) may only insert; reading and
-- managing the list requires the service role (Supabase dashboard).

create table public.crm_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  first_name text,
  source text not null,
  consent_text text not null,
  status text not null default 'subscribed',
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  constraint crm_subscribers_email_format
    check (length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint crm_subscribers_first_name_length
    check (first_name is null or length(first_name) <= 100),
  constraint crm_subscribers_source_length
    check (length(source) <= 50),
  constraint crm_subscribers_consent_length
    check (length(consent_text) <= 500),
  constraint crm_subscribers_status_valid
    check (status in ('subscribed', 'unsubscribed'))
);

create unique index crm_subscribers_email_key on public.crm_subscribers (lower(email));

alter table public.crm_subscribers enable row level security;

-- Visitors can add themselves as a new subscriber and nothing else.
create policy "Website visitors can subscribe"
  on public.crm_subscribers
  for insert
  to anon, authenticated
  with check (status = 'subscribed' and unsubscribed_at is null);

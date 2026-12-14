-- Visitors may only set the signup fields; id, status and timestamps stay server-controlled.
revoke all on public.crm_subscribers from anon, authenticated;
grant insert (email, first_name, source, consent_text) on public.crm_subscribers to anon, authenticated;

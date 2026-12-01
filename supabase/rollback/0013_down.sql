-- Rollback of 0013_welcome_first_name.sql: crm_claim_ack as in 0010 (no first_name for the newsletter welcome).
create or replace function public.crm_claim_ack(p_kind text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v jsonb;
begin
  if p_kind = 'submission' then
    update public.form_submissions f set ack_claimed_at = now(), ack_attempts = ack_attempts + 1
    where f.id = p_id and f.ack_sent_at is null and f.ack_attempts < 5
      and (f.ack_claimed_at is null or f.ack_claimed_at < now() - interval '15 minutes')
    returning jsonb_build_object('email', (select email from public.contacts where id = f.contact_id),
                                 'first_name', (select first_name from public.contacts where id = f.contact_id),
                                 'language', f.language, 'form_type', f.form_type) into v;
  elsif p_kind = 'newsletter' then
    update public.newsletter_subscriptions n set welcome_claimed_at = now(), welcome_attempts = welcome_attempts + 1
    where n.id = p_id and n.status = 'subscribed' and n.welcome_sent_at is null and n.welcome_attempts < 5
      and (n.welcome_claimed_at is null or n.welcome_claimed_at < now() - interval '15 minutes')
    returning jsonb_build_object('email', (select email from public.contacts where id = n.contact_id),
                                 'contact_id', n.contact_id, 'language', n.language) into v;
  else
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  return coalesce(v, '{}'::jsonb);
end $$;

-- contact_submission.expires_at is timestamptz. timezone('utc', now()) returns
-- a timestamp without time zone, which Postgres casts back to timestamptz with
-- the session TimeZone, so the expiry check was only correct while that setting
-- was UTC. now() is already an absolute timestamptz and needs no conversion.

create or replace function public.claim_contact_submission(
  p_submission_id uuid,
  p_session_hash text
)
returns setof public.contact_submission
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
    update public.contact_submission
      set status = 'sending'
      where id = p_submission_id
        and session_hash = p_session_hash
        and status = 'pending'
        and expires_at > now()
      returning *;
end;
$$;

revoke all on function public.claim_contact_submission(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_contact_submission(uuid,text) to service_role;

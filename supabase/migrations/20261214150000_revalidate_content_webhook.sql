-- Content edits in Supabase refresh the cached pages right away.
--
-- After a change to a content table, a trigger posts a webhook-style body
-- ({ type, table, schema, record, old_record }) to /api/internal/revalidate,
-- which expires only the cache tag of that table.
--
-- The address and the bearer secret live in Supabase Vault, never in this
-- file: create them once per project with
--   select vault.create_secret('https://<site>/api/internal/revalidate', 'revalidate_url');
--   select vault.create_secret('<REVALIDATE_SECRET>', 'revalidate_secret');
-- Without both secrets (local stacks, CI) the trigger does nothing.
--
-- Plain content tables fire once per statement: the route only needs the
-- table name. Translations fire per row, because the route reads the
-- entity_type of each row to pick the cache tag.

begin;

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_content_revalidation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_url text;
  bearer_secret text;
  row_level boolean := tg_level = 'ROW';
begin
  select decrypted_secret into target_url
  from vault.decrypted_secrets
  where name = 'revalidate_url';

  select decrypted_secret into bearer_secret
  from vault.decrypted_secrets
  where name = 'revalidate_secret';

  if target_url is null or bearer_secret is null then
    return null;
  end if;

  perform net.http_post(
    url := target_url,
    body := jsonb_build_object(
      'type', tg_op,
      'table', tg_table_name,
      'schema', tg_table_schema,
      'record', case when row_level and tg_op <> 'DELETE' then to_jsonb(new) end,
      'old_record', case when row_level and tg_op <> 'INSERT' then to_jsonb(old) end
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || bearer_secret
    ),
    timeout_milliseconds := 5000
  );
  return null;
end;
$$;

revoke all on function public.notify_content_revalidation() from public, anon, authenticated;

do $$
declare
  content_table text;
begin
  foreach content_table in array array[
    'project', 'skill', 'skill_category', 'journey_item', 'contact_social',
    'home_role', 'home_capability', 'site_profile'
  ] loop
    execute format('drop trigger if exists revalidate_content on public.%I', content_table);
    execute format(
      'create trigger revalidate_content after insert or update or delete on public.%I '
      'for each statement execute function public.notify_content_revalidation()',
      content_table
    );
  end loop;
end;
$$;

drop trigger if exists revalidate_content on public.content_translation;
create trigger revalidate_content after insert or update or delete on public.content_translation
for each row execute function public.notify_content_revalidation();

commit;

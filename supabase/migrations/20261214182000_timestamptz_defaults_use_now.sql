-- Timestamp defaults: use now() for timestamptz columns.
--
-- timezone('utc', now()) returns a timestamp WITHOUT time zone (the UTC wall
-- clock). Stored into a timestamptz column it is read back in the session
-- time zone, so any session that is not on UTC writes a wrong instant (off by
-- the session's UTC offset). now() is already an absolute timestamptz.
--
-- Only timestamptz columns are changed. A timestamp without time zone column
-- with the old default would keep it (its UTC wall clock is then correct);
-- none exists today. Running this again changes nothing.

do $$
declare
  target record;
begin
  for target in
    select c.table_name, c.column_name
    from information_schema.columns as c
    where c.table_schema = 'public'
      and c.data_type = 'timestamp with time zone'
      and replace(c.column_default, ' ', '') in (
        'timezone(''utc''::text,now())',
        'timezone(''utc'',now())'
      )
  loop
    execute format(
      'alter table public.%I alter column %I set default now()',
      target.table_name,
      target.column_name
    );
  end loop;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

begin;
select plan(4);

select is(
  (
    select count(*)
    from information_schema.columns
    where table_schema = 'public'
      and data_type = 'timestamp with time zone'
      and column_default ilike '%timezone(%'
  ),
  0::bigint,
  'timestamptz defaults use now() instead of a UTC wall clock'
);
select ok(
  (select prosrc not ilike '%timezone(%' from pg_proc where oid = 'public.set_updated_at'::regproc),
  'set_updated_at stores now()'
);

-- A session outside UTC must still store the current instant.
set local timezone = 'America/New_York';

insert into public.home_capability (id, title, description, icon_key, sort_order, is_active)
values ('pgtap-timestamp', 'Timestamp test', 'Default value', 'quality', 9101, false);

select ok(
  (select abs(extract(epoch from (updated_at - now()))) < 5
   from public.home_capability where id = 'pgtap-timestamp'),
  'a default timestamp is the current instant outside UTC'
);

update public.home_capability set title = 'Timestamp test updated' where id = 'pgtap-timestamp';

select ok(
  (select abs(extract(epoch from (updated_at - now()))) < 5
   from public.home_capability where id = 'pgtap-timestamp'),
  'set_updated_at stores the current instant outside UTC'
);

select * from finish();
rollback;

begin;
select plan(4);

select is(
  (select count(*) from pg_trigger
   where tgname = 'revalidate_content' and not tgisinternal),
  9::bigint,
  'every content table has a revalidation trigger'
);

select ok(
  not has_function_privilege('anon', 'public.notify_content_revalidation()', 'execute'),
  'anon cannot call the revalidation trigger function'
);

-- Without the Vault secrets an edit must still succeed and send nothing.
select lives_ok(
  $$update public.skill_category set sort_order = sort_order where false$$,
  'a content edit works without the revalidation secrets'
);

select is(
  (select count(*) from net.http_request_queue),
  0::bigint,
  'no webhook is queued without the revalidation secrets'
);

select * from finish();
rollback;

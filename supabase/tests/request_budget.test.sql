begin;
select plan(9);

-- Global limit 4: a captcha is required from 2 used requests on. Every call
-- uses a new session and IP hash, like a client that rotates both.
create temporary table budget_result (step integer, result jsonb);

insert into budget_result
select 1, public.acquire_request_budget(
  'budget_test', repeat('a', 43), repeat('b', 43), 3, 3600, 5, 86400, 4, 86400, 10, 45, false
);
insert into budget_result
select 2, public.acquire_request_budget(
  'budget_test', repeat('c', 43), repeat('d', 43), 3, 3600, 5, 86400, 4, 86400, 10, 45, false
);
insert into budget_result
select 3, public.acquire_request_budget(
  'budget_test', repeat('e', 43), repeat('f', 43), 3, 3600, 5, 86400, 4, 86400, 10, 45, false
);
insert into budget_result
select 4, public.acquire_request_budget(
  'budget_test', repeat('g', 43), repeat('h', 43), 3, 3600, 5, 86400, 4, 86400, 10, 45, true
);
insert into budget_result
select 5, public.acquire_request_budget(
  'budget_test', repeat('i', 43), repeat('j', 43), 3, 3600, 5, 86400, 4, 86400, 10, 45, true
);
insert into budget_result
select 6, public.acquire_request_budget(
  'budget_test', repeat('k', 43), repeat('l', 43), 3, 3600, 5, 86400, 4, 86400, 10, 45, true
);

select ok(
  (select (result->>'allowed')::boolean from budget_result where step = 1)
  and (select (result->>'allowed')::boolean from budget_result where step = 2),
  'fresh clients are allowed below half of the global limit'
);
select is(
  (select result->>'reason' from budget_result where step = 3),
  'captcha_required',
  'an unverified fresh client needs a captcha from half of the global limit'
);
select is(
  (
    select request_count from public.request_quota
    where action = 'budget_test' and scope = 'global'
  ),
  4,
  'only allowed requests use the global budget'
);
select ok(
  (select (result->>'allowed')::boolean from budget_result where step = 4)
  and (select (result->>'allowed')::boolean from budget_result where step = 5),
  'a verified client is allowed until the global limit'
);
select is(
  (select result->>'reason' from budget_result where step = 6),
  'rate_limited',
  'the global limit still applies to verified clients'
);

-- A large global limit keeps the old rule: the second-to-last session
-- request asks for a captcha.
create temporary table session_result (step integer, result jsonb);
insert into session_result
select step, public.acquire_request_budget(
  'budget_session_test', repeat('m', 43), repeat('n', 43), 3, 3600, 5, 86400, 100, 86400, 10, 45, false
)
from generate_series(1, 3) as step;

select ok(
  (select bool_and((result->>'allowed')::boolean) from session_result where step < 3),
  'a session below its own limit is allowed while the global budget is low'
);
select is(
  (select result->>'reason' from session_result where step = 3),
  'captcha_required',
  'the session rule still asks for a captcha'
);

-- Without a captcha on the site the half-budget rule is off: an unverified
-- fresh client can use the whole global limit, which still applies.
create temporary table no_captcha_result (step integer, result jsonb);
insert into no_captcha_result
select step, public.acquire_request_budget(
  'budget_no_captcha_test', repeat(chr(96 + step), 43), repeat(chr(64 + step), 43),
  3, 3600, 5, 86400, 4, 86400, 10, 45, false, false
)
from generate_series(1, 5) as step;

select ok(
  (select bool_and((result->>'allowed')::boolean) from no_captcha_result where step <= 4),
  'without a captcha on the site fresh clients can use the whole global limit'
);
select is(
  (select result->>'reason' from no_captcha_result where step = 5),
  'rate_limited',
  'the global limit still applies without a captcha on the site'
);

select * from finish();
rollback;

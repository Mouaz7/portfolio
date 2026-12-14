begin;
select plan(5);

insert into public.contact_submission (id, session_hash, ip_hash, name, email, message, expires_at)
values
  ('00000000-0000-4000-8000-00000000d001', repeat('d', 43), repeat('e', 43), 'Test', 'test@example.com', 'Hello', now() + interval '1 hour'),
  ('00000000-0000-4000-8000-00000000d002', repeat('d', 43), repeat('e', 43), 'Test', 'test@example.com', 'Hello', now() + interval '1 hour');

select is(
  (select count(*) from public.claim_contact_submission('00000000-0000-4000-8000-00000000d002', repeat('x', 43))),
  0::bigint,
  'another session cannot claim a submission'
);
select is(
  (select status from public.contact_submission where id = '00000000-0000-4000-8000-00000000d002'),
  'pending',
  'a claim from another session leaves the submission pending'
);
select is(
  (select count(*) from public.claim_contact_submission('00000000-0000-4000-8000-00000000d001', repeat('d', 43))),
  1::bigint,
  'the owning session can claim a pending submission'
);
select is(
  (select count(*) from public.claim_contact_submission('00000000-0000-4000-8000-00000000d001', repeat('d', 43))),
  0::bigint,
  'a submission cannot be claimed twice'
);
select is(
  (select status from public.contact_submission where id = '00000000-0000-4000-8000-00000000d001'),
  'sending',
  'a claimed submission is marked as sending'
);

select * from finish();
rollback;

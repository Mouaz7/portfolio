begin;
select plan(9);

-- Start from a known set of synced projects.
delete from public.project where source_kind = 'github';

insert into public.project (
  id, title, category, github_url, github_full_name, source_kind,
  sort_order, is_active, visibility, sync_enabled
)
values
  ('00000000-0000-4000-8000-00000000e001', 'Pinned', 'Systems', 'https://github.com/Mouaz7/pinned',
   'mouaz7/pinned', 'github', 301, false, 'public', false),
  ('00000000-0000-4000-8000-00000000e002', 'Hidden', 'Systems', 'https://github.com/Mouaz7/hidden',
   'mouaz7/hidden', 'github', 305, false, 'public', true),
  ('00000000-0000-4000-8000-00000000e003', 'Visible', 'Systems', 'https://github.com/Mouaz7/visible',
   'mouaz7/visible', 'github', 302, true, 'public', true),
  ('00000000-0000-4000-8000-00000000e004', 'Gone', 'Systems', 'https://github.com/Mouaz7/gone',
   'mouaz7/gone', 'github', 303, true, 'public', true),
  ('00000000-0000-4000-8000-00000000e005', 'Pinned gone', 'Systems', 'https://github.com/Mouaz7/pinned-gone',
   'mouaz7/pinned-gone', 'github', 304, true, 'public', false);

select lives_ok(
  $$select public.sync_github_projects(
    '[
      {"title":"Pinned from GitHub","category":"Systems","github_url":"https://github.com/Mouaz7/pinned","github_full_name":"mouaz7/pinned","source_kind":"github","sort_order":301},
      {"title":"Hidden","category":"Systems","github_url":"https://github.com/Mouaz7/hidden","github_full_name":"mouaz7/hidden","source_kind":"github","sort_order":302},
      {"title":"Visible","category":"Systems","github_url":"https://github.com/Mouaz7/visible","github_full_name":"mouaz7/visible","source_kind":"github","sort_order":303},
      {"title":"New systems repo","category":"Systems","github_url":"https://github.com/Mouaz7/new-systems","github_full_name":"mouaz7/new-systems","source_kind":"github","sort_order":301},
      {"title":"First of its kind","category":"pgTAP empty","github_url":"https://github.com/Mouaz7/first","github_full_name":"mouaz7/first","source_kind":"github","sort_order":901}
    ]'::jsonb,
    array['mouaz7/pinned', 'mouaz7/hidden', 'mouaz7/visible', 'mouaz7/new-systems', 'mouaz7/first']::text[]
  )$$,
  'GitHub project sync runs'
);

select ok(
  (select not is_active and last_synced_at is null and title = 'Pinned'
   from public.project where github_full_name = 'mouaz7/pinned'),
  'a project with sync_enabled = false is left untouched'
);
select is(
  (select count(*) from public.project where lower(github_full_name) = 'mouaz7/pinned'),
  1::bigint,
  'a project with sync_enabled = false is not inserted again'
);
select ok(
  (select not is_active and visibility = 'public' and last_synced_at is not null
   from public.project where github_full_name = 'mouaz7/hidden'),
  'the sync does not show a project the owner hid'
);
select ok(
  (select is_active from public.project where github_full_name = 'mouaz7/visible'),
  'a visible project stays visible'
);
select is(
  (select sort_order from public.project where github_full_name = 'mouaz7/new-systems'),
  306,
  'a new repository is placed after the last project in its category'
);
select is(
  (select sort_order from public.project where github_full_name = 'mouaz7/first'),
  901,
  'a new repository in an empty category keeps the payload position'
);
select ok(
  (select not is_active and visibility = 'private'
   from public.project where github_full_name = 'mouaz7/gone'),
  'a repository that is no longer listed is hidden'
);
select ok(
  (select is_active from public.project where github_full_name = 'mouaz7/pinned-gone'),
  'a project with sync_enabled = false is not hidden when its repository disappears'
);

select * from finish();
rollback;

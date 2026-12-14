begin;
select plan(8);

insert into public.project (id, title, category, github_url, source_kind)
values
  ('00000000-0000-4000-8000-0000000000a1', 'pgTAP removed', 'Web', 'https://example.com/pgtap-removed', 'manual'),
  ('00000000-0000-4000-8000-0000000000a2', 'pgTAP kept', 'Web', 'https://example.com/pgtap-kept', 'manual');
insert into public.skill_category (name, title) values ('pgtap-category', 'pgTAP');
insert into public.journey_item (id, title, start_date)
values ('00000000-0000-4000-8000-0000000000b1', 'pgTAP journey', now());
insert into public.home_role (id, label, sort_order)
values ('00000000-0000-4000-8000-0000000000c1', 'pgTAP role', 9001);
insert into public.home_capability (id, title, description, icon_key, sort_order)
values ('pgtap-capability', 'pgTAP', 'Test', 'quality', 9001);
insert into public.site_profile (id, display_name)
values ('00000000-0000-4000-8000-0000000000d1', 'pgTAP profile');

insert into public.content_translation (entity_type, entity_id, locale, fields)
values
  ('project', '00000000-0000-4000-8000-0000000000a1', 'sv', '{"title":"Borttagen"}'),
  ('project', '00000000-0000-4000-8000-0000000000a1', 'ar', '{"title":"محذوف"}'),
  ('project', '00000000-0000-4000-8000-0000000000a2', 'sv', '{"title":"Kvar"}'),
  ('skill_category', 'pgtap-category', 'sv', '{"title":"Kategori"}'),
  ('journey_item', '00000000-0000-4000-8000-0000000000b1', 'sv', '{"title":"Resa"}'),
  ('home_role', '00000000-0000-4000-8000-0000000000c1', 'sv', '{"label":"Roll"}'),
  ('home_capability', 'pgtap-capability', 'sv', '{"title":"Förmåga"}'),
  ('site_profile', '00000000-0000-4000-8000-0000000000d1', 'sv', '{"display_name":"Profil"}');

delete from public.project where id = '00000000-0000-4000-8000-0000000000a1';
select is(
  (select count(*) from public.content_translation
   where entity_type = 'project' and entity_id = '00000000-0000-4000-8000-0000000000a1'),
  0::bigint,
  'deleting a project removes its translations in every locale'
);
select is(
  (select count(*) from public.content_translation
   where entity_type = 'project' and entity_id = '00000000-0000-4000-8000-0000000000a2'),
  1::bigint,
  'translations of other projects remain'
);

delete from public.skill_category where name = 'pgtap-category';
select is(
  (select count(*) from public.content_translation where entity_id = 'pgtap-category'),
  0::bigint,
  'deleting a skill category removes translations keyed by its name'
);

delete from public.journey_item where id = '00000000-0000-4000-8000-0000000000b1';
select is(
  (select count(*) from public.content_translation where entity_id = '00000000-0000-4000-8000-0000000000b1'),
  0::bigint,
  'deleting a journey item removes its translations'
);

delete from public.home_role where id = '00000000-0000-4000-8000-0000000000c1';
select is(
  (select count(*) from public.content_translation where entity_id = '00000000-0000-4000-8000-0000000000c1'),
  0::bigint,
  'deleting a home role removes its translations'
);

delete from public.home_capability where id = 'pgtap-capability';
select is(
  (select count(*) from public.content_translation where entity_id = 'pgtap-capability'),
  0::bigint,
  'deleting a home capability removes its translations'
);

delete from public.site_profile where id = '00000000-0000-4000-8000-0000000000d1';
select is(
  (select count(*) from public.content_translation where entity_id = '00000000-0000-4000-8000-0000000000d1'),
  0::bigint,
  'deleting the site profile removes its translations'
);

select ok(
  not has_function_privilege('anon', 'public.delete_entity_translations()', 'execute'),
  'anon cannot call the translation cleanup trigger function'
);

select * from finish();
rollback;

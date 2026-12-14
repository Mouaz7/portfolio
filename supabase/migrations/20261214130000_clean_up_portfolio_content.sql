-- Content cleanup after reviewing the production data.
--
-- * Remove the two course forks (bsv-duplicate, bsv-edutask) and the hidden
--   profile README repository (Mouaz7/Mouaz7) together with their
--   translations. The GitHub sync now skips forks, so they do not return.
-- * Remove the second "Software Engineer" home role, a duplicate of the first.
-- * Give AegisDB its own position in Systems and add Swedish and Arabic text.
-- * Point journey icons at the WebP files that exist in public/journey.
-- * Use the LinkedIn profile address from the current CV.
-- Every statement is guarded, so a database without these rows is unchanged.

begin;

delete from public.content_translation as translation
using public.project as project
where translation.entity_type = 'project'
  and translation.entity_id = project.id::text
  and lower(project.github_full_name) in (
    'mouaz7/bsv-duplicate', 'mouaz7/bsv-edutask', 'mouaz7/mouaz7'
  );

delete from public.project
where lower(github_full_name) in (
  'mouaz7/bsv-duplicate', 'mouaz7/bsv-edutask', 'mouaz7/mouaz7'
);

delete from public.content_translation
where entity_type = 'home_role'
  and entity_id = 'e61e5c79-a66e-421f-876e-bb74a9522fd4';

delete from public.home_role as duplicate
where duplicate.id = 'e61e5c79-a66e-421f-876e-bb74a9522fd4'
  and exists (
    select 1
    from public.home_role as original
    where original.id <> duplicate.id
      and original.label = duplicate.label
  );

update public.project
set sort_order = 300,
    updated_at = timezone('utc', now())
where lower(github_full_name) = 'mouaz7/aegisdb'
  and sort_order = 301;

insert into public.content_translation (entity_type, entity_id, locale, fields)
select 'project', project.id::text, translation.locale, translation.fields
from public.project as project
cross join (
  values
    ('sv', '{"title":"AegisDB","description":"En distribuerad transaktionell nyckel-värde-databas i tidig alfa, skriven i Java 21, som utforskar Raft-konsensus, MVCC, write-ahead-loggning, sharding och tvåfas-commit."}'::jsonb),
    ('ar', '{"title":"AegisDB","description":"قاعدة بيانات موزعة للمعاملات من نوع مفتاح-قيمة في مرحلة ألفا مبكرة، مكتوبة بلغة Java 21، تستكشف إجماع Raft وMVCC وسجل الكتابة المسبقة والتجزئة والالتزام على مرحلتين."}'::jsonb)
) as translation(locale, fields)
where lower(project.github_full_name) = 'mouaz7/aegisdb'
on conflict (entity_type, entity_id, locale) do nothing;

update public.journey_item
set icon_path = replace(icon_path, '.png', '.webp'),
    updated_at = timezone('utc', now())
where icon_path in ('/journey/bth-logo.png', '/journey/softhouse.png');

update public.contact_social
set href = 'https://www.linkedin.com/in/mouaz-naji-9307531b6'
where name = 'LinkedIn'
  and href = 'https://www.linkedin.com/in/mouaz-naji';

commit;

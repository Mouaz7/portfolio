-- Arabic titles and blurbs for two skill categories lived as overrides in
-- components/skills/SkillCard.tsx, so edits in the database never showed.
-- The copy now lives here, and the AI blurb uses the same term as the
-- "Prompt Design" skill (تصميم الموجّهات). The Swedish "Kvalitetsteknik"
-- becomes the established term "Kvalitetssäkring".

update public.content_translation
set fields = fields || jsonb_build_object(
  'title', 'واجهات البرمجة والتخزين',
  'blurb', 'واجهات برمجة وقواعد بيانات وطبقات بيانات موثوقة.'
)
where entity_type = 'skill_category' and entity_id = 'storage' and locale = 'ar';

update public.content_translation
set fields = fields || jsonb_build_object(
  'title', 'السحابة والعمليات',
  'blurb', 'حاويات ومسارات تكامل ونشر موثوقة على السحابة.'
)
where entity_type = 'skill_category' and entity_id = 'devops' and locale = 'ar';

update public.content_translation
set fields = fields || jsonb_build_object(
  'blurb', 'نماذج لغوية وتصميم الموجّهات وتدفقات بيانات ذكية.'
)
where entity_type = 'skill_category' and entity_id = 'ai' and locale = 'ar';

update public.content_translation
set fields = fields || jsonb_build_object('title', 'Kvalitetssäkring')
where entity_type = 'home_capability' and entity_id = 'quality' and locale = 'sv';

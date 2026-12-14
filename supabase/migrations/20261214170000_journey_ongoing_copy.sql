-- The C++ teaching assistant role for 2026/27 and the master's programme are
-- still ongoing, but their copy read as finished: "Taught", "Undervisade",
-- "درّست", and "Masterexamen" (a completed degree) in Swedish.

update public.journey_item
set details = 'Teaches C++ and OOP during lab sessions.'
where id = '5af63e1d-e4d5-438a-9845-c33fe4834273'
  and details = 'Taught C++ and OOP during lab sessions.';

update public.content_translation
set fields = fields || jsonb_build_object(
  'details', 'Undervisar i C++ och objektorienterad programmering under laborationer.'
)
where entity_type = 'journey_item'
  and entity_id = '5af63e1d-e4d5-438a-9845-c33fe4834273'
  and locale = 'sv';

update public.content_translation
set fields = fields || jsonb_build_object(
  'details', 'أدرّس C++ والبرمجة كائنية التوجّه خلال الجلسات العملية.'
)
where entity_type = 'journey_item'
  and entity_id = '5af63e1d-e4d5-438a-9845-c33fe4834273'
  and locale = 'ar';

update public.content_translation
set fields = fields || jsonb_build_object(
  'title', 'Masterprogram i programvaruteknik – BTH',
  'details', 'Masterprogram i programvaruteknik vid BTH.'
)
where entity_type = 'journey_item'
  and entity_id = 'c28c5768-6a19-4ee4-acd2-1607cb9d8005'
  and locale = 'sv';

update public.content_translation
set fields = fields || jsonb_build_object(
  'details', 'برنامج الماجستير في هندسة البرمجيات في BTH.'
)
where entity_type = 'journey_item'
  and entity_id = 'c28c5768-6a19-4ee4-acd2-1607cb9d8005'
  and locale = 'ar';

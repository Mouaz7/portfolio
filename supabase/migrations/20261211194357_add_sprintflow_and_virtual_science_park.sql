-- Add SprintFlow Insight and Virtual Science Park to the Full-Stack projects,
-- right after the portfolio itself, with Swedish and Arabic translations.
begin;

-- Make room at positions 1 and 2; the portfolio stays first.
update public.project
set sort_order = sort_order + 2
where category = 'Full-Stack'
  and sort_order between 1 and 99
  and github_full_name is distinct from 'mouaz7/sprintflow-insight'
  and github_full_name is distinct from 'mouaz7/virtual-science-park';

insert into public.project (
  id, title, description, category, github_url, github_full_name,
  source_kind, languages, cover_image_href, visibility, sort_order, is_active
)
values
  (
    'b2261dae-e4dd-4ec6-b534-72f9069b4786',
    'SprintFlow Insight',
    'A sprint planning and delivery insight workspace for small teams, with a real-time Kanban board, backlog, sprints, forecasts and accessible charts. Built with Spring Boot, PostgreSQL, React and TypeScript, and tested end to end in CI.',
    'Full-Stack',
    'https://github.com/Mouaz7/sprintflow-insight',
    'mouaz7/sprintflow-insight',
    'github',
    array['Java', 'Spring Boot', 'PostgreSQL', 'React', 'TypeScript', 'Docker'],
    '/project-icons/java.svg',
    'public',
    1,
    true
  ),
  (
    'b24dd49b-d70f-4112-ae31-3096ac43825d',
    'Virtual Science Park',
    'A weekly, evidence-backed opportunity service for Blue Science Park members: funding calls, test facilities and events matched to each company with AI, with every claim linked to its source. Built with Next.js, Supabase, pgvector and Inngest.',
    'Full-Stack',
    'https://github.com/Mouaz7/Virtual-Science-Park',
    'mouaz7/virtual-science-park',
    'github',
    array['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'AI', 'Tailwind CSS'],
    '/project-icons/nextjs.svg',
    'public',
    2,
    true
  )
on conflict do nothing;

insert into public.content_translation (entity_type, entity_id, locale, fields)
values
  ('project', 'b2261dae-e4dd-4ec6-b534-72f9069b4786', 'sv', '{"title":"SprintFlow Insight","description":"En arbetsyta för sprintplanering och leveransinsikt för små team, med en Kanban-tavla i realtid, backlog, sprintar, prognoser och tillgängliga diagram. Byggd med Spring Boot, PostgreSQL, React och TypeScript, och testad från början till slut i CI."}'::jsonb),
  ('project', 'b2261dae-e4dd-4ec6-b534-72f9069b4786', 'ar', '{"title":"SprintFlow Insight","description":"مساحة عمل لتخطيط السبرنت ومتابعة التسليم للفرق الصغيرة، مع لوحة كانبان فورية وقائمة مهام وسبرنتات وتوقعات ورسوم بيانية سهلة الوصول. مبنية باستخدام Spring Boot وPostgreSQL وReact وTypeScript، ومختبرة بالكامل في CI."}'::jsonb),
  ('project', 'b24dd49b-d70f-4112-ae31-3096ac43825d', 'sv', '{"title":"Virtual Science Park","description":"En veckovis, källbelagd tjänst för Blue Science Parks medlemsföretag: utlysningar, testbäddar och evenemang matchas mot varje företag med AI, och varje påstående länkas till sin källa. Byggd med Next.js, Supabase, pgvector och Inngest."}'::jsonb),
  ('project', 'b24dd49b-d70f-4112-ae31-3096ac43825d', 'ar', '{"title":"Virtual Science Park","description":"خدمة أسبوعية مدعومة بالأدلة لأعضاء Blue Science Park: تُطابَق دعوات التمويل ومرافق الاختبار والفعاليات مع كل شركة باستخدام الذكاء الاصطناعي، مع ربط كل معلومة بمصدرها. مبنية باستخدام Next.js وSupabase وpgvector وInngest."}'::jsonb)
on conflict (entity_type, entity_id, locale) do nothing;

commit;

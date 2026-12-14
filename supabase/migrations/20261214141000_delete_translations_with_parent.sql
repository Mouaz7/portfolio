-- content_translation.entity_id is a text reference without a foreign key, so
-- deleting a parent row left its translations behind. An AFTER DELETE trigger
-- on each parent table now removes them. The second trigger argument names the
-- parent's key column: uuid ids are compared in their text form, while
-- home_capability.id and skill_category.name are already text.

begin;

create or replace function public.delete_entity_translations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.content_translation
  where entity_type = tg_argv[0]
    and entity_id = to_jsonb(old) ->> tg_argv[1];
  return old;
end;
$$;

revoke all on function public.delete_entity_translations() from public, anon, authenticated;

drop trigger if exists delete_translations on public.project;
create trigger delete_translations after delete on public.project
for each row execute function public.delete_entity_translations('project', 'id');

drop trigger if exists delete_translations on public.skill_category;
create trigger delete_translations after delete on public.skill_category
for each row execute function public.delete_entity_translations('skill_category', 'name');

drop trigger if exists delete_translations on public.journey_item;
create trigger delete_translations after delete on public.journey_item
for each row execute function public.delete_entity_translations('journey_item', 'id');

drop trigger if exists delete_translations on public.home_role;
create trigger delete_translations after delete on public.home_role
for each row execute function public.delete_entity_translations('home_role', 'id');

drop trigger if exists delete_translations on public.home_capability;
create trigger delete_translations after delete on public.home_capability
for each row execute function public.delete_entity_translations('home_capability', 'id');

drop trigger if exists delete_translations on public.site_profile;
create trigger delete_translations after delete on public.site_profile
for each row execute function public.delete_entity_translations('site_profile', 'id');

-- Remove translations whose parent is already gone. They are invisible to the
-- public (the read policy requires the parent) and only clutter Studio.
delete from public.content_translation as translation
where not case translation.entity_type
  when 'project' then exists (
    select 1 from public.project as parent where parent.id::text = translation.entity_id)
  when 'skill_category' then exists (
    select 1 from public.skill_category as parent where parent.name = translation.entity_id)
  when 'journey_item' then exists (
    select 1 from public.journey_item as parent where parent.id::text = translation.entity_id)
  when 'home_role' then exists (
    select 1 from public.home_role as parent where parent.id::text = translation.entity_id)
  when 'home_capability' then exists (
    select 1 from public.home_capability as parent where parent.id = translation.entity_id)
  when 'site_profile' then exists (
    select 1 from public.site_profile as parent where parent.id::text = translation.entity_id)
  else true
end;

commit;

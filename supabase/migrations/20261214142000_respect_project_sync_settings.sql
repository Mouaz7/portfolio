-- GitHub sync: leave owner decisions in Supabase alone.
--
-- * A project with sync_enabled = false is matched (so the repository is not
--   inserted a second time) but never changed by the sync.
-- * An existing project keeps its is_active and visibility. The sync used to
--   force both to visible on every run, which undid a project hidden in Studio.
--   A repository that disappears from GitHub is still hidden as before; if it
--   comes back, the owner shows it again in Studio. Projects that are already
--   hidden are not touched again, so their visibility setting is kept.
-- * A new repository is placed after the last project in its category instead
--   of at the position computed from the GitHub listing, which could collide
--   with or jump ahead of hand-ordered projects. The payload position is only
--   used for a category that has no projects yet.
-- * last_synced_at is timestamptz, so it is set with now().

create or replace function public.sync_github_projects(
  p_rows jsonb,
  p_seen_full_names text[]
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare item jsonb;
declare changed integer := 0;
declare deactivated integer := 0;
declare normalized_full_name text;
declare normalized_github_url text;
declare item_source_kind text;
declare target_project_id uuid;
declare target_sync_enabled boolean;
declare next_sort_order integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('github_project_sync', 0));

  for item in select value from jsonb_array_elements(p_rows) loop
    normalized_full_name := nullif(lower(item->>'github_full_name'), '');
    normalized_github_url := lower(rtrim(item->>'github_url', '/'));
    item_source_kind := coalesce(item->>'source_kind', 'github');
    target_project_id := null;
    target_sync_enabled := null;

    select project.id, project.sync_enabled
    into target_project_id, target_sync_enabled
    from public.project as project
    where (normalized_full_name is not null and lower(project.github_full_name) = normalized_full_name)
       or lower(rtrim(project.github_url, '/')) = normalized_github_url
       or (
         item_source_kind = 'manual'
         and (
           lower(coalesce(project.github_full_name, '')) = 'mouaz7/portfolio'
           or lower(rtrim(project.github_url, '/')) = 'https://github.com/mouaz7/portfolio'
           or (project.source_kind = 'manual' and lower(project.title) = lower(item->>'title'))
         )
       )
    order by
      case
        when normalized_full_name is not null
          and lower(project.github_full_name) = normalized_full_name then 0
        when lower(rtrim(project.github_url, '/')) = normalized_github_url then 1
        else 2
      end,
      project.is_active desc,
      project.created_at asc,
      project.id asc
    limit 1
    for update;

    if target_project_id is not null then
      if not target_sync_enabled then
        continue;
      end if;

      update public.project
      set github_full_name = case
            when item_source_kind = 'manual' then null
            else coalesce(normalized_full_name, github_full_name)
          end,
          github_url = case
            when item_source_kind = 'manual' then item->>'github_url'
            else github_url
          end,
          source_kind = case
            when item_source_kind = 'manual' then 'manual'
            else source_kind
          end,
          last_synced_at = now()
      where id = target_project_id;

      changed := changed + 1;
      continue;
    end if;

    select max(project.sort_order) + 1
    into next_sort_order
    from public.project as project
    where project.category = item->>'category';

    insert into public.project(
      title, description, category, github_url, languages, cover_image_href,
      is_active, sort_order, source_kind, github_full_name, sync_enabled,
      last_synced_at, visibility
    ) values (
      item->>'title', coalesce(item->>'description', ''), item->>'category',
      item->>'github_url',
      coalesce(array(select jsonb_array_elements_text(item->'languages')), '{}'::text[]),
      item->>'cover_image_href', true,
      coalesce(next_sort_order, (item->>'sort_order')::integer, 0),
      item_source_kind, normalized_full_name, true, now(), 'public'
    );
    changed := changed + 1;
  end loop;

  update public.project
  set is_active = false,
      visibility = 'private',
      last_synced_at = now()
  where source_kind = 'github'
    and sync_enabled
    and is_active
    and github_full_name is not null
    and not (lower(github_full_name) = any(coalesce(p_seen_full_names, '{}'::text[])));
  get diagnostics deactivated = row_count;
  changed := changed + deactivated;
  return changed;
end;
$$;

revoke all on function public.sync_github_projects(jsonb,text[]) from public, anon, authenticated;
grant execute on function public.sync_github_projects(jsonb,text[]) to service_role;

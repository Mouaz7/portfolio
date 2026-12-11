-- The portfolio source moved from the private `portfolio-` repository to the
-- public `portfolio` repository. Point the existing card at the public one.
-- The project id remains unchanged, so localized content keeps its reference.

begin;

update public.project
set github_url = 'https://github.com/Mouaz7/portfolio',
    github_full_name = case
      when lower(github_full_name) = 'mouaz7/portfolio-' then 'Mouaz7/portfolio'
      else github_full_name
    end,
    updated_at = timezone('utc', now())
where lower(rtrim(github_url, '/')) = 'https://github.com/mouaz7/portfolio-'
  and not exists (
    select 1
    from public.project as replacement
    where lower(rtrim(replacement.github_url, '/')) = 'https://github.com/mouaz7/portfolio'
       or lower(replacement.github_full_name) = 'mouaz7/portfolio'
  );

commit;

-- The 2026-2027 C++ teaching assistant appointment started in November 2026,
-- not September. Only that row is changed; the 2025-2026 period stays as is.

begin;

update public.journey_item
set start_date = '2026-11-01T00:00:00+00:00',
    updated_at = timezone('utc', now())
where id = '5af63e1d-e4d5-438a-9845-c33fe4834273'
  and start_date = '2026-09-01T00:00:00+00:00';

commit;

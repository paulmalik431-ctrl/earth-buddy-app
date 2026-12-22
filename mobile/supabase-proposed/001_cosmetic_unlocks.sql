-- PROPOSED, NOT APPLIED. Review, apply to a staging project first, then production.
-- Kept outside supabase/migrations on purpose so nothing applies it automatically.
--
-- Rewarded ads in the new ECO App give cosmetic badges only, never ECOIN
-- (AdMob: cryptocurrency may not be offered as a reward). This adds a separate
-- table so the existing leaderboard badges (user_badges) are untouched.

create table if not exists public.cosmetic_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item text not null,
  source text not null default 'rewarded_ad',
  created_at timestamptz not null default now()
);

create index if not exists cosmetic_unlocks_user_day
  on public.cosmetic_unlocks (user_id, created_at desc);

alter table public.cosmetic_unlocks enable row level security;

drop policy if exists "read own cosmetics" on public.cosmetic_unlocks;
create policy "read own cosmetics" on public.cosmetic_unlocks
  for select using (auth.uid() = user_id);
-- No insert/update/delete policies: rows are written only by grant_ad_cosmetic.

create or replace function public.grant_ad_cosmetic()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_today int;
  v_items text[] := array['Seedling', 'Sapling', 'Canopy', 'River', 'Savanna', 'Rain', 'Sunbird', 'Baobab'];
  v_item text;
begin
  if v_uid is null then
    raise exception 'not signed in';
  end if;

  select count(*) into v_today
  from public.cosmetic_unlocks
  where user_id = v_uid
    and created_at >= date_trunc('day', now() at time zone 'Africa/Nairobi') at time zone 'Africa/Nairobi';

  if v_today >= 5 then
    raise exception 'daily badge limit reached';
  end if;

  v_item := v_items[1 + floor(random() * array_length(v_items, 1))::int];
  insert into public.cosmetic_unlocks (user_id, item) values (v_uid, v_item);

  return jsonb_build_object('badge', v_item, 'remaining_today', 4 - v_today);
end;
$$;

revoke all on function public.grant_ad_cosmetic() from public, anon;
grant execute on function public.grant_ad_cosmetic() to authenticated;

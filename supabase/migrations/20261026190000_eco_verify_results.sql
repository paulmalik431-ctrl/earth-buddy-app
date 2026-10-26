-- ECO Verify (Meta Global AI Developer Hackathon, Oct 2026)
-- Append-only results of Meta-model checks on tree plantings. Adds one new table only:
-- planting_records, balances and the live reward flow are untouched.

create table if not exists public.verify_results (
  id uuid primary key default gen_random_uuid(),
  planting_id uuid not null references public.planting_records(id) on delete cascade,
  run_by uuid not null default auth.uid(),
  recommendation text not null check (recommendation in ('consistent', 'unresolved', 'contradicted')),
  reasons jsonb not null default '[]'::jsonb,
  sam_prompt text not null,
  sam_planting jsonb not null,
  sam_followup jsonb,
  spark jsonb not null,
  models jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_verify_results_planting on public.verify_results(planting_id, created_at desc);

alter table public.verify_results enable row level security;

create policy "verify results: ops staff read" on public.verify_results
  for select to authenticated using (public.ops_can_read_all(auth.uid()));

create policy "verify results: reviewers append their own runs" on public.verify_results
  for insert to authenticated with check (public.ops_can_review(auth.uid()) and run_by = auth.uid());

create or replace function public.verify_results_immutable() returns trigger
language plpgsql set search_path = public as $$
begin raise exception 'verify_results is append-only'; end $$;

create trigger verify_results_no_update before update or delete on public.verify_results
  for each row execute function public.verify_results_immutable();
create trigger verify_results_no_truncate before truncate on public.verify_results
  for each statement execute function public.verify_results_immutable();

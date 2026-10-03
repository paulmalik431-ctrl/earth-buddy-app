revoke all on public.ops_records, public.ops_evidence, public.ops_flags, public.ops_opportunities, public.ops_events, public.ops_staff_roles from anon, authenticated;
grant insert on public.ops_records to anon;
grant select, insert, update on public.ops_records, public.ops_flags, public.ops_opportunities to authenticated;
grant select, insert on public.ops_evidence to authenticated;
grant select on public.ops_events to authenticated;
grant select, insert, delete on public.ops_staff_roles to authenticated;
revoke all on function public.ops_try_uuid(text) from anon;
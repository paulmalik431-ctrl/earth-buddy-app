
create type public.ops_role as enum ('administrator','reviewer','field_officer','analyst');

create table public.ops_staff_roles(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.ops_role not null,
  granted_by uuid,
  created_at timestamptz not null default now(),
  unique(user_id, role)
);
grant select, insert, delete on public.ops_staff_roles to authenticated;
grant all on public.ops_staff_roles to service_role;
alter table public.ops_staff_roles enable row level security;

-- Role helpers (SECURITY DEFINER, read roles tables directly; existing user_roles 'admin' => administrator)
create or replace function public.ops_has_role(_uid uuid, _role public.ops_role)
returns boolean language sql stable security definer set search_path = public as $$
  select _uid is not null and (
    exists(select 1 from public.ops_staff_roles where user_id=_uid and role=_role)
    or (_role='administrator' and exists(select 1 from public.user_roles where user_id=_uid and role='admin'))
  )
$$;
create or replace function public.ops_can_review(_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ops_has_role(_uid,'administrator') or public.ops_has_role(_uid,'reviewer') $$;
create or replace function public.ops_can_read_all(_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ops_can_review(_uid) or public.ops_has_role(_uid,'analyst') $$;
create or replace function public.ops_is_staff_writer(_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.ops_can_review(_uid) or public.ops_has_role(_uid,'field_officer') $$;
create or replace function public.ops_my_roles() returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(r::text), '{}') from unnest(enum_range(null::public.ops_role)) r
  where public.ops_has_role(auth.uid(), r) $$;

revoke all on function public.ops_has_role(uuid,public.ops_role), public.ops_can_review(uuid), public.ops_can_read_all(uuid), public.ops_is_staff_writer(uuid), public.ops_my_roles() from public, anon;
grant execute on function public.ops_has_role(uuid,public.ops_role), public.ops_can_review(uuid), public.ops_can_read_all(uuid), public.ops_is_staff_writer(uuid), public.ops_my_roles() to authenticated, service_role;

create policy "ops roles: read own or admin" on public.ops_staff_roles for select to authenticated
  using (user_id = auth.uid() or public.ops_has_role(auth.uid(),'administrator'));
create policy "ops roles: admin grants" on public.ops_staff_roles for insert to authenticated
  with check (public.ops_has_role(auth.uid(),'administrator'));
create policy "ops roles: admin revokes" on public.ops_staff_roles for delete to authenticated
  using (public.ops_has_role(auth.uid(),'administrator'));

-- Records
create table public.ops_records(
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (record_type in ('activity','resource','opportunity','claim','transaction')),
  title text not null check (char_length(title) between 1 and 200),
  submitter_user_id uuid,
  responsible_person text check (char_length(responsible_person) <= 200),
  organisation text check (char_length(organisation) <= 200),
  contact text check (char_length(contact) <= 200),
  description text check (char_length(description) <= 5000),
  event_date date,
  location_text text check (char_length(location_text) <= 300),
  county text check (char_length(county) <= 100),
  lat numeric check (lat between -90 and 90),
  lng numeric check (lng between -180 and 180),
  purpose text check (char_length(purpose) <= 2000),
  process text check (char_length(process) <= 3000),
  costs numeric,
  revenue numeric,
  quantity numeric,
  quantity_unit text check (char_length(quantity_unit) <= 50),
  next_action text check (char_length(next_action) <= 1000),
  source text not null check (source in ('app','website','staff_entry','partner_feed','integration')),
  status text not null default 'new' check (status in ('new','under_review','action_required','verified','rejected')),
  status_reason text check (char_length(status_reason) <= 2000),
  assurance_level text not null default 'self_reported' check (assurance_level in ('self_reported','ai_flagged','human_reviewed','independently_verified')),
  assigned_reviewer uuid,
  assigned_officer uuid,
  follow_up_action text check (char_length(follow_up_action) <= 1000),
  follow_up_due date,
  original_submission jsonb,
  is_test boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.ops_records(status, is_test);
create index on public.ops_records(submitter_user_id);
grant insert on public.ops_records to anon;
grant select, insert, update on public.ops_records to authenticated;
grant all on public.ops_records to service_role;
alter table public.ops_records enable row level security;

create policy "ops records: read own/assigned/staff" on public.ops_records for select to authenticated
  using (submitter_user_id = auth.uid() or assigned_officer = auth.uid() or assigned_reviewer = auth.uid() or public.ops_can_read_all(auth.uid()));
create policy "ops records: user app submission" on public.ops_records for insert to authenticated
  with check (submitter_user_id = auth.uid() and source = 'app' and status='new');
create policy "ops records: staff entry" on public.ops_records for insert to authenticated
  with check (source = 'staff_entry' and public.ops_is_staff_writer(auth.uid()) and status='new');
create policy "ops records: anonymous website" on public.ops_records for insert to anon
  with check (source = 'website' and submitter_user_id is null and status='new' and assurance_level='self_reported'
              and assigned_reviewer is null and assigned_officer is null and created_by is null);
create policy "ops records: reviewers update" on public.ops_records for update to authenticated
  using (public.ops_can_review(auth.uid())) with check (public.ops_can_review(auth.uid()));
create policy "ops records: officers update assigned" on public.ops_records for update to authenticated
  using (assigned_officer = auth.uid() and public.ops_has_role(auth.uid(),'field_officer'))
  with check (assigned_officer = auth.uid());

-- Evidence
create table public.ops_evidence(
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.ops_records(id) on delete restrict,
  file_path text not null unique,
  file_name text not null check (char_length(file_name) <= 255),
  mime text,
  size_bytes bigint,
  sha256 text check (sha256 ~ '^[0-9a-f]{64}$'),
  uploaded_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
grant select, insert on public.ops_evidence to authenticated;
grant all on public.ops_evidence to service_role;
alter table public.ops_evidence enable row level security;

create or replace function public.ops_can_read_record(_rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.ops_records r where r.id=_rid and (
    r.submitter_user_id = auth.uid() or r.assigned_officer = auth.uid() or r.assigned_reviewer = auth.uid() or public.ops_can_read_all(auth.uid())))
$$;
create or replace function public.ops_can_attach(_rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.ops_records r where r.id=_rid and (
    (r.submitter_user_id = auth.uid() and r.status in ('new','action_required'))
    or r.assigned_officer = auth.uid() or public.ops_can_review(auth.uid())
    or (r.source='staff_entry' and r.created_by = auth.uid())))
$$;
revoke all on function public.ops_can_read_record(uuid), public.ops_can_attach(uuid) from public, anon;
grant execute on function public.ops_can_read_record(uuid), public.ops_can_attach(uuid) to authenticated, service_role;

create policy "ops evidence: read with record" on public.ops_evidence for select to authenticated
  using (public.ops_can_read_record(record_id));
create policy "ops evidence: attach" on public.ops_evidence for insert to authenticated
  with check (uploaded_by = auth.uid() and public.ops_can_attach(record_id) and file_path like record_id::text || '/%');

-- Flags
create table public.ops_flags(
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.ops_records(id) on delete restrict,
  kind text not null check (kind in ('duplicate','inconsistency','missing_evidence','contradiction','other')),
  severity text not null check (severity in ('low','medium','high','critical')),
  origin text not null check (origin in ('ai','reviewer','rule')),
  explanation text not null check (char_length(explanation) between 3 and 4000),
  source_record_ids uuid[] not null default '{}',
  confidence numeric check (confidence between 0 and 1),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  resolution_reason text check (char_length(resolution_reason) <= 2000),
  resolved_by uuid,
  resolved_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.ops_flags(record_id, status);
grant select, insert, update on public.ops_flags to authenticated;
grant all on public.ops_flags to service_role;
alter table public.ops_flags enable row level security;
create policy "ops flags: staff read" on public.ops_flags for select to authenticated using (public.ops_can_read_all(auth.uid()));
create policy "ops flags: reviewers create" on public.ops_flags for insert to authenticated
  with check (public.ops_can_review(auth.uid()) and status='open' and origin in ('ai','reviewer'));
create policy "ops flags: reviewers resolve" on public.ops_flags for update to authenticated
  using (public.ops_can_review(auth.uid())) with check (public.ops_can_review(auth.uid()));

-- Opportunities
create table public.ops_opportunities(
  id uuid primary key default gen_random_uuid(),
  record_ids uuid[] not null default '{}',
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 4000),
  demand_source_reference text check (char_length(demand_source_reference) <= 1000),
  estimated_value numeric,
  estimate_currency text default 'KES',
  is_estimate boolean not null default true check (is_estimate),
  origin text not null default 'reviewer' check (origin in ('ai','reviewer')),
  confidence numeric check (confidence between 0 and 1),
  status text not null default 'unverified_lead' check (status in ('unverified_lead','traceable','pursuing','closed')),
  is_test boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.ops_opportunities to authenticated;
grant all on public.ops_opportunities to service_role;
alter table public.ops_opportunities enable row level security;
create policy "ops opps: staff read" on public.ops_opportunities for select to authenticated using (public.ops_can_read_all(auth.uid()));
create policy "ops opps: reviewers create" on public.ops_opportunities for insert to authenticated with check (public.ops_can_review(auth.uid()));
create policy "ops opps: reviewers update" on public.ops_opportunities for update to authenticated using (public.ops_can_review(auth.uid())) with check (public.ops_can_review(auth.uid()));

-- Events (append-only)
create table public.ops_events(
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  entity text not null,
  entity_id text,
  record_id uuid,
  before_summary jsonb,
  after_summary jsonb,
  reason text,
  created_at timestamptz not null default now()
);
create index on public.ops_events(record_id, created_at desc);
grant select on public.ops_events to authenticated;
grant select on public.ops_events to service_role;
alter table public.ops_events enable row level security;
create policy "ops events: read" on public.ops_events for select to authenticated
  using (public.ops_can_read_all(auth.uid()) or (record_id is not null and public.ops_can_read_record(record_id)));

create or replace function public.ops_events_immutable() returns trigger language plpgsql set search_path=public as $$
begin raise exception 'ops_events is append-only'; end $$;
create trigger ops_events_no_update before update or delete on public.ops_events for each row execute function public.ops_events_immutable();
create trigger ops_events_no_truncate before truncate on public.ops_events for each statement execute function public.ops_events_immutable();

create or replace function public.ops_log(_action text, _entity text, _entity_id text, _record uuid, _before jsonb, _after jsonb, _reason text)
returns void language sql security definer set search_path=public as $$
  insert into public.ops_events(actor, action, entity, entity_id, record_id, before_summary, after_summary, reason)
  values (auth.uid(), _action, _entity, _entity_id, _record, _before, _after, _reason) $$;
revoke all on function public.ops_log(text,text,text,uuid,jsonb,jsonb,text) from public, anon, authenticated;

-- Documented admin correction: never edits history, appends a correction entry that itself is logged.
create or replace function public.ops_admin_correct_event(p_event_id bigint, p_correction text)
returns void language plpgsql security definer set search_path=public as $$
declare e public.ops_events;
begin
  if not public.ops_has_role(auth.uid(),'administrator') then raise exception 'administrator role required'; end if;
  if coalesce(trim(p_correction),'') = '' then raise exception 'a correction reason is required'; end if;
  select * into e from public.ops_events where id = p_event_id;
  if not found then raise exception 'event not found'; end if;
  perform public.ops_log('admin_correction','ops_events', p_event_id::text, e.record_id, to_jsonb(e), null, p_correction);
end $$;
revoke all on function public.ops_admin_correct_event(bigint,text) from public, anon;
grant execute on function public.ops_admin_correct_event(bigint,text) to authenticated;

-- Record triggers
create or replace function public.ops_records_before() returns trigger language plpgsql security definer set search_path=public as $$
declare uid uuid := auth.uid(); reviewer boolean := public.ops_can_review(auth.uid());
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if not reviewer then
      new.status := 'new'; new.assurance_level := 'self_reported'; new.assigned_reviewer := null; new.status_reason := null;
    end if;
    new.created_at := now();
    new.original_submission := to_jsonb(new) - 'original_submission';
    return new;
  end if;
  -- UPDATE
  new.original_submission := old.original_submission;
  new.created_at := old.created_at; new.created_by := old.created_by;
  new.submitter_user_id := old.submitter_user_id; new.source := old.source;
  if new.is_test is distinct from old.is_test and not public.ops_has_role(uid,'administrator') then new.is_test := old.is_test; end if;
  if not reviewer then
    -- field officers may not decide, reassign or change assurance
    if new.status in ('verified','rejected') and new.status is distinct from old.status then
      raise exception 'Only reviewers or administrators can verify or reject records';
    end if;
    new.assurance_level := old.assurance_level; new.assigned_reviewer := old.assigned_reviewer; new.assigned_officer := old.assigned_officer;
  end if;
  if new.status is distinct from old.status and new.status in ('verified','rejected') then
    if uid is null then raise exception 'Verification decisions require a signed-in human reviewer'; end if;
    if coalesce(trim(new.status_reason),'') = '' or new.status_reason is not distinct from old.status_reason then
      raise exception 'A new reason is required to % a record', case when new.status='verified' then 'verify' else 'reject' end;
    end if;
    if new.status = 'verified' then
      if exists(select 1 from public.ops_flags f where f.record_id=new.id and f.status='open' and f.severity='critical') then
        raise exception 'Cannot verify: this record has an open critical flag';
      end if;
      if new.assurance_level in ('self_reported','ai_flagged') then new.assurance_level := 'human_reviewed'; end if;
    end if;
  end if;
  if new.status = 'action_required' and new.status is distinct from old.status and coalesce(trim(new.status_reason),'')='' then
    raise exception 'Say what action is required';
  end if;
  return new;
end $$;
create trigger ops_records_before_trg before insert or update on public.ops_records for each row execute function public.ops_records_before();

create or replace function public.ops_records_after() returns trigger language plpgsql security definer set search_path=public as $$
declare b jsonb := '{}'; a jsonb := '{}'; k text;
begin
  if tg_op='INSERT' then
    perform public.ops_log('record_created','ops_records',new.id::text,new.id,null,
      jsonb_build_object('title',new.title,'source',new.source,'status',new.status,'record_type',new.record_type),null);
    if new.source='website' then null; end if;
    return new;
  end if;
  for k in select jsonb_object_keys(to_jsonb(new)) loop
    if k not in ('updated_at','original_submission') and (to_jsonb(new)->k) is distinct from (to_jsonb(old)->k) then
      b := b || jsonb_build_object(k, to_jsonb(old)->k); a := a || jsonb_build_object(k, to_jsonb(new)->k);
    end if;
  end loop;
  if a <> '{}' then
    perform public.ops_log(case when new.status is distinct from old.status then 'status_changed' else 'record_updated' end,
      'ops_records', new.id::text, new.id, b, a, case when new.status_reason is distinct from old.status_reason then new.status_reason end);
  end if;
  return new;
end $$;
create trigger ops_records_after_trg after insert or update on public.ops_records for each row execute function public.ops_records_after();

-- Rule flag: duplicate-looking records (same type, same normalised title, within 30 days)
create or replace function public.ops_rule_duplicate() returns trigger language plpgsql security definer set search_path=public as $$
declare ids uuid[];
begin
  select array_agg(id) into ids from public.ops_records r
   where r.id <> new.id and r.record_type=new.record_type and r.is_test=new.is_test
     and lower(regexp_replace(r.title,'\s+',' ','g')) = lower(regexp_replace(new.title,'\s+',' ','g'))
     and coalesce(r.county,'') = coalesce(new.county,'')
     and abs(coalesce(r.event_date, r.created_at::date) - coalesce(new.event_date, new.created_at::date)) <= 30;
  if ids is not null then
    insert into public.ops_flags(record_id, kind, severity, origin, explanation, source_record_ids, confidence, created_by)
    values (new.id,'duplicate','medium','rule','Same type, title and county as '||array_length(ids,1)||' record(s) within 30 days.', ids, 0.6, null);
  end if;
  return new;
end $$;
create trigger ops_rule_duplicate_trg after insert on public.ops_records for each row execute function public.ops_rule_duplicate();

-- Flags triggers
create or replace function public.ops_flags_before() returns trigger language plpgsql security definer set search_path=public as $$
begin
  new.updated_at := now();
  if tg_op='INSERT' then new.created_at := now(); return new; end if;
  new.record_id := old.record_id; new.kind := old.kind; new.origin := old.origin; new.explanation := old.explanation;
  new.created_at := old.created_at; new.created_by := old.created_by;
  if new.status is distinct from old.status and new.status in ('resolved','dismissed') then
    if coalesce(trim(new.resolution_reason),'')='' then raise exception 'A reason is required to resolve or dismiss a flag'; end if;
    new.resolved_by := auth.uid(); new.resolved_at := now();
  end if;
  return new;
end $$;
create trigger ops_flags_before_trg before insert or update on public.ops_flags for each row execute function public.ops_flags_before();

create or replace function public.ops_flags_after() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then
    perform public.ops_log('flag_raised','ops_flags',new.id::text,new.record_id,null,
      jsonb_build_object('kind',new.kind,'severity',new.severity,'origin',new.origin,'explanation',new.explanation),null);
  elsif new.status is distinct from old.status or new.severity is distinct from old.severity then
    perform public.ops_log('flag_'||new.status,'ops_flags',new.id::text,new.record_id,
      jsonb_build_object('status',old.status,'severity',old.severity), jsonb_build_object('status',new.status,'severity',new.severity), new.resolution_reason);
  end if;
  return new;
end $$;
create trigger ops_flags_after_trg after insert or update on public.ops_flags for each row execute function public.ops_flags_after();

-- Opportunity triggers: traceable requires a demand source
create or replace function public.ops_opps_before() returns trigger language plpgsql security definer set search_path=public as $$
begin
  new.updated_at := now();
  if tg_op='UPDATE' then new.created_at := old.created_at; new.created_by := old.created_by; new.origin := old.origin; end if;
  if coalesce(trim(new.demand_source_reference),'')='' and new.status in ('traceable','pursuing') then
    new.status := 'unverified_lead';
  end if;
  return new;
end $$;
create trigger ops_opps_before_trg before insert or update on public.ops_opportunities for each row execute function public.ops_opps_before();
create or replace function public.ops_opps_after() returns trigger language plpgsql security definer set search_path=public as $$
begin
  perform public.ops_log(lower(tg_op)||'_opportunity','ops_opportunities',new.id::text,new.record_ids[1],
    case when tg_op='UPDATE' then jsonb_build_object('status',old.status,'demand_source_reference',old.demand_source_reference) end,
    jsonb_build_object('title',new.title,'status',new.status,'demand_source_reference',new.demand_source_reference,'origin',new.origin),null);
  return new;
end $$;
create trigger ops_opps_after_trg after insert or update on public.ops_opportunities for each row execute function public.ops_opps_after();

create or replace function public.ops_evidence_after() returns trigger language plpgsql security definer set search_path=public as $$
begin
  perform public.ops_log('evidence_added','ops_evidence',new.id::text,new.record_id,null,
    jsonb_build_object('file_name',new.file_name,'sha256',new.sha256,'mime',new.mime),null);
  return new;
end $$;
create trigger ops_evidence_after_trg after insert on public.ops_evidence for each row execute function public.ops_evidence_after();

create or replace function public.ops_roles_after() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then
    perform public.ops_log('role_granted','ops_staff_roles',new.user_id::text,null,null,jsonb_build_object('user_id',new.user_id,'role',new.role),null);
    return new;
  end if;
  perform public.ops_log('role_revoked','ops_staff_roles',old.user_id::text,null,jsonb_build_object('user_id',old.user_id,'role',old.role),null,null);
  return old;
end $$;
create trigger ops_roles_after_trg after insert or delete on public.ops_staff_roles for each row execute function public.ops_roles_after();
create or replace function public.ops_roles_before() returns trigger language plpgsql security definer set search_path=public as $$
begin new.granted_by := auth.uid(); new.created_at := now(); return new; end $$;
create trigger ops_roles_before_trg before insert on public.ops_staff_roles for each row execute function public.ops_roles_before();

revoke all on function public.ops_records_before(), public.ops_records_after(), public.ops_rule_duplicate(), public.ops_flags_before(), public.ops_flags_after(),
  public.ops_opps_before(), public.ops_opps_after(), public.ops_evidence_after(), public.ops_roles_after(), public.ops_roles_before(), public.ops_events_immutable() from public, anon, authenticated;

-- Admin helpers
create or replace function public.ops_grant_role_by_email(p_email text, p_role public.ops_role)
returns uuid language plpgsql security definer set search_path=public as $$
declare uid uuid;
begin
  if not public.ops_has_role(auth.uid(),'administrator') then raise exception 'administrator role required'; end if;
  select id into uid from auth.users where lower(email)=lower(trim(p_email));
  if uid is null then raise exception 'No account with that email'; end if;
  insert into public.ops_staff_roles(user_id, role) values (uid, p_role) on conflict do nothing;
  return uid;
end $$;

create or replace function public.ops_list_staff()
returns table(user_id uuid, email text, display_name text, roles text[])
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.ops_can_read_all(auth.uid()) then raise exception 'not permitted'; end if;
  return query
  select s.user_id, u.email::text, coalesce(p.full_name, p.first_name, p.username), array_agg(s.role::text order by s.role)
  from public.ops_staff_roles s left join auth.users u on u.id=s.user_id left join public.profiles p on p.id=s.user_id
  group by s.user_id, u.email, p.full_name, p.first_name, p.username;
end $$;

create or replace function public.ops_people_names(p_ids uuid[])
returns table(user_id uuid, display_name text)
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.ops_can_read_all(auth.uid()) then raise exception 'not permitted'; end if;
  return query select p.id, coalesce(p.full_name, nullif(trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),''), p.username, 'Unnamed user')
  from public.profiles p where p.id = any(p_ids);
end $$;

-- Read-only view of EXISTING tree-planting submissions (no migration of data)
create or replace function public.ops_list_tree_plantings(p_limit int default 500)
returns table(id uuid, user_id uuid, display_name text, planted_at timestamptz, gps_lat numeric, gps_lng numeric, photo_url text,
              followup_photo_url text, status text, ecoin_awarded numeric, followup_due_at timestamptz, followup_submitted_at timestamptz, rejection_reason text)
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.ops_can_read_all(auth.uid()) then raise exception 'not permitted'; end if;
  return query select t.id, t.user_id, coalesce(p.full_name, p.first_name, p.username), t.planted_at, t.gps_lat, t.gps_lng, t.photo_url,
    t.followup_photo_url, t.status, t.ecoin_awarded, t.followup_due_at, t.followup_submitted_at, t.rejection_reason
  from public.planting_records t left join public.profiles p on p.id=t.user_id
  order by t.planted_at desc limit least(greatest(p_limit,1),2000);
end $$;

revoke all on function public.ops_grant_role_by_email(text,public.ops_role), public.ops_list_staff(), public.ops_people_names(uuid[]), public.ops_list_tree_plantings(int) from public, anon;
grant execute on function public.ops_grant_role_by_email(text,public.ops_role), public.ops_list_staff(), public.ops_people_names(uuid[]), public.ops_list_tree_plantings(int) to authenticated;

-- Storage policies (bucket "ops-evidence" created separately as private)
create or replace function public.ops_try_uuid(_t text) returns uuid language sql immutable set search_path=public as $$
  select case when _t ~ '^[0-9a-fA-F-]{36}$' then _t::uuid end $$;
create policy "ops evidence files: read" on storage.objects for select to authenticated
  using (bucket_id='ops-evidence' and public.ops_can_read_record(public.ops_try_uuid((storage.foldername(name))[1])));
create policy "ops evidence files: upload" on storage.objects for insert to authenticated
  with check (bucket_id='ops-evidence' and public.ops_can_attach(public.ops_try_uuid((storage.foldername(name))[1])));
-- Additive: staff with read-all may view existing tree-planting photos (owner policies unchanged)
create policy "ops staff read tree-planting photos" on storage.objects for select to authenticated
  using (bucket_id='tree-plantings' and public.ops_can_read_all(auth.uid()));

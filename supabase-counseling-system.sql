-- Sensitive counseling subsystem. Apply through the Supabase migration runner only.
-- This migration is additive: it never deletes or rewrites payment/enrollment data.
create extension if not exists pgcrypto;

create table if not exists public.counseling_requests (
  id uuid primary key default gen_random_uuid(),
  firebase_uid text not null,
  enrollment_id text not null,
  attempt_no integer not null default 1 check (attempt_no > 0),
  order_id text,
  course_id text not null,
  product_id text not null,
  course_name text,
  counseling_type text check (counseling_type in ('written','phone')),
  type_confirmed_at timestamptz,
  case_type text,
  status text not null default 'method_required' check (status in ('method_required','written_draft','submitted','reviewing','followup_requested','followup_answered','phone_scheduling','phone_confirmation','completed','documents_preparing','documents_emailed','reapplication_allowed')),
  phone text,
  preferred_date date,
  preferred_time text,
  available_periods text[] default '{}',
  phone_message text,
  counselor_id text,
  consent_privacy_version text,
  consent_sensitive_version text,
  consented_at timestamptz,
  submitted_at timestamptz,
  completed_at timestamptz,
  documents_prepared_at timestamptz,
  documents_emailed_at timestamptz,
  documents_emailed_to text,
  documents_emailed_by text,
  retention_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (enrollment_id, attempt_no)
);

-- Existing counseling requests are preserved. These nullable columns only add
-- the coarse address collected for new written-counseling submissions.
alter table public.counseling_requests
  add column if not exists address_province text,
  add column if not exists address_city text;

create table if not exists public.counseling_answers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.counseling_requests(id),
  question_key text not null,
  question_number integer not null,
  question_version text not null,
  question_snapshot text not null,
  answer_json jsonb not null default 'null'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, question_key)
);

create table if not exists public.counseling_followups (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.counseling_requests(id),
  counselor_id text not null,
  question text not null,
  answer text,
  asked_at timestamptz not null default now(),
  answered_at timestamptz,
  status text not null default 'asked' check (status in ('asked','answered'))
);

create table if not exists public.counseling_notes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.counseling_requests(id),
  admin_user_id text not null,
  note text not null,
  note_type text not null default 'internal',
  created_at timestamptz not null default now()
);

create table if not exists public.counseling_access_logs (
  id uuid primary key default gen_random_uuid(),
  counseling_request_id uuid not null references public.counseling_requests(id),
  actor_user_id text not null,
  actor_role text not null,
  action text not null,
  created_at timestamptz not null default now()
);

create index if not exists counseling_requests_uid_idx on public.counseling_requests(firebase_uid, created_at desc);
create index if not exists counseling_requests_status_idx on public.counseling_requests(status, updated_at desc);
create index if not exists counseling_answers_request_idx on public.counseling_answers(request_id, question_number);
create index if not exists counseling_followups_request_idx on public.counseling_followups(request_id, asked_at);
create index if not exists counseling_notes_request_idx on public.counseling_notes(request_id, created_at);
create index if not exists counseling_access_logs_request_idx on public.counseling_access_logs(counseling_request_id, created_at desc);

create or replace function public.counseling_firebase_uid() returns text language sql stable as $$
  select nullif(coalesce(auth.jwt()->>'firebase_uid', auth.jwt()->>'sub'), '')
$$;
create or replace function public.counseling_is_staff() returns boolean language sql stable as $$
  select coalesce((auth.jwt()->>'counseling_staff')::boolean, false) or auth.jwt()->>'role' in ('admin','superadmin','operator','counselor')
$$;
create or replace function public.set_counseling_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;

drop trigger if exists counseling_requests_updated_at on public.counseling_requests;
create trigger counseling_requests_updated_at before update on public.counseling_requests for each row execute function public.set_counseling_updated_at();
drop trigger if exists counseling_answers_updated_at on public.counseling_answers;
create trigger counseling_answers_updated_at before update on public.counseling_answers for each row execute function public.set_counseling_updated_at();

create or replace function public.protect_submitted_counseling_answer() returns trigger language plpgsql as $$
declare request_submitted_at timestamptz;
begin
  select submitted_at into request_submitted_at from public.counseling_requests where id=old.request_id;
  if request_submitted_at is not null and not public.counseling_is_staff() then
    raise exception 'SUBMITTED_COUNSELING_IMMUTABLE' using errcode='42501';
  end if;
  -- Staff must use follow-ups/notes; the original answer is immutable for everyone.
  if request_submitted_at is not null then raise exception 'SUBMITTED_COUNSELING_IMMUTABLE' using errcode='42501'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists protect_submitted_counseling_answer on public.counseling_answers;
create trigger protect_submitted_counseling_answer before update or delete on public.counseling_answers for each row execute function public.protect_submitted_counseling_answer();

alter table public.counseling_requests enable row level security;
alter table public.counseling_answers enable row level security;
alter table public.counseling_followups enable row level security;
alter table public.counseling_notes enable row level security;
alter table public.counseling_access_logs enable row level security;

drop policy if exists counseling_requests_owner_select on public.counseling_requests;
create policy counseling_requests_owner_select on public.counseling_requests for select to authenticated using (firebase_uid=public.counseling_firebase_uid() or public.counseling_is_staff());
drop policy if exists counseling_requests_owner_draft_update on public.counseling_requests;
create policy counseling_requests_owner_draft_update on public.counseling_requests for update to authenticated using ((firebase_uid=public.counseling_firebase_uid() and submitted_at is null) or public.counseling_is_staff()) with check ((firebase_uid=public.counseling_firebase_uid() and submitted_at is null) or public.counseling_is_staff());
drop policy if exists counseling_answers_owner_select on public.counseling_answers;
create policy counseling_answers_owner_select on public.counseling_answers for select to authenticated using (exists(select 1 from public.counseling_requests r where r.id=request_id and (r.firebase_uid=public.counseling_firebase_uid() or public.counseling_is_staff())));
drop policy if exists counseling_answers_owner_draft_write on public.counseling_answers;
create policy counseling_answers_owner_draft_write on public.counseling_answers for all to authenticated using (exists(select 1 from public.counseling_requests r where r.id=request_id and r.firebase_uid=public.counseling_firebase_uid() and r.submitted_at is null)) with check (exists(select 1 from public.counseling_requests r where r.id=request_id and r.firebase_uid=public.counseling_firebase_uid() and r.submitted_at is null));
drop policy if exists counseling_followups_visible on public.counseling_followups;
create policy counseling_followups_visible on public.counseling_followups for select to authenticated using (exists(select 1 from public.counseling_requests r where r.id=request_id and (r.firebase_uid=public.counseling_firebase_uid() or public.counseling_is_staff())));
drop policy if exists counseling_followups_staff_insert on public.counseling_followups;
create policy counseling_followups_staff_insert on public.counseling_followups for insert to authenticated with check(public.counseling_is_staff());
drop policy if exists counseling_followups_owner_answer on public.counseling_followups;
create policy counseling_followups_owner_answer on public.counseling_followups for update to authenticated using(status='asked' and exists(select 1 from public.counseling_requests r where r.id=request_id and r.firebase_uid=public.counseling_firebase_uid())) with check(status='answered');
drop policy if exists counseling_notes_staff_only on public.counseling_notes;
create policy counseling_notes_staff_only on public.counseling_notes for all to authenticated using(public.counseling_is_staff()) with check(public.counseling_is_staff());
drop policy if exists counseling_access_logs_staff_only on public.counseling_access_logs;
create policy counseling_access_logs_staff_only on public.counseling_access_logs for select to authenticated using(public.counseling_is_staff());
create policy counseling_access_logs_staff_insert on public.counseling_access_logs for insert to authenticated with check(public.counseling_is_staff());

revoke all on public.counseling_notes, public.counseling_access_logs from anon;
revoke all on public.counseling_requests, public.counseling_answers, public.counseling_followups from anon;
grant select, insert, update on public.counseling_requests, public.counseling_answers, public.counseling_followups to authenticated;
grant select, insert on public.counseling_notes, public.counseling_access_logs to authenticated;

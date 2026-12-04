-- Course reviews subsystem. Additive only: no existing ledger rows are changed.
create extension if not exists pgcrypto;

create table if not exists public.course_reviews (
  id uuid primary key default gen_random_uuid(),
  author_uid text not null,
  enrollment_reference text not null,
  course_id text not null,
  course_name text not null,
  public_nickname text not null default '익명',
  title text not null,
  content text not null,
  rating smallint check (rating is null or rating between 1 and 5),
  status text not null default 'pending' check (status in ('pending','approved','rejected','hidden')),
  rejection_reason text,
  moderation_note text,
  report_count integer not null default 0 check (report_count >= 0),
  last_reported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  deleted_at timestamptz,
  constraint course_reviews_author_enrollment_key unique (author_uid, enrollment_reference),
  constraint course_reviews_title_length check (char_length(title) between 5 and 80),
  constraint course_reviews_content_length check (char_length(content) between 30 and 3000),
  constraint course_reviews_nickname_length check (char_length(public_nickname) between 2 and 12)
);

create table if not exists public.course_review_audit_logs (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.course_reviews(id),
  actor_uid text,
  actor_role text not null check (actor_role in ('author','admin','system')),
  action text not null,
  before_status text,
  after_status text,
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.course_review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.course_reviews(id),
  reporter_fingerprint text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint course_review_reports_once unique (review_id, reporter_fingerprint)
);

create index if not exists course_reviews_public_latest_idx
  on public.course_reviews (created_at desc)
  where status = 'approved' and deleted_at is null;
create index if not exists course_reviews_public_course_idx
  on public.course_reviews (course_id, created_at desc)
  where status = 'approved' and deleted_at is null;
create index if not exists course_reviews_admin_status_idx
  on public.course_reviews (status, updated_at desc);
create index if not exists course_reviews_author_idx
  on public.course_reviews (author_uid, updated_at desc);
create index if not exists course_reviews_reported_idx
  on public.course_reviews (report_count desc, last_reported_at desc)
  where report_count > 0 and deleted_at is null;
create index if not exists course_review_audit_review_idx
  on public.course_review_audit_logs (review_id, created_at desc);

create or replace function public.set_course_review_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists course_reviews_updated_at on public.course_reviews;
create trigger course_reviews_updated_at before update on public.course_reviews
for each row execute function public.set_course_review_updated_at();

alter table public.course_reviews enable row level security;
alter table public.course_review_audit_logs enable row level security;
alter table public.course_review_reports enable row level security;

-- Firebase identities are verified by the Worker and are not Supabase Auth users.
-- Therefore browsers receive no direct table privileges; the service-role Worker is
-- the sole data path and applies ownership/moderation checks.
revoke all on public.course_reviews from anon, authenticated;
revoke all on public.course_review_audit_logs from anon, authenticated;
revoke all on public.course_review_reports from anon, authenticated;

comment on table public.course_reviews is
  'Verified-member reviews. Access only through the Firebase-authenticated Cloudflare Worker.';

create extension if not exists pgcrypto;

create table if not exists public.members (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text unique not null,
    email text,
    name text,
    phone text,
    joined_at timestamptz,
    last_login_at timestamptz,
    member_status text default 'active',
    total_paid_amount integer default 0,
    last_payment_at timestamptz,
    last_course_id text,
    last_course_name text,
    last_enrollment_status text,
    last_completion_status text,
    last_completion_date timestamptz,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create table if not exists public.payments (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text not null,
    order_id text unique not null,
    payment_id text,
    course_id text,
    course_name text,
    amount integer not null,
    payment_method text,
    payment_status text,
    paid_at timestamptz,
    refund_status text default 'none',
    refunded_at timestamptz,
    refund_amount integer,
    pg_provider text,
    created_at timestamptz default now()
);

create table if not exists public.enrollments (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text not null,
    payment_record_id uuid references public.payments(id) on delete set null,
    order_id text,
    course_id text not null,
    course_name text,
    started_at timestamptz,
    expires_at timestamptz,
    progress numeric default 0,
    enrollment_status text,
    completion_status text,
    completion_date timestamptz,
    certificate_issued boolean default false,
    certificate_first_issued_at timestamptz,
    last_certificate_issued_at timestamptz,
    certificate_issue_count integer default 0,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create table if not exists public.activity_logs (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text not null,
    event_type text not null,
    course_id text,
    course_name text,
    order_id text,
    description text,
    metadata jsonb,
    event_at timestamptz default now(),
    created_at timestamptz default now()
);


create table if not exists public.documents (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text not null,
    course_id text,
    course_name text,
    order_id text,
    document_type text not null,
    document_name text,
    document_action text not null,
    generated_at timestamptz,
    first_issued_at timestamptz,
    printed_at timestamptz,
    downloaded_at timestamptz,
    issue_count integer default 0,
    print_count integer default 0,
    download_count integer default 0,
    document_status text,
    template_version text,
    metadata jsonb,
    event_key text,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table public.members add column if not exists birth_date text;
alter table public.members add column if not exists login_id text;
alter table public.members add column if not exists last_seen_at timestamptz;
alter table public.members add column if not exists total_payment_count integer default 0;
alter table public.members add column if not exists last_enrollment_course_id text;
alter table public.members add column if not exists last_enrollment_course_name text;
alter table public.members add column if not exists last_completion_course_id text;
alter table public.members add column if not exists last_completion_course_name text;
alter table public.members add column if not exists total_completion_count integer default 0;
alter table public.members add column if not exists total_document_count integer default 0;
alter table public.members add column if not exists last_document_at timestamptz;

alter table public.payments add column if not exists member_name text;
alter table public.payments add column if not exists login_id text;
alter table public.payments add column if not exists email text;
alter table public.payments add column if not exists product_type text;
alter table public.payments add column if not exists course_category text;
alter table public.payments add column if not exists list_price integer;
alter table public.payments add column if not exists discount_amount integer;
alter table public.payments add column if not exists coupon_used boolean default false;
alter table public.payments add column if not exists payment_type text;

alter table public.enrollments add column if not exists last_studied_at timestamptz;
alter table public.enrollments add column if not exists first_completed_at timestamptz;
alter table public.enrollments add column if not exists quiz_completed boolean;
alter table public.enrollments add column if not exists assignment_completed boolean;
alter table public.enrollments add column if not exists pre_assessment_completed boolean;
alter table public.enrollments add column if not exists post_assessment_completed boolean;

alter table public.documents add column if not exists first_downloaded_at timestamptz;
alter table public.documents add column if not exists last_downloaded_at timestamptz;

create table if not exists public.counseling_service_logs (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text not null,
    order_id text,
    course_id text not null,
    product_id text,
    service_type text not null check (service_type in ('consultation', 'counseling_opinion', 'petition')),
    service_stage text not null check (service_stage in ('requested', 'scheduled', 'started', 'completed', 'generated', 'downloaded')),
    occurred_at timestamptz not null,
    recorded_by text,
    evidence_note text,
    event_key text unique not null,
    metadata jsonb,
    created_at timestamptz default now()
);

alter table public.activity_logs add column if not exists document_type text;
alter table public.activity_logs add column if not exists document_name text;
alter table public.activity_logs add column if not exists event_key text;

alter table public.members enable row level security;
alter table public.payments enable row level security;
alter table public.enrollments enable row level security;
alter table public.activity_logs enable row level security;
alter table public.documents enable row level security;
alter table public.counseling_service_logs enable row level security;

create index if not exists members_firebase_uid_idx on public.members (firebase_uid);
create index if not exists members_email_idx on public.members (email);
create index if not exists members_login_id_idx on public.members (login_id);
create index if not exists members_name_idx on public.members (name);
create index if not exists members_birth_date_idx on public.members (birth_date);
create index if not exists members_joined_at_idx on public.members (joined_at desc);
create index if not exists members_last_payment_at_idx on public.members (last_payment_at desc);
create index if not exists members_last_course_name_idx on public.members (last_course_name);
create index if not exists payments_firebase_uid_idx on public.payments (firebase_uid);
create index if not exists payments_order_id_idx on public.payments (order_id);
create index if not exists payments_paid_at_idx on public.payments (paid_at desc);
create index if not exists enrollments_firebase_uid_idx on public.enrollments (firebase_uid);
create index if not exists enrollments_course_id_idx on public.enrollments (course_id);
create index if not exists enrollments_completion_date_idx on public.enrollments (completion_date desc);
create index if not exists activity_logs_firebase_uid_idx on public.activity_logs (firebase_uid);
create index if not exists activity_logs_event_at_idx on public.activity_logs (event_at desc);
create unique index if not exists activity_logs_event_key_key on public.activity_logs (event_key) where event_key is not null;
create index if not exists documents_firebase_uid_idx on public.documents (firebase_uid);
create index if not exists documents_course_id_idx on public.documents (course_id);
create index if not exists documents_generated_at_idx on public.documents (generated_at desc);
create index if not exists documents_first_issued_at_idx on public.documents (first_issued_at desc);
create unique index if not exists documents_event_key_key on public.documents (event_key) where event_key is not null;
create index if not exists counseling_service_logs_uid_course_idx on public.counseling_service_logs (firebase_uid, course_id, occurred_at desc);
create index if not exists counseling_service_logs_order_idx on public.counseling_service_logs (order_id, occurred_at desc) where order_id is not null;

create unique index if not exists enrollments_uid_course_order_key
    on public.enrollments (firebase_uid, course_id, order_id)
    where order_id is not null;

create or replace function public.set_ledger_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists set_members_updated_at on public.members;
create trigger set_members_updated_at before update on public.members
for each row execute procedure public.set_ledger_updated_at();

drop trigger if exists set_enrollments_updated_at on public.enrollments;
create trigger set_enrollments_updated_at before update on public.enrollments
for each row execute procedure public.set_ledger_updated_at();

drop trigger if exists set_documents_updated_at on public.documents;
create trigger set_documents_updated_at before update on public.documents
for each row execute procedure public.set_ledger_updated_at();

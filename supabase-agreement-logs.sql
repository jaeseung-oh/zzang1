-- Additive-only migration. Existing production rows are never updated or deleted.
create table if not exists public.agreement_logs (
    id uuid primary key default gen_random_uuid(),
    firebase_uid text not null,
    agreement_type text not null check (agreement_type in ('terms', 'privacy', 'refund_policy', 'sensitive_info')),
    policy_version text not null,
    agreed_at timestamptz not null default now(),
    context text not null,
    order_id text,
    course_id text,
    product_id text,
    metadata jsonb,
    event_key text unique,
    created_at timestamptz not null default now()
);

alter table public.agreement_logs enable row level security;
create index if not exists agreement_logs_firebase_uid_idx on public.agreement_logs (firebase_uid, agreed_at desc);
create index if not exists agreement_logs_order_id_idx on public.agreement_logs (order_id) where order_id is not null;

alter table public.members add column if not exists terms_agreed_at timestamptz;
alter table public.members add column if not exists terms_version text;
alter table public.members add column if not exists privacy_agreed_at timestamptz;
alter table public.members add column if not exists privacy_version text;

alter table public.payments add column if not exists terms_version text;
alter table public.payments add column if not exists privacy_version text;
alter table public.payments add column if not exists refund_policy_agreed_at timestamptz;
alter table public.payments add column if not exists refund_policy_version text;
alter table public.payments add column if not exists sensitive_info_agreed_at timestamptz;
alter table public.payments add column if not exists sensitive_info_version text;

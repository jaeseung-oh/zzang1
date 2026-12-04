-- Apply to an isolated Preview database first.
create table if not exists public.expert_columns (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  status text not null check (status in ('draft', 'private', 'published')),
  published_at date,
  updated_at timestamptz not null default now(),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  constraint expert_columns_published_date check (status <> 'published' or published_at is not null)
);

alter table public.expert_columns enable row level security;
revoke all on table public.expert_columns from public, anon, authenticated;
grant select, insert, update on table public.expert_columns to service_role;
create index if not exists expert_columns_published_idx
  on public.expert_columns (published_at desc, slug) where status = 'published';

begin;

create table if not exists public.prison_records (
    collection text not null check (collection in (
        'prisonPayments', 'prisonApplications', 'prisonApplicationHistory',
        'prisonCourseSettings', 'prisonWorkbookVersions',
        'prisonDocumentVersions', 'prisonDocumentNumbers'
    )),
    id text not null,
    data jsonb not null check (jsonb_typeof(data) = 'object'),
    version uuid not null default gen_random_uuid(),
    primary key (collection, id)
);

create index if not exists prison_records_application_idx
    on public.prison_records (collection, (data->>'applicationId'), id);
create index if not exists prison_records_course_idx
    on public.prison_records (collection, (data->>'courseId'), id);

alter table public.prison_records enable row level security;
revoke all on public.prison_records from public, anon, authenticated, service_role;
grant select, insert, update on public.prison_records to service_role;

create or replace function public.commit_prison_records(records jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
    entry jsonb;
begin
    for entry in
        select value from jsonb_array_elements(records)
        order by value->>'collection', value->>'id'
    loop
        if entry->>'version' is null then
            insert into public.prison_records (collection, id, data)
            values (entry->>'collection', entry->>'id', entry->'data')
            on conflict (collection, id) do nothing;
        else
            update public.prison_records
            set data = data || (entry->'data'), version = gen_random_uuid()
            where collection = entry->>'collection'
                and id = entry->>'id'
                and version = (entry->>'version')::uuid;
        end if;
        if not found then
            raise sqlstate 'PT409' using message = 'Prison record version conflict';
        end if;
    end loop;
end;
$$;

revoke all on function public.commit_prison_records(jsonb) from public, anon, authenticated;
grant execute on function public.commit_prison_records(jsonb) to service_role;

insert into storage.buckets (id, name, public, file_size_limit)
values ('prison-private', 'prison-private', false, 12582912)
on conflict (id) do nothing;

do $$
begin
    if exists (select 1 from storage.buckets where id = 'prison-private' and public) then
        raise exception 'The prison-private bucket must be private';
    end if;응 
end;
$$;

drop policy if exists prison_private_service_only on storage.objects;
create policy prison_private_service_only on storage.objects
    as restrictive for all to anon, authenticated
    using (bucket_id <> 'prison-private')
    with check (bucket_id <> 'prison-private');

commit;

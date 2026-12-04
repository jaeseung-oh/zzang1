-- Daily reflection retention policy: three years from the immutable creation time.
-- This migration only extends retention; it does not touch payment, enrollment,
-- progress, certificate, or certificate-output records.
create or replace function public.set_daily_reflection_retention()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := coalesce(new.created_at, now());
    new.expires_at := new.created_at + interval '3 years';
  else
    new.created_at := old.created_at;
    new.expires_at := old.expires_at;
  end if;
  return new;
end;
$$;

drop trigger if exists set_daily_reflection_retention on public.daily_reflection_entries;
create trigger set_daily_reflection_retention before insert or update
on public.daily_reflection_entries for each row
execute function public.set_daily_reflection_retention();

-- Extend existing rows only; never shorten an existing retention date.
update public.daily_reflection_entries
set expires_at = created_at + interval '3 years'
where expires_at < created_at + interval '3 years';

create or replace function public.cleanup_expired_daily_reflections()
returns void language sql security definer set search_path = public as $$
  delete from public.daily_reflection_entries where expires_at <= now();
$$;

-- Run hourly at minute 17 when pg_cron is available.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job
      where jobname = 'cleanup-expired-daily-reflections';
    perform cron.schedule('cleanup-expired-daily-reflections', '17 * * * *',
      'select public.cleanup_expired_daily_reflections()');
  end if;
end;
$$;

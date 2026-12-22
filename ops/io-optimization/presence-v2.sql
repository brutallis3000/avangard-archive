-- REVIEW ONLY. Target a SEPARATE TEST database with Grimoire shadow-auth identities.
-- Deliberately not in supabase/migrations: do not auto-apply to either active project.
begin;
create schema grimoire_presence;
revoke all on schema grimoire_presence from public, anon, authenticated;
create table grimoire_presence.activity (
  player uuid primary key references auth.users(id) on delete cascade,
  mode text check (mode in ('pvp','pve','raven')),
  seen timestamptz not null,
  online_seen timestamptz not null
);
alter table grimoire_presence.activity enable row level security;
revoke all on grimoire_presence.activity from public, anon, authenticated;
create index activity_online_seen on grimoire_presence.activity (online_seen);
create table grimoire_presence.stats_samples (
  minute timestamptz primary key, measured_at timestamptz not null,
  online integer not null, pvp integer not null, raven integer not null, pve integer not null
);
create table grimoire_presence.stats_visits (
  day date not null, visitor bytea not null, primary key(day,visitor)
);
create table grimoire_presence.stats_key (
  singleton boolean primary key default true check(singleton), secret uuid not null
);
insert into grimoire_presence.stats_key values(true,gen_random_uuid());
alter table grimoire_presence.stats_samples enable row level security;
alter table grimoire_presence.stats_visits enable row level security;
alter table grimoire_presence.stats_key enable row level security;
revoke all on grimoire_presence.stats_samples,grimoire_presence.stats_visits,grimoire_presence.stats_key from public,anon,authenticated;

-- Counts are public; only a verified secondary shadow identity can write its own row.
-- No caller-supplied actor or cross-user writes. No anonymous heartbeats.
create function grimoire_presence.pulse(activity text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); t timestamptz := statement_timestamp();
begin
 if activity is not null and activity not in ('online','pve','raven','pvp','leave') then
   raise exception 'invalid activity' using errcode='22023';
 end if;
 if activity is not null and uid is not null and
    auth.jwt()->'app_metadata'->>'avangard' = 'true' and
    coalesce(auth.jwt()->>'is_anonymous','false')='false' then
   insert into grimoire_presence.activity as a(player,mode,seen,online_seen)
   values(uid,case when activity in ('pve','raven','pvp') then activity end,t,t)
   on conflict(player) do update set
    mode=case when activity='online' or t<a.seen then a.mode else excluded.mode end,
    seen=case when activity='online' then a.seen else greatest(a.seen,excluded.seen) end,
    online_seen=greatest(a.online_seen,excluded.online_seen)
   where (activity<>'online' and t>=a.seen and a.mode is distinct from excluded.mode)
      or (activity<>'online' and a.seen < t-interval '20 seconds')
      or a.online_seen < t-interval '20 seconds';
 end if;
 return (select jsonb_build_object('online',count(*),
  'pvp',count(*) filter(where mode='pvp' and seen>t-interval '120 seconds'),
  'pve',count(*) filter(where mode='pve' and seen>t-interval '120 seconds'),
  'raven',count(*) filter(where mode='raven' and seen>t-interval '120 seconds'))
 from grimoire_presence.activity where online_seen>t-interval '120 seconds');
end $$;
revoke all on function grimoire_presence.pulse(text) from public,anon,authenticated;
grant usage on schema grimoire_presence to anon,authenticated;
grant execute on function grimoire_presence.pulse(text) to anon,authenticated;
create function public.grimoire_presence_v2(activity text default null)
returns jsonb language sql security invoker set search_path = '' as $$
 select grimoire_presence.pulse(activity)
$$;
revoke all on function public.grimoire_presence_v2(text) from public,anon,authenticated;
grant execute on function public.grimoire_presence_v2(text) to anon,authenticated;

-- Preserve one-minute analytics; cleanup is done by the collector, not each request.
-- On a real cutover transfer old samples, visitor hashes AND salt securely before enabling.
create function grimoire_presence.collect_stats() returns void
language plpgsql set search_path = '' as $$
declare t timestamptz := clock_timestamp(); k uuid; today date := (t at time zone 'Europe/Moscow')::date;
begin
 select secret into strict k from grimoire_presence.stats_key where singleton;
 insert into grimoire_presence.stats_visits(day,visitor)
 select (a.online_seen at time zone 'Europe/Moscow')::date,
        sha256(convert_to(k::text||':'||a.player::text,'UTF8'))
 from grimoire_presence.activity a
 where a.online_seen>t-interval '2 minutes' and a.online_seen<=t
 on conflict do nothing;
 insert into grimoire_presence.stats_samples(minute,measured_at,online,pvp,raven,pve)
 select date_trunc('minute',t),t,count(*),
 count(*) filter(where mode='pvp' and seen>t-interval '120 seconds'),
 count(*) filter(where mode='raven' and seen>t-interval '120 seconds'),
 count(*) filter(where mode='pve' and seen>t-interval '120 seconds')
 from grimoire_presence.activity where online_seen>t-interval '120 seconds' and online_seen<=t
 on conflict(minute) do nothing;
 delete from grimoire_presence.activity where online_seen<t-interval '10 minutes';
 if extract(minute from t)=5 and extract(hour from t)=1 then
  delete from grimoire_presence.stats_visits where day<today-34;
  delete from grimoire_presence.stats_samples where minute<t-interval '35 days';
 end if;
end $$;
revoke all on function grimoire_presence.collect_stats() from public,anon,authenticated;
commit;
-- Intentionally no cron.schedule, no unschedule and no production data copy.

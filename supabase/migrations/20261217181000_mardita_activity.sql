-- One active mode per signed-in player. No per-player reads from the client.
create schema if not exists mardita_private;
revoke all on schema mardita_private from public, anon, authenticated;
create table mardita_private.activity (
 player uuid primary key references auth.users(id) on delete cascade,
 mode text not null check(mode in ('raven','pve','pvp')),
 seen timestamptz not null
);
alter table mardita_private.activity enable row level security;
revoke all on mardita_private.activity from public, anon, authenticated;
create function mardita_private.counts(activity text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
 if activity in ('raven','pve','pvp','leave') and uid is not null
    and coalesce(auth.jwt()->>'is_anonymous','false')='false' then
   if activity='leave' then
     delete from mardita_private.activity where player=uid;
   else
     insert into mardita_private.activity values(uid,activity,now())
     on conflict(player) do update set mode=excluded.mode,seen=excluded.seen;
   end if;
   delete from mardita_private.activity where seen < now()-interval '2 minutes';
 end if;
 return (select jsonb_build_object('raven',count(*) filter(where mode='raven'),
  'pve',count(*) filter(where mode='pve'),'pvp',count(*) filter(where mode='pvp'))
  from mardita_private.activity where seen > now()-interval '60 seconds');
end $$;
create function public.mardita_activity(activity text) returns jsonb
language sql security invoker set search_path = ''
as $$ select mardita_private.counts(activity) $$;
revoke all on function mardita_private.counts(text), public.mardita_activity(text) from public;
grant usage on schema mardita_private to authenticated,anon;
grant execute on function mardita_private.counts(text), public.mardita_activity(text) to authenticated,anon;

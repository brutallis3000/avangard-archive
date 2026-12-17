-- Menu and battle have independent timestamps. A second tab cannot overwrite the mode.
alter table mardita_private.activity alter column mode drop not null,
 add column online_seen timestamptz;
update mardita_private.activity set online_seen=seen;
create or replace function mardita_private.counts(activity text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
 if activity in ('online','raven','pve','pvp','leave') and uid is not null
    and coalesce(auth.jwt()->>'is_anonymous','false')='false' then
   insert into mardita_private.activity as a(player,mode,seen,online_seen)
   values(uid,case when activity in ('raven','pve','pvp') then activity end,now(),now())
   on conflict(player) do update set
    mode=case when activity='online' then a.mode else excluded.mode end,
    seen=case when activity='online' then a.seen else greatest(a.seen,excluded.seen) end,
    online_seen=greatest(a.online_seen,excluded.online_seen);
   delete from mardita_private.activity where online_seen < now()-interval '2 minutes';
 end if;
 return (select jsonb_build_object('online',count(*),
  'raven',count(*) filter(where mode='raven' and seen>now()-interval '60 seconds'),
  'pve',count(*) filter(where mode='pve' and seen>now()-interval '60 seconds'),
  'pvp',count(*) filter(where mode='pvp' and seen>now()-interval '60 seconds'))
  from mardita_private.activity where online_seen>now()-interval '60 seconds');
end $$;

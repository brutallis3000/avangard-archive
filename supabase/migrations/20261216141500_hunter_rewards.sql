create table grimoire.hunter_runs(
 uid uuid primary key references auth.users(id) on delete cascade,
 step bigint not null default 0,
 state jsonb,
 updated_at timestamptz not null default now()
);
create table grimoire.hunter_wins(
 uid uuid not null references auth.users(id) on delete cascade,
 act smallint not null check(act between 0 and 3),
 coins int not null, dust int not null, gold int[] not null,
 awarded_at timestamptz not null default now(),
 primary key(uid,act)
);
alter table grimoire.hunter_runs enable row level security;
alter table grimoire.hunter_wins enable row level security;
revoke all on grimoire.hunter_runs,grimoire.hunter_wins from public,anon,authenticated;

create function public.hunter_step(actor uuid, expected bigint default null, battle jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
 p grimoire.players;
 r grimoire.hunter_runs;
 k int; c int; d int; gifts int[]:='{}'; fresh boolean:=false;
begin
 if actor is null then raise exception 'missing player'; end if;
 if expected is not null then
  insert into grimoire.hunter_runs(uid) values(actor) on conflict do nothing;
  select * into strict r from grimoire.hunter_runs where uid=actor for update;
  if expected<>r.step then return '{"stale":true}'::jsonb;end if;
  k:=(battle->>'k')::int;
  if k is null or k not between 0 and 3 then raise exception 'bad act';end if;
  if battle->>'done'='win' then
   -- Serialize with av41_sync so a concurrent Grimoire save must retry.
   perform pg_advisory_xact_lock(2626515);
   if r.state is null or r.state->>'done' is not null or (r.state->>'k')::int<>k then raise exception 'invalid run';end if;
   if not exists(select 1 from grimoire.hunter_wins where uid=actor and act=k) then
    c:=(array[30,50,80,140])[k+1]; d:=c/2;
    if k=1 then gifts:=array_append(gifts,63); end if;
    if (select count(*) from grimoire.hunter_wins where uid=actor)=3 then gifts:=array_append(gifts,67);end if;
    insert into grimoire.hunter_wins(uid,act,coins,dust,gold) values(actor,k,c,d,gifts);
    update grimoire.players set bag=bag||gifts,gilt=gilt||gifts,rev=rev+1,
     progress41=progress41||jsonb_build_object('coins',coalesce((progress41->>'coins')::int,0)+c,
      'dust',coalesce((progress41->>'dust')::int,0)+d)
     where uid=actor and progress41 is not null;
    if not found then raise exception 'profile unavailable';end if;
    update grimoire.realm41 set version=version+1 where singleton and active;
    if not found then raise exception 'maintenance';end if;
    fresh:=true;
   end if;
  end if;
  update grimoire.hunter_runs set step=step+1,state=battle,updated_at=now() where uid=actor returning * into r;
 else
  select * into r from grimoire.hunter_runs where uid=actor;
 end if;
 select * into strict p from grimoire.players where uid=actor;
 if p.progress41 is null then raise exception 'profile unavailable';end if;
 return jsonb_build_object('me',p.id,'bag',p.bag,'gilt',p.gilt,'deck',p.deck,
  'step',coalesce(r.step,0),'state',r.state,'fresh',fresh,'gifts',gifts,
  'wins',coalesce((select jsonb_agg(act order by act) from grimoire.hunter_wins where uid=actor),'[]'::jsonb));
end $fn$;
revoke all on function public.hunter_step(uuid,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.hunter_step(uuid,bigint,jsonb) to service_role;

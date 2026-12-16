create table grimoire.duel_events (
 arena_version bigint primary key,
 recorded_at timestamptz not null default now(),
 game_id integer not null,
 balance_version text not null,
 action text not null,
 event jsonb not null
);
alter table grimoire.duel_events enable row level security;
revoke all on grimoire.duel_events from public, anon, authenticated;
create index duel_events_game_idx on grimoire.duel_events(game_id,arena_version);
create function grimoire.record_duel_event() returns trigger language plpgsql security invoker set search_path='' as $$
declare e jsonb;
begin
 e:=new.arena->'duelTelemetry';
 if e is null or jsonb_typeof(e)<>'object' then return new; end if;
 new.arena:=new.arena-'duelTelemetry';
 begin
  insert into grimoire.duel_events(arena_version,game_id,balance_version,action,event)
   values(new.version,(e->>'gameId')::int,e->>'balanceVersion',e->>'action',e)
   on conflict(arena_version) do nothing;
 exception when others then
  raise warning 'grimoire duel event could not be saved: %',sqlstate;
 end;
 return new;
end $$;
revoke all on function grimoire.record_duel_event() from public, anon, authenticated;
create trigger grimoire_duel_event before update of arena on grimoire.realm41
 for each row execute function grimoire.record_duel_event();
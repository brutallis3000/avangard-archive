-- Run in a trusted SQL console; no client permissions are granted.
-- Completed PvP only, deduplicating player logs and persistent telemetry.
-- Historical card presence on final round boards is a proxy, not actual play.
-- New data counts explicit plays, excluding matches without a recorded join or spanning versions.
with telemetry as (
 select distinct on (game_id) game_id,balance_version,event->'result' as result
 from grimoire.duel_events where jsonb_typeof(event->'result')='object'
 order by game_id,arena_version desc
), legacy as (
 select distinct on ((x->>'id')::int)
 (x->>'id')::int as game_id, 'historical_unknown'::text as balance_version,
 jsonb_build_object('winner',case when x->>'result'=x->>'a' then 0 when x->>'result'=x->>'b' then 1 end,
 'rounds',x->'rounds','conceded',coalesce((x->>'conceded')::boolean,false)) as result
 from grimoire.players p cross join lateral jsonb_array_elements(coalesce(p.progress41->'log','[]'::jsonb)) x
 where x->>'bot'='false' and not exists(select from telemetry t where t.game_id=(x->>'id')::int)
 order by (x->>'id')::int
), matches as (
 select * from telemetry union all select * from legacy
), plays as (
 select distinct game_id,balance_version,(result->>'winner')::int as winner, s.side, c.value::int as card
 from matches cross join lateral jsonb_array_elements(result->'rounds') r
 cross join lateral (values(0,r->'left'),(1,r->'right')) s(side,cards)
 cross join lateral jsonb_array_elements_text(s.cards) c
 where coalesce((result->>'conceded')::boolean,false)=false
), logged_plays as (
 select distinct m.game_id,m.balance_version,(m.result->>'winner')::int as winner,(e.event->>'side')::int as side,(e.event->>'card')::int as card
 from matches m join grimoire.duel_events e on e.game_id=m.game_id
 where e.action='play' and e.balance_version=m.balance_version and e.event->>'card' is not null and coalesce((m.result->>'conceded')::boolean,false)=false
 and exists(select from grimoire.duel_events j where j.game_id=m.game_id and j.action='join' and j.balance_version=m.balance_version)
 and not exists(select from grimoire.duel_events j where j.game_id=m.game_id and j.balance_version<>m.balance_version)
), combined as (
 select * from plays where balance_version='historical_unknown'
 union select * from logged_plays
)
select balance_version,card,count(*) as side_matches,count(*) filter(where winner=side) as wins,
 count(*) filter(where winner is null) as draws,
 round(100.0*count(*) filter(where winner=side)/nullif(count(*) filter(where winner is not null),0),1) as win_pct_excluding_draws
from combined group by balance_version,card order by balance_version,side_matches desc,card;

-- Most frequent pairs played by one side (fully observed, single-version matches).
with eligible as (
 select game_id,min(balance_version) as balance_version
 from grimoire.duel_events
 group by game_id
 having count(distinct balance_version)=1
 and bool_or(action='join')
 and bool_or(jsonb_typeof(event->'result')='object' and not coalesce((event->'result'->>'conceded')::boolean,false))
), played as (
 select distinct e.game_id,e.balance_version,(e.event->>'side')::int as side,(e.event->>'card')::int as card
 from grimoire.duel_events e join eligible g using(game_id,balance_version)
 where e.action='play' and e.event->>'card' is not null
)
select p.balance_version,p.card as card_a,q.card as card_b,count(*) as side_matches
from played p join played q on p.game_id=q.game_id and p.side=q.side and p.card<q.card
group by p.balance_version,p.card,q.card order by side_matches desc limit 50;

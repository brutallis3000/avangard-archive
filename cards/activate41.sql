select pg_advisory_xact_lock(2626515);
do $$
begin
 if exists(select from grimoire.realm41 where active) then raise exception 'Already live';end if;
 if exists(select from grimoire.games where not finished) then raise exception 'Active PvP tables';end if;
end$$;
update grimoire.players p set progress41=jsonb_build_object(
 'coins',0,'dust',0,'loginPacks',0,'receipts','[]'::jsonb,
 'week',date_trunc('week',now() at time zone 'Europe/Moscow')::date,
 'weekly',(select count(*) from grimoire.games where finished and result=p.id and updated>=date_trunc('week',now() at time zone 'Europe/Moscow') at time zone 'Europe/Moscow'),
 'ravenPaid',exists(select from grimoire.pack_rewards where recipient=p.uid and category='raven' and event_key=to_char(date_trunc('week',now() at time zone 'Europe/Moscow'),'YYYY-MM-DD')),
 'legacy',(select jsonb_build_object('a',p.id,'b',-1,'level','raven','hands',jsonb_build_array(hand,foe),
  'stocks',jsonb_build_array(reserve,'[]'::jsonb),'swaps',jsonb_build_array(swaps,0),'boards',jsonb_build_array(mine,enemy),
  'wa',wa,'wb',wb,'step',step,'turn',p.id,'pass',jsonb_build_array(pa,pb),'rounds',rounds)
  from grimoire.raven_matches where uid=p.uid),
 'log',coalesce((select jsonb_agg(to_jsonb(t) order by updated desc) from (
 select id,a,b,wa,wb,result,rounds,updated, false as bot,null::text as level,false as prize,true as credited,
   (greatest(wa,wb)<2 and jsonb_array_length(rounds)<3 and cardinality(da)+cardinality(db)>0) as conceded,
   count(*) filter(where result=p.id) over(order by updated,id) as running
 from grimoire.games where finished and p.id in (a,b)
 union all
 select null,p.id,-1,wa,wb,case when wa>wb then p.id when wa=wb then 0 else -1 end,rounds,updated,true,'raven',won_pack,true,false,0
 from grimoire.raven_results where player_id=p.id
 order by updated desc limit 80)t),'[]'::jsonb)
);
update grimoire.realm41 set active=true,version=version+1,arena=jsonb_build_object(
 'games','[]'::jsonb,'seq',greatest((select max(id) from grimoire.games),(select max(id) from grimoire.offers),0),
 'offers',coalesce((select jsonb_agg(to_jsonb(o)) from grimoire.offers o),'[]'::jsonb));
create or replace function public.av_cards(act text default 'read',payload jsonb default '{}') returns jsonb language plpgsql set search_path='' as $$
begin raise exception 'Вышел Гримуар 4.1. Обнови страницу для продолжения.';end$$;

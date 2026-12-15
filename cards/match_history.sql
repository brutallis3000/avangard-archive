select pg_advisory_xact_lock(2626515);
create table if not exists grimoire.raven_results(
 token uuid primary key, player_id integer not null references grimoire.players(id) on delete cascade,
 updated timestamptz not null default now(), wa int not null, wb int not null, rounds jsonb not null, won_pack boolean not null
);
revoke all on grimoire.raven_results from public,anon,authenticated;
alter table grimoire.raven_results enable row level security;
create index if not exists raven_results_by_player on grimoire.raven_results(player_id,updated desc);
CREATE OR REPLACE FUNCTION public.av_cards(act text DEFAULT 'read'::text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 week_start date:=date_trunc('week',now() at time zone 'Europe/Moscow')::date;
 matchlog jsonb; page_no int; raven jsonb; weekly int; reward_type text; event_name text; earned int; rewards jsonb;
 gm boolean:=grimoire.is_card_gm(); roster jsonb; target uuid; owner_uid uuid;
 u uuid:=auth.uid(); p grimoire.players; o grimoire.offers; g grimoire.games;
 x int:=(payload->>'x')::int; y int:=(payload->>'y')::int;
 today date:=(now() at time zone 'Europe/Moscow')::date;
 gods constant int[]:=array[24,104,105,106,107,108,113,114,115,116,117,118,119,120]; prize_pick int; shine int[]:='{}'; cards int[]; prize int[]; heroes jsonb; market jsonb; lobby jsonb; battle jsonb; recent jsonb; pa int; pb int; firstseat boolean;
begin
 if u is null then raise exception 'Войди в кабинет';end if;
 perform pg_advisory_xact_lock(2626515);
 select * into p from grimoire.players where uid=u;
 if not found then
  cards:=grimoire.starter();
  insert into grimoire.players(uid,bag,deck,packs) values(u,cards,cards,1) returning * into p;
 end if;
 if p.day<today then p.day:=today;p.packs:=p.packs+1;end if;
 if act='reward' then
  if not gm then raise exception 'Только мастер может выдавать наборы';end if;
  reward_type:=payload->>'category';
  event_name:=lower(btrim(regexp_replace(payload->>'event','[[:space:]]+',' ','g')));
  if reward_type is null or reward_type not in ('session','achievement') or event_name is null or length(event_name) not between 1 and 100 then raise exception 'Укажи тип и название события';end if;
  select user_id into owner_uid from public.player_characters where id=(payload->>'hero')::uuid and data->>'approvalStatus'='approved' for update;
  if owner_uid is null then raise exception 'Нужен согласованный персонаж';end if;
  insert into grimoire.pack_rewards(recipient,category,event_key,granted_by) values(owner_uid,reward_type,event_name,u) on conflict do nothing;
  if not found then raise exception 'Этот игрок уже получил набор за это событие';end if;
 end if;
 if act='award' then
   if not gm then raise exception 'Только мастер может выдавать карты'; end if;
   target:=(payload->>'hero')::uuid;
   select user_id into owner_uid from public.player_characters where id=target and data->>'approvalStatus'='approved' for update;
   if owner_uid is null then raise exception 'Нужен согласованный персонаж'; end if;
   insert into grimoire.hero_awards(hero,recipient,granted_by) values(target,owner_uid,u) on conflict do nothing;
   if not found then raise exception 'Карта уже выдана'; end if;
   if owner_uid<>u then
    update grimoire.players set bag=array_append(bag,0),gilt=case when 0=any(gilt) then gilt else array_append(gilt,0) end,rev=rev+1 where uid=owner_uid and not 0=any(bag);
   end if;
 end if;
 if not 0=any(p.bag) and exists(select from grimoire.hero_awards where recipient=u) then p.bag:=array_append(p.bag,0);end if;
 if 0=any(p.bag) and not 0=any(p.gilt) then p.gilt:=array_append(p.gilt,0);end if;
 if act in ('raven','deck','host','join','play','swap','pass','leave') and payload->>'rules' is distinct from 'legends2b' then raise exception 'Обнови страницу для новой версии дуэлей';end if;
 if act<>'read' and (payload->>'rev')::int is distinct from p.rev then raise exception 'Коллекция изменилась. Обнови страницу';end if;
 select * into g from grimoire.games where not finished and p.id in (a,b) limit 1;
 case act
 when 'read','award','reward' then null;
 when 'face' then
   select c.id into target from grimoire.hero_awards h
     join public.player_characters c on c.id=h.hero and c.user_id=h.recipient
     where h.recipient=u and c.id=(payload->>'hero')::uuid;
   if target is null then raise exception 'Этот портрет не выдан игроку'; end if;
   p.face_ref:=target;
 when 'raven' then
 if g.id is not null then raise exception 'Сначала закончи дуэль с игроком';end if;
 raven:=grimoire.raven_turn(u,p.deck,payload->>'move',x,payload);
 if (raven->>'done')::boolean then
   insert into grimoire.raven_results(token,player_id,wa,wb,rounds,won_pack)
   values((raven->>'token')::uuid,p.id,(raven->>'wa')::int,(raven->>'wb')::int,raven->'rounds',(raven->>'wonPack')::boolean)
   on conflict (token) do nothing;
 end if;
 when 'pack' then
 if p.packs<1 then raise exception 'Новый набор в полночь по Москве';end if;
 select array_agg(v) into prize from (select v from generate_series(1,120) v where not v=any(gods) order by random() limit 5) z;
 if random()<0.03 then prize[5]:=gods[1+floor(random()*cardinality(gods))::int];
 elsif not exists(select from unnest(prize) v where v in (35,55,65,75,85,95,25,30,50,59,60,61,70,80,90,100,110)) then
 select v into prize_pick from unnest(array[35,55,65,75,85,95,25,30,50,59,60,61,70,80,90,100,110]) v order by random() limit 1;
 prize[5]:=prize_pick;
 end if;
 select coalesce(array_agg(v),'{}') into shine from unnest(prize)v where random()<0.01;
 p.gilt:=array(select distinct v from unnest(p.gilt||shine)v order by v);
 p.bag:=p.bag||prize;p.packs:=p.packs-1;
 when 'deck' then
 select array_agg(v::int) into cards from jsonb_array_elements_text(payload->'deck') v;
 if cardinality(cards) is distinct from 16 or not cards<@p.bag or (select count(distinct c) from unnest(cards)c)<>16 then raise exception 'Собери 16 разных карт из своей коллекции';end if;
 if not grimoire.legal_deck(cards) then raise exception 'Лимиты колоды: 1 бог, 2 легендарные, 5 редких, 1 личная';end if;
 p.deck:=cards;
 when 'offer' then
 if x is null or y is null or x not between 1 and 120 or y not between 1 and 120 or x=y or cardinality(array_positions(p.bag,x))<2 then raise exception 'Для обмена нужен повтор';end if;
 insert into grimoire.offers(owner,give,want) values(p.id,x,y) on conflict(owner) do update set give=x,want=y,id=default;
 when 'withdraw' then delete from grimoire.offers where owner=p.id;
 when 'trade' then
 select * into o from grimoire.offers where id=x and owner<>p.id;
 if o.id is null or cardinality(array_positions(p.bag,o.want))<2 then raise exception 'Предложение недоступно или нет повтора';end if;
 update grimoire.players set bag[array_position(bag,o.give)]=o.want,rev=rev+1 where id=o.owner and cardinality(array_positions(bag,o.give))>=2;
 if not found then raise exception 'Предложение устарело';end if;
 p.bag[array_position(p.bag,o.want)]:=o.give;
 delete from grimoire.offers where owner=o.owner or (owner=p.id and give=o.want and cardinality(array_positions(p.bag,o.want))<2);
 when 'host' then
 if g.id is not null then raise exception 'У тебя уже есть стол';end if;
 if not grimoire.legal_deck(p.deck) then raise exception 'Лимиты колоды: 1 бог, 2 легендарные, 5 редких, 1 личная';end if;
 select array_agg(v order by random()) into cards from unnest(p.deck)v;
 insert into grimoire.games(a,da,reserve_a,turn_id) values(p.id,cards[1:10],cards[11:16],p.id) returning * into g;
 when 'join' then
 if g.id is not null then raise exception 'Сначала закрой свой стол';end if;
 if not grimoire.legal_deck(p.deck) then raise exception 'Лимиты колоды: 1 бог, 2 легендарные, 5 редких, 1 личная';end if;
 select array_agg(v order by random()) into cards from unnest(p.deck)v;
 update grimoire.games set b=p.id,db=cards[1:10],reserve_b=cards[11:16],turn_id=case when random()<0.5 then a else p.id end,updated=now() where id=x and a<>p.id and not finished and b is null returning * into g;
 if not found then raise exception 'Стол уже занят';end if;
 when 'leave','play','swap','pass' then
 if g.id is null or g.id is distinct from y then raise exception 'Этот стол уже закрыт';end if;
 firstseat:=g.a=p.id;
 if act='leave' then
 if g.b is null then delete from grimoire.games where id=g.id;g.id:=null;
 else g.finished:=true;g.result:=case when firstseat then g.b else g.a end;end if;
 else
 if g.b is null or g.turn_id<>p.id or g.step is distinct from (payload->>'step')::int then raise exception 'Сейчас ход соперника или стол изменился';end if;
 if act<>'pass' and (x is null or not x=any(case when firstseat then g.da else g.db end)) then raise exception 'Этой карты нет в руке';end if;
 if act='swap' then
 if firstseat and g.swaps_a>0 then
 g.da[array_position(g.da,x)]:=g.reserve_a[1];g.reserve_a:=g.reserve_a[2:];g.swaps_a:=g.swaps_a-1;
 elsif not firstseat and g.swaps_b>0 then
 g.db[array_position(g.db,x)]:=g.reserve_b[1];g.reserve_b:=g.reserve_b[2:];g.swaps_b:=g.swaps_b-1;
 else raise exception 'Замены закончились';end if;
 else
 if firstseat then
 g.swaps_a:=0;
 if act='pass' then g.pa_pass:=true;
 else g.da:=array_remove(g.da,x);select * into g.board_a,g.board_b from grimoire.deploy(x,g.board_a,g.board_b,g.rounds,'left');end if;
 else
 g.swaps_b:=0;
 if act='pass' then g.pb_pass:=true;
 else g.db:=array_remove(g.db,x);select * into g.board_b,g.board_a from grimoire.deploy(x,g.board_b,g.board_a,g.rounds,'right');end if;
 end if;
 g.pa_pass:=g.pa_pass or cardinality(g.da)=0;g.pb_pass:=g.pb_pass or cardinality(g.db)=0;
 if g.pa_pass and g.pb_pass then
 pa:=grimoire.line_score(g.board_a,g.board_b);pb:=grimoire.line_score(g.board_b,g.board_a);
 g.wa:=g.wa+case when pa>pb then 1 else 0 end;g.wb:=g.wb+case when pb>pa then 1 else 0 end;
 g.rounds:=g.rounds||jsonb_build_array(jsonb_build_object('a',pa,'b',pb,'left',g.board_a,'right',g.board_b));
 g.board_a:='{}';g.board_b:='{}';g.pa_pass:=cardinality(g.da)=0;g.pb_pass:=cardinality(g.db)=0;
 if jsonb_array_length(g.rounds)>=3 or greatest(g.wa,g.wb)>=2 or (g.pa_pass and g.pb_pass) then
 g.finished:=true;g.result:=case when g.wa>g.wb then g.a when g.wb>g.wa then g.b else 0 end;
 end if;
 g.turn_id:=case when g.pa_pass then g.b when g.pb_pass or pa>pb then g.a else g.b end;
 else
 g.turn_id:=case when g.pa_pass then g.b when g.pb_pass or not firstseat then g.a else g.b end;
 end if;
 end if;
 g.step:=g.step+1;
 end if;
 if g.id is not null then
 update grimoire.games set board_a=g.board_a,board_b=g.board_b,pa_pass=g.pa_pass,pb_pass=g.pb_pass,
 reserve_a=g.reserve_a,reserve_b=g.reserve_b,turn_id=g.turn_id,swaps_a=g.swaps_a,swaps_b=g.swaps_b,step=g.step,
 da=g.da,db=g.db,wa=g.wa,wb=g.wb,last=g.last,rounds=g.rounds,finished=g.finished,result=g.result,updated=now() where id=g.id;
 if g.finished and g.result>0 then
  update grimoire.players set wins=wins+1 where id=g.result;
  if (select count(*) from grimoire.games where finished and result=g.result and updated >= (week_start::timestamp at time zone 'Europe/Moscow'))>=3 then
   insert into grimoire.pack_rewards(recipient,category,event_key)
   select uid,'weekly',to_char(week_start,'YYYY-MM-DD') from grimoire.players where id=g.result on conflict do nothing;
  end if;
 end if;
 end if;
 else raise exception 'Неизвестный ход';
 end case;
 select count(*) into weekly from grimoire.games where finished and result=p.id and updated >= (week_start::timestamp at time zone 'Europe/Moscow');
 update grimoire.pack_rewards set claimed=true where recipient=u and not claimed;
 get diagnostics earned=row_count;
 p.packs:=p.packs+earned;
 select jsonb_agg(to_jsonb(t)) into rewards from (select category,event_key from grimoire.pack_rewards where recipient=u order by granted_at desc limit 4)t;
 update grimoire.players set face_ref=p.face_ref,day=p.day,gilt=p.gilt,bag=p.bag,deck=p.deck,packs=p.packs,rev=rev+case when act='read' then 0 else 1 end where id=p.id returning * into p;
 if payload->>'faces'='yes' or act='award' then
 select jsonb_agg(jsonb_build_object('id',id,'name',left(char_name,48),'portrait',case when data->>'portrait' ~ '^(https://|data:image/(jpeg|jpg|webp|png);base64,|\./static/av/)' then data->>'portrait' end) order by id) into heroes from public.player_characters where user_id=u and id in (select hero from grimoire.hero_awards where recipient=u);
 if gm then
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',left(c.char_name,48),'player',left(c.player_name,48),'issued',a.hero is not null) order by c.char_name),'[]'::jsonb) into roster
  from public.player_characters c left join grimoire.hero_awards a on a.hero=c.id
  where c.user_id is not null and c.data->>'approvalStatus'='approved';
 end if;
 end if;
 select jsonb_agg(to_jsonb(t)) into market from grimoire.offers t;
 select jsonb_agg(jsonb_build_object('id',id,'a',a)) into lobby from grimoire.games where b is null and not finished;
 if g.id is not null and not g.finished then
 firstseat:=g.a=p.id;
 battle:=jsonb_build_object('id',g.id,'a',g.a,'b',g.b,'wa',g.wa,'wb',g.wb,'rounds',g.rounds,'hand',case when firstseat then g.da else g.db end,'turn',g.turn_id,'step',g.step,'swaps',case when firstseat then g.swaps_a else g.swaps_b end,
 'peek',case when firstseat and 60=any(g.board_a) then g.db[1:2] when not firstseat and 60=any(g.board_b) then g.da[1:2] end,'boards',jsonb_build_array(g.board_a,g.board_b),'pass',jsonb_build_array(g.pa_pass,g.pb_pass),
 -- Return only a public archive reference when this card is visible to the rival.
 'rivalFace',case when 0=any(case when firstseat then g.board_b else g.board_a end)
   or (firstseat and 60=any(g.board_a) and 0=any(g.db[1:2]))
   or (not firstseat and 60=any(g.board_b) and 0=any(g.da[1:2]))
 then (select case when chosen.is_public and chosen.approved then jsonb_build_object('id',chosen.id,'name',left(chosen.char_name,48)) end
   from (select c.id,c.char_name,c.is_public,c.data->>'approvalStatus'='approved' as approved
     from grimoire.players rival
     join grimoire.hero_awards h on h.recipient=rival.uid
     join public.player_characters c on c.id=h.hero and c.user_id=rival.uid
     where rival.id=case when firstseat then g.b else g.a end
     order by (c.id=rival.face_ref) desc nulls last,c.id limit 1) chosen)
 end,
 'foil',array(select v from grimoire.players rival,unnest(rival.gilt)v where rival.id=case when firstseat then g.b else g.a end and v=any(case when firstseat then g.board_b else g.board_a end)),
 'sizes',jsonb_build_array(cardinality(g.da),coalesce(cardinality(g.db),0)));
 end if;
 select jsonb_agg(to_jsonb(t) order by updated desc) into recent from (select id,a,b,wa,wb,result,rounds,updated,(greatest(wa,wb)<2 and jsonb_array_length(rounds)<3 and cardinality(da)+cardinality(db)>0) as conceded from grimoire.games where finished and p.id in (a,b) order by updated desc limit 4)t;
 if payload->>'log' in ('pvp','raven') then
   page_no:=greatest(0,least(100000,(payload->>'page')::int));
   with matches as (
    select id::text as key,id,a,b,wa,wb,result,rounds,updated,
     (greatest(wa,wb)<2 and jsonb_array_length(rounds)<3 and cardinality(da)+cardinality(db)>0) as conceded,
     false as bot,false as prize
    from grimoire.games where payload->>'log'='pvp' and finished and p.id in (a,b)
    union all
    select token::text,null,p.id,null,wa,wb,case when wa>wb then p.id when wa=wb then 0 else -1 end,rounds,updated,false,true,won_pack
    from grimoire.raven_results where payload->>'log'='raven' and player_id=p.id
   ), numbered as (
    select *, count(*) filter(where result=p.id) over(order by updated,key) as running
    from matches
   )
   select jsonb_build_object('total',count(*),'won',count(*) filter(where result=p.id),'draw',count(*) filter(where result=0),
    'rows',coalesce((select jsonb_agg(to_jsonb(t)-'key' order by updated desc,key desc) from
     (select * from numbered order by updated desc,key desc limit 10 offset page_no*10)t),'[]'::jsonb)) into matchlog from matches;
 end if;
 return jsonb_build_object('matchlog',matchlog,'raven',raven,'ravenPaid',exists(select from grimoire.pack_rewards where recipient=u and category='raven' and event_key=to_char(week_start,'YYYY-MM-DD')),'weekly',weekly,'rewards',rewards,'gm',gm,'roster',roster,'me',p.id,'gilt',p.gilt,'shine',shine,'rev',p.rev,'deck',p.deck,'bag',p.bag,'packs',p.packs,'wins',p.wins,'faceId',p.face_ref,'heroes',heroes,'prize',prize,'market',market,'lobby',lobby,'battle',battle,'recent',recent);
end$function$;

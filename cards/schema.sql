create schema grimoire;
revoke all on schema grimoire from public,anon,authenticated;
create table grimoire.players(
 id int generated always as identity primary key,
 uid uuid not null unique references auth.users on delete cascade,
 bag int[] not null default '{1,3,7,9,13,16,19,25,30,3,9}',
 deck int[] not null default '{1,3,7,9,16,30}',
 packs int not null default 3,day date not null default ((now() at time zone 'Europe/Moscow')::date),
 rev int not null default 0,wins int not null default 0
);
create table grimoire.offers(id int generated always as identity primary key,
 owner int unique references grimoire.players on delete cascade, give int not null,want int not null);
create table grimoire.games(id int generated always as identity primary key,
 a int references grimoire.players on delete cascade,b int references grimoire.players on delete cascade,
 da int[],db int[],ca int,cb int,wa int default 0,wb int default 0,last int default 0,
 rounds jsonb default '[]',finished boolean default false, result int,
 updated timestamptz default now());
alter table grimoire.players enable row level security;
alter table grimoire.offers enable row level security;
alter table grimoire.games enable row level security;
revoke all on all tables in schema grimoire from public,anon,authenticated;
alter table grimoire.games
 add column board_a int[] not null default '{}',add column board_b int[] not null default '{}',
 add column pa_pass boolean not null default false, add column pb_pass boolean not null default false,
 add column reserve_a int[],add column reserve_b int[],add column turn_id int,
 add column swaps_a int default 2,add column swaps_b int default 2,
 add column step int not null default 0;
alter table grimoire.players add column gilt int[] not null default '{}';
create function grimoire.line_score(ours int[],theirs int[]) returns int language sql immutable set search_path='' as $$
 with codes as(select array[1,5,16,15,9,2,1,0,6,5,16,3,9,14,7,0,6,17,4,3,9,2,7,12,1,11,15,3,13,16,13,16,12,5,9,15,9,8,13,0,0,5,4,15,9,2,7,12,6,11,16,3,9,14,1,6,16,5,10,15,9,8,7,0,6,17,4,9,10,2,7,12,0,5,16,3,3,8,1,7,6,5,10,15,3,10,13,0,6,17,4,9,15,2,7,12,0,17,16,16,15,14,13,12,16,5,10,15,3,1,2,6,16,12,6,0,12,6,0,6,0] as m),
 troops as(select m[i+1]/6 r,case when i in (24,104,105,106,107,108,113,114,115,116,117,118,119,120) then 6 else m[i+1]%6 end k from codes,unnest(ours) i),
 opp as(select m[i+1]/6 r,case when i in (24,104,105,106,107,108,113,114,115,116,117,118,119,120) then 6 else m[i+1]%6 end k from codes,unnest(theirs) i),
 lines as(select r,count(*)::int n,count(*) filter(where k<>6)::int mortal,sum((array[7,4,5,4,5,4,15])[k+1])::int base,
 count(*) filter(where k=1)::int banners,count(*) filter(where k=2)::int lone,
 bool_or(k=4) shelter,count(*) filter(where k=5)::int links from troops group by r)
 select coalesce(sum(base+2*banners*(mortal-1)+case when n=1 then 3*lone else 0 end+
 2*links*((select count(*) from lines)-1)-
 case when not shelter and exists(select from opp where opp.r=lines.r and k=3) then 2*mortal else 0 end),0)::int from lines
$$;
revoke execute on function grimoire.line_score(int[],int[]) from public,anon,authenticated;
-- Mirror the existing character GM policy at install time, without publishing private addresses.
create table grimoire.hero_awards(
 hero uuid primary key references public.player_characters(id) on delete cascade,
 recipient uuid not null references auth.users(id) on delete cascade,
 granted_by uuid not null, granted_at timestamptz not null default now()
);
revoke all on grimoire.hero_awards from public,anon,authenticated;
do $install$
declare gm_rule text;
begin
 select qual into strict gm_rule from pg_policies where schemaname='public' and tablename='player_characters' and policyname='gm_all_player_characters';
 if gm_rule is null or position('auth.jwt()' in gm_rule)=0 then raise exception 'Missing GM policy';end if;
 execute format('create function grimoire.is_card_gm() returns boolean language sql stable set search_path='''' as %L','select coalesce(('||gm_rule||'),false)');
end $install$;
revoke all on function grimoire.is_card_gm() from public,anon,authenticated;

create table grimoire.pack_rewards(
 recipient uuid not null references auth.users(id) on delete cascade,
 category text not null check(category in ('weekly','session','achievement')),
 event_key text not null check(length(event_key) between 1 and 100),
 granted_by uuid, granted_at timestamptz not null default now(), claimed boolean not null default false,
 primary key(recipient,category,event_key)
);
revoke all on grimoire.pack_rewards from public,anon,authenticated;
create function grimoire.starter() returns int[] language plpgsql volatile set search_path='' as $starter$
declare codes int[]:=array[1,5,16,15,9,2,1,0,6,5,16,3,9,14,7,0,6,17,4,3,9,2,7,12,1,11,15,3,13,16,13,16,12,5,9,15,9,8,13,0,0,5,4,15,9,2,7,12,6,11,16,3,9,14,1,6,16,5,10,15,9,8,7,0,6,17,4,9,10,2,7,12,0,5,16,3,3,8,1,7,6,5,10,15,3,10,13,0,6,17,4,9,15,2,7,12,0,17,16,16,15,14,13,12,16,5,10,15,3,1,2,6,16,12,6,0,12,6,0,6,0]; skip_row int:=floor(random()*3)::int; other_row int:=(skip_row+1+floor(random()*2)::int)%3; result int[];
begin
 select array_agg(v order by random()) into result from (
  select distinct on (codes[v+1]) v from generate_series(1,120) v
  where v%5<>0 and not v=any(array[24,104,105,106,107,108,113,114,115,116,117,118,119,120]) and codes[v+1] not in (skip_row*6+2,other_row*6+5)
  order by codes[v+1],random()
 ) chosen;
 if cardinality(result) is distinct from 16 then raise exception 'Ошибка стартовой колоды';end if;
 return result;
end $starter$;
revoke all on function grimoire.starter() from public,anon,authenticated;
alter table grimoire.players alter column bag drop default,alter column deck drop default,alter column packs set default 1;
alter table grimoire.pack_rewards drop constraint pack_rewards_category_check;
alter table grimoire.pack_rewards add constraint pack_rewards_category_check check(category in ('weekly','session','achievement','raven'));
create table grimoire.raven_matches(
 uid uuid primary key references auth.users on delete cascade,
 token uuid not null default gen_random_uuid(),hand int[] not null,reserve int[] not null,foe int[] not null,
 mine int[] not null default '{}',enemy int[] not null default '{}',pa boolean default false,pb boolean default false,
 wa int default 0,wb int default 0,swaps int default 2,step int default 0,rounds jsonb default '[]'
);
revoke all on grimoire.raven_matches from public,anon,authenticated;

create function grimoire.raven_turn(u uuid,deck int[],action text,v int,request jsonb) returns jsonb
language plpgsql set search_path='' as $raven$
declare
 m grimoire.raven_matches; pile int[]; opponents int[]; gods int[]:=array[24,104,105,106,107,108,113,114,115,116,117,118,119,120];
 ai boolean:=false; done boolean:=false; won_pack boolean:=false; sa int; sb int; margin int; best int; conserve boolean;
begin
 if action='start' then
  if cardinality(deck)<>16 or (select count(*) from unnest(deck) i where i=any(gods))>1 then raise exception 'Проверь колоду';end if;
  select array_agg(i order by random()) into pile from unnest(deck)i;
  select array_agg(i order by random()) into opponents from unnest(grimoire.starter())i;
  delete from grimoire.raven_matches where uid=u;
  insert into grimoire.raven_matches(uid,hand,reserve,foe) values(u,pile[1:10],pile[11:16],array_prepend(gods[1+floor(random()*cardinality(gods))::int],opponents[1:9])) returning * into m;
 else
  select * into m from grimoire.raven_matches where uid=u for update;
  if not found or m.token::text is distinct from request->>'token' or m.step is distinct from (request->>'step')::int then raise exception 'Матч изменился. Обнови Гримуар.';end if;
  if action='stop' then delete from grimoire.raven_matches where uid=u;return null;end if;
  if action is null or action not in ('play','swap','pass') or (action<>'pass' and (v is null or not v=any(m.hand))) then raise exception 'Недоступный ход';end if;
  m.step:=m.step+1;
  if action='swap' then
   if m.swaps<1 then raise exception 'Замены закончились';end if;
   m.hand[array_position(m.hand,v)]:=m.reserve[1];m.reserve:=m.reserve[2:];m.swaps:=m.swaps-1;
  else
   m.swaps:=0;
   if action='pass' then m.pa:=true;
   else m.mine:=array_append(m.mine,v);m.hand:=array_remove(m.hand,v);m.pa:=cardinality(m.hand)=0;end if;
   ai:=not m.pb;
   loop
    if m.pa and m.pb then
     sa:=grimoire.line_score(m.mine,m.enemy);sb:=grimoire.line_score(m.enemy,m.mine);
     m.wa:=m.wa+(sa>sb)::int;m.wb:=m.wb+(sb>sa)::int;
     m.rounds:=m.rounds||jsonb_build_array(jsonb_build_object('a',sa,'b',sb,'left',m.mine,'right',m.enemy));
     m.pa:=cardinality(m.hand)=0;m.pb:=cardinality(m.foe)=0;
     done:=greatest(m.wa,m.wb)=2 or jsonb_array_length(m.rounds)=3 or (m.pa and m.pb);
     exit when done;
     m.mine:='{}';m.enemy:='{}';ai:=m.pa or (sb>sa and not m.pb);
    end if;
    exit when not ai;
    margin:=grimoire.line_score(m.enemy,m.mine)-grimoire.line_score(m.mine,m.enemy);
    conserve:=m.wa=0 and jsonb_array_length(m.rounds)<2;
    -- Look one move ahead. Save the god when a cheaper play can win the round.
    with tries as materialized (
      select i,array_append(m.enemy,i) field from unnest(m.foe)i
    ), scores as materialized (
      select i,grimoire.line_score(field,m.mine)-grimoire.line_score(m.mine,field) gap from tries
    )
    select i,gap into v,best from scores
    order by (gap>0) desc,case when gap>0 then (i=any(gods))::int else 0 end,
      case when gap>0 then gap else -gap end, i limit 1;
    if v is null or (m.pa and margin>0) or (conserve and ((margin>=8 and cardinality(m.foe)<=cardinality(m.hand)) or (margin< -13 and best<=0))) then
     m.pb:=true;
    else
     if best<=0 and cardinality(m.foe)>1 then
      with pairs as (select x,y,m.enemy||array[x,y] field from unnest(m.foe)x cross join unnest(m.foe)y where x<>y),
      options as (select x,y,grimoire.line_score(field,m.mine)-grimoire.line_score(m.mine,field) gap from pairs)
      select x into v from options order by (gap>0) desc,case when gap>0 then (x=any(gods) or y=any(gods))::int else 0 end,
        case when gap>0 then gap else -gap end,(x=any(gods)),x limit 1;
     end if;
     m.enemy:=array_append(m.enemy,v);m.foe:=array_remove(m.foe,v);m.pb:=cardinality(m.foe)=0;
    end if;
    ai:=m.pa;
   end loop;
  end if;
  if done then
   delete from grimoire.raven_matches where uid=u;
   if m.wa>m.wb then
    insert into grimoire.pack_rewards(recipient,category,event_key) values(u,'raven',to_char(date_trunc('week',now() at time zone 'Europe/Moscow'),'YYYY-MM-DD')) on conflict do nothing;
    won_pack:=found;
   end if;
  else
   update grimoire.raven_matches set hand=m.hand,reserve=m.reserve,foe=m.foe,mine=m.mine,enemy=m.enemy,pa=m.pa,pb=m.pb,wa=m.wa,wb=m.wb,swaps=m.swaps,step=m.step,rounds=m.rounds where uid=u;
  end if;
 end if;
 return jsonb_build_object('bot',true,'level','raven','token',m.token,'step',m.step,'hand',m.hand,'foeSize',cardinality(m.foe),'boards',jsonb_build_array(m.mine,m.enemy),'pass',jsonb_build_array(m.pa,m.pb),'wa',m.wa,'wb',m.wb,'turn',1,'a',1,'b',2,'swaps',m.swaps,'rounds',m.rounds,'done',done,'wonPack',won_pack);
end $raven$;
revoke all on function grimoire.raven_turn(uuid,int[],text,int,jsonb) from public,anon,authenticated;
create function public.av_cards(act text default 'read',payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 week_start date:=date_trunc('week',now() at time zone 'Europe/Moscow')::date;
 raven jsonb; weekly int; reward_type text; event_name text; earned int; rewards jsonb;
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
 if act in ('host','join','play','swap','pass','leave') and payload->>'rules' is distinct from 'lines' then raise exception 'Обнови страницу для новой версии дуэлей';end if;
 if act<>'read' and (payload->>'rev')::int is distinct from p.rev then raise exception 'Коллекция изменилась. Обнови страницу';end if;
 select * into g from grimoire.games where not finished and p.id in (a,b) limit 1;
 case act
 when 'read','award','reward' then null;
 when 'raven' then
 if g.id is not null then raise exception 'Сначала закончи дуэль с игроком';end if;
 raven:=grimoire.raven_turn(u,p.deck,payload->>'move',x,payload);
 when 'pack' then
 if p.packs<1 then raise exception 'Новый набор в полночь по Москве';end if;
 select array_agg(v) into prize from (select v from generate_series(1,120) v where not v=any(gods) order by random() limit 5) z;
 if random()<0.03 then prize[5]:=gods[1+floor(random()*cardinality(gods))::int];
 elsif not exists(select from unnest(prize) v where v%5=0) then
 select v into prize_pick from generate_series(5,120,5) v where not v=any(gods) order by random() limit 1;
 prize[5]:=prize_pick;
 end if;
 select coalesce(array_agg(v),'{}') into shine from unnest(prize)v where random()<0.01;
 p.gilt:=array(select distinct v from unnest(p.gilt||shine)v order by v);
 p.bag:=p.bag||prize;p.packs:=p.packs-1;
 when 'deck' then
 select array_agg(v::int) into cards from jsonb_array_elements_text(payload->'deck') v;
 if cardinality(cards) is distinct from 16 or not cards<@p.bag or (select count(distinct c) from unnest(cards)c)<>16 then raise exception 'Собери 16 разных карт из своей коллекции';end if;
 if (select count(*) from unnest(cards)v where v=any(gods))>1 then raise exception 'В колоде может быть только один бог';end if;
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
 if (select count(*) from unnest(p.deck)v where v=any(gods))>1 then raise exception 'Оставь в колоде одного бога';end if;
 select array_agg(v order by random()) into cards from unnest(p.deck)v;
 insert into grimoire.games(a,da,reserve_a,turn_id) values(p.id,cards[1:10],cards[11:16],p.id) returning * into g;
 when 'join' then
 if g.id is not null then raise exception 'Сначала закрой свой стол';end if;
 if (select count(*) from unnest(p.deck)v where v=any(gods))>1 then raise exception 'Оставь в колоде одного бога';end if;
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
 else g.da:=array_remove(g.da,x);g.board_a:=array_append(g.board_a,x);end if;
 else
 g.swaps_b:=0;
 if act='pass' then g.pb_pass:=true;
 else g.db:=array_remove(g.db,x);g.board_b:=array_append(g.board_b,x);end if;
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
 update grimoire.players set day=p.day,gilt=p.gilt,bag=p.bag,deck=p.deck,packs=p.packs,rev=rev+case when act='read' then 0 else 1 end where id=p.id returning * into p;
 if payload->>'faces'='yes' or act='award' then
 select jsonb_agg(jsonb_build_object('id',id,'name',left(char_name,48),'portrait',case when data->>'portrait' ~ '^(https://|data:image/(jpeg|jpg|webp|png);base64,|\./static/av/)' then data->>'portrait' end)) into heroes from public.player_characters where user_id=u and id in (select hero from grimoire.hero_awards where recipient=u);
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
 'boards',jsonb_build_array(g.board_a,g.board_b),'pass',jsonb_build_array(g.pa_pass,g.pb_pass),
 'foil',array(select v from grimoire.players rival,unnest(rival.gilt)v where rival.id=case when firstseat then g.b else g.a end and v=any(case when firstseat then g.board_b else g.board_a end)),
 'sizes',jsonb_build_array(cardinality(g.da),coalesce(cardinality(g.db),0)));
 end if;
 select jsonb_agg(to_jsonb(t) order by updated desc) into recent from (select id,a,b,wa,wb,result,rounds,updated from grimoire.games where finished and p.id in (a,b) order by updated desc limit 4)t;
 return jsonb_build_object('raven',raven,'ravenPaid',exists(select from grimoire.pack_rewards where recipient=u and category='raven' and event_key=to_char(week_start,'YYYY-MM-DD')),'weekly',weekly,'rewards',rewards,'gm',gm,'roster',roster,'me',p.id,'gilt',p.gilt,'shine',shine,'rev',p.rev,'deck',p.deck,'bag',p.bag,'packs',p.packs,'wins',p.wins,'heroes',heroes,'prize',prize,'market',market,'lobby',lobby,'battle',battle,'recent',recent);
end$$;
revoke execute on function public.av_cards(text,jsonb) from public,anon;
grant execute on function public.av_cards(text,jsonb) to authenticated;
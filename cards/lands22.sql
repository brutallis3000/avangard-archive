-- Lands of Mardita. Preserve issued IDs and the ordinary-only starter pool.
select pg_advisory_xact_lock(2626515);
CREATE OR REPLACE FUNCTION grimoire.line_score(ours integer[], theirs integer[])
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
 rows_ int[]:=array[0,0,2,2,1,0,0,0,1,0,2,0,1,2,1,0,1,2,0,0,1,0,1,2,0,1,2,0,2,2,2,2,2,0,1,2,1,1,2,0,0,0,0,2,1,0,1,2,1,1,2,0,1,2,0,1,2,0,1,2,1,1,1,0,1,2,0,1,1,0,1,2,0,0,2,0,0,1,0,1,1,0,1,2,0,1,2,0,1,2,0,1,2,0,1,2,0,2,2,2,2,2,2,2,2,0,1,2,0,0,0,1,2,2,1,0,2,1,0,1,0,0,0,1,2,2,1,2,0,1,0,1,2]; powers int[]:=array[8,5,5,5,4,5,4,6,6,5,5,4,4,5,4,6,6,5,4,4,5,5,4,5,15,8,4,4,4,4,10,4,6,5,5,6,4,5,5,6,5,5,4,4,5,5,4,5,6,5,9,4,5,5,5,6,4,5,4,7,10,7,4,5,6,6,4,4,4,5,8,6,6,5,4,6,5,5,5,4,8,5,4,5,5,7,4,5,6,5,9,5,5,5,5,6,6,5,4,4,9,5,4,5,15,15,15,15,15,4,10,5,4,15,15,15,15,15,15,15,15,6,7,7,7,6,6,7,6,6,6,7,8];
 allies int[]:=array[0,0,0]; enemies int[]:=array[0,0,0]; strong int[]:=array[0,0,0];
 i int;j int;x int;r int;power int;n int;q int;total int;result int:=0;lanes int:=0;oplanes int:=0;watchers int;giants int;
 dead int;fallen boolean;grouped int:=0;buildings int:=0;building boolean;ordinary boolean;protected int[]:='{}';all_safe boolean:=ours&&array[85,104,116];losses int:=0;
begin
 foreach j in array ours loop
  x:=rows_[j+1]+1;if allies[x]=0 then lanes:=lanes+1;end if;allies[x]:=allies[x]+1;
  if j in (8,11,12,14,15,17,19,20,21,22,23,38,39,40,41,42,43,46) then losses:=losses+1;end if;
  if j in (2,16,66) then grouped:=grouped+1;end if;
  if j in (28,29,30,31,97,98,99,100,101,102,103) then buildings:=buildings+1;end if;
  if j in (7,10,29,51,58,101,118,127) then protected:=array_append(protected,x-1);end if;
 end loop;
 foreach j in array theirs loop
  x:=rows_[j+1]+1;if enemies[x]=0 then oplanes:=oplanes+1;end if;enemies[x]:=enemies[x]+1;
  if powers[j+1]>=7 then strong[x]:=strong[x]+1;end if;
 end loop;
 foreach i in array ours loop
  power:=powers[i+1];if power=15 then result:=result+15;continue;end if;
  total:=power;r:=rows_[i+1];n:=allies[r+1];q:=enemies[r+1];giants:=strong[r+1];watchers:=allies[2]-(r=1)::int;
  dead:=losses-(i in (8,11,12,14,15,17,19,20,21,22,23,38,39,40,41,42,43,46))::int;fallen:=dead>0;building:=i in (28,29,30,31,97,98,99,100,101,102,103);ordinary:=i in (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,26,27,28,29,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,48,49,51,52,53,54,56,57,58,62,63,64,66,67,68,69,71,72,73,74,76,77,78,79,81,82,83,84,86,87,88,89,91,92,93,94,96,97,98,99,101,102,103,109,111,112);
  case i
  when 1 then if ours && array[9] then total:=total+1;end if;
  when 4 then if ours && array[13] then total:=total+2;end if;
  when 5 then if theirs && array[110] then total:=total+3;end if;
  when 6 then if ours && array[7] then total:=total+2;end if;
  when 7 then if ours && array[6] then total:=total+2;end if;
  when 9 then if ours && array[2] then total:=total+1;end if;
  when 11 then if theirs && array[70] then total:=total+2;end if;
  when 12 then if theirs && array[95] then total:=total+2;end if;
  when 13 then if ours && array[4] then total:=total+2;end if;
  when 14 then if ours && array[94] then total:=total+1;end if;
  when 16 then if ours && array[30] then total:=total+2;end if;
  when 17 then if ours && array[97] then total:=total+2;end if;
  when 18 then if ours && array[12] then total:=total+2;end if;
  when 21 then if theirs && array[109,110,111,112] then total:=total+2;end if;
  when 22 then if ours && array[14] then total:=total+1;end if;
  when 23 then if ours && array[86] then total:=total+2;end if;
  when 35 then if ours && array[92,94] then total:=total+2;end if;
  when 36 then if ours && array[32] then total:=total+2;end if;
  when 37 then if theirs && array[94] then total:=total+2;end if;
  when 39 then if theirs && array[104] then total:=total+2;end if;
  when 42 then if theirs && array[119] then total:=total+2;end if;
  when 45 then if ours && array[3,4,7,9,13] then total:=total+1;end if;
  when 46 then if theirs && array[109,110,111,112] then total:=total+2;end if;
  when 47 then if ours && array[92] then total:=total+2;end if;
  when 48 then if theirs && array[26,27,95] then total:=total+2;end if;
  when 65 then if ours && array[103] then total:=total+2;end if;
  else null;end case;
  case i
  when 44,76 then if (array_remove(ours,i) && array[3]) then total:=total+3;end if;
  when 38 then if (array_remove(ours,i) && array[8]) then total:=total+3;end if;
  when 91 then if (array_remove(ours,i) && array[24]) then total:=total+3;end if;
  when 8 then if (array_remove(ours,i) && array[38]) then total:=total+3;end if;
  when 41 then if (array_remove(ours,i) && array[40]) then total:=total+3;end if;
  when 3 then if (array_remove(ours,i) && array[44]) then total:=total+3;end if;
  when 52 then if (array_remove(ours,i) && array[51]) then total:=total+3;end if;
  when 73 then if (array_remove(ours,i) && array[70]) then total:=total+3;end if;
  when 77 then if (array_remove(ours,i) && array[75]) then total:=total+3;end if;
  when 54 then if (array_remove(ours,i) && array[79]) then total:=total+3;end if;
  when 84 then if (array_remove(ours,i) && array[83]) then total:=total+3;end if;
  when 83 then if (array_remove(ours,i) && array[84]) then total:=total+3;end if;
  when 88 then if (array_remove(ours,i) && array[86]) then total:=total+3;end if;
  when 94 then if (array_remove(ours,i) && array[92]) then total:=total+3;end if;
  when 49 then if (array_remove(ours,i) && array[93]) then total:=total+3;end if;
  when 92 then if (array_remove(ours,i) && array[94]) then total:=total+3;end if;
  when 15 then if (array_remove(ours,i) && array[97]) then total:=total+3;end if;
  when 2 then if (array_remove(ours,i) && array[100]) then total:=total+3;end if;
  when 45 then total:=total+lanes-1;
  when 121 then total:=total+2*(n>=2)::int+2*(ours && array[24,44])::int;
  when 122 then total:=total+2*(giants>0)::int+2*(43=any(ours))::int;
  when 123 then total:=total+3*(n=1)::int+(19=any(ours))::int;
  when 124 then total:=total+3*(q>0 and n<=2)::int;
  when 125 then total:=total+oplanes+2*(79=any(ours))::int;
  when 126 then total:=total+2*(68=any(ours))::int;
  when 127 then total:=total+2*(n=2)::int;
  when 128 then total:=total+2*fallen::int+2*(ours && array[12,14])::int;
  when 129 then total:=total+4*(lanes=3)::int+(31=any(ours))::int;
  when 130 then total:=total+least(dead,3)+2*(ours && array[40,41])::int;
  when 131 then total:=total+2*(q in (1,2))::int+2*(85=any(ours))::int;
  when 132 then total:=total+3*(q=n)::int;
  when 0,65 then if true then total:=total+2*(lanes-1);end if;
  when 23,63 then if true then total:=total+lanes-1;end if;
  when 4,22,34,71 then if q>n then total:=total+least(q-n,2);end if;
  when 6,42 then if q>n then total:=total+least(q-n,3);end if;
  when 11,17,19,36,62,68,93 then if n=1 then total:=total+3;end if;
  when 12,39,96 then if n=2 then total:=total+2;end if;
  when 13 then if q>=2 then total:=total+2;end if;
  when 16,31 then if (array_remove(ours,i) && array[4,16,36,80]) then total:=total+2;end if;
  when 18,32,64 then if fallen then total:=total+2;end if;
  when 95 then if true then total:=total+3*least(dead,2);end if;
  when 20 then if true then total:=total+2*least(giants,2);end if;
  when 21 then if q=1 then total:=total+2;end if;
  when 25 then if true then total:=total+2*lanes;end if;
  when 26,57 then if true then total:=total+least(n-1,3);end if;
  when 28 then if (array_remove(ours,i) && array[25,59,60,61]) then total:=total+3;end if;
  when 30 then if true then total:=total+2*grouped;end if;
  when 33,97 then if watchers>0 then total:=total+2;end if;
  when 37,48,72,98,112 then if giants>0 then total:=total+2;end if;
  when 40 then if true then total:=total+3*grimoire.flag((array_remove(ours,i) && array[41]))+grimoire.flag(oplanes=3);end if;
  when 46,53,69,102 then if n>=2 then total:=total+2;end if;
  when 50 then if true then total:=total+3*grimoire.flag(buildings>0)+2*grimoire.flag((array_remove(ours,i) && array[56,2]));end if;
  when 66,86 then if buildings>0 then total:=total+2;end if;
  when 81 then if n=3 then total:=total+3;end if;
  when 109 then if (array_remove(ours,i) && array[110,111,112]) then total:=total+3;end if;
  when 110 then if n=1 or (array_remove(ours,i) && array[109]) then total:=total+5;end if;
  else null;end case;
  foreach j in array ours loop
   if i=j then continue;end if;x:=rows_[j+1];
   case j
   when 1,87,99 then if power<=4 then total:=total+1;end if;
   when 9,56,79,82,103 then if x=r then total:=total+1;end if;
   when 55,75 then if x=r then total:=total+2;end if;
   when 10 then if power<=5 and x=r then total:=total+1;end if;
   when 90 then if x<>r then total:=total+1;end if;
   when 100 then if building or i=2 then total:=total+2;end if;
   when 104 then if true then total:=total+1;end if;
   when 105 then if q=0 then total:=total+3;end if;
   when 106 then if r=2 then total:=total+3;end if;
   when 107 then if x<>r then total:=total+2;end if;
   when 108 then if q>n then total:=total+3;end if;
   when 113 then if power<=5 then total:=total+2;end if;
   when 114 then if r=1 then total:=total+3;end if;
   when 115 then if r=0 then total:=total+3;end if;
   when 116 then if power<=5 then total:=total+2;end if;
   when 118 then if n=2 then total:=total+2;end if;
   when 120 then if n>=3 then total:=total+2;end if;
   else null;end case;
  end loop;
  if not all_safe and not r=any(protected) then
   foreach j in array theirs loop
    x:=rows_[j+1];case j
    when 14,27,47,74,89,111,126 then if x=r then total:=total+-1;end if;
    when 5 then if x=r then total:=total-1;end if;
    when 35 then if x=r then total:=total+-2;end if;
    when 43,78 then if power>=7 then total:=total+-1;end if;
    when 67 then if building then total:=total+-2;end if;
    when 70 then if ordinary then total:=total+-1;end if;
    when 80 then if r=0 then total:=total+-2;end if;
    when 117 then if r=1 then total:=total+-3;end if;
    when 119 then if power>=5 then total:=total+-2;end if;
    else null;end case;
   end loop;
  end if;
  result:=result+greatest(total,0);
 end loop;
 return result;
end $function$;
CREATE OR REPLACE FUNCTION grimoire.deploy(card integer, own integer[], opponent integer[], past jsonb, side_key text, OUT friendly integer[], OUT hostile integer[])
 RETURNS record
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare target int; powers int[]:=array[8,5,5,5,4,5,4,6,6,5,5,4,4,5,4,6,6,5,4,4,5,5,4,5,15,8,4,4,4,4,10,4,6,5,5,6,4,5,5,6,5,5,4,4,5,5,4,5,6,5,9,4,5,5,5,6,4,5,4,7,10,7,4,5,6,6,4,4,4,5,8,6,6,5,4,6,5,5,5,4,8,5,4,5,5,7,4,5,6,5,9,5,5,5,5,6,6,5,4,4,9,5,4,5,15,15,15,15,15,4,10,5,4,15,15,15,15,15,15,15,15,6,7,7,7,6,6,7,6,6,6,7,8];
begin
 friendly:=array_append(own,card);hostile:=opponent;
 if card=24 then
  select v::int into target from jsonb_array_elements_text(past->-1->side_key)v
  where v::int not in (24,104,105,106,107,108,113,114,115,116,117,118,119,120) and not v::int=any(friendly) order by powers[v::int+1] desc,v::int limit 1;
  if target is not null then friendly:=array_append(friendly,target);end if;
 elsif card=59 then
  select v into target from unnest(opponent)v where v in (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,26,27,28,29,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,48,49,51,52,53,54,56,57,58,62,63,64,66,67,68,69,71,72,73,74,76,77,78,79,81,82,83,84,86,87,88,89,91,92,93,94,96,97,98,99,101,102,103,109,111,112,35,55,65,75,85,95,121,122,123,124,125,126,127,128,129,130,131,132) order by powers[v+1] desc,v limit 1;
  if target is not null then hostile[array_position(hostile,target)]:=-1;hostile:=array_remove(hostile,-1);end if;
 elsif card=61 then
  select v into target from unnest(opponent)v where v in (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,26,27,28,29,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,48,49,51,52,53,54,56,57,58,62,63,64,66,67,68,69,71,72,73,74,76,77,78,79,81,82,83,84,86,87,88,89,91,92,93,94,96,97,98,99,101,102,103,109,111,112) and powers[v+1]<=4 and not v=any(friendly) order by random() limit 1;
  if target is not null then hostile[array_position(hostile,target)]:=-1;hostile:=array_remove(hostile,-1);friendly:=array_append(friendly,target);end if;
 end if;
end $function$;
CREATE OR REPLACE FUNCTION grimoire.legal_deck(d integer[])
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select cardinality(d)=16 and count(distinct i)=16 and count(*) filter(where i in (24,104,105,106,107,108,113,114,115,116,117,118,119,120))<=1 and count(*) filter(where i in (25,30,50,59,60,61,70,80,90,100,110))<=2 and count(*) filter(where i in (35,55,65,75,85,95,121,122,123,124,125,126,127,128,129,130,131,132))<=5 and bool_and(i between 0 and 132) from unnest(d)i
$function$;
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
 if act<>'read' and (payload->>'rev')::int is distinct from p.rev then raise exception 'Коллекция изменилась. Обнови страницу';end if;
 select * into g from grimoire.games where not finished and p.id in (a,b) limit 1;
 if payload->>'rules' is distinct from 'lands22' and
   (act in ('pack','trade','offer','host','join') or 120<any(p.bag) or
    120<any(g.da||g.db||g.board_a||g.board_b||g.reserve_a||g.reserve_b)) then
   raise exception 'Вышли «Земли Мардиты». Обнови страницу, чтобы видеть новые карты.';
 end if;
 if act in ('raven','deck','host','join','play','swap','pass','leave') and coalesce(payload->>'rules','') not in ('balance21','lands22') then
   if payload->>'rules' is distinct from 'legends2b' or not (
    (act in ('play','swap','pass','leave') and g.id is not null and not g.balance21)
    or (act='raven' and coalesce(payload->>'move','start')<>'start' and exists(select from grimoire.raven_matches where uid=u and not balance21))
   ) then raise exception 'Вышел баланс 2.1. Обнови страницу перед новой дуэлью.';end if;
 end if;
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
 select array_agg(v) into prize from (select v from generate_series(1,132) v where not v=any(gods) order by random() limit 5) z;
 if random()<0.03 then prize[5]:=gods[1+floor(random()*cardinality(gods))::int];
 elsif not exists(select from unnest(prize) v where v in (35,55,65,75,85,95,121,122,123,124,125,126,127,128,129,130,131,132,25,30,50,59,60,61,70,80,90,100,110)) then
 select v into prize_pick from unnest(array[35,55,65,75,85,95,121,122,123,124,125,126,127,128,129,130,131,132,25,30,50,59,60,61,70,80,90,100,110]) v order by random() limit 1;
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
 if x is null or y is null or x not between 1 and 132 or y not between 1 and 132 or x=y or cardinality(array_positions(p.bag,x))<2 then raise exception 'Для обмена нужен повтор';end if;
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
 if not g.balance21 and 120=any(cards) then raise exception 'Этот стол открыт до версии 2.1. Для локаций создай новый стол.';end if;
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
 else g.da:=array_remove(g.da,x);select * into g.board_a,g.board_b from grimoire.match_deploy(x,g.board_a,g.board_b,g.rounds,'left',g.balance21);end if;
 else
 g.swaps_b:=0;
 if act='pass' then g.pb_pass:=true;
 else g.db:=array_remove(g.db,x);select * into g.board_b,g.board_a from grimoire.match_deploy(x,g.board_b,g.board_a,g.rounds,'right',g.balance21);end if;
 end if;
 g.pa_pass:=g.pa_pass or cardinality(g.da)=0;g.pb_pass:=g.pb_pass or cardinality(g.db)=0;
 if g.pa_pass and g.pb_pass then
 pa:=grimoire.match_score(g.board_a,g.board_b,g.balance21);pb:=grimoire.match_score(g.board_b,g.board_a,g.balance21);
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
 select jsonb_agg(to_jsonb(t)) into market from grimoire.offers t where payload->>'rules'='lands22' or (t.give<=120 and t.want<=120);
 select jsonb_agg(jsonb_build_object('id',id,'a',a)) into lobby from grimoire.games where b is null and not finished;
 if g.id is not null and not g.finished then
 firstseat:=g.a=p.id;
 battle:=jsonb_build_object('classic',not g.balance21,'id',g.id,'a',g.a,'b',g.b,'wa',g.wa,'wb',g.wb,'rounds',g.rounds,'hand',case when firstseat then g.da else g.db end,'turn',g.turn_id,'step',g.step,'swaps',case when firstseat then g.swaps_a else g.swaps_b end,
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

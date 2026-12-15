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
create function grimoire.power(x int,y int,prior int) returns int language sql immutable set search_path='' as $$
 select (case (x/3)%3 when 0 then 4 when 1 then 3+case when prior=-1 then 3 else 0 end else 5-case when prior=1 then 2 else 0 end end)
 +case when (x-y+60)%3=1 then 3 else 0 end
$$;
revoke execute on function grimoire.power(int,int,int) from public,anon,authenticated;
create function public.av_cards(act text default 'read',payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); p grimoire.players; o grimoire.offers; g grimoire.games;
 x int:=(payload->>'x')::int; y int:=(payload->>'y')::int;
 today date:=(now() at time zone 'Europe/Moscow')::date;
 cards int[]; prize int[]; heroes jsonb; market jsonb; lobby jsonb; battle jsonb; recent jsonb; pa int; pb int; firstseat boolean;
begin
 if u is null then raise exception 'Войди в кабинет';end if;
 perform pg_advisory_xact_lock(2626515);
 insert into grimoire.players(uid) values(u) on conflict(uid) do nothing;
 select * into p from grimoire.players where uid=u;
 if p.day<today then p.day:=today;p.packs:=p.packs+1;end if;
 if not 0=any(p.bag) and exists(select from public.player_characters where user_id=u and data->>'approvalStatus'='approved') then p.bag:=array_append(p.bag,0);end if;
 if act<>'read' and (payload->>'rev')::int is distinct from p.rev then raise exception 'Коллекция изменилась. Обнови страницу';end if;
 select * into g from grimoire.games where not finished and p.id in (a,b) limit 1;
 case act
 when 'read' then null;
 when 'pack' then
 if p.packs<1 then raise exception 'Новый набор в полночь по Москве';end if;
 select array_agg(v) into prize from (select v from generate_series(1,48) v order by random() limit 5) z;
 if not exists(select from unnest(prize) v where v%5=0) then prize[5]:=5*(1+floor(random()*9)::int);end if;
 p.bag:=p.bag||prize;p.packs:=p.packs-1;
 when 'deck' then
 select array_agg(v::int) into cards from jsonb_array_elements_text(payload->'deck') v;
 if cardinality(cards) is distinct from 6 or not cards<@p.bag or (select count(distinct c) from unnest(cards)c)<>6 then raise exception 'Собери 6 разных карт из своей коллекции';end if;
 p.deck:=cards;
 when 'offer' then
 if x is null or y is null or x not between 1 and 48 or y not between 1 and 48 or x=y or cardinality(array_positions(p.bag,x))<2 then raise exception 'Для обмена нужен повтор';end if;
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
 insert into grimoire.games(a,da) values(p.id,p.deck) returning * into g;
 when 'join' then
 if g.id is not null then raise exception 'Сначала закрой свой стол';end if;
 update grimoire.games set b=p.id,db=p.deck,updated=now() where id=x and a<>p.id and not finished and b is null returning * into g;
 if not found then raise exception 'Стол уже занят';end if;
 when 'leave','play' then
 if g.id is null or g.id is distinct from y then raise exception 'Этот стол уже закрыт';end if;
 firstseat:=g.a=p.id;
 if act='leave' then
 if g.b is null then delete from grimoire.games where id=g.id;g.id:=null;
 else g.finished:=true;g.result:=case when firstseat then g.b else g.a end;end if;
 else
 if g.b is null or x is null or jsonb_array_length(g.rounds) is distinct from (payload->>'round')::int then raise exception 'Обнови стол';end if;
 if firstseat and g.ca is null and x=any(g.da) then g.ca:=x;
 elsif not firstseat and g.cb is null and x=any(g.db) then g.cb:=x;
 else raise exception 'Карта недоступна';end if;
 if g.ca is not null and g.cb is not null then
 pa:=grimoire.power(g.ca,g.cb,g.last);pb:=grimoire.power(g.cb,g.ca,-g.last);
 g.last:=sign(pa-pb);g.wa:=g.wa+greatest(0,g.last);g.wb:=g.wb+greatest(0,-g.last);
 g.rounds:=g.rounds||jsonb_build_array(jsonb_build_array(g.ca,g.cb,pa,pb));
 g.da:=array_remove(g.da,g.ca);g.db:=array_remove(g.db,g.cb);g.ca:=null;g.cb:=null;
 if jsonb_array_length(g.rounds)=5 or greatest(g.wa,g.wb)=3 then
 g.finished:=true;g.result:=case when g.wa>g.wb then g.a when g.wb>g.wa then g.b else 0 end;
 end if;
 end if;
 end if;
 if g.id is not null then
 update grimoire.games set ca=g.ca,cb=g.cb,da=g.da,db=g.db,wa=g.wa,wb=g.wb,last=g.last,rounds=g.rounds,finished=g.finished,result=g.result,updated=now() where id=g.id;
 if g.finished then update grimoire.players set wins=wins+1 where id=g.result;end if;
 end if;
 else raise exception 'Неизвестный ход';
 end case;
 update grimoire.players set day=p.day,bag=p.bag,deck=p.deck,packs=p.packs,rev=rev+case when act='read' then 0 else 1 end where id=p.id returning * into p;
 if payload->>'faces'='yes' then
 select jsonb_agg(jsonb_build_object('id',id,'name',left(char_name,48),'portrait',case when data->>'portrait' ~ '^(https://|data:image/(jpeg|jpg|webp|png);base64,|\./static/av/)' then data->>'portrait' end)) into heroes from public.player_characters where user_id=u and data->>'approvalStatus'='approved';
 end if;
 select jsonb_agg(to_jsonb(t)) into market from grimoire.offers t;
 select jsonb_agg(jsonb_build_object('id',id,'a',a)) into lobby from grimoire.games where b is null and not finished;
 if g.id is not null and not g.finished then
 firstseat:=g.a=p.id;
 battle:=jsonb_build_object('id',g.id,'a',g.a,'b',g.b,'wa',g.wa,'wb',g.wb,'rounds',g.rounds,'hand',case when firstseat then g.da else g.db end,'chosen',case when firstseat then g.ca else g.cb end);
 end if;
 select jsonb_agg(to_jsonb(t) order by updated desc) into recent from (select id,a,b,wa,wb,result,rounds,updated from grimoire.games where finished and p.id in (a,b) order by updated desc limit 4)t;
 return jsonb_build_object('me',p.id,'rev',p.rev,'deck',p.deck,'bag',p.bag,'packs',p.packs,'wins',p.wins,'heroes',heroes,'prize',prize,'market',market,'lobby',lobby,'battle',battle,'recent',recent);
end$$;
revoke execute on function public.av_cards(text,jsonb) from public,anon;
grant execute on function public.av_cards(text,jsonb) to authenticated;
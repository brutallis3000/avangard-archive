create schema winter26;
revoke all on schema winter26 from public,anon,authenticated;
create type winter26.keep as (day date,wall int,food int,guard int,scouts int,runes int,boss int,breaches int,report text);
create type winter26.soldier as (day date,ap int,score int,rev int,hp int,enemy int,zone text,mana int,hero text,bonus int,title text,loot int);
create table winter26.realm(id int primary key check(id=1), w winter26.keep not null);
create table winter26.army(uid uuid primary key references auth.users(id) on delete cascade, p winter26.soldier not null);
create table winter26.events(i bigint generated always as identity primary key, at timestamptz default now(), line text);
alter table winter26.realm enable row level security;
alter table winter26.army enable row level security;
alter table winter26.events enable row level security;
revoke all on all tables in schema winter26 from public,anon,authenticated;
insert into winter26.realm values(1,row('2026-12-15',85,12,0,0,0,180,0,'Первая вахта. Разведайте перевал до наступления тьмы.'));
create function winter26.tick() returns void language plpgsql security definer set search_path='' as $$
<<tick>>
declare w winter26.keep; n int; loss int; h int; need int;
begin
 select (r.w).* into w from winter26.realm r where id=1 for update;
 while w.day<least(date '2027-01-16', (now() at time zone 'Europe/Moscow'+interval '1 hour')::date) loop
 select count(*) into n from winter26.army where (p).day=w.day and (p).ap<5;
 need:=3+n; h:=10+3*n+least(12,(w.day-date '2026-12-15')/2);
 loss:=greatest(0,h-w.guard-2*least(need,w.food));
 w.report:=to_char(w.day,'DD.MM')||' · Натиск '||h||' · Караул '||w.guard||' · Израсходовано припасов '||least(need,w.food)||' · Урон стенам '||loss;
 w.wall:=w.wall-loss; w.food:=w.food-least(need,w.food); w.guard:=0;
 if w.wall<=0 then w.breaches:=w.breaches+1; w.wall:=40;w.report:=w.report||' · Прорыв! Гарнизон отступил на внутренний рубеж.'; end if;
 if w.day='2027-01-15' then w.report:=w.report||case when w.boss=0 then ' · Победа! Разлом запечатан.' else ' · Сезон окончен. Владыка ускользнул.' end;end if;
 insert into winter26.events(line) values(w.report);
 w.day:=w.day+1;
 update winter26.realm set w=tick.w where id=1;
 end loop;
end$$;
revoke execute on function winter26.tick() from public,anon,authenticated;

create function public.av_night(act text default 'read', hero_id text default '', practice jsonb default null, expected int default -1)
returns jsonb language plpgsql security definer set search_path='' as $$
<<av_night>>
declare
 u uuid:=auth.uid(); demo boolean:=practice is not null;
 w winter26.keep; p winter26.soldier; c public.player_characters%rowtype;
 note text:=''; total int:=0; stat text; k text; damage int:=0; hit int:=0; d int:=floor(random()*20)+1;
 gain int:=0; logbook jsonb; roster jsonb; n int; power int; victory boolean:=false;
begin
 if demo then
 w:=row('2027-01-12',85,12,0,4,8,180,0,'Учения. Результаты не влияют на общий мир.');
 if practice ? 'w' then w:=jsonb_populate_record(w,practice->'w');p:=jsonb_populate_record(p,practice->'p');end if;
 roster:='[{"id":"demo","name":"Искра","class":"Чародей"}]';
 else
 perform winter26.tick();
 select (r.w).* into w from winter26.realm r where id=1;
 select (a.p).* into p from winter26.army a where uid=u;
 select jsonb_agg(jsonb_build_object('id',id,'name',left(char_name,48),'portrait',case when data->>'portrait' ~ '^data:image/(png|jpeg|webp);base64,' and length(data->>'portrait')<500000 then data->>'portrait' end,'class',coalesce(data#>>'{classes,0,name}',split_part(data->>'subtitle','•',2)))) into roster from public.player_characters where user_id=u and data->>'approvalStatus'='approved';
 end if;
 if p.day is null then p:=row(w.day,5,0,0,24,0,'',2,'',0,'Страж',0);
 elsif p.day<>w.day then p.day:=w.day;p.ap:=5;p.hp:=24;p.enemy:=0;p.zone:='';p.rev:=p.rev+1;p.hero:='';end if;

 if w.boss=0 and p.zone='boss' then p.enemy:=0;p.zone:='';end if;
 if act<>'read' then
 if not demo and u is null then raise exception 'Сначала войди в аккаунт';end if;
 if expected is distinct from p.rev then raise exception 'Ход уже изменился. Обнови сводку';end if;
 if w.day>'2027-01-15' then raise exception 'Сезон завершён';end if;
 if demo then p.hero:='demo';p.title:='Искра';p.bonus:=3;
 else
 select * into c from public.player_characters where user_id=u and id::text=hero_id and data->>'approvalStatus'='approved';
 if not found then raise exception 'Нужен свой согласованный герой'; end if;
 if p.enemy>0 and hero_id<>p.hero then raise exception 'Сначала заверши бой';end if;
 p.hero:=hero_id;p.title:=case when c.is_public then left(coalesce(c.char_name,'Страж'),36) else 'Тайный страж' end;
 k:=lower(trim(coalesce(nullif(c.data#>>'{classes,0,name}',''),split_part(c.data->>'subtitle','•',2))));
 stat:=case when k~'^(чародей|бард|колдун)' then 'cha' when k~'^(волшебник|изобретатель)' then 'int' when k~'^(друид|жрец)' then 'wis' when k~'^(плут|монах|следопыт)' then 'dex' else 'str' end;
 p.bonus:=greatest(0,least(5,floor((coalesce(nullif(c.data->'abilities'->>stat,'')::numeric,10)-10)/2)::int));
 end if;
 if p.enemy>0 then
 if act='retreat' then p.enemy:=0;note:='Отряд вернулся без добычи.';
 elsif act in ('strike','spell','focus') then
 if act='focus' then p.mana:=least(2,p.mana+1);p.hp:=least(24,p.hp+6);damage:=1;
 elsif act='spell' then
 if p.mana<1 then raise exception 'Восстанови магию';end if;
 p.mana:=p.mana-1;damage:=6+p.bonus+d/5;
 else damage:=case when d=20 then 18 when d+2+p.bonus>=11 then 5+p.bonus+d%4 else 0 end;end if;
 if p.zone='boss' then damage:=least(w.boss,damage);w.boss:=w.boss-damage;p.score:=p.score+damage;p.enemy:=w.boss;
 else p.enemy:=greatest(0,p.enemy-damage);end if;
 note:=case when act='focus' then 'Передышка' else 'К20 · '||d end||' · Урон '||damage;
 if p.enemy=0 then
 victory:=true;gain:=case when p.zone='boss' then 20 else 7 end;
 p.loot:=p.loot+1;w.food:=w.food+4;w.guard:=w.guard+6;
 note:=note||case when p.zone='boss' then ' · Владыка пал!' else ' · Победа!' end||' +4 припаса, +6 к обороне и трофей.';
 else
 hit:=case when act='focus' then 4 else 3+floor(random()*4)::int end;
 p.hp:=greatest(0,p.hp-hit);note:=note||' · Получено '||hit;
 if p.hp=0 then p.enemy:=0;note:=note||' · Отряд эвакуирован. Посети лазарет.';end if;
 end if;
 else raise exception 'Заверши бой';end if;
 if p.enemy=0 then p.zone:='';end if;
 else
 if p.ap<1 then raise exception 'Дождись новой вахты';end if;
 power:=case when d+p.bonus>=15 then 2 else 0 end;
 case act
 when 'repair' then
 if w.wall>=100 then raise exception 'Стены целы';end if;
 w.wall:=least(100,w.wall+10+power);note:='Восстановлены стены до '||w.wall||'%';
 when 'guard' then w.guard:=w.guard+8+power;note:='Караул усилил оборону на '||(8+power);
 when 'supply' then w.food:=w.food+5+power;note:='Доставлено припасов · '||(5+power);
 when 'heal' then
 if p.hp>=24 then raise exception 'Здоровье полное';end if;
 p.hp:=24;note:='Лазарет · здоровье восстановлено';
 when 'scout' then w.scouts:=w.scouts+1;w.guard:=w.guard+4+power;note:='Разведка перевала · оборона +'||(4+power);
 when 'study' then
 if w.scouts<3 then raise exception 'Сначала разведайте перевал';end if;
 w.runes:=w.runes+1;w.guard:=w.guard+3+power;note:='Изучена руна · оборона +'||(3+power);
 when 'hunt','boss' then
 if p.hp<1 then raise exception 'Сначала в лазарет';end if;
 if act='boss' and (w.boss=0 or w.day<'2027-01-12' or w.runes<8) then raise exception 'Разлом закрыт';end if;
 p.zone:=act;p.enemy:=case when act='hunt' then 22 else w.boss end;p.mana:=2;note:='Отряд вступил в бой';
 else raise exception 'Неизвестный приказ';end case;
 p.ap:=p.ap-1;gain:=case when act in ('heal','hunt','boss') then 0 else 3 end;
 end if;
 p.score:=p.score+gain;p.rev:=p.rev+1;
 if not demo then
 update winter26.realm set w=av_night.w where id=1;
 insert into winter26.army values(u,p) on conflict(uid) do update set p=excluded.p;
 if gain>0 then insert into winter26.events(line) values(p.title||' · '||note);end if;
 end if;
 end if;
 if not demo then
 select jsonb_agg(line order by i desc) into logbook from (select i,line from winter26.events order by i desc limit 10) s;
 select count(*) into n from winter26.army where (army.p).day=w.day and (army.p).ap<5;
 else n:=1;end if;
 if p.zone='boss' then p.enemy:=w.boss;end if;
 return jsonb_build_object('w',w,'p',p,'note',note,'roster',coalesce(roster,'[]'),'signed',u is not null,'log',logbook,'n',n,'win',victory,'die',d,'threat',10+3*n+least(12,(w.day-date '2026-12-15')/2));
end$$;
revoke execute on function public.av_night(text,text,jsonb,int) from public;
grant execute on function public.av_night(text,text,jsonb,int) to anon,authenticated;
create extension if not exists pg_cron;
select cron.schedule('winter26-watch','0 20 * * *',$job$select winter26.tick() where current_date <= date '2027-01-16'$job$);

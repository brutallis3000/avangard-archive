alter table grimoire.players add column progress41 jsonb;
create table grimoire.realm41(singleton boolean primary key default true check(singleton),active boolean not null default false,version bigint not null default 0,arena jsonb not null default '{"seq":0,"games":[],"offers":[]}');
alter table grimoire.realm41 enable row level security;
revoke all on grimoire.realm41 from public,anon,authenticated;
insert into grimoire.realm41 default values;
CREATE OR REPLACE FUNCTION grimoire.account41(act text DEFAULT 'read'::text, payload jsonb DEFAULT '{}'::jsonb)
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
 case act
 when 'read','award','reward' then null;
 when 'face' then
   select c.id into target from grimoire.hero_awards h
     join public.player_characters c on c.id=h.hero and c.user_id=h.recipient
     where h.recipient=u and c.id=(payload->>'hero')::uuid;
   if target is null then raise exception 'Этот портрет не выдан игроку'; end if;
   p.face_ref:=target;

 else raise exception 'Неизвестный запрос';end case;
 update grimoire.pack_rewards set claimed=true where recipient=u and not claimed;
 get diagnostics earned=row_count;
 p.packs:=p.packs+earned;
 select jsonb_agg(to_jsonb(t)) into rewards from (select category,event_key from grimoire.pack_rewards where recipient=u order by granted_at desc limit 4)t;
 if act<>'read' or earned>0 or not exists(select from grimoire.players z where z.id=p.id and z.bag=p.bag and z.gilt=p.gilt) then
 update grimoire.players set face_ref=p.face_ref,day=p.day,gilt=p.gilt,bag=p.bag,deck=p.deck,packs=p.packs,rev=rev+case when act='read' then 0 else 1 end where id=p.id returning * into p;end if;
 if payload->>'faces'='yes' or act='award' then
 select jsonb_agg(jsonb_build_object('id',id,'name',left(char_name,48),'portrait',case when data->>'portrait' ~ '^(https://|data:image/(jpeg|jpg|webp|png);base64,|\./static/av/)' then data->>'portrait' end) order by id) into heroes from public.player_characters where user_id=u and id in (select hero from grimoire.hero_awards where recipient=u);
 if gm then
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',left(c.char_name,48),'player',left(c.player_name,48),'issued',a.hero is not null) order by c.char_name),'[]'::jsonb) into roster
  from public.player_characters c left join grimoire.hero_awards a on a.hero=c.id
  where c.user_id is not null and c.data->>'approvalStatus'='approved';
 end if;
 end if;
 return jsonb_build_object('rewards',rewards,'gm',gm,'roster',roster,'me',p.id,'faceId',p.face_ref,'heroes',heroes);
end$function$;
revoke all on function grimoire.account41(text,jsonb) from public,anon,authenticated;
create function public.av41_sync(actor uuid, cmd text, args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 env grimoire.realm41; meta jsonb; item jsonb; people jsonb; claims jsonb; mid int; before_packs int;
begin
 perform pg_advisory_xact_lock(2626515);
 select * into strict env from grimoire.realm41 where singleton;
 if not env.active then return jsonb_build_object('error','Гримуар обновляется. Повтори через минуту.');end if;
 select jsonb_build_object('sub',id,'email',email,'role','authenticated') into strict claims from auth.users where id=actor;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 perform set_config('request.jwt.claims',claims::text,true);
 if cmd='commit' then
  if env.version<>(args->>'version')::bigint then return '{"retry":true}'::jsonb;end if;
  for item in select value from jsonb_array_elements(args->'changed') loop
   update grimoire.players set bag=array(select jsonb_array_elements_text(item->'bag')::int),
    gilt=array(select jsonb_array_elements_text(item->'foils')::int),deck=array(select jsonb_array_elements_text(item->'deck')::int),
    packs=(item->>'packs')::int,day=(item->>'day')::date,rev=(item->>'rev')::int,wins=(item->>'wins')::int,
    progress41=item-array['me','deck','day','bag','foils','packs','rev','wins','publicFace']
    where id=(item->>'me')::int;
   if not found then raise exception 'Не удалось сохранить профиль';end if;
  end loop;
  update grimoire.realm41 set arena=args->'arena',version=version+1 where singleton;
  return '{"ok":true}'::jsonb;
 end if;
 if cmd not in ('award','reward','face','read') then raise exception 'Неизвестная команда';end if;
 select packs into before_packs from grimoire.players where uid=actor;
 meta:=grimoire.account41(cmd,args);
 mid:=(meta->>'me')::int;
 if cmd<>'read' or exists(select from grimoire.players where id=mid and progress41 is null) or
    (select packs from grimoire.players where id=mid) is distinct from before_packs then
   update grimoire.realm41 set version=version+1 where singleton returning * into env;
 end if;
 select jsonb_agg(coalesce(p.progress41,jsonb_build_object('coins',0,'dust',0,'receipts','[]'::jsonb,'log','[]'::jsonb,'loginPacks',1)) ||
 jsonb_build_object('me',p.id,'day',p.day,'deck',p.deck,'bag',p.bag,'foils',p.gilt,'wins',p.wins,'rev',p.rev,'packs',p.packs,
 'publicFace',(select case when c.is_public and c.data->>'approvalStatus'='approved' then jsonb_build_object('id',c.id,'name',left(c.char_name,48)) end
 from grimoire.hero_awards h join public.player_characters c on c.id=h.hero and c.user_id=p.uid where h.recipient=p.uid
 order by (c.id=p.face_ref) desc nulls last,c.id limit 1))) into people
 from grimoire.players p where p.id=mid
 or exists(select from jsonb_array_elements(env.arena->'games') j where mid in ((j->>'a')::int,(j->>'b')::int) and p.id in ((j->>'a')::int,(j->>'b')::int))
 or exists(select from jsonb_array_elements(env.arena->'offers') j where (j->>'owner')::int=p.id)
 or exists(select from jsonb_array_elements(env.arena->'games') j where (j->>'b')::int=0 and (j->>'a')::int=p.id);
 return jsonb_build_object('meta',meta,'version',env.version,'world',env.arena||jsonb_build_object('players',people),'now',floor(extract(epoch from now())*1000));
end$$;
revoke all on function public.av41_sync(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.av41_sync(uuid,text,jsonb) to service_role;
notify pgrst,'reload schema';

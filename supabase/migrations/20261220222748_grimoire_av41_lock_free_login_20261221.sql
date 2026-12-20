set local lock_timeout='3s';
CREATE OR REPLACE FUNCTION public.av41_sync(actor uuid, cmd text, args jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 env grimoire.realm41; meta jsonb; item jsonb; people jsonb; claims jsonb; mid int; before_packs int; fast_result jsonb;
begin
 -- A normal refresh must never queue behind another player's write. All data below
 -- is collected by one MVCC statement; version comparison still guards any later commit.
 -- New accounts, pending rewards, card repair keep the original lock.
 if cmd='read' then
  select jsonb_build_object('sub',id,'email',email,'role','authenticated') into strict claims from auth.users where id=actor;
  perform set_config('request.jwt.claim.sub',actor::text,true);
  perform set_config('request.jwt.claims',claims::text,true);
  with snap as materialized (
    select r.arena,r.version,p.id as mid,p.face_ref,grimoire.is_card_gm() as gm
    from grimoire.realm41 r cross join grimoire.players p
    where r.singleton and r.active and p.uid=actor and p.progress41 is not null
    and not exists(select 1 from grimoire.pack_rewards pr where pr.recipient=actor and not pr.claimed)
    and (not (0=any(p.bag)) or 0=any(p.gilt))
    and (0=any(p.bag) or (
      not exists(select 1 from grimoire.hero_awards h where h.recipient=actor)
      and not exists(select 1 from grimoire.marshal_links l where l.recipient=actor and l.awarded_at is not null)))
  )
  select jsonb_build_object('meta',jsonb_build_object(
   'rewards',(select jsonb_agg(to_jsonb(t)) from (select category,event_key from grimoire.pack_rewards where recipient=actor order by granted_at desc limit 4)t),
   'gm',snap.gm,'roster',case when args->>'faces'='yes' and snap.gm then coalesce((select jsonb_agg(grimoire.marshal_face(l)||jsonb_build_object('player','Маршал · '||coalesce(nullif(left(ac.raw_user_meta_data->>'player_name',48),''),'NPC'),'issued',l.awarded_at is not null) order by l.card)
    from grimoire.marshal_links l join auth.users ac on ac.id=l.recipient),'[]'::jsonb)||(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',left(c.char_name,48),'player',left(c.player_name,48),'issued',a.hero is not null) order by c.char_name),'[]'::jsonb) from public.player_characters c left join grimoire.hero_awards a on a.hero=c.id
  where c.user_id is not null and c.data->>'approvalStatus'='approved') else null end,'me',snap.mid,'faceId',snap.face_ref,'heroes',case when args->>'faces'='yes' then coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',left(char_name,48),'portrait',case when data->>'portrait' ~ '^(https://|data:image/(jpeg|jpg|webp|png);base64,|\./static/av/)' then data->>'portrait' end) order by id) from public.player_characters where user_id=actor and id in (select hero from grimoire.hero_awards where recipient=actor)), '[]'::jsonb)||coalesce((select jsonb_build_array(grimoire.marshal_face(l)) from grimoire.marshal_links l where l.recipient=actor and l.awarded_at is not null),'[]'::jsonb) else null end),
   'version',snap.version,'world',snap.arena||jsonb_build_object('players',(
    select jsonb_agg(coalesce(p.progress41,jsonb_build_object('coins',0,'dust',0,'receipts','[]'::jsonb,'log','[]'::jsonb,'loginPacks',1)) ||
 jsonb_build_object('me',p.id,'day',p.day,'deck',p.deck,'bag',p.bag,'foils',p.gilt,'wins',p.wins,'rev',p.rev,'packs',p.packs,
 'publicFace',coalesce((select grimoire.marshal_face(l) from grimoire.marshal_links l where l.recipient=p.uid and l.awarded_at is not null and (l.face_id=p.face_ref or not exists(select from grimoire.hero_awards ha join public.player_characters pc on pc.id=ha.hero and pc.user_id=p.uid where ha.recipient=p.uid))), (select case when c.is_public and c.data->>'approvalStatus'='approved' then jsonb_build_object('id',c.id,'name',left(c.char_name,48)) end
 from grimoire.hero_awards h join public.player_characters c on c.id=h.hero and c.user_id=p.uid where h.recipient=p.uid
 order by (c.id=p.face_ref) desc nulls last,c.id limit 1))))
 from grimoire.players p where p.id in (
   select snap.mid
   union select (j->>'a')::int from jsonb_array_elements(snap.arena->'games') j where snap.mid in ((j->>'a')::int,(j->>'b')::int) or (j->>'b')::int=0
   union select (j->>'b')::int from jsonb_array_elements(snap.arena->'games') j where snap.mid in ((j->>'a')::int,(j->>'b')::int)
   union select (q->>'id')::int from jsonb_array_elements(snap.arena->'queue') q
   union select (j->>'owner')::int from jsonb_array_elements(snap.arena->'offers') j
 )
   )),'now',floor(extract(epoch from now())*1000)) into fast_result from snap;
  if found then return fast_result; end if;
 end if;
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
 'publicFace',coalesce((select grimoire.marshal_face(l) from grimoire.marshal_links l where l.recipient=p.uid and l.awarded_at is not null and (l.face_id=p.face_ref or not exists(select from grimoire.hero_awards ha join public.player_characters pc on pc.id=ha.hero and pc.user_id=p.uid where ha.recipient=p.uid))), (select case when c.is_public and c.data->>'approvalStatus'='approved' then jsonb_build_object('id',c.id,'name',left(c.char_name,48)) end
 from grimoire.hero_awards h join public.player_characters c on c.id=h.hero and c.user_id=p.uid where h.recipient=p.uid
 order by (c.id=p.face_ref) desc nulls last,c.id limit 1)))) into people
 from grimoire.players p where p.id in (
   select mid
   union select (j->>'a')::int from jsonb_array_elements(env.arena->'games') j where mid in ((j->>'a')::int,(j->>'b')::int) or (j->>'b')::int=0
   union select (j->>'b')::int from jsonb_array_elements(env.arena->'games') j where mid in ((j->>'a')::int,(j->>'b')::int)
   union select (q->>'id')::int from jsonb_array_elements(env.arena->'queue') q
   union select (j->>'owner')::int from jsonb_array_elements(env.arena->'offers') j
 );
 return jsonb_build_object('meta',meta,'version',env.version,'world',env.arena||jsonb_build_object('players',people),'now',floor(extract(epoch from now())*1000));
end$function$
;
REVOKE ALL ON FUNCTION public.av41_sync(uuid,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.av41_sync(uuid,text,jsonb) TO service_role;

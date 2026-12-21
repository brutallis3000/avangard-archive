-- Player council, target ONLY the separate Grimoire database. Review before deployment.
begin;
create schema council_private;
revoke all on schema council_private from public, anon, authenticated;
grant usage on schema council_private to service_role;
create table council_private.council_proposals (
  id bigint generated always as identity primary key,
  player_id integer not null,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  body text not null check (char_length(btrim(body)) between 5 and 4000),
  category text not null check (category in ('cards','balance','ui','pvp','pve','bug','other')),
  status text not null default 'new' check (status in ('new','review','planned','working','testing','released','deferred','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  request_id uuid not null,
  unique(player_id, request_id)
);
create table council_private.council_images (
  proposal_id bigint primary key references council_private.council_proposals(id) on delete cascade,
  jpeg text not null check (char_length(jpeg) between 4 and 700000 and left(jpeg,4)='/9j/')
);
create table council_private.council_votes (
  proposal_id bigint not null references council_private.council_proposals(id) on delete cascade,
  player_id integer not null,
  primary key (proposal_id, player_id)
);
create table council_private.council_comments (
  id bigint generated always as identity primary key,
  proposal_id bigint not null references council_private.council_proposals(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  status text not null check (status in ('new','review','planned','working','testing','released','deferred','rejected')),
  created_at timestamptz not null default now(),
  request_id uuid not null,
  unique(proposal_id, request_id)
);
create index council_proposals_player_created on council_private.council_proposals(player_id,created_at desc);
create index council_proposals_status on council_private.council_proposals(status, id desc);
create index council_comments_proposal on council_private.council_comments(proposal_id,id);
alter table council_private.council_proposals enable row level security;
alter table council_private.council_images enable row level security;
alter table council_private.council_votes enable row level security;
alter table council_private.council_comments enable row level security;
revoke all on council_private.council_proposals, council_private.council_images, council_private.council_votes, council_private.council_comments from public, anon, authenticated;
-- A server-only RPC. Actor is derived from the verified central Auth session by the edge function.
create function council_private.dispatch(actor uuid, cmd text, args jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me integer;
  pid bigint;
  page_num integer := greatest(0, least(1000, coalesce((args->>'page')::integer,0)));
  cat text := coalesce(args->>'category','');
  st text := coalesce(args->>'status','');
  term text := left(coalesce(args->>'q',''),120);
  only_mine boolean := coalesce((args->>'mine')::boolean,false);
  popular boolean := coalesce(args->>'sort','')='popular';
  result jsonb;
  req_id uuid;
begin
  select p.id into me from grimoire.players p where p.uid=actor and p.progress41 is not null;
  if me is null then return jsonb_build_object('error','Сначала войди в игру и создай игровой профиль.','code',403); end if;
  if cmd='list' then
    with filtered as (
      select p.id,p.player_id,p.title,p.body,p.category,p.status,p.created_at,p.updated_at,
      (select count(*) from council_private.council_votes v where v.proposal_id=p.id) as votes,
      exists(select 1 from council_private.council_votes v where v.proposal_id=p.id and v.player_id=me) as voted,
      exists(select 1 from council_private.council_images i where i.proposal_id=p.id) as has_image,
      (select count(*) from council_private.council_comments c where c.proposal_id=p.id) as comment_count
      from council_private.council_proposals p
      where (cat='' or p.category=cat) and (st='' or p.status=st) and (not only_mine or p.player_id=me)
      and (term='' or strpos(lower(p.title||' '||p.body||' #'||p.id::text),lower(term))>0)
    ), paged as (
      select * from filtered order by case when popular then votes else 0 end desc,id desc limit 20 offset page_num*20
    )
    select jsonb_build_object('me',me,'developer',me=606,'total',(select count(*) from filtered),
      'stats',(select jsonb_build_object('all',count(*),'working',count(*) filter(where status in ('planned','working','testing')),'released',count(*) filter(where status='released')) from council_private.council_proposals),
      'items',coalesce((select jsonb_agg(to_jsonb(paged) order by case when popular then votes else 0 end desc,id desc) from paged),'[]'::jsonb)) into result;
    return result;
  end if;
  if cmd='create' then
    req_id := (args->>'request_id')::uuid;
    perform pg_advisory_xact_lock(729065,me);
    select id into pid from council_private.council_proposals where player_id=me and request_id=req_id;
    if found then return jsonb_build_object('id',pid); end if;
    if (select count(*) from council_private.council_proposals where player_id=me and created_at > now()-interval '1 day')>=10 then
      return jsonb_build_object('error','Лимит: 10 предложений в сутки.','code',429);
    end if;
    insert into council_private.council_proposals(player_id,title,body,category,request_id)
    values(me,btrim(args->>'title'),btrim(args->>'body'),args->>'category',req_id) returning id into pid;
    if nullif(args->>'jpeg','') is not null then
      insert into council_private.council_images values(pid,args->>'jpeg');
    end if;
    return jsonb_build_object('id',pid);
  end if;
  pid := (args->>'id')::bigint;
  if not exists(select 1 from council_private.council_proposals where id=pid) then return jsonb_build_object('error','Предложение не найдено.','code',404); end if;
  if cmd='detail' then
    return jsonb_build_object('comments',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'body',c.body,'status',c.status,'created_at',c.created_at) order by c.id) from council_private.council_comments c where c.proposal_id=pid),'[]'::jsonb),
      'jpeg',(select jpeg from council_private.council_images where proposal_id=pid));
  elsif cmd='vote' then
    if (args->>'selected')::boolean then
      insert into council_private.council_votes values(pid,me) on conflict do nothing;
    else delete from council_private.council_votes where proposal_id=pid and player_id=me; end if;
    return jsonb_build_object('ok',true);
  elsif cmd='moderate' then
    if me<>606 then return jsonb_build_object('error','Только разработчик может отвечать и менять статус.','code',403); end if;
    req_id := (args->>'request_id')::uuid;
    perform 1 from council_private.council_proposals where id=pid for update;
    if exists(select 1 from council_private.council_comments where proposal_id=pid and request_id=req_id) then return jsonb_build_object('ok',true); end if;
    update council_private.council_proposals set status=args->>'status', updated_at=now() where id=pid;
    insert into council_private.council_comments(proposal_id,body,status,request_id)
    values(pid,coalesce(nullif(btrim(args->>'body'),''),'Статус обновлён.'),args->>'status',req_id);
    return jsonb_build_object('ok',true);
  end if;
  return jsonb_build_object('error','Неизвестное действие.','code',400);
end $$;
revoke all on function council_private.dispatch(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function council_private.dispatch(uuid,text,jsonb) to service_role;
-- The only public endpoint is an invoker wrapper; no player can call either function directly.
create function public.grimoire_council(actor uuid, cmd text, args jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select council_private.dispatch(actor,cmd,args)
$$;
revoke all on function public.grimoire_council(uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.grimoire_council(uuid,text,jsonb) to service_role;
commit;

create function public.av41_leaders()
returns table(place bigint, hero text, wins integer, mine boolean)
language sql stable security definer set search_path = ''
as $$
 select rank() over(order by p.wins desc),
 coalesce((
   select left(trim(c.char_name),48)
   from public.player_characters c
   where c.user_id=p.uid and c.is_public and c.data->>'approvalStatus'='approved'
     and nullif(trim(c.char_name),'') is not null and c.char_name not like '%@%'
   order by (c.id=p.face_ref) desc nulls last,c.id limit 1
 ),'Игрок №'||p.id),p.wins::integer,p.uid=auth.uid()
 from grimoire.players p
 where p.wins>0 and auth.uid() is not null
   and coalesce(auth.jwt()->>'is_anonymous','false')='false'
 order by p.wins desc,p.id
$$;
revoke all on function public.av41_leaders() from public, anon;
grant execute on function public.av41_leaders() to authenticated;

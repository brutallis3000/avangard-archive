-- Keep installed GM checks and character approval rules. Owners may edit personal items.
do $migration$
declare
 src text := pg_get_functiondef('public.av_inventory_guard_31()'::regprocedure);
 pos integer := strpos(src, 'if new.data->''equipment''');
begin
 if pos=0 or strpos(left(src,pos),'approvalStatus')=0 then raise exception 'Unexpected inventory guard version'; end if;
 execute left(src,pos-1) || $body$
  if new.user_id is distinct from old.user_id or old.user_id is distinct from auth.uid() then
    raise exception 'Можно менять только свой лист' using errcode='42501';
  end if;
  -- A player can append warehouse requests, never process or replace an existing one.
  before_items:=coalesce(nullif(old.data->'pendingOrders','null'),'[]');
  after_items:=coalesce(nullif(new.data->'pendingOrders','null'),'[]');
  if after_items is distinct from before_items and
    (jsonb_typeof(after_items)<>'array' or exists(
      select 1 from jsonb_array_elements(before_items) with ordinality as p(item,n)
      where (after_items->(n::integer-1)) is distinct from p.item)) then
    raise exception 'Обработать заявку может только мастер' using errcode='42501';
  end if;
  before_items:=coalesce(nullif(old.data->'inventory','null'),'[]');
  after_items:=coalesce(nullif(new.data->'inventory','null'),'[]');
  if before_items is not distinct from after_items then return new; end if;
  if jsonb_typeof(after_items)<>'array' or
    (select count(distinct value->>'id') from jsonb_array_elements(after_items))<>jsonb_array_length(after_items) then
    raise exception 'Проверь идентификаторы вещей' using errcode='42501';
  end if;
  for entry in select value from jsonb_array_elements(after_items) loop
    select value into orig from jsonb_array_elements(before_items) where value->>'id'=entry->>'id';
    if orig is not distinct from entry then continue; end if;
    if coalesce(entry->>'shopId','')<>'' or coalesce(orig->>'shopId','')<>'' then
      if orig is null or entry->>'shopId' is distinct from orig->>'shopId'
        or jsonb_typeof(entry->'qty') is distinct from 'number'
        or (entry->>'qty')::numeric not between 1 and (orig->>'qty')::numeric then
        raise exception 'Поступление со склада подтверждает мастер' using errcode='42501';
      end if;
    end if;
    if orig->>'avReview' in ('pending','returned') and entry->>'avReview' is distinct from orig->>'avReview' then
      raise exception 'Старую заявку завершает мастер' using errcode='42501';
    end if;
  end loop;
  return new;
end;
$function$;
$body$;
end $migration$;

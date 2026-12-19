create table public.grimoire_art_drafts (
 id uuid primary key default gen_random_uuid(), card_id integer not null check(card_id between 1 and 414), prompt text not null, status text not null default 'generating' check(status in ('generating','ready','failed','approved')), path text, mime text, created_at timestamptz not null default now(), usage jsonb
);
alter table public.grimoire_art_drafts enable row level security;
revoke all on public.grimoire_art_drafts from anon, authenticated;
grant select,insert,update on public.grimoire_art_drafts to service_role;
create table public.grimoire_art_live (
 card_id integer primary key check(card_id between 1 and 414), path text not null, version_id uuid not null references public.grimoire_art_drafts(id), published_at timestamptz not null default now()
);
alter table public.grimoire_art_live enable row level security;
revoke all on public.grimoire_art_live from anon,authenticated;
grant select on public.grimoire_art_live to anon,authenticated;
grant select,insert,update,delete on public.grimoire_art_live to service_role;
create policy "Published art is readable" on public.grimoire_art_live for select to anon,authenticated using(true);
create unique index grimoire_art_one_generation on public.grimoire_art_drafts ((true)) where status='generating';

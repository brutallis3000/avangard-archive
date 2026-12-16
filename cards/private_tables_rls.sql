-- Private tables: owner SECURITY DEFINER RPC access remains unchanged, no public grants.
alter table grimoire.pack_rewards enable row level security;
alter table grimoire.raven_matches enable row level security;
alter table grimoire.hero_awards enable row level security;
alter table grimoire.season_games enable row level security;
alter table grimoire.season_awards enable row level security;

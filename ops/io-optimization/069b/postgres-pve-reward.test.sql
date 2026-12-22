\set ON_ERROR_STOP on
DO $$ BEGIN
 IF current_database() <> 'mardita_qa_069b' THEN RAISE EXCEPTION 'Unexpected database'; END IF;
END $$;
-- Minimal synthetic dependencies for the public migration. No real player, deck or realm data.
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA grimoire;
CREATE TABLE grimoire.players(id bigint primary key,uid uuid UNIQUE REFERENCES auth.users(id),bag int[] NOT NULL DEFAULT '{}',gilt int[] NOT NULL DEFAULT '{}',deck int[] NOT NULL DEFAULT '{}',rev bigint NOT NULL DEFAULT 0,progress41 jsonb);
CREATE TABLE grimoire.realm41(singleton boolean primary key,active boolean NOT NULL,version bigint NOT NULL);
INSERT INTO grimoire.realm41 VALUES(true,true,0);
INSERT INTO grimoire.players(id,uid,progress41) VALUES
 (9001,'00000000-0000-4000-8000-000000000001','{"coins":0,"dust":0}'),
 (9002,'00000000-0000-4000-8000-000000000002','{"coins":0,"dust":0}');
\ir ../../../supabase/migrations/20261216141500_hunter_rewards.sql
-- The deployed hunter_step body is identical to the existing public migration
-- except one realm-row lock (read-only metadata comparison, no private backup).
DO $$
DECLARE decl text;
BEGIN
 SELECT pg_get_functiondef('public.hunter_step(uuid,bigint,jsonb)'::regprocedure) INTO decl;
 IF position('perform pg_advisory_xact_lock(2626515);' IN decl)=0 THEN RAISE EXCEPTION 'Unexpected reward function'; END IF;
 EXECUTE replace(decl,'   perform pg_advisory_xact_lock(2626515);',
 '   perform pg_advisory_xact_lock(2626515);'||chr(10)||' perform 1 from grimoire.realm41 where singleton for update;');
 PERFORM public.qa_assert((SELECT md5(prosrc) FROM pg_proc WHERE oid='public.hunter_step(uuid,bigint,jsonb)'::regprocedure)='8e752cde4171622c4af8da5d663f38ef','exact observed deployed hunter_step body hash');
END $$;
SET ROLE authenticated;
SELECT public.qa_assert(NOT has_function_privilege(current_user,'public.hunter_step(uuid,bigint,jsonb)','EXECUTE'),'authenticated clients cannot bypass service API');
RESET ROLE;
SET ROLE service_role;
DO $$
DECLARE actor uuid:='00000000-0000-4000-8000-000000000001';
 s bigint:=0; act int; r jsonb; retry jsonb;
BEGIN
 FOR act IN 0..3 LOOP
  r:=public.hunter_step(actor,s,jsonb_build_object('k',act));
  s:=s+1;
  PERFORM public.qa_assert((r->>'step')::bigint=s AND (r->'state'->>'k')::int=act,'start act');
  r:=public.hunter_step(actor,s,jsonb_build_object('k',act,'done','win'));
  PERFORM public.qa_assert((r->>'fresh')::boolean,'first win rewarded');
  retry:=public.hunter_step(actor,s,jsonb_build_object('k',act,'done','win'));
  PERFORM public.qa_assert(retry='{"stale":true}'::jsonb,'lost committed response, duplicate old step rejected');
  s:=s+1;
  r:=public.hunter_step(actor);
  PERFORM public.qa_assert((r->>'step')::bigint=s AND r->'state'->>'done'='win','fresh authoritative read after lost response');
  r:=public.hunter_step(actor,s,jsonb_build_object('k',act));
  s:=s+1;
  r:=public.hunter_step(actor,s,jsonb_build_object('k',act,'done','win'));
  s:=s+1;
  PERFORM public.qa_assert(NOT (r->>'fresh')::boolean,'repeating already won act must not reward twice');
 END LOOP;
END $$;
RESET ROLE;
SELECT public.qa_assert((SELECT progress41 FROM grimoire.players WHERE id=9001)='{"coins":300,"dust":150}'::jsonb,'exact aggregate coins and dust once');
SELECT public.qa_assert((SELECT bag FROM grimoire.players WHERE id=9001)=ARRAY[63,67],'exact two golden cards once');
SELECT public.qa_assert((SELECT gilt FROM grimoire.players WHERE id=9001)=ARRAY[63,67],'gold ownership once');
SELECT public.qa_assert((SELECT count(*) FROM grimoire.hunter_wins)=4,'one win record per act');
SELECT public.qa_assert((SELECT version FROM grimoire.realm41)=4,'one realm reward version increment per act');
SELECT public.qa_assert((SELECT progress41 FROM grimoire.players WHERE id=9002)='{"coins":0,"dust":0}'::jsonb,'second actor not affected');
\echo 'PASS: exact-hash deployed hunter_step, 4 acts, repeat/lost-response idempotency, reward totals, service-only RPC'

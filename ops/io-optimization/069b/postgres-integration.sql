\set ON_ERROR_STOP on
-- Disposable local PostgreSQL only. No Supabase credentials or real accounts.
DO $$ BEGIN
 IF current_database() <> 'mardita_qa_069b' THEN
   RAISE EXCEPTION 'Refusing unexpected QA database';
 END IF;
END $$;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE
 AS $$ SELECT COALESCE(NULLIF(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
 AS $$ SELECT NULLIF(auth.jwt()->>'sub','')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon,authenticated;
INSERT INTO auth.users VALUES ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),('00000000-0000-4000-8000-000000000003');
-- Reuse the two public repository migrations; body matches the observed live activity RPC.
\ir ../../../supabase/migrations/20261217181000_mardita_activity.sql
\ir ../../../supabase/migrations/20261217192500_mardita_online.sql
CREATE FUNCTION public.qa_assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql
AS $$ BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'QA failed: %',message; END IF; END $$;
CREATE FUNCTION public.qa_counts(o int,p int,v int,r int) RETURNS jsonb LANGUAGE sql IMMUTABLE
AS $$ SELECT jsonb_build_object('online',o,'pve',p,'pvp',v,'raven',r) $$;
SET ROLE anon;
SELECT public.qa_assert(public.mardita_activity('online')=public.qa_counts(0,0,0,0),'guest does not write');
SELECT public.qa_assert(NOT has_table_privilege(current_user,'mardita_private.activity','SELECT'),'guest cannot read player rows');
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","is_anonymous":true}',false);
SELECT public.qa_assert(public.mardita_activity('pve')=public.qa_counts(0,0,0,0),'anonymous signed in does not write');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","is_anonymous":false}',false);
SELECT public.qa_assert(public.mardita_activity('online')=public.qa_counts(1,0,0,0),'authenticated menu online');
SELECT public.qa_assert(public.mardita_activity('pve')=public.qa_counts(1,1,0,0),'PvE entry immediate');
SELECT public.qa_assert(public.mardita_activity('online')=public.qa_counts(1,1,0,0),'menu does not overwrite battle');
SELECT public.qa_assert(public.mardita_activity('pve')=public.qa_counts(1,1,0,0),'retry idempotent');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","is_anonymous":false}',false);
SELECT public.qa_assert(public.mardita_activity('pvp')=public.qa_counts(2,1,1,0),'independent second player');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","is_anonymous":false}',false);
SELECT public.qa_assert(public.mardita_activity('raven')=public.qa_counts(3,1,1,1),'independent raven mode');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","is_anonymous":false}',false);
SELECT public.qa_assert(public.mardita_activity('leave')=public.qa_counts(3,0,1,1),'leave clears only own battle');
SELECT public.qa_assert(public.mardita_activity('leave')=public.qa_counts(3,0,1,1),'repeated leave harmless');
SELECT public.qa_assert(NOT has_table_privilege(current_user,'mardita_private.activity','SELECT'),'authenticated cannot read player rows');
RESET ROLE;
UPDATE mardita_private.activity SET seen=now()-interval '61 seconds' WHERE player='00000000-0000-4000-8000-000000000002';
UPDATE mardita_private.activity SET online_seen=now()-interval '61 seconds' WHERE player='00000000-0000-4000-8000-000000000003';
SET ROLE anon;
SELECT set_config('request.jwt.claims','{}',false);
SELECT public.qa_assert(public.mardita_activity(NULL)=public.qa_counts(2,0,0,0),'60-second battle and online expiry');
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","is_anonymous":false}',false);
SELECT public.qa_assert(public.mardita_activity('online')=public.qa_counts(2,0,0,0),'online renewal cannot resurrect expired battle');
SELECT public.qa_assert(public.mardita_activity('pvp')=public.qa_counts(2,0,1,0),'actual battle heartbeat renews mode');
RESET ROLE;
SELECT public.qa_assert((SELECT count(*) FROM mardita_private.activity)=3,'only synthetic actor rows');
\echo 'PASS: PostgreSQL presence contract (guest, synthetic authenticated role, modes, 60s expiry, privilege checks)'

\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE qa_acl_owner NOLOGIN;
CREATE ROLE qa_acl_reader NOLOGIN;
CREATE ROLE qa_acl_extra NOLOGIN;
CREATE SCHEMA qa_acl AUTHORIZATION qa_acl_owner;
SET ROLE qa_acl_owner;
CREATE TABLE qa_acl.target(id integer);
CREATE TABLE qa_acl.protected(id integer);
INSERT INTO qa_acl.target VALUES (7);
GRANT SELECT ON qa_acl.target TO qa_acl_extra;
GRANT SELECT ON qa_acl.protected TO qa_acl_extra;
ALTER DEFAULT PRIVILEGES IN SCHEMA qa_acl GRANT SELECT ON TABLES TO qa_acl_reader;
RESET ROLE;
CREATE ROLE qa_acl_new_owner NOLOGIN;
GRANT USAGE, CREATE ON SCHEMA qa_acl TO qa_acl_new_owner;
CREATE TEMP VIEW acl_state AS SELECT c.relname,c.relowner,c.relacl::text AS acl FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='qa_acl' AND c.relkind='r';
CREATE TEMP TABLE before_state AS SELECT * FROM acl_state;
CREATE TEMP TABLE before_defaults AS SELECT * FROM pg_default_acl;
CREATE TEMP TABLE before_roles AS SELECT oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin FROM pg_roles;
CREATE TEMP TABLE before_members AS SELECT * FROM pg_auth_members;
DO $$ BEGIN
BEGIN
SET LOCAL ROLE qa_acl_extra;
EXECUTE 'ALTER TABLE qa_acl.target OWNER TO qa_acl_extra';
RAISE EXCEPTION 'unauthorized owner change succeeded';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END;
END $$;
RESET ROLE;
ALTER TABLE qa_acl.target OWNER TO qa_acl_new_owner;
DO $$ BEGIN
IF (SELECT relowner FROM pg_class WHERE oid='qa_acl.target'::regclass) <> 'qa_acl_new_owner'::regrole THEN RAISE EXCEPTION 'owner forward'; END IF;
END $$;
ALTER TABLE qa_acl.target OWNER TO qa_acl_owner;
SET ROLE qa_acl_owner;
REVOKE SELECT ON qa_acl.target FROM qa_acl_extra RESTRICT;
GRANT SELECT ON qa_acl.target TO qa_acl_reader WITH GRANT OPTION;
RESET ROLE;
DO $$ BEGIN
IF NOT has_table_privilege('qa_acl_reader','qa_acl.target','SELECT WITH GRANT OPTION') OR has_table_privilege('qa_acl_extra','qa_acl.target','SELECT') THEN RAISE EXCEPTION 'forward'; END IF;
IF EXISTS (SELECT * FROM acl_state WHERE relname='protected' EXCEPT SELECT * FROM before_state WHERE relname='protected') THEN RAISE EXCEPTION 'protected'; END IF;
END $$;
SET ROLE qa_acl_owner;
REVOKE SELECT ON qa_acl.target FROM qa_acl_reader RESTRICT;
GRANT SELECT ON qa_acl.target TO qa_acl_extra;
RESET ROLE;
DO $$ BEGIN
IF EXISTS (SELECT * FROM acl_state EXCEPT SELECT * FROM before_state) OR EXISTS (SELECT * FROM before_state EXCEPT SELECT * FROM acl_state) THEN RAISE EXCEPTION 'inverse'; END IF;
IF EXISTS (SELECT * FROM pg_default_acl EXCEPT SELECT * FROM before_defaults) OR EXISTS (SELECT * FROM before_defaults EXCEPT SELECT * FROM pg_default_acl) THEN RAISE EXCEPTION 'defaults'; END IF;
IF EXISTS (SELECT * FROM pg_auth_members EXCEPT SELECT * FROM before_members) OR EXISTS (SELECT * FROM before_members EXCEPT SELECT * FROM pg_auth_members) THEN RAISE EXCEPTION 'membership'; END IF;
IF EXISTS (SELECT oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin FROM pg_roles EXCEPT SELECT * FROM before_roles) OR EXISTS (SELECT * FROM before_roles EXCEPT SELECT oid,rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin FROM pg_roles) THEN RAISE EXCEPTION 'roles'; END IF;
IF (SELECT array_agg(id) FROM qa_acl.target) IS DISTINCT FROM ARRAY[7] THEN RAISE EXCEPTION 'data'; END IF;
END $$;
ROLLBACK;
SELECT 'SYNTHETIC_ACL_FORWARD_INVERSE_PASS';

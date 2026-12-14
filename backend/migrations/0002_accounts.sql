BEGIN;
CREATE SCHEMA IF NOT EXISTS fork_private;
REVOKE ALL ON SCHEMA fork_private FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS fork_private.accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 username text UNIQUE NOT NULL,
 password_hash text NOT NULL,
 paid_until timestamptz,
 subscription_id text UNIQUE,
 checkout_url text,
 cancelling boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS fork_private.sessions (
 digest text PRIMARY KEY,
 account uuid NOT NULL REFERENCES fork_private.accounts ON DELETE CASCADE,
 expires timestamptz NOT NULL DEFAULT now()+interval '30 days'
);
CREATE TABLE IF NOT EXISTS fork_private.daily (
 account uuid REFERENCES fork_private.accounts ON DELETE CASCADE,
 day date NOT NULL,
 used smallint NOT NULL CHECK(used BETWEEN 0 AND 5),
 PRIMARY KEY(account,day)
);
REVOKE ALL ON ALL TABLES IN SCHEMA fork_private FROM PUBLIC, anon, authenticated;
COMMIT;

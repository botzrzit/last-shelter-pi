CREATE TABLE IF NOT EXISTS shelter_pi.gem_ad_history (
 owner_ref text NOT NULL REFERENCES shelter_pi.gem_wallets(owner_ref),
 attempt_id text NOT NULL CHECK(attempt_id ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'),
 started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 last_checked_at timestamptz,
 state text NOT NULL DEFAULT 'started' CHECK(state IN ('started','pending','granted','rejected','expired','wallet_full')),
 detail text CHECK(detail IS NULL OR length(detail)<=64),
 PRIMARY KEY(owner_ref,attempt_id)
);
INSERT INTO shelter_pi.gem_ad_history(owner_ref,attempt_id,started_at,state)
 SELECT owner_ref,attempt_id,started_at,'started' FROM shelter_pi.gem_ad_attempts
 WHERE attempt_id ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$'
 ON CONFLICT (owner_ref,attempt_id) DO NOTHING;

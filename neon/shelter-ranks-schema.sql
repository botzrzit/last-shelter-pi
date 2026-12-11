-- Optional rankings copied from player-reported single-player snapshots.
-- This schema is intentionally isolated from all account, save and payment data.
CREATE SCHEMA IF NOT EXISTS shelter_ranks;
CREATE TABLE IF NOT EXISTS shelter_ranks.entries (
  provider text NOT NULL CHECK (provider IN ('sites','pi')),
  actor_key text NOT NULL CHECK (actor_key ~ '^[a-f0-9]{64}$'),
  alias text NOT NULL CHECK (alias ~ '^Shelter-[A-F0-9]{12}$'),
  level integer NOT NULL CHECK (level BETWEEN 1 AND 1000),
  kills integer NOT NULL CHECK (kills BETWEEN 0 AND 100000000),
  coins integer NOT NULL CHECK (coins BETWEEN 0 AND 1000000000),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (provider,actor_key)
);
CREATE INDEX IF NOT EXISTS shelter_ranks_top_level ON shelter_ranks.entries(provider, level DESC,kills DESC,coins DESC,alias,actor_key);
CREATE INDEX IF NOT EXISTS shelter_ranks_top_kills ON shelter_ranks.entries(provider, kills DESC,level DESC,coins DESC,alias,actor_key);
CREATE INDEX IF NOT EXISTS shelter_ranks_top_coins ON shelter_ranks.entries(provider, coins DESC,level DESC,kills DESC,alias,actor_key);

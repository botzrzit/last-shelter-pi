-- Authentication-only Pi saves, isolated from the Sites owner and Testnet.
CREATE SCHEMA IF NOT EXISTS shelter_pi;
CREATE TABLE IF NOT EXISTS shelter_pi.progress (
  owner_key text PRIMARY KEY CHECK (owner_key ~ '^[a-f0-9]{64}$'),
  revision integer NOT NULL CHECK (revision > 0),
  envelope text NOT NULL CHECK (octet_length(envelope) BETWEEN 42 AND 950030),
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS shelter_pi.sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  owner_key text NOT NULL CHECK (owner_key ~ '^[a-f0-9]{64}$'),
  username text NOT NULL CHECK (username ~ '^[A-Za-z0-9_.-]{1,64}$'),
  expires_at timestamptz NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS shelter_pi_sessions_owner ON shelter_pi.sessions(owner_key, issued_at DESC, token_hash DESC);
CREATE INDEX IF NOT EXISTS shelter_pi_sessions_expiry ON shelter_pi.sessions(expires_at);

-- Serialize each owner's session issuance and bound active sessions storage.
-- The caller receives only a boolean; it never receives a reusable Pi token.
CREATE OR REPLACE FUNCTION shelter_pi.issue_session(
  p_token_hash text, p_replacement_hash text, p_owner_key text, p_username text, p_expires_at timestamptz
) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $function$
BEGIN
  IF p_expires_at <= clock_timestamp() OR p_expires_at > clock_timestamp() + interval '8 hours' THEN
    RETURN false;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('last-shelter-pi-session:' || p_owner_key, 0));
  DELETE FROM shelter_pi.sessions
    WHERE owner_key = p_owner_key AND (expires_at <= clock_timestamp() OR token_hash = p_replacement_hash);
  DELETE FROM shelter_pi.sessions
    WHERE token_hash IN (
      SELECT token_hash FROM shelter_pi.sessions WHERE owner_key = p_owner_key
      ORDER BY issued_at DESC, token_hash DESC OFFSET 7
    );
  INSERT INTO shelter_pi.sessions(token_hash, owner_key, username, expires_at)
  VALUES (p_token_hash, p_owner_key, p_username, p_expires_at);
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION shelter_pi.issue_session(text,text,text,text,timestamptz) FROM PUBLIC;

CREATE TABLE IF NOT EXISTS shelter_pi.orders (
 seq bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 id text PRIMARY KEY CHECK(id ~ '^[0-9a-f]{32}$'),
 uid text NOT NULL, owner_key text NOT NULL CHECK(owner_key ~ '^pi_[a-f0-9]{64}$'),
 sku text NOT NULL, amount_stroops int NOT NULL CHECK(amount_stroops>0),
 grants_json text NOT NULL, memo text NOT NULL, currency text NOT NULL CHECK(currency='PI'),
 network text NOT NULL CHECK(network='Pi Network'), recipient text NOT NULL,
 issued_ms bigint NOT NULL, expires_ms bigint NOT NULL CHECK(expires_ms>issued_ms),
 payment_id text UNIQUE, approved_ms bigint, verified_ms bigint, txid text UNIQUE,
 lease_nonce text, lease_until_ms bigint,
 CHECK((verified_ms IS NULL AND txid IS NULL) OR
  (verified_ms IS NOT NULL AND txid IS NOT NULL AND approved_ms IS NOT NULL AND payment_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS shell_pi_receipt_owner ON shelter_pi.orders (owner_key,seq) WHERE verified_ms IS NOT NULL;

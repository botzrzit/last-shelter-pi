-- Last Shelter Mainnet only. Apply separately before enabling rewarding ads.
CREATE TABLE IF NOT EXISTS shelter_pi.gem_wallets (
 owner_ref text PRIMARY KEY CHECK(owner_ref ~ '^pi_[a-f0-9]{64}$'),
 balance integer NOT NULL DEFAULT 0 CHECK(balance BETWEEN 0 AND 100000)
);
CREATE TABLE IF NOT EXISTS shelter_pi.gem_ad_attempts (
 owner_ref text PRIMARY KEY REFERENCES shelter_pi.gem_wallets(owner_ref),
 attempt_id text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE IF NOT EXISTS shelter_pi.gem_ads (
 ad_id text PRIMARY KEY, owner_ref text NOT NULL REFERENCES shelter_pi.gem_wallets(owner_ref),
 claimed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS shelter_pi.gem_orders (
 owner_ref text NOT NULL REFERENCES shelter_pi.gem_wallets(owner_ref),
 sku text NOT NULL, cost integer NOT NULL CHECK(cost > 0),
 PRIMARY KEY(owner_ref, sku)
);
-- Keep the original one-time orders intact. Each new consumable purchase has
-- a client-generated, server-validated idempotency key scoped to its owner.
CREATE TABLE IF NOT EXISTS shelter_pi.gem_repeat_orders (
 owner_ref text NOT NULL REFERENCES shelter_pi.gem_wallets(owner_ref),
 request_id text NOT NULL CHECK(request_id ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'),
 sku text NOT NULL CHECK(sku IN ('ammo','med','builder')),
 cost integer NOT NULL CHECK(cost > 0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(owner_ref, request_id)
);
CREATE OR REPLACE FUNCTION shelter_pi.gem_action(p_owner text,p_op text,p_item text,p_cost integer,p_attempt text,p_ad_ms bigint)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
DECLARE coins integer; count_changed integer; result text := 'ok'; items jsonb; repeat_items jsonb; prior_sku text;
BEGIN
 IF p_op NOT IN ('status','attempt','reward','buy') OR p_owner !~ '^pi_[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid action'; END IF;
 IF p_op <> 'status' THEN
  INSERT INTO shelter_pi.gem_wallets(owner_ref) VALUES (p_owner) ON CONFLICT DO NOTHING;
  SELECT balance INTO coins FROM shelter_pi.gem_wallets WHERE owner_ref=p_owner FOR UPDATE;
 END IF;
 IF p_op='attempt' THEN
  INSERT INTO shelter_pi.gem_ad_attempts(owner_ref,attempt_id) VALUES(p_owner,p_attempt)
  ON CONFLICT (owner_ref) DO UPDATE SET attempt_id=EXCLUDED.attempt_id,started_at=clock_timestamp();
 ELSIF p_op='reward' THEN
  IF p_item IS NULL OR length(p_item) NOT BETWEEN 1 AND 256 THEN RAISE EXCEPTION 'Invalid ad'; END IF;
  IF EXISTS (SELECT 1 FROM shelter_pi.gem_ads WHERE ad_id=p_item) THEN result := 'already_claimed';
  ELSIF NOT EXISTS (SELECT 1 FROM shelter_pi.gem_ad_attempts
    WHERE owner_ref=p_owner AND attempt_id=p_attempt AND started_at > clock_timestamp()-interval '15 minutes'
      AND to_timestamp(p_ad_ms/1000.0) >= started_at-interval '10 seconds')
    THEN result := 'invalid_attempt';
  ELSIF coins > 99980 THEN result := 'wallet_full';
  ELSE
   INSERT INTO shelter_pi.gem_ads(ad_id, owner_ref) VALUES (p_item,p_owner) ON CONFLICT DO NOTHING;
   GET DIAGNOSTICS count_changed = ROW_COUNT;
   IF count_changed=1 THEN
    UPDATE shelter_pi.gem_wallets SET balance=balance+20 WHERE owner_ref=p_owner;
    DELETE FROM shelter_pi.gem_ad_attempts WHERE owner_ref=p_owner AND attempt_id=p_attempt;
   ELSE result := 'already_claimed'; END IF;
  END IF;
 ELSIF p_op='buy' THEN
  IF p_cost IS NULL OR p_cost<1 OR p_cost>100000 OR p_item IS NULL THEN RAISE EXCEPTION 'Invalid purchase'; END IF;
  IF p_item NOT IN ('pistol','rifle','ammo','med','builder') THEN RAISE EXCEPTION 'Invalid SKU'; END IF;
  IF p_item IN ('ammo','med','builder') AND p_attempt IS NOT NULL THEN
   IF p_attempt !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' THEN RAISE EXCEPTION 'Invalid request'; END IF;
   -- The wallet row is already locked. A retry returns the same receipt, even
   -- if its first charge lowered the wallet below this offer's price.
   SELECT sku INTO prior_sku FROM shelter_pi.gem_repeat_orders WHERE owner_ref=p_owner AND request_id=p_attempt;
   IF FOUND THEN
    IF prior_sku<>p_item THEN result := 'request_conflict'; END IF;
   ELSIF coins<p_cost THEN result := 'insufficient_gems';
   ELSE
    INSERT INTO shelter_pi.gem_repeat_orders(owner_ref,request_id,sku,cost) VALUES(p_owner,p_attempt,p_item,p_cost);
    UPDATE shelter_pi.gem_wallets SET balance=balance-p_cost WHERE owner_ref=p_owner;
   END IF;
  ELSE
   -- Permanent weapons and older clients keep their existing one-time semantics.
   IF EXISTS (SELECT 1 FROM shelter_pi.gem_orders WHERE owner_ref=p_owner AND sku=p_item) THEN result := 'owned';
   ELSIF coins<p_cost THEN result := 'insufficient_gems';
   ELSE
    INSERT INTO shelter_pi.gem_orders(owner_ref,sku,cost) VALUES(p_owner,p_item,p_cost);
    UPDATE shelter_pi.gem_wallets SET balance=balance-p_cost WHERE owner_ref=p_owner;
   END IF;
  END IF;
 END IF;
 SELECT balance INTO coins FROM shelter_pi.gem_wallets WHERE owner_ref=p_owner;
 SELECT COALESCE(jsonb_agg(sku ORDER BY sku),'[]'::jsonb) INTO items FROM shelter_pi.gem_orders WHERE owner_ref=p_owner;
 SELECT COALESCE(jsonb_agg(jsonb_build_object('sku',sku,'orderId',request_id) ORDER BY created_at,request_id),'[]'::jsonb)
  INTO repeat_items FROM shelter_pi.gem_repeat_orders WHERE owner_ref=p_owner;
 RETURN jsonb_build_object('result',result,'gems',COALESCE(coins,0),'items',items,'orders',repeat_items);
END;
$$;
REVOKE ALL ON FUNCTION shelter_pi.gem_action(text,text,text,integer,text,bigint) FROM PUBLIC;

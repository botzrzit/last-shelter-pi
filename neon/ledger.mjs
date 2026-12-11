export function ledger(query){
 const base='shelter_pi.orders';
 const one=async (sql,values)=>(await query(sql,values))[0]??null;
 return {
  create:o=>query(`INSERT INTO ${base}
   (id,uid,owner_key,sku,amount_stroops,grants_json,memo,currency,network,recipient,issued_ms,expires_ms)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
   [o.id,o.uid,o.owner,o.sku,o.amount_stroops,o.grants_json,o.memo,o.currency,o.network,o.recipient,o.issued_ms,o.expires_ms]),
  read:id=>one(`SELECT * FROM ${base} WHERE id=$1`,[id]),
  bind:async(id,pid,now)=>{
   try{return await one(`UPDATE ${base} SET payment_id=$2 WHERE id=$1 AND payment_id IS NULL AND expires_ms >= $3 RETURNING *`,[id,pid,now]);}
   catch(e){if(e.code==='23505')return null;throw e;}
  },
  lease:(id,pid,nonce,now)=>one(`UPDATE ${base} SET lease_nonce=$3,lease_until_ms=$4
   WHERE id=$1 AND payment_id=$2 AND verified_ms IS NULL AND (lease_until_ms IS NULL OR lease_until_ms<=$5) RETURNING id`,[id,pid,nonce,now+60000,now]),
  release:(id,nonce)=>query(`UPDATE ${base} SET lease_nonce=NULL,lease_until_ms=NULL WHERE id=$1 AND lease_nonce=$2`,[id,nonce]),
  approved:(id,pid,now)=>one(`UPDATE ${base} SET approved_ms=COALESCE(approved_ms,$3) WHERE id=$1 AND payment_id=$2 RETURNING *`,[id,pid,now]),
  verify:async(id,pid,txid,now)=>{
   try{return await one(`UPDATE ${base} SET txid=$3,verified_ms=$4 WHERE id=$1 AND payment_id=$2 AND verified_ms IS NULL AND approved_ms IS NOT NULL RETURNING *`,[id,pid,txid,now]);}
   catch(e){if(e.code==='23505')return null;throw e;}
  },
  receipts:(uid,after)=>query(`SELECT id,sku,amount_stroops,currency,payment_id,grants_json,seq FROM ${base}
   WHERE owner_key=$1 AND seq>$2 AND verified_ms IS NOT NULL ORDER BY seq LIMIT 101`,[uid,after])
 };
}

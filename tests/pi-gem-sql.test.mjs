import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
const dep=process.env.PGLITE_MODULE;
test('actual PostgreSQL migration preserves legacy purchases and supports safe repeats', {skip:!dep},async()=>{
 const {PGlite}=await import(dep);const db=new PGlite();
 try{
  await db.exec('CREATE SCHEMA shelter_pi');
  const old=execFileSync('git',['show','42b81a6:neon/gem-shop.sql'],{encoding:'utf8',cwd:new URL('..',import.meta.url)});
  await db.exec(old);
  const owner='pi_'+'a'.repeat(64),other='pi_'+'b'.repeat(64);
  await db.query('INSERT INTO shelter_pi.gem_wallets(owner_ref,balance) VALUES ($1,200),($2,100)',[owner,other]);
  const action=async(op,sku,cost,id=null,who=owner)=>(await db.query('SELECT shelter_pi.gem_action($1,$2,$3,$4,$5,$6) AS state',[who,op,sku,cost,id,null])).rows[0].state;
  assert.equal((await action('buy','ammo',35)).gems,165);assert.equal((await action('buy','ammo',35)).result,'owned');
  await db.exec(fs.readFileSync(new URL('../neon/gem-shop.sql',import.meta.url),'utf8'));
  let status=await action('status',null,null);
  assert.deepEqual(status.items,['ammo']);assert.deepEqual(status.orders,[]);assert.equal(status.gems,165);
  const a='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',b='aaaaaaaa-bbbb-4ccc-8ddd-ffffffffffff',c='aaaaaaaa-bbbb-4ccc-8ddd-111111111111';
  let first=await action('buy','ammo',35,a);assert.equal(first.result,'ok');assert.equal(first.gems,130);
  let retry=await action('buy','ammo',35,a);assert.deepEqual(retry,first);
  let second=await action('buy','ammo',35,b);assert.equal(second.gems,95);assert.equal(second.orders.length,2);
  assert(second.orders.some(x=>x.orderId===a));assert(second.orders.some(x=>x.orderId===b));
  let collision=await action('buy','med',25,a);assert.equal(collision.result,'request_conflict');assert.equal(collision.gems,95);
  let otherBuy=await action('buy','med',25,a,other);assert.equal(otherBuy.gems,75);assert.equal(otherBuy.orders.length,1);
  assert.equal((await action('buy','pistol',80)).gems,15);assert.equal((await action('buy','pistol',80)).result,'owned');
  let insufficient=await action('buy','builder',45,c);assert.equal(insufficient.result,'insufficient_gems');assert.equal(insufficient.gems,15);assert.equal(insufficient.orders.length,2);
  // A retry remains successful even after the available wallet no longer covers the price.
  retry=await action('buy','ammo',35,b);assert.equal(retry.result,'ok');assert.equal(retry.gems,15);assert.equal(retry.orders.length,2);
  assert.equal((await action('buy','ammo',35)).result,'owned'); // old client
 }finally{await db.close();}
});

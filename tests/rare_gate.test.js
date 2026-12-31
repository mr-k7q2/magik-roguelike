'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data'),C=require('../docs/core');
const clone=x=>JSON.parse(JSON.stringify(x));
const boss=r=>r.map.flat().find(n=>n.type==='boss');
const shop=r=>r.map.flat().find(n=>n.type==='shop');
const mk=(co,layer=3,meta={c:{}})=>{const r=C.configureRun(C.newRun(co,81),meta);r.layer=layer;r.map=C.makeMap(r.seed,layer,co);r.char='';r.balls=[C.mk('barrier',3)];r.gold=100;r.items=Array.from({length:C.itemMax(r)},()=>({p:'heal'}));r.phase='map';return r;};
for(const co of D.COURSES)for(const cleared of [false,true]){
 const r=mk(co.id,3,{c:cleared?{w_mirror:1}:{}});const pool=C.rareGatePool(r);
 const eligible=co.id!=='overworld'&&(co.id!=='mirror'||cleared);
 assert.equal(pool.length,eligible?4:0,co.id+' '+cleared);
 const shopN=shop(r);if(shopN){C.enter(r,shopN.id);assert.equal(C.rareGateShopEligible(r),eligible);assert.equal(C.buyRareGateKey(r),eligible);}
 if(!eligible)continue;
 assert.equal(r.gold,90);assert.equal(r.items.length,C.itemMax(r));assert.equal(r.rareGateKey,true);assert(!C.buyRareGateKey(r));assert.equal(r.gold,90);
 C.enter(r,boss(r).id);assert.deepEqual(C.rareGateOptions(r).map(x=>x.id),D.BOSS_RARE.map(x=>x.id));const prev=clone(r);
 assert(!C.chooseRareGate(r,'not_a_boss'));assert.deepEqual(r,prev);
 for(const q of D.BOSS_RARE){const a=clone(prev);assert(C.chooseRareGate(a,q.id));assert(!a.rareGateKey);assert.equal(C.rareGateSelection(a).bossKey,q.img);assert(!C.chooseRareGate(a,D.BOSS_RARE[0].id));assert.equal(C.rareGateOptions(a).length,0);assert.equal(C.rareGateSelection(clone(a)).bossKey,q.img);
  a.rewindCheckpoint=C.rewindCheckpoint(a,123,-1);a.rewindCheckpoint.bossKey=q.img;a.rewindPending={win:false,boss:true,bossKey:q.img};const retry=C.restoreRewind(a);assert(retry);assert(!retry.rareGateKey);assert.equal(retry.rewindRetry.bossKey,q.img);assert.equal(C.rareGateSelection(retry).bossKey,q.img);
 }
}
const low=mk('forest');C.enter(low,shop(low).id);low.gold=9;assert(!C.buyRareGateKey(low));assert.equal(low.gold,9);
const r=mk('forest',1);C.enter(r,shop(r).id);assert(C.buyRareGateKey(r));C.enter(r,boss(r).id);assert(!C.rareGateOptions(r).length);assert(!C.chooseRareGate(r,D.BOSS_RARE[0].id));assert(r.rareGateKey);C.nextLayer(r);assert(r.rareGateKey);C.nextLayer(r);assert(r.rareGateKey);assert.equal(C.rareGateOptions(r,boss(r).id).length,4);
for(let i=0;i<20000;i++){assert.notEqual(C.itemPick(r,C.rng(i)),'rare_gate_key');}
const a=mk('forest');a.items=[];C.apply(a,{k:'item',it:{p:'rare_gate_key'},r:0});assert.equal(a.items.length,0);
console.log('OK 10-coin fixed shop key, full inventory, duplicate refusal, story-safe eligibility, all 4 committed and rewind/reload preserved, lower layers unaffected, no random-source key');

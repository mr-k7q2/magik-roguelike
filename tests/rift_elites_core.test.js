'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data'),C=require('../docs/core');
const clone=o=>JSON.parse(JSON.stringify(o));
const meta={c:{rift_win:1},perks:[]};
const ids=new Set(D.RIFT_ELITES.map(e=>e.id));
assert.equal(ids.size,8);
assert.equal(D.riftElitePool(1).length,4);
assert.deepEqual(D.riftElitePool(1),D.riftElitePool(2));
assert.equal(D.riftElitePool(3).length,4);
for(const e of D.RIFT_ELITES){
 assert(e.riftElite&&e.img==='el_'+e.id&&e.pats.includes(e.id));
 assert(D.EN_FLAVOR[e.img]&&D.nameScript(e.name).system==='outer'&&D.nameScript(e.name).reading&&D.nameScript(e.name).etymology);
}
for(const c of D.COURSES)for(let l=1;l<=3;l++)assert(!D.elitePool(c.id,l).some(e=>ids.has(e.id)),'ordinary elite pools must be isolated');
const originalElites=[...D.ELITE_LAYERS.flat(),...Object.values(D.ELITE_C).flat()];
const expectedOrigins=['l2_waxcrab','cave_slime','desert_scorpion','glacier_fairy','forest_flower','l2_compass','mirror_shadow','l3_organ'];
assert.deepEqual(D.RIFT_ELITES.map(e=>e.originId),expectedOrigins,'exact approved original species');
for(const e of D.RIFT_ELITES){
 const origin=originalElites.find(q=>q.id===e.originId);
 assert(origin&&origin.img===e.originImg&&D.EN_FLAVOR[e.originImg]&&D.ASSET_REVISIONS[e.originImg]);
 assert.notEqual(e.img,e.originImg,'altered visual must remain separate from its original');
 assert(!D.EN_FLAVOR[e.img].includes(origin.name),'diary hints rather than directly revealing the original identity');
}

const visited=new Set();
for(const c of D.COURSES)for(let l=1;l<=3;l++)for(let seed=0;seed<80;seed++){
 const run=C.configureRun(C.newRun(c.id,seed),meta);
 for(let n=1;n<l;n++)C.nextLayer(run);
 const n=run.map.flat().find(n=>n.type==='rift');if(!n)continue;
 C.enter(run,n.id);
 const old=clone(run),q=C.riftEncounter(run),enemy=C.riftEnemy(run);
 assert(q&&enemy&&ids.has(q.id));assert(D.riftElitePool(l).some(e=>e.id===q.id));visited.add(q.id);
 assert.deepEqual(run,old,'preview is pure');
 assert(C.riftDescription(run).includes('異化エリート1体'));
 assert(!C.riftDescription(run).includes('敵数'));
 q.id='bad';assert.equal(C.riftEnemy(run).id,enemy.id,'caller cannot mutate');
 const rank=C.prismRank(run),preHP=run.hp,preGold=run.gold;
 assert(C.riftAccept(run));assert(!C.riftAccept(run));assert(!C.canPreDrink(run));
 const reload=clone(run);assert.deepEqual(C.riftEncounter(reload),C.riftEncounter(run));assert.equal(C.riftEnemy(reload).id,enemy.id);
 const tampered=clone(run);tampered.st.riftEncounter.id='unrelated';assert(!C.riftEnemy(tampered));assert.equal(C.riftComplete(tampered),null);
 const legacy=clone(run);delete legacy.st.riftEncounter;assert.equal(C.riftEncounter(legacy),null);assert(!C.riftEnemy(legacy));assert.equal(C.riftComplete(legacy),rank+1);
 assert.equal(C.riftComplete(reload),rank+1);assert.equal(reload.hp,preHP);assert.equal(reload.gold,preGold);assert.equal(C.riftComplete(reload),null);
}
assert.deepEqual([...visited].sort(),[...ids].sort(),'all eight selected across courses/layers');
let fixtures=0;
for(let i=0;i<500;i++){
 const run=C.configureRun(C.newRun('forest',i),meta);
 for(let l=2;l<=3;l++){
  C.nextLayer(run);
  const n=run.map.flat().find(n=>n.type==='abyss');if(!n)continue;
  let x=n,path=[];while(x.r>0){x=run.map.flat().find(p=>p.next.includes(x.id));path.unshift(x.id);}
  run.path=path;run.pos=path.at(-1);C.enter(run,n.id);
  const newPair=C.abyssPair(run);assert(newPair.length===2&&newPair.every(e=>ids.has(e.id)));
  assert(C.abyssDescription(run).includes('異化エリート2体同時'));
  assert(C.abyssAccept(run));assert.deepEqual(C.abyssPair(clone(run)),newPair);
  const old=clone(run);C.node(old,n.id).abyss.pair=D.LEGACY_ABYSS_PAIRS[l][0].slice();
  assert(C.abyssEncounter(old));assert.deepEqual(C.abyssPair(old).map(e=>e.id),D.LEGACY_ABYSS_PAIRS[l][0]);assert(!C.abyssDescription(old).includes('異化エリート2体同時'));
  assert.equal(C.abyssComplete(old,{win:true,abyss:true,abyssDefeated:2,boss:false}),'abyss_core');
  assert.equal(C.abyssComplete(run,{win:true,abyss:true,abyssDefeated:2,boss:false}),'abyss_core');
  fixtures++;
 }
}
assert(fixtures>0);
console.log('PASS all 8 dedicated enemy names and appearance isolation, deterministic rift preview/accept/reload, legacy accepted and corrupted metadata, fixed rewards, new/legacy abyss pair compatibility across',fixtures,'maps');

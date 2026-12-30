'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data'),C=require('../docs/core');
const clone=o=>JSON.parse(JSON.stringify(o));
const meta={c:{rift_win:1,...Object.fromEntries(D.COURSES.map(c=>['w_'+c.id,1]))},z:{el_l2_waxcrab:1,el_l2_compass:1,el_l3_organ:1},perks:[]};
const ids=new Set(D.RIFT_ELITES.map(e=>e.id));
assert.equal(ids.size,19);assert.deepEqual(C.riftEligible(meta),[...ids]);
assert(D.riftElitePool(1).length>4);
assert.deepEqual(D.riftElitePool(1),D.riftElitePool(2));
assert(D.riftElitePool(3).length>4);
for(const e of D.RIFT_ELITES){
 assert(e.riftElite&&e.img==='el_'+e.id&&e.pats.includes(e.id));
 assert(D.EN_FLAVOR[e.img]&&D.nameScript(e.name).system==='outer'&&D.nameScript(e.name).reading&&D.nameScript(e.name).etymology);
}
for(const c of D.COURSES)for(let l=1;l<=3;l++)assert(!D.elitePool(c.id,l).some(e=>ids.has(e.id)),'ordinary elite pools must be isolated');
const originalElites=[...D.ELITE_LAYERS.flat(),...Object.values(D.ELITE_C).flat()];
const expectedOrigins=['l2_waxcrab','cave_slime','desert_scorpion','glacier_fairy','forest_flower','l2_compass','mirror_shadow','l3_organ','forest_treant','cave_mimic','desert_mummy','glacier_wolf','volcano_salamander','volcano_hound','space_jelly','space_golem','mirror_clown','overworld_membrane','overworld_fate'];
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
 assert(q&&enemy&&ids.has(q.id));assert(C.riftEligible(meta).includes(q.id));visited.add(q.id);
 assert.deepEqual(run,old,'preview is pure');
 assert(C.riftDescription(run).includes('異化エリート1体'));
 assert(!C.riftDescription(run).includes('敵数'));
 q.id='bad';assert.equal(C.riftEnemy(run).id,enemy.id,'caller cannot mutate');
 const rank=C.prismRank(run),preHP=run.hp,preGold=run.gold;
 assert(C.riftAccept(run));assert(!C.riftAccept(run));assert(!C.canPreDrink(run));
 const reload=clone(run);assert.deepEqual(C.riftEncounter(reload),C.riftEncounter(run));assert.equal(C.riftEnemy(reload).id,enemy.id);
 const tampered=clone(run);tampered.st.riftEncounter.id='unrelated';assert(!C.riftEnemy(tampered));assert.equal(C.riftComplete(tampered),null);
 const legacy=clone(run);delete legacy.st.riftEncounter;delete legacy.riftEligible;assert.equal(C.riftEncounter(legacy),null);assert(!C.riftEnemy(legacy));assert.equal(C.riftComplete(legacy),rank+1);
 assert.equal(C.riftComplete(reload),rank+1);assert.equal(reload.hp,preHP);assert.equal(reload.gold,preGold);assert.equal(C.riftComplete(reload),null);
}
assert.deepEqual([...visited].sort(),[...ids].sort(),'all nineteen selected across courses/layers');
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
  const old=clone(run);delete old.riftEligible;C.node(old,n.id).abyss.pair=D.LEGACY_ABYSS_PAIRS[l][0].slice();
  assert(C.abyssEncounter(old));assert.deepEqual(C.abyssPair(old).map(e=>e.id),D.LEGACY_ABYSS_PAIRS[l][0]);assert(!C.abyssDescription(old).includes('異化エリート2体同時'));
  assert.equal(C.abyssComplete(old,{win:true,abyss:true,abyssDefeated:2,boss:false}),'abyss_core');
  assert.equal(C.abyssComplete(run,{win:true,abyss:true,abyssDefeated:2,boss:false}),'abyss_core');
  fixtures++;
 }
}
assert(fixtures>0);
console.log('PASS all 19 dedicated enemy names and appearance isolation, deterministic rift preview/accept/reload, legacy accepted and corrupted metadata, fixed rewards, new/legacy abyss pair compatibility across',fixtures,'maps');

// No spoilers before an actual clear, both normal and high-difficulty clear count.
const fresh={c:{rift_win:1},z:{el_l2_waxcrab:1,el_l2_compass:1,el_l3_organ:1}};
assert.deepEqual(C.riftEligible(fresh),[]);assert(!C.abyssUnlocked(fresh));
for(const c of D.COURSES){
 const normal={c:{['w_'+c.id]:1,rift_win:1}},hard={c:{['h_'+c.id]:1,rift_win:1}};
 for(const m of [normal,hard]){
  assert.deepEqual(C.riftEligible(m).sort(),D.RIFT_ORIGIN_PAIRS[c.id].slice().sort());
  assert(C.abyssUnlocked(m));
 }
}
assert.deepEqual(C.riftEligible({c:{w_forest:1},z:{el_l3_organ:1,el_l2_waxcrab:1}}).sort(),['rift_cinder','rift_root','rift_choir','rift_molt'].sort());
assert(!C.riftEligible({c:{w_overworld:1},z:{el_l2_compass:1}}).includes('rift_lens'),'common origin could not occur in cleared Overworld');
function enterRift(run){const n=run.map.flat().find(n=>n.type==='rift');assert(n);C.enter(run,n.id);return run;}
const blank=enterRift(C.configureRun(C.newRun('forest',7),clone(fresh)));
assert.deepEqual(blank.riftEligible,[]);assert(!C.riftEnemy(blank));assert(C.riftAccept(blank));assert(!Object.hasOwn(blank.st,'riftEncounter'));assert.equal(C.riftComplete(blank),1);
C.configureRun(blank,clone(meta));assert.deepEqual(blank.riftEligible,[]);assert(!blank.abyssEnabled);
const seenForest=new Set();
for(const hard of [false,true])for(let seed=0;seed<200;seed++){
 const replay=C.configureRun(C.newRun('forest',seed,hard),{c:{w_forest:1,rift_win:1}});
 if(!replay.map.flat().some(n=>n.type==='rift'))continue;
 enterRift(replay);const e=C.riftEnemy(replay);assert(D.RIFT_ORIGIN_PAIRS.forest.includes(e.id));seenForest.add(e.id);
 assert(C.riftAccept(replay));assert.equal(C.riftEnemy(clone(replay)).id,e.id);
 C.configureRun(replay,clone(meta));assert.equal(C.riftEligible(meta).length,19);assert.equal(replay.riftEligible.length,2);assert.equal(C.riftEnemy(replay).id,e.id);
}
assert.deepEqual([...seenForest].sort(),D.RIFT_ORIGIN_PAIRS.forest.slice().sort());
const single=enterRift(C.configureRun(C.newRun('forest',7),clone(fresh)));single.riftEligible=['rift_tide'];assert.equal(C.riftEnemy(single).id,'rift_tide');assert(C.riftAccept(single));assert(C.riftEnemy(clone(single)));
const oldR=enterRift(C.configureRun(C.newRun('forest',7),clone(fresh)));delete oldR.riftEligible;oldR.st={riftAccepted:true,riftEncounter:{id:'rift_molt',seed:123,combatSeed:456}};assert.equal(C.riftEnemy(oldR).id,'rift_molt');assert.equal(C.riftComplete(oldR),1);
let count=0,mixed=0,preferred=0;
const combined=[...D.RIFT_ORIGIN_PAIRS.forest,...D.RIFT_ORIGIN_PAIRS.cave];
for(let seed=0;seed<3000;seed++){
 for(const l of [2,3]){
  const rows=C.makeMap(seed,l,'forest',true,combined),n=rows.flat().find(q=>q.type==='abyss');
  assert(!C.makeMap(seed,l,'forest',true,[]).flat().some(q=>q.type==='abyss'));
  assert(!C.makeMap(seed,l,'forest',true,['rift_cinder']).flat().some(q=>q.type==='abyss'));
  if(n){count++;const pair=n.abyss.pair;assert(pair.every(id=>combined.includes(id))&&pair[0]!==pair[1]);if(Object.values(D.RIFT_ORIGIN_PAIRS).some(q=>q.every(id=>pair.includes(id))))preferred++;else mixed++;}
 }
}
assert(count>0&&mixed>0&&preferred>0);
console.log('PASS first-time forest never reveals later elite; normal/hard per-course progress; common discovery gate; snapshots; mixed and preferred eligible pairs',count,mixed,preferred);

'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),C=require('../docs/core'),D=require('../docs/data');
const clone=x=>JSON.parse(JSON.stringify(x));
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const win={win:true,abyss:true,abyssDefeated:2,boss:false,lab:false,forcedWin:false,kills:2};
const unlockedMeta=()=>({c:{rift_win:1,...Object.fromEntries(D.COURSES.map(c=>['w_'+c.id,1]))},z:{el_l2_waxcrab:1,el_l2_compass:1,el_l3_organ:1},perks:[]}),freshMeta=()=>({c:{},perks:[]});
const eligible=C.riftEligible(unlockedMeta());
const nodes=r=>r.flat().filter(n=>n.type==='abyss');
const parent=(rows,n)=>rows.flat().filter(p=>p.next.includes(n.id));

// Exact maps from the pre-change 1d52dfa baseline; not merely self-comparison.
// First layer and Overworld final preparation are unchanged with abyss enabled.
const baseline=[
 '4b1dd0b4a4de2d999b4a6f05cdc0d023d05cc1312c80d25510036b784a9f0219',
 '3dd7f665fee938ff6c65c34d3c9d42bb1c75610ee4993e32b7514d5259a5c2e5',
 '068f9e7e6a4ac10a3313cd8b8de5c7e6608d802e549c2d21607024f73417efea',
 'c0ea3e71f73d466cecbc3c4baefc3ca922404335c36543bf8393032215dda427'
];
for(let l=1;l<=4;l++){
 const co=l===4?'overworld':'forest',maps=[];
 for(let seed=0;seed<400;seed++){
  const original=C.makeMap(seed,l,co);
  maps.push(original);
  if(l===1||l===4)assert.deepEqual(C.makeMap(seed,l,co,true,eligible),original);
 }
 assert.equal(hash(maps),baseline[l-1],'locked maps byte-identical to baseline L'+l);
}

function inspect(seed,l,co){
 const base=C.makeMap(seed,l,co),changed=C.makeMap(seed,l,co,true,eligible),added=nodes(changed);
 assert(added.length<=1);
 if(!added.length){assert.deepEqual(changed,base);return 0;}
 const n=added[0],ps=parent(changed,n),by=Object.fromEntries(changed.flat().map(x=>[x.id,x]));
 assert([2,3].includes(l)&&n.r>=3&&n.r<=7);
 assert(ps.length>0&&ps.every(p=>p.next.some(id=>id!==n.id)),'always alternative successor');
 assert(changed[n.r].length>1&&!changed[n.r].some(q=>q.type==='rift'));
 assert(ps.every(q=>q.type!=='rift')&&n.next.every(id=>by[id].type!=='rift'));
 assert.equal(n.abyss.pair.length,2);assert.notEqual(...n.abyss.pair);
 const legal=eligible;assert(n.abyss.pair.every(k=>legal.includes(k)));
 assert(Number.isInteger(n.abyss.seed)&&Number.isInteger(n.abyss.combatSeed));
 assert.deepEqual(C.makeMap(seed,l,co,true,eligible),changed,'map and pair repeat deterministically');
 const reverted=clone(changed),q=nodes(reverted)[0];q.type='battle';delete q.abyss;
 assert.deepEqual(reverted,base,'only one candidate node type/descriptor changed; every route and mandatory room preserved');
 return 1;
}
let n2=0,n3=0;
const N=6000;
for(let seed=0;seed<N;seed++){const a=inspect(seed,2,'forest'),b=inspect(seed,3,'forest');assert(a+b<=1,'at most one abyss per adventure');n2+=a;n3+=b;}
assert.equal(n2,142);assert.equal(n3,180);
for(const co of D.COURSES.filter(x=>x.id!=='overworld')){
 for(let seed=0;seed<120;seed++)assert(inspect(seed,2,co.id)+inspect(seed,3,co.id)<=1);
}
for(let seed=0;seed<120;seed++)for(const l of [1,2,3,4])assert.deepEqual(C.makeMap(seed,l,'overworld',true,eligible),C.makeMap(seed,l,'overworld'));
console.log('PASS 9600+ eligible/locked map samples, 6000 run seeds: L2',n2,'L3',n3,'total',(100*(n2+n3)/N).toFixed(2)+'%');

// Start-only snapshot, pre-existing/legacy run migration and permanent unlock.
assert(!C.abyssUnlocked(freshMeta()));assert(C.abyssUnlocked(unlockedMeta()));
let locked=C.configureRun(C.newRun('forest',5),freshMeta(),false);
assert.equal(locked.abyssEnabled,false);
C.configureRun(locked,unlockedMeta(),false);assert.equal(locked.abyssEnabled,false,'later achievement cannot change existing start snapshot');
let old=C.newRun('forest',5);delete old.abyssEnabled;delete old.riftEligible;old.phase='map';
assert(C.migrateRun(old,unlockedMeta(),true));assert(!old.abyssEnabled);
assert(C.nextLayer(old));assert(!nodes(old.map).length);
let opened=C.configureRun(C.newRun('forest',5),unlockedMeta());assert.equal(opened.abyssEnabled,true);
assert(C.nextLayer(opened));assert.equal(opened.layer,2);assert.deepEqual(opened.map,C.makeMap(5,2,'forest',true,eligible));

function route(rows,id){ // valid ancestor chain to target, excluding target
 let n=rows.flat().find(n=>n.id===id),out=[];
 while(n.r>0){const p=parent(rows,n)[0];assert(p);out.unshift(p.id);n=p;}
 return out;
}
let found;
for(let seed=0;seed<N&&!found;seed++){
 let r=C.configureRun(C.newRun('forest',seed),unlockedMeta(),false);
 for(let l=2;l<=3;l++){assert(C.nextLayer(r));const n=nodes(r.map)[0];if(n){const path=route(r.map,n.id);r.path=path;r.pos=path.at(-1)||null;assert(C.choices(r).includes(n.id));found={r,id:n.id};break;}}
}
assert(found);
const {r:base,id}=found;
const fixture=()=>{const r=clone(base);C.enter(r,id);return r;};
let back=fixture();assert(C.abyssBack(back));assert.deepEqual(back,base);
let skip=fixture();const priorGold=skip.gold,priorHP=skip.hp;
assert(C.abyssSkip(skip));assert.equal(skip.pos,id);assert(skip.path.includes(id));assert.equal(skip.phase,'map');
assert.equal(skip.gold,priorGold);assert.equal(skip.hp,priorHP);assert(!skip.arts.includes('abyss_core'));assert(!C.abyssSkip(skip));assert(!C.abyssComplete(skip,win));

let challenge=fixture();
assert.equal(C.abyssPair(challenge).length,2);assert(C.abyssDescription(challenge).includes('エリート2体同時'));
assert(C.canPreDrink(challenge),'can prepare consumables before acceptance');
const enc=C.abyssEncounter(challenge),copy=enc.pair.slice();enc.pair[0]='tamper test';
assert.deepEqual(C.abyssEncounter(challenge).pair,copy,'caller cannot alter persisted pair');
assert(C.abyssAccept(challenge));assert(C.abyssAccepted(challenge));
assert(!C.canPreDrink(challenge)&&!C.canPreDrink(challenge,true),'accepted challenge cannot prepare additional consumables on retry');
assert(!C.abyssSkip(challenge)&&!C.abyssBack(challenge)&&!C.abyssAccept(challenge));
const reload=clone(challenge);
assert(C.abyssAccepted(reload));assert.deepEqual(C.abyssEncounter(reload),C.abyssEncounter(challenge));assert.deepEqual(C.abyssPair(reload),C.abyssPair(challenge));
assert(!C.rewindEligible(reload),'not a final boss, never gets free final rewind');

for(const result of [null,{...win,win:false},{...win,boss:true},{...win,abyss:false},{...win,abyssDefeated:1},{...win,abyssDefeated:3},{...win,forcedWin:true},{...win,lab:true}]){
 const r=clone(reload),before=clone(r);assert.equal(C.abyssComplete(r,result),null);assert.deepEqual(r,before,'bad result must never mutate run');
}
const already=fixture();already.arts.push('abyss_core');assert(!C.abyssAccept(already));assert(C.abyssSkip(already));
const unreachable=fixture();unreachable.pos=null;unreachable.path=[];assert(!C.abyssAccept(unreachable),'no direct entry bypass');
const badPair=fixture();C.node(badPair,id).abyss.pair=['l3_door','l3_door'];assert(!C.abyssEncounter(badPair));assert(!C.abyssAccept(badPair));assert(C.abyssBack(badPair));

reload.arts.push('copybox');reload.omens=['collector','trophy'];reload.collectorWins=2;
assert(!C.rewardElite(C.node(reload,id)));assert.deepEqual(C.materialRewardPlan(reload,win),{materialPending:false});
assert.equal(reload.collectorWins,2);assert.equal(C.omenVictory(reload,win).gold,0,'no native elite trophy gold');
const prev=clone(reload);
const p0=C.derive(reload);
assert.equal(C.abyssComplete(reload,win),'abyss_core');assert.equal(reload.phase,'map');
assert.equal(reload.pos,id);assert.equal(reload.node,null);assert.equal(reload.path.filter(x=>x===id).length,1);
assert.deepEqual(reload.arts,[...prev.arts,'abyss_core']);assert.equal(C.abyssComplete(reload,win),null);
const p1=C.derive(reload);assert.equal(p1.abyssCore,true);delete p1.abyssCore;assert.deepEqual(p1,p0,'only a feature flag, no implicit stat buff');
assert(reload.path.includes(id)&&!reload.st.abyssAccepted);
assert.deepEqual(clone(reload),reload);
const prism=clone(reload);prism.arts.push('rift_prism');prism.riftRank=3;
const pp=C.derive(prism),no=clone(prism);no.arts=no.arts.filter(k=>k!=='abyss_core');
const noPP=C.derive(no);assert.equal(C.prismRank(prism),3);assert(pp.abyssCore);delete pp.abyssCore;assert.deepEqual(pp,noPP,'prism unchanged independently');
for(let seed=0;seed<1000;seed++){const art=C.artCard(base,C.rng(seed),new Set(),3,3);if(art)assert(!['rift_prism','abyss_core'].includes(art.a));}
console.log('PASS start snapshot and legacy, valid-route acceptance, accept and pair seed roundtrip, skip/back/loss/forced/lab guards, one-time artifact, no material/collector/copybox/trophy, independent prism stats');

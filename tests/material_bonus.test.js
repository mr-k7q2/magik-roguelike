'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const clone=x=>JSON.parse(JSON.stringify(x)),noop=()=>{},res={win:true,boss:false,big:false,nodmg:false,coins:7,kills:1,bombK:0,time:20,combo:10,weaponStats:{},hp:45};
const start=()=>{const r=C.newRun('forest',44);r.char='';r.omens=['collector'];r.balls=[C.mk('fire',2)];return r;};
function plan(r,id,type,extra={}){r.node=id;return C.materialRewardPlan(r,{...res,boss:type==='boss',...extra},{id,type});}
for(const armed of [false,true]){
 let r=start();if(armed)r.arts=['copybox'];assert.equal(C.materialProgress(plan(r,'a','battle')).total,1);
 assert.equal(C.materialProgress(plan(r,'a','battle')).total,1);assert.equal(r.collectorWins,1);
 assert.equal(C.materialProgress(plan(r,'x','rift')).total,0);assert.equal(r.collectorWins,1);
 assert.equal(C.materialProgress(plan(r,'failed','battle',{win:false})).total,0);
 for(const flag of ['lab','forcedWin'])assert.equal(C.materialProgress(plan(r,flag,'elite',{[flag]:true})).total,1);
 assert.equal(r.collectorWins,1);
 const p=plan(r,'b','elite');assert.equal(C.materialProgress(p).total,armed?2:1);
 r=clone(r);const third=plan(r,'boss','boss');assert.equal(C.materialProgress(third).total,armed?3:2);assert.equal(r.collectorWins,3);
 assert.deepEqual(third,plan(r,'boss','boss'));assert.equal(r.collectorWins,3);
 assert.deepEqual(third.materialBonuses,armed?['collector','copybox']:['collector']);
 r.layer=2;assert.equal(C.materialProgress(plan(r,'boss','boss')).total,armed?2:1);assert.equal(r.collectorWins,4);
 r.layer=3;assert.equal(C.materialProgress(plan(r,'boss','boss')).total,0);assert.equal(r.collectorWins,4);
 r.course='overworld';assert.equal(C.materialProgress(plan(r,'boss','boss')).total,0);assert.equal(r.collectorWins,4);
 r.layer=4;assert.equal(C.materialProgress(plan(r,'boss','boss')).total,0);assert.equal(r.collectorWins,4);
}
let r=start();r.ascension=['silence'];r.arts=['copybox'];assert.equal(C.materialProgress(plan(r,'a','elite')).total,2);assert(!r.collectorWins);
r=start();r.omens=[];r.arts=[];assert.deepEqual(plan(r,'a','battle'),{materialPending:true});assert(!r.materialBonusLedger);
r=start();r.arts=['copybox'];r.collectorWins=2;r.node='trial';assert.equal(C.materialProgress(C.materialRewardPlan(r,res,{type:'elite',trialElite:true})).total,3);
assert.equal(C.materialProgress({materialPending:true,materialDone:true}).remaining,0);assert.equal(C.materialProgress({materialPending:true}).total,1);
// The new legendary is available only AFTER first ultimate fusion achievement,
// locked old/unprogressed fixed-tier draws preserve old candidate order and RNG.
const old=D.ARTS,meta={c:{},perks:[]},locked=C.configureRun(C.newRun('forest',44),meta,false);locked.char='';
assert.deepEqual(locked.unlockedArtifacts,[]);assert(!C.artifactUnlocked(locked,'copybox'));meta.c.ultimate=1;
assert(!C.artifactUnlocked(locked,'copybox'));const open=C.configureRun(C.newRun('forest',44),meta,false);assert(C.artifactUnlocked(open,'copybox'));assert(C.rewardUnlocks('ultimate',0,1).some(q=>q.kind==='アーティファクト'&&q.id==='copybox'));
function oldRoll(r,R,used,max=3,min=1){const c=Object.keys(old).filter(a=>a!=='copybox'&&!old[a].sp&&!r.arts.includes(a)&&!used.has(a)&&old[a].r<=max&&old[a].r>=min);if(!c.length)return null;const w=c.map(a=>[0,6,3,1][old[a].r]);let x=R()*w.reduce((a,b)=>a+b,0),i=0;while((x-=w[i])>0&&i<c.length-1)i++;used.add(c[i]);return {k:'art',a:c[i],r:old[c[i]].r};}
let seen=0;
for(let seed=0;seed<500;seed++){const a=C.rng(seed),b=C.rng(seed),u=new Set(),v=new Set();for(let i=0;i<3;i++){assert.deepEqual(C.artCard(locked,a,u,2,2),oldRoll(locked,b,v,2,2));assert.equal(a(),b());}const k=C.artCard(open,C.rng(seed),new Set(),3,3);if(k.a==='copybox')seen++;}
assert(seen>0);const legacy=C.newRun('forest',42);legacy.char='';C.migrateRun(legacy,meta,false);assert(!C.artifactUnlocked(legacy,'copybox'));
assert(fs.existsSync('docs/assets/ar_copybox.webp')&&fs.existsSync('docs/assets/omen_collector.webp'));
assert.equal(Object.keys(D.OMENS).at(-1),'collector');assert.equal(Object.keys(D.ARTS).at(-1),'copybox');
assert.equal(C.unlockedOmens({c:{kill:399}}).includes('collector'),false);assert(C.unlockedOmens({c:{kill:400}}).includes('collector'));
// Real battle outcome handler, not a detached planner. An actual route
// result snapshots bonus count before ordinary/random artifact acquisition.
const source=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8'),ended=source.slice(source.indexOf('function ended('),source.indexOf('/* 低確率の強敵を倒したとき'));
function battle(run,meta=C.normalizeMeta({c:{},perks:[]})){
 const ctx=vm.createContext({C,D,run,meta,DEV:false,dev:{},labSession:null,commitBattleOutcome:apply=>apply()(),courseMapMusic:noop,Battle:{stop:noop},ADAPT:{stop:noop},MUS:{play:noop},SFX:{play:noop},P:()=>C.derive(ctx.run),R:()=>C.rng(222),perm:()=>({}),oathCut:noop,ach:(k,n=1)=>C.count(meta,k,n),save:noop,saveMeta:noop,cleared:noop,over:noop,reward:noop,rareReward:noop,finalDescent:noop,say:noop});
 vm.runInContext(ended,ctx);return ctx;
}
for(const type of ['battle','elite','trialElite','boss']){
 r=start();r.arts=['copybox'];r.collectorWins=2;
 if(type==='trialElite'){r.ascension=['eliteworld'];C.ascMap(r);}
 const n=type==='trialElite'?r.map.flat().find(n=>n.trialElite):r.map.flat().find(n=>n.type===type&&!n.trialElite);
 assert(n);C.enter(r,n.id);const h=battle(r);h.ended({...res,boss:type==='boss',big:type!=='battle'});
 assert.equal(C.materialProgress(h.run.reward).total,type==='battle'?2:3);
 assert.equal(h.run.collectorWins,3);assert.deepEqual(h.run.reward.materialBonuses,type==='battle'?['collector']:['collector','copybox']);
 assert.equal(!!h.run.reward.arts,['elite','boss'].includes(type));
}
r=start();r.course='overworld';r.layer=3;r.map=C.makeMap(r.seed,3,'overworld');r.collectorWins=2;r.arts=['copybox'];C.enter(r,'boss');
let h=battle(r);h.ended({...res,boss:true,big:true});assert.equal(h.run.layer,4);assert.equal(h.run.collectorWins,2);assert.equal(h.run.reward,null);
r=start();r.layer=3;r.map=C.makeMap(r.seed,3,'forest');r.collectorWins=2;r.arts=['copybox'];C.enter(r,'boss');
h=battle(r);h.ended({...res,boss:true,big:true});assert.equal(h.run,null);
console.log('PASS real battle outcome snapshots for all four reward paths, cadence/exclusions, trialElite stacking, unlock/drop parity 500 seeds and final transitions');

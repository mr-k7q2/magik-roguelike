'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const ui=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8'),code=ui.slice(ui.indexOf('function reward(show){'),ui.indexOf('function finalDescent('));
const clone=x=>JSON.parse(JSON.stringify(x)),noop=()=>{};
function harness(run){
 const els=new Map(),handlers=new Map();let html='',saved=null,finished=0,fail=false;
 const ctx=vm.createContext({C,D,outcomeCopy:clone,run,busy:false,meta:{},page:x=>html=x,img:()=>'',rimg:()=>'',card:(c,o)=>'<button class="card" '+(o?.dis?'disabled':'')+'>'+C.cardInfo(ctx.run,c).name+'</button>',P:()=>C.derive(ctx.run),R:s=>C.rng(C.hash(ctx.run.seed,ctx.run.layer,ctx.run.node,s)),ballBtn:()=>'',orbPeekBtn:()=>'',chips:()=>'',enemyName:x=>x,on:(k,f)=>handlers.set(k,f),save:()=>fail?false:(saved=clone(ctx.run)),$:k=>{if(!els.has(k))els.set(k,{});return els.get(k)},SFX:{play:noop},pick:(e,r,nx)=>nx(),map:()=>finished++,deeper:()=>finished++,leaveTracked:()=>C.leave(ctx.run),deal:noop,balls:cb=>cb(),perm:()=>({}),FX:{at:noop},scr:{firstChild:{classList:{add:noop}}}});
 vm.runInContext('const activeSlot=1;'+ui.match(/^const roomKey=.*;$/m)[0]+code+';reward(false)',ctx);
 return {get run(){return ctx.run},ctx,els,handlers,view:()=>html,saved:()=>saved,finished:()=>finished,fail:v=>fail=v};
}
function make(extra=true,elite=false){
 const r=C.newRun('forest',101);r.balls=[C.mk('fire',1)];r.phase='reward';r.node=C.choices({...r,phase:'map'})[0];r.reward={gold:10,h:0,materialPending:extra,cards:[{k:'ball',b:'wind',n:1,r:0}],...(elite?{arts:[{k:'art',a:'heart',r:1}],elite:true}:{})};return r;
}
let r=make(),h=harness(r);const regular=h.handlers.get('.card');regular({},0);
assert(r.reward.cardDone);assert.match(h.view(),/追加素材/);assert.equal(r.reward.materialCards.length,4);assert.equal(r.balls.length,2);
let saved=clone(h.saved());regular({},0);assert.equal(r.balls.length,2);
h=harness(saved);assert.deepEqual(h.run.reward.materialCards,r.reward.materialCards);assert.match(h.view(),/追加素材/);
const idx=h.run.reward.materialCards.findIndex(c=>C.materialRewardLegal(h.run,c));assert(idx>=0);
const cb=h.handlers.get('.material-cards .card');cb({},idx);const after=clone(h.run);cb({},idx);assert.deepEqual(h.run,after);assert.equal(h.finished(),1);assert.equal(h.run.phase,'map');assert.equal(h.run.reward,null);
r=make(true,true);h=harness(r);h.handlers.get('.card')({},0);h.els.get('materialSkip').onclick();assert.match(h.view(),/エリートの宝/);assert(r.reward.materialDone&&r.reward.cardDone);h.handlers.get('.card')({},0);assert(r.arts.includes('heart'));assert.equal(r.phase,'map');assert.equal(h.finished(),1);
r=make(false);h=harness(r);h.handlers.get('.card')({},0);assert.equal(r.phase,'map');assert.equal(h.finished(),1);
console.log('OK extra material reward: one extra pick, old saves, resume, skip, double-click safety, elite artifacts preserved');

// Real UI triple pack persists each selection, rerolls only for the next pack,
// rejects a stale callback and allows skipping just one remaining pack.
r=make(true,true);Object.assign(r.reward,{materialTotal:3,materialTaken:0,materialBonuses:['collector','copybox']});h=harness(r);
assert.match(h.view(),/次は玉の素材を3つ選べます/);h.handlers.get('.card')({},0);assert.match(h.view(),/素材 1 \/ 3/);assert.match(h.view(),/蒐集家・複製の小箱/);
let prev=clone(h.run.reward.materialCards),count=h.run.balls.length;
const choose1=h.handlers.get('.material-cards .card');idx2();function idx2(){const i=h.run.reward.materialCards.findIndex(c=>C.materialRewardLegal(h.run,c));assert(i>=0);h.handlers.get('.material-cards .card')({},i);}
assert.match(h.view(),/素材 2 \/ 3/);assert.equal(h.run.reward.materialTaken,1);assert.notDeepEqual(h.run.reward.materialCards,prev);const stable=clone(h.run);
choose1({},0);assert.deepEqual(h.run,stable,'stale prior pack click cannot claim next one');
h=harness(clone(h.saved()));assert.match(h.view(),/素材 2 \/ 3/);assert.deepEqual(h.run.reward.materialCards,stable.reward.materialCards);
let failedIdx=h.run.reward.materialCards.findIndex(c=>C.materialRewardLegal(h.run,c));assert(failedIdx>=0);h.fail(true);h.handlers.get('.material-cards .card')({},failedIdx);h.fail(false);
assert.equal(h.run.reward.materialTaken,1);assert.deepEqual(clone(h.run.balls),stable.balls);assert.deepEqual(clone(h.run.reward.materialCards),stable.reward.materialCards);
h.els.get('materialSkip').onclick();assert.match(h.view(),/素材 3 \/ 3/);assert.equal(h.run.reward.materialTaken,2);
h=harness(clone(h.saved()));assert.match(h.view(),/素材 3 \/ 3/);idx2();assert.match(h.view(),/エリートの宝/);assert(h.run.reward.materialDone);assert.equal(h.run.reward.materialTaken,3);h.handlers.get('.card')({},0);assert.equal(h.run.phase,'map');assert.equal(h.finished(),1);
r=make();r.balls=Array.from({length:C.slots(r)},(_,i)=>C.mk(['fire','ice','wind','moon','poison','star'][i],6));r.reward.cardDone=true;r.reward.materialTotal=2;r.reward.materialBonuses=['copybox'];r.ascension=['narrow'];h=harness(r);
assert.match(h.view(),/枠に空きがない/);assert.equal(h.run.reward.materialCards.length,3);assert(h.run.reward.materialCards.every(c=>!C.materialRewardLegal(h.run,c)));const firstFull=clone(h.run.reward.materialCards);assert(C.fuse(h.run,0,1));h.els.get('bb').onclick();assert.deepEqual(h.run.reward.materialCards,firstFull);assert(h.run.reward.materialCards.some(c=>C.materialRewardLegal(h.run,c)));h.els.get('materialSkip').onclick();assert.equal(h.run.reward.materialTaken,1);h.els.get('materialSkip').onclick();assert.equal(h.run.phase,'map');
console.log('PASS real UI three independent packs, saved reload, save-failure rollback, stale callbacks, one-pack skip, narrow/full/fusion and elite art routing');
// Ordinary reward and artifact choices must not leave the save checkpoint on disk.
r=make(false);h=harness(r);let before=clone(h.run);h.fail(true);h.handlers.get('.card')({},0);assert.deepEqual(clone(h.run),before);assert.equal(h.finished(),0);h.fail(false);h.handlers.get('.card')({},0);assert.equal(h.run.phase,'map');assert.equal(h.finished(),1);
r=make(true,true);h=harness(r);h.handlers.get('.card')({},0);h.els.get('materialSkip').onclick();before=clone(h.run);h.fail(true);h.handlers.get('.card')({},0);assert.deepEqual(clone(h.run),before);assert.equal(h.finished(),0);h.fail(false);h.handlers.get('.card')({},0);assert(h.run.arts.includes('heart'));assert.equal(h.finished(),1);
r=make(false);r.reroll=1;h=harness(r);before=clone(h.run);h.fail(true);h.els.get('rr').onclick();assert.deepEqual(clone(h.run),before);h.els.get('sk').onclick();assert.deepEqual(clone(h.run),before);assert.equal(h.finished(),0);
console.log('PASS ordinary reward, skip, reroll and artifact save failure leave the same choices intact');

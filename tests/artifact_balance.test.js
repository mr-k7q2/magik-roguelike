'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const clone=x=>JSON.parse(JSON.stringify(x)),no=()=>{},card=(b,n=3)=>({k:'ball',b,n,r:2}),art=a=>({k:'art',a,r:D.ARTS[a].r});
for(const hard of [false,true]){
 const r=C.newRun('forest',31,hard),cap=hard?10:6;assert.equal(C.levelCap(r),cap);
 C.apply(r,card('fire'));for(let i=0;i<12;i++)C.apply(r,card('fire'));assert.equal(r.balls[0].lv,cap);
 const q=C.spec(r.balls[0],C.derive(r));assert(Math.abs(q.dmg-(10*(1+.34*(cap-1))))<1e-9);
 r.balls[0].lv=cap-1;assert.match(C.cardInfo(r,card('fire')).tag,new RegExp('→ '+cap));C.apply(r,card('fire'));assert.equal(r.balls[0].lv,cap);
 r.balls=[C.mk('fire',cap-1,r),C.mk('ice',2,r)];r.fuseUp=1;C.fuse(r,0,1);assert.equal(r.balls[0].lv,cap);
 r.balls[0].lv=cap-1;C.apply(r,{k:'up',i:0,n:3,r:2});assert.equal(r.balls[0].lv,cap);
 r.balls[0].lv=cap-1;C.apply(r,{k:'curse',c:'star',r:4});assert.equal(r.balls[0].lv,cap);
 const max=C.levelCap(r);
 r.balls[0].lv=max-1;assert(Array.from({length:100},(_,i)=>C.cards(r,C.rng(i),3)).flat().some(c=>c.k==='up'));
 r.balls[0].lv=max;assert(!Array.from({length:100},(_,i)=>C.cards(r,C.rng(i),3)).flat().some(c=>c.k==='up'));
}
let r=C.newRun('forest',31,true);r.phase='map';C.apply(r,art('pouch'));C.apply(r,card('fire'));assert.equal(r.balls[0].lv,2);assert.equal(r.balls[0].growthXP,16);assert.equal(C.slots(r),7);assert.match(C.cardInfo(r,card('ice')).tag,/Lv2/);
C.apply(r,art('bag'));assert.equal(C.slots(r),9);assert.equal(r.bagGift,2);
let cs=C.bagGiftCards(r),first=cs[0].b;assert(cs.length===4&&cs.every(c=>c.b!=='fire'));assert.deepEqual(C.bagGiftCards(clone(r)),cs);
assert(C.chooseBagGift(r,0));assert(r.balls.some(b=>b.b===first&&b.lv===3));assert.equal(r.bagGift,1);r=clone(r);assert(!C.initBagGift(r));cs=C.bagGiftCards(r);assert(!cs.some(c=>c.b===first||c.b==='fire'));assert(C.chooseBagGift(r,0));assert.equal(r.bagGift,0);assert.equal(r.balls.length,3);assert(!C.chooseBagGift(r,0));C.apply(r,art('bag'));assert.equal(r.bagGift,0);
r.room=2;assert.equal(C.slots(r),11);r.balls=C.availableBalls(r).slice(0,C.slots(r)).map(b=>C.mk(b,9,r));r.bagGift=2;assert(C.bagGiftCards(r).every(c=>c.k==='up'));assert(C.chooseBagGift(r,0));assert(r.balls.some(b=>b.lv===10));
r.balls.forEach(b=>b.lv=10);assert.equal(C.bagGiftCards(r).length,0);const gold=r.gold;assert(C.chooseBagGift(r,-1));assert.equal(r.gold,gold+100);assert.equal(r.bagGift,0);
let legacy=C.newRun('forest',16);legacy.arts=['bag'];assert(C.initBagGift(legacy));assert(!C.initBagGift(legacy));assert.equal(legacy.bagGift,2);
// Uncapped earned capacity: both new bag gifts are available even above the old 11-slot limit.
for(const hard of [false,true]){
 const wide=C.newRun('overworld',81,hard);wide.room=5;wide.arts=['pouch'];assert.equal(C.slots(wide),12);
 wide.balls=C.availableBalls(wide).slice(0,12).map(b=>C.mk(b,2,wide));assert.equal(wide.balls.length,12);
 C.apply(wide,art('bag'));assert.equal(C.slots(wide),14);for(let i=0;i<2;i++){const cs=C.bagGiftCards(wide);assert(cs.every(c=>c.k==='ball'));assert(C.chooseBagGift(wide,0));}
 assert.equal(wide.balls.length,14);assert(wide.balls.slice(-2).every(b=>b.lv===3));
 const restored=clone(wide);assert.equal(C.slots(restored),14);assert.equal(restored.balls.length,14);
 // If every base kind is owned, a newly available bag slot still gives a new orb rather than wasting it.
 const all=C.availableBalls(restored);restored.balls=all.map(b=>C.mk(b,3,restored));restored.room=all.length-C.SLOTS-1;restored.arts=['pouch'];delete restored.bagGiftInit;C.apply(restored,art('bag'));
 for(let i=0;i<2;i++){const cs=C.bagGiftCards(restored);assert(cs.length&&cs.every(c=>c.k==='ball'&&c.duplicate&&c.gift));assert.match(C.cardInfo(restored,cs[0]).tag,/新しい玉 Lv3/);assert(C.chooseBagGift(restored,0));}
 assert.equal(restored.balls.length,all.length+2);assert.equal(C.slots(restored),all.length+2);
}
// Guaranteed unowned legend in ordinary elite artifact offer, except when pool exhausted.
const rr=C.newRun('forest',7);rr.arts=['hmark'];for(let i=0;i<300;i++){const opts=C.eliteArtCards(rr,C.rng(i));assert.equal(opts.length,3);assert.equal(opts[0].r,3);assert.equal(new Set(opts.map(c=>c.a)).size,3);assert(!opts.some(c=>c.a==='hmark'||D.ARTS[c.a].sp));}
rr.arts=Object.keys(D.ARTS).filter(k=>D.ARTS[k].r===3);assert(C.eliteArtCards(rr,C.rng(3)).every(c=>c.r<3));
// Actual bag UI click: two separate offers, stale handler cannot collect extra, save before map.
let html='',ctx,actions={},saved;const ui=fs.readFileSync('docs/ui.js','utf8'),src=ui.slice(ui.indexOf('function bagGiftPick(){'),ui.indexOf('function map(peek){'));
r=C.newRun('forest',3);r.phase='map';C.apply(r,art('bag'));ctx=vm.createContext({C,D,run:r,busy:false,page:x=>html=x,img:()=>'',card:c=>c.b||c.k,title:no,on:(q,f)=>actions[q]=f,save:()=>{saved=clone(ctx.run);return true},perm:()=>({}),map:()=>{if(ctx.run.bagGift>0)ctx.bagGiftPick()},SFX:{play:no},$:()=>({})});vm.runInContext(src+';bagGiftPick()',ctx);assert.match(html,/あと2回/);const old=actions['.card'];old({},0);assert.equal(saved.bagGift,1);assert.match(html,/あと1回/);old({},0);assert.equal(saved.bagGift,1);actions['.card']({},0);assert.equal(saved.bagGift,0);assert.equal(saved.balls.length,2);
const loaded=C.newRun('overworld',13,true);loaded.phase='map';loaded.room=5;loaded.arts=['pouch'];loaded.balls=C.availableBalls(loaded).slice(0,12).map(b=>C.mk(b,3));C.apply(loaded,art('bag'));ctx.run=loaded;vm.runInContext('bagGiftPick()',ctx);assert.match(html,/好きな新しい玉 Lv3/);actions['.card']({},0);assert.equal(saved.balls.length,13);actions['.card']({},0);assert.equal(saved.balls.length,14);assert.equal(C.slots(saved),14);
console.log('OK normal/hard level cap, damage curve, cards, fusion and curses, pouch, two saved gift picks, fallback and legacy, elite guarantee, actual UI callbacks');

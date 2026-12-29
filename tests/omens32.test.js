'use strict';
const assert=require('node:assert/strict'),C=require('../docs/core'),D=require('../docs/data');
const clone=x=>JSON.parse(JSON.stringify(x)),mk=(ids,hard=false)=>{const r=C.newRun('forest',19,hard);r.char='';r.omens=ids;r.balls=[C.mk('fire',3)];return r;},near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
const all=Object.keys(D.OMENS);assert.equal(all.length,32);
const base=mk([]), P=C.derive(base);
let r=mk(['forms']);let f=C.mk('wave',3);f.fr=2;near(C.spec(f,C.derive(r)).dmg/C.spec(f,P).dmg,1.2);f.fr=3;near(C.spec(f,C.derive(r)).dmg/C.spec(f,P).dmg,1.4);
r=mk(['nurture']);for(let i=1;i<=3;i++)near(C.spec(C.mk('fire',i),C.derive(r)).dmg/C.spec(C.mk('fire',i),P).dmg,i<3?1.35:1);
r=mk(['forge']);r.balls=[C.mk('fire',2),C.mk('ice',2),C.mk('star',2),C.mk('poison',2)];const a=C.fuse(r,0,1);assert.equal(a.lv,3);r=clone(r);const b=C.fuse(r,1,2);assert.equal(b.lv,2);C.nextLayer(r);assert.equal(C.fuse(r,0,1).lv,4);
r=mk(['reserve']);r.balls=Array.from({length:7},()=>C.mk('fire',3));assert.equal(C.derive(r).small-P.small,3);r.balls.length=2;assert.equal(C.derive(r).small,P.small);
r=mk(['chemist']);const pot={k:'item',it:{p:'heal'},r:1},other={k:'item',it:{p:'whet2'},r:1};near(C.price(pot,r)/C.price(pot,base),.65);assert.equal(C.price(other,r),C.price(other,base));
r=mk(['choice'],true);r.ascension=['narrow'];assert.equal(C.ascRewardCount(r),3);r.ascension=[];assert.equal(C.ascRewardCount(r),4);assert.equal(C.cards(r,C.rng(123),C.ascRewardCount(r)).length,4);
r=mk(['dawn']);const start=r.gold;assert(C.nextLayer(r));assert.equal(r.gold,start+30);assert(C.nextLayer(r));assert.equal(r.gold,start+60);assert(!C.nextLayer(r));assert.equal(r.gold,start+60);
r=mk(['inn','pilgrim']);for(const [kind,add] of [['rest',18],['event',12]]){const n=r.map.flat().find(n=>n.type===kind);assert(n);const g=r.gold;C.enter(r,n.id);C.leave(r);assert.equal(r.gold,g+add);C.leave(r);assert.equal(r.gold,g+add);}
r=mk(['untouched','salvage','trophy']);r.hp=20;const elite=r.map.flat().find(n=>n.type==='elite');C.enter(r,elite.id);let reward=C.omenVictory(r,{win:true,nodmg:true,kills:28});assert.deepEqual(reward,{gold:55,heal:6});assert.equal(r.hp,26);r=clone(r);assert.deepEqual(C.omenVictory(r,{win:true,nodmg:true,kills:28}),{gold:0,heal:0});assert.equal(r.hp,26);
const fake=r.map.flat().find(n=>n.type==='battle');fake.type='elite';fake.trialElite=true;C.enter(r,fake.id);assert.deepEqual(C.omenVictory(r,{win:true,nodmg:false,kills:3}),{gold:3,heal:0});
r=C.newRun('forest',19);r.char='';r.unlockedOmens=['apothecary'];assert(C.chooseOmen(r,'apothecary'));assert.deepEqual(r.items.map(x=>x.p),['haste','ice']);assert(r.known.includes('haste')&&r.known.includes('ice'));r=clone(r);assert(!C.chooseOmen(r,'apothecary'));
r=C.newRun('forest',19);r.char='';r.unlockedOmens=['shapeseed'];assert(C.chooseOmen(r,'shapeseed'));const cs=C.initialBallChoices(r);assert.equal(cs.length,4);assert(D.RANK_FORMS.includes(cs.at(-1).b));assert(C.chooseInitialBall(r,cs.at(-1).b));
// All awakened Ion contracts stack only once, do not widen ordinary/young choice.
for(const mode of ['normal','power']){
 const m={c:Object.fromEntries(Object.values(D.OMENS).map(q=>[q.key,D.ACH.find(a=>a.k===q.key).need[q.tier-1]]))};let r=C.configureRun(C.newRun('forest',198,true),m,false);r.char='ion';r.ionMode=mode;
 assert.equal(C.omenDeal(r).length,mode==='power'?32:3);
 if(mode==='normal'){assert(!C.chooseOmen(r,'all'));assert(C.chooseOmen(r,C.omenDeal(r)[0]));assert.equal(C.activeOmens(r).length,1);continue;}
 assert(C.chooseOmen(r,'all'));assert.equal(C.activeOmens(r).length,32);assert(r.items.length<=C.itemMax(r));const saved=clone(r);assert(!C.chooseOmen(saved,'all'));assert.deepEqual(saved,r);
 let first=C.initialBallChoices(r);assert.equal(first.length,4);assert(C.chooseInitialBall(r,first[3].b));r=clone(r);let second=C.initialBallChoices(r);assert.equal(second.length,4);assert(second.every(q=>!first.some(f=>f.b===q.b)));assert(C.chooseInitialBall(r,second[3].b));assert.equal(r.phase,'map');assert.equal(r.balls.length,2);
 for(const k of D.ELS){const s=C.spec(C.mk(k,3),C.derive(r));for(const p of ['dmg','spd','r','rangeScale'])assert(Number.isFinite(s[p])&&s[p]>0&&s[p]<1000);}
}
console.log('PASS new core pact mechanics, persistent one-time benefits, caps, 32-all Ion, young Ion single and deterministic second pick');

'use strict';
const assert = require('node:assert/strict'), C = require('../docs/core.js'), D = require('../docs/data.js');
const clone = q => JSON.parse(JSON.stringify(q));
const types = ['workshop','rift','altar'], all = {};
for (let l=1;l<=3;l++) {
  const n = Object.fromEntries(types.map(t=>[t,0]));
  for(let seed=0;seed<1000;seed++) {
    const m=C.makeMap(seed,l), flat=m.flat(), ids=new Map(flat.map(q=>[q.id,q]));
    for(const t of types) {const list=flat.filter(q=>q.type===t); assert(list.length<=1); n[t]+=list.length;
      for(const q of list){assert(q.r>=2&&q.r<=C.ROWS-2);assert(q.next.every(x=>!types.includes(ids.get(x).type)));}}
    for (const row of m.slice(0,-1)) for(const a of row) assert(a.next.length&&a.next.every(i=>ids.get(i).r===a.r+1));
    assert(m[0].every(q=>q.type==='battle')&&m[4].every(q=>q.type==='chest'));
    for(const t of ['shop','event','elite']) assert(flat.some(q=>q.type===t));
    if(l===3) assert(m.at(-3).every(q=>q.type==='rest'&&q.next[0]==='final-shop')&&m.at(-2)[0].next[0]==='boss');
  }
  assert(types.every(t=>n[t]>750)); all[l]=n;
}
function enter(type) {
  const run=C.newRun('forest',1);run.balls=[C.mk('fire',3),C.mk('ice',2)];
  const n=run.map.flat().find(q=>q.type===type);
  assert(n);run.phase='map';C.enter(run,n.id);return run;
}
{
 const run=enter('workshop'), before=clone(run), b=run.balls[0];
 assert.deepEqual(C.workshopSlots(b),[1]); assert(!C.workshopColors(b,1).includes('fire'));
 assert(C.workshopPreview(b,1,'bomb')); assert.deepEqual(run,before);
 assert(!C.workshopApply(run,0,0,'ice'));assert(!C.workshopApply(run,0,1,'fire'));
 const next=C.workshopApply(run,0,1,'bomb'); assert(next&&next.e===null&&next.lv===3&&next.b==='fire');
 assert.equal(C.spec(next,C.derive(run)).form,C.spec(b,C.derive(run)).form);
 assert.deepEqual(C.els(next),['fire','bomb']); assert.equal(run.phase,'map'); assert(!C.workshopApply(clone(run),0,1,'star'));
}
{
 const two={b:'laser',c:'ice',x:[],e:null,lv:6,growthXP:123};assert.deepEqual(C.workshopSlots(two),[1,2]);const plus=C.workshopPreview(two,2,'fire');assert.deepEqual(C.els(plus),['laser','ice','fire']);assert.equal(plus.growthXP,123);assert.deepEqual(C.els(C.workshopPreview(two,1,'fire')),['laser','fire']);
 const b={b:'laser',c:'ice',x:['fire','wind'],e:null,lv:6};
 for(const i of C.workshopSlots(b)) for(const c of C.workshopColors(b,i)) {
  const z=C.workshopPreview(b,i,c);assert(z&&z.b===b.b&&z.lv===b.lv&&z.e===null);
  assert.equal(C.els(z).length,4);assert.equal(new Set(C.els(z)).size,4);
 }
 assert(!C.workshopPreview(b,4,'star'));
 const e=C.fused(C.mk('fire',3),C.mk('bomb',2)); assert(e.e!==null);assert.deepEqual(C.workshopSlots(e),[2]); assert.equal(C.fusionCount(C.workshopPreview(e,2,'ice')),2);
 const e2=C.fused(e,C.mk('ice',3)); assert.deepEqual(C.workshopSlots(e2),[2,3]); const added=C.workshopPreview({...e2,growthXP:123},3,'star'); assert(added); assert.equal(added.growthXP,123);assert.deepEqual(added.add,['ice','star']);
 const edited=C.workshopPreview(e2,2,'star');assert.equal(edited.e,e.e);assert.deepEqual(edited.add,['star']);
}
{
 let run=enter('rift'), hp=run.hp, gold=run.gold;
 assert(!C.riftComplete(run)); assert(C.riftAccept(run));assert(!C.riftAccept(run));
 run=clone(run);const before=C.derive(run);assert.equal(C.riftPower(before).ebul,before.ebul*1.3);
 assert.equal(C.riftPower(before).bounce,before.bounce-2);
 assert.equal(C.riftComplete(run),1);assert(run.arts.includes('rift_prism'));
 assert.equal(run.hp,hp);assert.equal(run.gold,gold);assert(!C.riftComplete(clone(run)));
 assert.equal(C.riftTrial(run),D.RIFT_TRIALS[1]);assert(C.prismDescription(1).includes(D.PRISM_EFFECTS[0].desc));assert.equal(C.derive(run).atk,before.atk+.15);assert.equal(C.derive(run).bounce,before.bounce+1);
 for(let l=2;l<=3;l++) {run.map=C.makeMap(7,l);run.phase='map';run.path=[];run.node=null;const n=run.map.flat().find(q=>q.type==='rift');assert(n);C.enter(run,n.id);assert(C.riftAccept(run));assert.equal(C.riftComplete(run),l);}
 assert.equal(run.arts.filter(k=>k==='rift_prism').length,1);assert.equal(C.prismRank(run),3);
 const skip=enter('rift'), hp0=skip.hp;C.leave(skip);assert.equal(skip.hp,hp0);assert(!C.riftComplete(skip));assert(!C.riftAccept(skip));
 const u=enter('rift');u.arts=['rift_prism'];u.riftRank=3;assert(!C.riftAccept(u));
}
{
 const run=enter('altar'), p=C.derive(run);
 assert(C.altarApply(run,'life',0,{}));assert.equal(C.derive(run).maxHp,p.maxHp-15);assert(run.hp<=C.derive(run).maxHp);
 assert.equal(C.derive(run).atk,p.atk+.5);assert(!C.altarApply(clone(run),'life',0,{}));
 const low=enter('altar');low.stats.hp=-30;assert(!C.altarApply(low,'life',0,{}));
 const r=enter('altar'), b=C.derive(r);assert(C.altarApply(r,'orb',0,{}));assert.equal(r.balls.length,1);
 assert.equal(C.derive(r).bombs,b.bombs+2);assert.equal(C.derive(r).small,b.small+2);
 const last=enter('altar');last.balls.pop();assert(!C.altarApply(last,'orb',0,{}));
 const off=enter('altar'), original=clone(off);assert(!C.altarApply(off,'orb',99,{}));assert.deepEqual(off,original);
}
{
 const run=C.newRun('forest',1), used=new Set();
 for(let i=0;i<100;i++){const c=C.artCard(run,C.rng(i),used);if(c)assert.notEqual(c.a,'rift_prism');}
 assert(!used.has('rift_prism'));assert(D.ARTS.rift_prism.sp);
 for(let i=0;i<500;i++)assert(C.cards(run,C.rng(i),3,{luck:10}).every(c=>c.a!=='rift_prism'));
}
console.log('OK special rooms: map, previews, legal mutations, one-time reward, persistence, exclusivity',all);

for(const rank of [1,2,3]){const txt=C.prismDescription(rank);for(let j=0;j<3;j++)assert.equal(txt.includes(D.PRISM_EFFECTS[j].desc),j<rank);}

// Discovery gate applies to available workshop colors, including direct apply.
{const r=C.newRun('forest',3);r.balls=[C.mk('fire',3),C.mk('wave',1)];r.unlockedBalls=['comet'];const meta={z:{b_ice:1,b_seal:1}};const known=C.workshopKnown(r,meta);assert(known.includes('fire')&&known.includes('wave')&&known.includes('ice')&&known.includes('comet'));assert(!known.includes('seal')&&!known.includes('mirror')&&!known.includes('egg'));assert.deepEqual(C.workshopColors(r.balls[0],1,r,known).sort(),['comet','ice','wave']);assert.equal(C.workshopPreview(r.balls[0],1,'mirror',r,known),null);assert(C.workshopPreview(r.balls[0],1,'wave',r,known));}
console.log('OK workshop discovery protects unencountered basic orbs and unearned achievement orbs');

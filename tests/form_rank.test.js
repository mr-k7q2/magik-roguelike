'use strict';
const C=require('../docs/core'),D=require('../docs/data'),assert=require('node:assert/strict');
const run=()=>C.newRun('forest',7), f=(b,fr=1,lv=2,colors=[])=>({...C.mk(b,lv),fr,c:colors[0]||null,x:colors.slice(1)});
for(const k of D.RANK_FORMS){
 const r=run(),old=C.mk(k,2);assert.equal(C.formRank(old),1);
 r.balls=[old,f(k,1,3,['fire'])];let z=C.fuse(r,0,1);assert.equal(C.formRank(z),2);assert.equal(z.lv,3);assert.deepEqual(C.els(z),[k,'fire']);assert(C.formDexKey(z).endsWith('_2'));
 r.balls.push(f(k,2,4,['fire','ice']));z=C.fuse(r,0,1);assert.equal(C.formRank(z),3);assert.equal(z.lv,4);assert.deepEqual(C.els(z),[k,'fire','ice']);
 assert.equal(C.spec(z,C.derive(r)).formRank,3);assert(C.ballName(z).includes('形Ⅲ'));assert(C.ballDesc(z).includes(D.FORM_RANK_DESC[k][1]));assert.equal(C.formRank(JSON.parse(JSON.stringify(z))),3);
 assert(!C.canFuse(r,z,f(k,3)));assert(!C.canFuse(r,z,f(k,2)));assert(!C.canFuse(r,f(k,1),z));
 for(const order of [[1,2],[2,1]]){const mixed=run();mixed.balls=[f(k,order[0],3,['fire']),f(k,order[1],2,['fire','ice'])];assert(C.canFuse(mixed,...mixed.balls));const q=C.fuse(mixed,0,1);assert.equal(C.formRank(q),3);assert.equal(q.lv,3);assert.deepEqual(C.els(q),[k,'fire','ice']);assert.equal(mixed.balls.length,1);}
 const tooMany=f(k,2,2,['fire','ice','moon']);assert(!C.canFuse(r,tooMany,f(k,1,2,['star'])));
 const four=f(k,1,2,['fire','ice','moon']);assert(C.canFuse(r,four,f(k)));assert(C.canMat(r,four));assert(!C.canFuse(r,four,f(k,1,2,['star'])));assert.match(C.whyNot(r,four,f(k,1,2,['star'])),/最大4つ/);
 assert(!C.canFuse(r,f(k,1,1),f(k,1,2)));r.arts.push('scroll');assert(C.canFuse(r,f(k,1,1),f(k,1,2)));
}
const r=run();r.balls=[f('laser',2,3),C.mk('blade',3)];let z=C.fuse(r,0,1);assert.equal(z.e,C.evoOf('laser','blade'));assert.equal(C.formRank(z),2);r.balls.push(f('laser',2,3,['fire']));z=C.fuse(r,0,1);assert.equal(z.e,C.evoOf('laser','blade'));assert.deepEqual(C.els(z),['laser','blade','fire']);assert.equal(C.formRank(z),3);
r.balls=[f('quake',2,2,['seed','grav']),f('quake',2,4,['seed','ice'])];z=C.fuse(r,0,1);assert(C.jackpotKey(z));assert.equal(C.formRank(z),3);assert.equal(C.els(z).length,4);
assert.equal(C.formRank(C.workshopPreview(f('wave',3,2,['fire']),1,'ice',r)),3);
assert(!C.canFuse(r,C.mk('fire',2),C.mk('fire',2)));r.balls=[f('blade',1,2,['laser']),f('blade',1,2)];z=C.fuse(r,0,1);assert.equal(C.formBase(z),'blade');assert.equal(C.formRank(z),2);
r.balls=[C.mk('wave',2)];let mat=null;for(let i=0;i<5000&&!mat;i++)mat=C.cards(r,C.rng(i),5,{only:'ball',force:0}).find(c=>c.duplicate&&c.b==='wave');
assert(mat,'form material can appear as actual reward');assert.match(C.cardInfo(r,mat).tag,/形進化の素材/);C.apply(r,mat,{});assert.equal(r.balls.length,2);assert.equal(r.balls[0].lv,2);assert.equal(r.balls[1].lv,1);assert(!C.canFuse(r,...r.balls));let gr={};C.recordDamage(gr,C.ballStat(r.balls[1],1),30);for(let v=0;v<2;v++){C.mergeFightStats(r,{win:true,weaponStats:gr});assert(!C.canFuse(r,...r.balls));}C.mergeFightStats(r,{win:true,weaponStats:gr});assert(C.canFuse(r,...r.balls));r.balls=Array.from({length:C.slots(r)},()=>C.mk('wave',2));C.apply(r,mat,{});assert.equal(r.balls.length,C.slots(r));assert(r.balls.every(x=>x.lv===2));
r.balls=[f('aura',2,3,['fire'])];mat=null;for(let i=0;i<5000&&!mat;i++)mat=C.cards(r,C.rng(i),5,{only:'ball',force:0}).find(c=>c.duplicate&&c.b==='aura');assert(mat,'rank II colored form can receive basic material');C.apply(r,mat,{});assert.equal(C.formRank(r.balls[1]),1);let g2={};C.recordDamage(g2,C.ballStat(r.balls[1],1),30);for(let v=0;v<3;v++)C.mergeFightStats(r,{win:true,weaponStats:g2});assert.equal(C.formRank(C.fuse(r,0,1)),3);
console.log('OK 12 form ranks: acquisition, old saves, color union, limits, level, normal/recipe/jackpot/workshop compatibility');

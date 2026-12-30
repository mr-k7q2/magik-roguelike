'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data.js'),C=require('../docs/core.js');
const r=C.newRun('forest',41),P=C.derive(r),n=k=>C.mk(k,3);
function evo(i){const q=D.EVOS[i];return {b:q.a,c:q.b,x:q.els.slice(2),e:i,lv:3};}
function merge(a,b){assert(C.canFuse(r,a,b),C.whyNot(r,a,b));const z=C.fused(a,b);assert(C.fusionCount(z)<=C.MAXEL);return z;}
assert.equal(C.MAXEL,4);
// Same 4-slot limit on non-evolved compositions.
let plain=['fire','wave','moon','mirror'].map(n).reduce(merge);
assert.equal(plain.e,null);assert.equal(C.fusionCount(plain),4);assert(!C.canFuse(r,plain,n('poison')));
let z=evo(0);assert.equal(C.fusionCount(z),1);
for(const k of ['wind','star','moon'])z=merge(z,n(k));
assert.equal(C.fusionCount(z),4);assert.equal(C.els(z).length,5);assert(!C.canFuse(r,z,n('ice')));
assert.equal(C.ballDots(z).length,3);assert(Number.isFinite(C.spec(z,P).dmg));
// Plain shape + three independent evolution colors: each counts once, preserving all underlying power.
let w=n('wave');for(const i of [0,2,6])w=merge(w,evo(i));
assert.equal(C.formBase(w),'wave');assert.equal(C.fusionCount(w),4);assert.equal(C.els(w).length,7);
assert.deepEqual(C.evoIds(w),[0,2,6]);assert.equal(C.ballDots(w).length,3);assert(!C.canFuse(r,w,n('seed')));
const saved=JSON.parse(JSON.stringify(w));assert.deepEqual(C.spec(saved,P),C.spec(w,P));assert(C.spec(w,P).pool&&C.spec(w,P).chain>=2&&C.spec(w,P).freeze>0);
let rank2=merge(w,n('wave'));assert.equal(C.formRank(rank2),2);assert.deepEqual(C.evoIds(rank2),[0,2,6]);assert.equal(C.fusionCount(rank2),4);
assert.deepEqual(C.els(rank2),C.els(w));assert(C.spec(rank2,P).pool);
// One evolved shape + three evolution colors. Existing two-evo serialization remains valid.
let u=evo(0);for(const i of [2,6,13])u=merge(u,evo(i));
assert.deepEqual(C.evoIds(u),[0,2,6,13]);assert.equal(C.fusionCount(u),4);
assert.equal(C.ballDots(u).length,3);assert(C.spec(u,P).queen&&C.spec(u,P).pool);
assert.equal(C.ultKey(u),'u_0_2_6_13');assert(!C.canFuse(r,u,n('mirror')));
assert.equal(C.fusionCount(evo(49)),1); // 4-material Excalibur creates a fresh slot
let ex=['blade','star','thunder','rainbow'].map(n).reduce(merge);assert.equal(D.EVOS[ex.e].name,'エクスカリバー');assert.equal(C.fusionCount(ex),1);
ex=merge(ex,n('laser'));assert.equal(D.EVOS[ex.e].name,'黎明の聖剣');assert.equal(C.els(ex).length,5);assert.equal(C.fusionCount(ex),1);
for(const [i,q] of D.EVOS.entries()){
 const got=q.els.map(n).reduce(merge);assert.equal(got.e,i,q.name);assert.equal(C.fusionCount(got),1,q.name);
 assert.equal(C.ballDots(got).length,0,q.name);assert(Number.isFinite(C.spec(got,P).dmg),q.name);
}
console.log('OK: 121 recipes, 3 color slots after each named evolution, 4/5 ingredients, 3 evolved colors, multi-evo rank/save/DPS');

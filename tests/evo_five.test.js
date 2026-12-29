'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data'),C=require('../docs/core');
const recipes=[
 ['quake','bomb','eQuakeBlast','quake'],
 ['aura','seed','eBloomHalo','aura'],
 ['sat','blade','eBladeRing','sat'],
 ['wind','poison','eVenomMist','ball'],
 ['chain','vamp','eSoulChain','chain']
];
const r=C.newRun('forest',123),P=C.derive(r);
for(const [a,b,k,form] of recipes){
 const e=D.EVOS.findIndex(q=>q.k===k);assert(e>=22);assert.equal(D.EVOS.filter(q=>q.k===k).length,1);
 for(const [x,y] of [[a,b],[b,a]]){
  const l=[C.mk(x,3),C.mk(y,3)];assert(C.canFuse(r,...l));const z=C.fused(...l);assert.equal(z.e,e);
  assert.deepEqual(C.els(z),[a,b]);assert.equal(C.spec(z,P).form,form);assert(C.spec(z,P)[k]);assert.equal(C.ballImg(z),'evo_'+e);
  assert.equal(C.dexKey(z),'evo_'+e);assert.match(C.ballDesc(z),new RegExp(D.EVOS[e].desc));
 }
 const z=C.fused(C.mk(a,3),C.mk(b,3)),w=C.mk('wave',3);
 assert(C.canFuse(r,w,z));const rev=C.fused(w,z),sp=C.spec(rev,P);
 assert.equal(sp.form,'wave');assert(sp[k]);assert.equal(rev.e,e);assert.deepEqual(C.els(rev),['wave',a,b]);
 assert.deepEqual(C.spec(JSON.parse(JSON.stringify(rev)),P),sp);
 r.balls=[w,z];assert(C.fuse(r,0,1));assert.equal(r.balls.length,1);
 if(k==='eQuakeBlast')assert.equal(sp.boom,0);
 if(k==='eBloomHalo')assert.equal(sp.seed,0);
 if(k==='eSoulChain')assert.equal(sp.vamp,0);
}
console.log('OK 5 new actual recipes, canonical shape in both creation orders, evolved-as-color reverse fusion and saved spec');

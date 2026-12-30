'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data'),C=require('../docs/core');
const r=C.newRun('forest',19), mk=(k,fr=1)=>({...C.mk(k,3),fr});
const qi=D.EVOS.findIndex(q=>q.k==='queen'), queen={b:'bug',c:'poison',e:qi,lv:3};
const wave=mk('wave',2),P=C.derive(r);
assert(C.canFuse(r,wave,queen));assert(C.canFuse(r,queen,wave));
const forward=C.fused(queen,wave),reverse=C.fused(wave,queen);
assert.equal(C.ballName(forward),'波の虫の女王玉');
assert.deepEqual(C.els(forward),['bug','poison','wave']);
assert.equal(C.ballImg(forward),'evo_'+qi);assert(C.spec(forward,P).queen);
assert.deepEqual(C.els(reverse),['wave','bug','poison']);
assert.equal(C.ballName(reverse),'虫の女王の波・形Ⅱ');assert.equal(C.ballImg(reverse),'evoform_wave_2');
assert.equal(C.dexKey(reverse),C.dexKey(queen));assert.equal(C.ballDots(reverse).length,1);
assert(C.ballDesc(reverse).includes(D.BALLS.wave.desc)&&C.ballDesc(reverse).includes(D.EVOS[qi].desc));
const s=C.spec(reverse,P);assert.equal(s.form,'wave');assert.equal(s.formRank,2);
assert(s.bugP&&s.queen&&s.bug>=.7&&s.poison>0);assert.equal(s.wind,0);
const upgraded=C.fused(reverse,mk('fire'));
assert.deepEqual(C.els(upgraded),['wave','bug','poison','fire']);
assert.equal(C.formRank(upgraded),2);assert(C.spec(upgraded,P).bugP&&C.spec(upgraded,P).burn>0);
assert.deepEqual(C.workshopSlots(upgraded),[3,4]); const added=C.workshopPreview(upgraded,4,'moon',r);assert.equal(C.fusionCount(added),4);assert.equal(C.spec(added,P).form,'wave');
const changed=C.workshopPreview(upgraded,3,'moon',r);
assert(changed);assert.deepEqual(C.els(changed),['wave','bug','poison','moon']);assert(C.spec(changed,P).home>0);assert.equal(C.spec(changed,P).form,'wave');
const json=JSON.parse(JSON.stringify(changed));
assert.deepEqual(C.spec(json,P),C.spec(changed,P));
assert(C.canFuse(r,reverse,mk('wave',1)));
const rank3=C.fused(reverse,mk('wave',1));
assert.equal(C.formRank(rank3),3);assert(C.spec(rank3,P).bugP);assert.equal(C.spec(rank3,P).form,'wave');
assert(!C.canFuse(r,rank3,mk('wave',2)));
assert(!C.canFuse(r,reverse,mk('poison')));
// Actual fuse in selected order, including reverse array indices.
for(const [i,j] of [[0,1],[1,0]]){r.balls=[queen,wave];const z=C.fuse(r,i,j);assert.equal(r.balls.length,1);assert.equal(C.spec(z,P).form,i?'wave':'ball');assert(C.spec(z,P).bugP);}
// All evolution IDs can be used as one color slot, regardless of ingredients.
for(const [i,e] of D.EVOS.entries()){
 for(const k of D.ELS.filter(k=>!e.els.includes(k))){
   const material={b:e.els[0],c:e.els[1],e:i,lv:3};
   const shape=mk(k);
   assert(C.canFuse(r,shape,material));const z=C.fused(shape,material),q=C.spec(z,P);
   assert.equal(C.els(z)[0],k);assert(C.els(z).includes(k));assert(q.evo!=null&&C.fusionCount(z)<=C.MAXEL);
   assert(Object.values(q).every(v=>typeof v!=='number'||Number.isFinite(v)));
 }
}
console.log('OK reverse evolved color, image/name/dex/save/workshop, rank fusion, all compatible shapes/evolution colors');

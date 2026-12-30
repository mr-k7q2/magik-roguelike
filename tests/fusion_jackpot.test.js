'use strict';
const assert=require('node:assert/strict'), C=require('../docs/core.js'),D=require('../docs/data.js');
const clone=x=>JSON.parse(JSON.stringify(x)), make=(keys)=>{const r=C.newRun('forest',123);r.balls=keys.map(k=>C.mk(k,3));return r;};
for(const [k,j] of Object.entries(D.JACKPOTS)){
 for(const colors of [j.colors,[...j.colors].reverse()]){
  const r=make([j.base,...colors]);assert(C.fuse(r,0,1));assert(!r.balls[0].j);
  const p=C.fused(r.balls[0],r.balls[1]);assert(!p.j);assert.equal(C.jackpotMatch(p),k);assert(!C.jackpotOf(p));
  const a=C.fuse(r,0,1);assert.equal(a.j,k);assert.equal(a.e,null);assert.equal(a.b,j.base);assert.equal(a.lv,3);
  assert.deepEqual(C.els(a),[j.base,...colors]);assert.equal(C.ballName(a),j.name);assert(C.ballDesc(a).includes(j.desc));
  const s=C.spec(clone(a),C.derive(r));assert.equal(s.jackpot,k);assert.deepEqual(s.els,C.els(a));assert.equal(s.form,C.spec(C.mk(j.base),C.derive(r)).form);
  const extra=D.ELS.find(x=>!C.els(a).includes(x)&&C.evoSet([...C.els(a),x])<0);r.balls.push(C.mk(extra,6));
  const q=C.fuse(r,0,1);assert.equal(q.j,k);assert.equal(C.els(q).length,4);assert.equal(q.lv,6);assert(C.ballName(q).includes(j.name));
  const change=C.workshopPreview(a,1,extra);assert(change&&!change.j&&!C.spec(change,C.derive(r)).jackpot);
  const preserve=C.workshopPreview(q,3,D.ELS.find(c=>!C.els(q).includes(c)));assert(preserve&&preserve.j===k);
  const plain={...a};delete plain.j;assert(!C.spec(plain,C.derive(r)).jackpot);
  assert.equal(C.jackpotKey(clone(q)),'jackpot_'+k);
  r.balls.push(C.mk('barrier',3));assert(!C.canFuse(r,r.balls[0],r.balls[1]));
 }
 const reverse=make([j.colors[0],j.base,j.colors[1]]);C.fuse(reverse,0,1);assert(!C.fuse(reverse,0,1).j);
}
{const z=make(['tornado','ice','thunder','fire']);C.fuse(z,0,1);C.fuse(z,0,1);const v=C.fuse(z,0,1);assert.equal(D.EVOS[v.e].name,'天候機関');}
assert.equal(new Set(Object.values(D.JACKPOTS).map(q=>q.base)).size,Object.keys(D.JACKPOTS).length);
const r=make(['fire','bomb','thunder','pierce']);C.fuse(r,0,1);C.fuse(r,1,2);const u=C.fuse(r,0,1);assert(u.e2!==null&&!u.j&&C.spec(u,C.derive(r)).ult);
console.log('OK 6 deterministic jackpot recipes, valid attributes, persist, known preview and ordinary/ultimate intact');

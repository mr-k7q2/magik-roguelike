'use strict';
const assert=require('node:assert/strict'),D=require('../docs/data'),C=require('../docs/core');
for(const k of ['rainbow','accel']){
 const q=D.BALLS[k];assert(q.detail&&q.detail.length>q.desc.length);
 assert(!/[（(]|図形|進行/.test(q.desc));assert(!/図形|進行/.test(q.detail));
 for(const word of ['0.4秒','0.15秒','雷撃','1体、2体、4体','最大8段階'])assert(q.detail.includes(word),`${k}: missing ${word}`);
}
assert.equal(D.BALLS.rainbow.desc,'壁や敵で跳ね返るたびに威力が上がる');
assert.equal(D.BALLS.accel.desc,'壁や敵で跳ね返るたびに玉が速くなる');
assert(D.BALLS.rainbow.detail.includes('最大2.6倍'));assert(D.BALLS.rainbow.detail.includes('3.4倍'));
assert(D.BALLS.accel.detail.includes('最大2倍'));assert(D.BALLS.accel.detail.includes('最大1.5倍'));
const run=C.newRun('forest',17,false),P=C.derive(run);
for(let L=1;L<=6;L++){
 const r=C.spec(C.mk('rainbow',L,run),P),a=C.spec(C.mk('accel',L,run),P);
 assert(Math.abs(r.grow-(.13+.03*L))<1e-9);assert(Math.abs(a.accel-(.08+.02*L))<1e-9);
}
assert(D.EVOS[74].desc.includes('0.72秒後'));assert(D.EVOS[74].desc.includes('毒状態の敵には威力が上がる'));assert(D.EVOS[81].desc.includes('追加ダメージを2回'));
console.log('OK concise rainbow/accel labels, precise dedicated detail text, real level-dependent stats and corrected evolution triggers.');

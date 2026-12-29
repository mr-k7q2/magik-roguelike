'use strict';
const C=require('../docs/core.js'),D=require('../docs/data.js'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const expected={echo:'combo100',clock:'nodmg',deflect:'rift_win',comet:'w_volcano',seal:'asc_level_3',resonance:'jackpot'};assert.deepEqual(D.BALL_UNLOCKS,expected);
assert.equal(D.ELS.length,34);assert.equal(D.ELS.filter(k=>!D.BALL_UNLOCKS[k]).length,28);
const flags={echo:'echoStrike',clock:'orbClock',deflect:'orbDeflect',comet:'orbComet',seal:'orbSeal',resonance:'orbResonance'};
for(const [k,flag] of Object.entries(flags)){
 const r=C.newRun('forest',1); const old=JSON.parse(JSON.stringify(r)); delete old.unlockedBalls;
 const card={k:'ball',b:k,n:1,r:0};C.apply(old,card);assert(!old.balls.length,'legacy cannot acquire '+k);
 r.unlockedBalls=[k];C.apply(r,card);assert.equal(r.balls[0].b,k);
 const b=r.balls[0];b.lv=3;const s=C.spec(b,C.derive(r));assert(s[flag]);assert.equal(s.form,'ball');assert(C.ballDesc(b).includes(D.BALLS[k].desc));
 r.balls=[C.mk('wave',3),b];const z=C.fuse(r,0,1);assert(z&&C.spec(z,C.derive(r))[flag]&&C.spec(z,C.derive(r)).form==='wave');
 if(k==='comet'){assert(C.ballDesc(z).includes('命中するほど威力上昇'));assert(!C.ballDesc(z).includes('反射するほど加速'));assert.equal(C.ballDesc(b),'反射するほど加速・強化（最大5回）');}
 assert.deepEqual(C.els(z),['wave',k]);assert(D.UNLOCKABLE_BALLS[k]);
 const im=path.join(__dirname,'../docs/assets/b_'+k+'.webp');assert(fs.existsSync(im)||process.env.ALLOW_PENDING_ORB_ART==='1','missing final sprite '+k);
}
// The companion progression branch supplies the authoritative availableBalls and snapshot.
if(C.availableBalls && C.unlockedBallIds){
 const r=C.newRun('forest',1);
 for(let seed=0;seed<150;seed++) for(const opt of [{},{only:'ball'},{min:1},{force:0}]){
  assert(C.cards(r,C.rng(seed),3,opt).every(q=>q.k!=='ball'||!D.BALL_UNLOCKS[q.b]));
 }
 r.unlockedBalls=['echo'];assert(C.availableBalls(r).includes('echo'));assert(!C.availableBalls(r).includes('clock'));
 assert(Array.from({length:150},(_,i)=>C.cards(r,C.rng(i),3,{only:'ball'})).flat().some(q=>q.k==='ball'&&q.b==='echo'));
}
console.log('OK six new orb IDs, unlock mapping, old pool size, apply gate, fusion/spec/asset checks');

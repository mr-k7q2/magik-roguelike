'use strict';
const assert=require('node:assert/strict'),C=require('../docs/core.js'),D=require('../docs/data.js');
const mk=(k,l=2)=>C.mk(k,l);
const r=C.newRun('forest',101);
r.balls=[{b:'blade',c:'star',x:['thunder'],e:null,lv:3},mk('fire',1)];
const old=C.cards(r,C.rng(44),C.ascRewardCount(r));assert.equal(old.length,3);
const seen=new Set(),levels=new Set();
for(let k=0;k<200;k++){
 const a=C.rewardMaterialCards(r,C.rng(k));assert.equal(a.length,4);assert(a.every(c=>['ball','up'].includes(c.k)&&c.material&&c.r<=1));
 assert.equal(new Set(a.map(c=>c.k==='ball'?c.b:'up'+c.i)).size,a.length);
 assert(a.every(c=>C.materialRewardLegal(r,c)));
 for(const c of a)if(c.k==='ball'){seen.add(c.b);if(!r.balls.some(b=>b.b===c.b))levels.add(c.n);}
 assert.deepEqual(a,C.rewardMaterialCards(r,C.rng(k)));
}
assert(levels.has(1)&&levels.has(2));assert(seen.has('rainbow')&&seen.has('fire'), 'recipe completions and broad pool remain possible');
let a=C.rewardMaterialCards(r,C.rng(44));let c=a.find(c=>c.k==='ball'&&!r.balls.some(b=>b.b===c.b));
const len=r.balls.length;C.apply(r,c,{});assert.equal(r.balls.length,len+1);assert.equal(r.balls.at(-1).lv,c.n);
r.balls=[mk('fire',6),mk('ice',6),mk('moon',6),mk('star',6),mk('wind',6),mk('mirror',6)];
a=C.rewardMaterialCards(r,C.rng(9));assert.equal(a.length,4);assert(a.every(c=>!C.materialRewardLegal(r,c)), 'full inventory cannot take new material without fusion');
assert(C.fuse(r,0,1));assert(a.some(c=>C.materialRewardLegal(r,c)), 'saved options become available when slot freed');
r.balls=[{b:'fire',c:'bomb',e:0,lv:2}];a=C.rewardMaterialCards(r,C.rng(1));c=a.find(c=>c.k==='up');assert(c);assert(C.materialRewardLegal(r,c));r.balls[0]=mk('ice',2);assert(!C.materialRewardLegal(r,c));
r.unlockedBalls=[];for(let k=0;k<100;k++)assert(C.rewardMaterialCards(r,C.rng(k)).filter(c=>c.k==='ball').every(c=>!D.BALL_UNLOCKS[c.b]));
console.log('OK material reward 4 choices, deterministic recipe weighting, mostly Lv1 fresh, rare Lv2 / Lv+1 upgrade, capacity, locks, stale target');

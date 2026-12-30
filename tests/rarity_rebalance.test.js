'use strict';
const assert=require('node:assert/strict'),C=require('../docs/core'),D=require('../docs/data');
const N=50000, near=(v,t,e=.008)=>assert(Math.abs(v-t)<e,JSON.stringify({v,t,e}));
const count=(f,n=N)=>{const counts=[0,0,0,0];const R=C.rng(22771);for(let i=0;i<n;i++)counts[f(R)]++;return counts.map(v=>v/n)};
const oldBoss=.153*(1+.5*2+1)/(.46*(1+.5*1.6+1)+.153*(1+.5*2+1));
const boss=count(R=>C.rollBossRar(R));near(boss[3],.09,.005);assert.equal(boss[1],0);assert.equal(boss[0],0);
assert.equal(C.rollBossRar(()=>.01,2,2),2);assert.equal(C.rollBossRar(()=>.9,3,3),3);
const run=C.newRun('forest',19);run.char='';run.balls=[C.mk('fire',3)];
const initial=C.derive(run), eligible=Object.keys(D.ARTS).filter(k=>!D.ARTS[k].sp&&C.artifactUnlocked(run,k)), tier=i=>eligible.filter(k=>D.ARTS[k].r===i);
assert.deepEqual([tier(1).length,tier(2).length,tier(3).length],[18,20,7]);
const sample=(owned,min=1,max=3)=>{const r={...run,arts:owned};return count(R=>C.artCard(r,R,new Set(),max,min).r);};
const base=sample([]), rareOwned=sample(tier(1)), partial=sample([...tier(1).slice(0,12),...tier(2).slice(0,10)]), epicOnly=sample([],2,3);
near(base[1],108/175);near(base[2],60/175);near(base[3],7/175,.004);
for(const m of [rareOwned,partial,epicOnly])near(m[3],.04,.004);
near(epicOnly[2],.96,.004);assert.equal(epicOnly[1],0);
assert.equal(C.artCard({...run,arts:[...tier(1),...tier(2)]},()=>.99,new Set()).r,3);
assert.equal(C.artCard({...run,arts:eligible},()=>.1,new Set()),null);
const fixed=C.artCard(run,()=>.5,new Set(),3,3);assert.equal(fixed.r,3);
for(let i=0;i<100;i++){const R=C.rng(i),r={...run,arts:['hmark']};const picks=C.eliteArtCards(r,R);assert.equal(picks[0].r,3);assert.equal(new Set(picks.map(c=>c.a)).size,picks.length);assert(picks.every(c=>!D.ARTS[c.a].sp&&!r.arts.includes(c.a)));}
let any=0,visible=0,total=0;const R=C.rng(8821);for(let i=0;i<20000;i++){const c=C.cards(run,R,3,{boss:true,min:2,boost:1,luck:initial.luck+.5});assert(c.every(x=>x.r>=2&&x.r<=3));visible+=c.filter(x=>x.r===3).length;total+=c.length;if(c.some(x=>x.r===3))any++;}
for(let i=0;i<500;i++){const R=C.rng(i),r={...run,arts:[...tier(1).slice(0,10)]};const used=new Set(),cards=[];for(let k=0;k<5;k++){const c=C.artCard(r,R,used);assert(c);cards.push(c);}assert.equal(new Set(cards.map(c=>c.a)).size,5);assert(cards.every(c=>!r.arts.includes(c.a)));const a=C.cards(run,C.rng(i),3,{boss:true,min:2,force:3});assert(a.every(c=>c.r===3));}
console.log(JSON.stringify({samples:N,bossRawBefore:oldBoss,bossRawAfter:boss[3],bossAnyOfThreeBefore:1-(1-oldBoss)**3,bossAnyOfThreeAfter:1-.91**3,visibleBossLegendPerCard:visible/total,visibleBossAnyOfThree:any/20000,artifactDefault:base,artifactAfterAllRareOwned:rareOwned,artifactPartialInventory:partial,artifactEpicPlus:epicOnly},null,2));
console.log('PASS fixed rarity masses, inventory-independent Legend cap, distinct draws, forced legendary, exhausted tier fallback, ordinary tier bounds');

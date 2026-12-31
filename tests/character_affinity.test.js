'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),D=require('../docs/data'),C=require('../docs/core');
const close=(a,b,msg)=>assert(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(a),Math.abs(b)),msg+': '+a+' != '+b);
assert.deepEqual(D.AFFINITY_RATES,{superGood:1.25,good:1.1,superPoor:.75,poor:.9});
let samples=0;
for(const c of D.CHARS)for(const mode of c.id==='ion'?['normal','power']:['normal']){
 const a=C.characterAffinity(c.id,mode), run=C.newRun('forest',17);run.char=c.id;run.ionMode=mode;
 assert.equal(a.good.length,4);assert.equal(a.poor.length,4);const rated=[a.superGood,...a.good,a.superPoor,...a.poor];
 assert.equal(new Set(rated).size,10);assert(rated.every(k=>D.ELS.includes(k)));
 const p=C.derive(run), orig=JSON.stringify(p), rate=k=>k===a.superGood?1.25:a.good.includes(k)?1.1:k===a.superPoor?.75:a.poor.includes(k)?.9:1;
 for(const ball of [...D.ELS.map(k=>C.mk(k,5)),...D.EVOS.map((e,i)=>({b:e.els[0],e:i,lv:5})),{b:a.superGood,c:a.good[0],x:[a.good[1],a.superPoor],e:null,lv:5},{b:a.superGood,c:a.good[0],x:[a.good[0]],e:null,lv:4}]){
   const l=[...new Set(C.els(ball))],m=l.reduce((x,k)=>x*rate(k),1);
   const q=C.weaponAffinity(ball,c.id,mode);close(q.multiplier,m,'calculated multiplier');assert.equal(q.entries.length,l.length);
   const s=C.spec(ball,p),neutral=C.spec(ball,{...p,trait:'affinity-test-neutral'});
   const ion=c.id==='ion'?1+.08*Math.min(3,Math.max(0,C.els(ball).length-1)):1;
   close(s.dmg,neutral.dmg*m*ion,c.id+' damage '+l);close(s.poison,neutral.poison*m,'poison');close(s.burn,neutral.burn*m,'burn');
   assert.deepEqual({...s,dmg:neutral.dmg,burn:neutral.burn,poison:neutral.poison},neutral,'other spec fields unchanged');
   if(m===1&&ion===1)assert.deepEqual(s,neutral,'neutral bit identical');
   assert.equal(JSON.stringify(p),orig,'P and independent bomb unchanged');
   samples++;
 }
 const first=C.mk(a.superGood,3),second=C.mk(a.good[0],3);run.balls=[first,second];const fused=C.fuse(run,0,1);
 assert(fused);close(C.weaponAffinity(fused,c.id,mode).multiplier,1.375,'real fuse');
}
assert.notDeepEqual(C.characterAffinity('ion','normal'),C.characterAffinity('ion','power'));
assert.equal(C.weaponAffinity(C.mk('split'),undefined).multiplier,1);
const ui=fs.readFileSync(require.resolve('../docs/ui'),'utf8');
const ctx={C,D,run:{char:''},img:k=>'<img src="'+k+'">'};vm.createContext(ctx);
vm.runInContext(ui.slice(ui.indexOf('const affinityName='),ui.indexOf('function charPick('))+';globalThis.affinityUI={affinityBadge,charAffinityText,orbAffinityDetail};',ctx);
const {affinityBadge,charAffinityText,orbAffinityDetail}=ctx.affinityUI;
const ball={b:'split',c:'rainbow',x:[],e:null,lv:4};
assert.match(affinityBadge(ball),/相性・威力137\.5%/);assert.match(affinityBadge(C.mk('ice')),/威力100%/);
assert.match(affinityBadge(C.mk('virus')),/威力75%/);
assert.match(orbAffinityDetail(ball),/125% × .*110%/);assert.match(charAffinityText(''),/超得意/);
assert(ui.includes('affinityBadge(affinityOrb)')&&ui.includes('affinityBadge(z)')&&ui.includes('fold(charAffinityText'));
console.log('OK '+samples+' physical weapon specs across 11 forms, all original/evolved orb recipes, synthesis, duplicate rule, unaffected damage-independent properties, exact selection/fusion label');

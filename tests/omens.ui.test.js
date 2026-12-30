'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../docs/data.js'),C=require('../docs/core.js'),src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x)),noop=()=>{},close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} !== ${b}`);
const allMeta={c:Object.fromEntries(Object.values(D.OMENS).map(q=>[q.key,D.ACH.find(a=>a.k===q.key).need[q.tier-1]])),perks:[],tut:true};
assert.equal(C.unlockedOmens(allMeta).length,33);
for(const [id,q] of Object.entries(D.OMENS)){
 assert(fs.existsSync('docs/assets/'+q.img+'.webp'));assert(!Object.hasOwn(q,'bad')); const a=D.ACH.find(a=>a.k===q.key),n=a.need[q.tier-1];
 assert(!C.unlockedOmens({c:{[q.key]:n-1}}).includes(id));assert(C.unlockedOmens({c:{[q.key]:n}}).includes(id));
 assert(C.rewardUnlocks(q.key,q.tier-1,q.tier).some(x=>x.id===id));
 assert(!C.rewardUnlocks(q.key,q.tier,q.tier+1).some(x=>x.id===id));
 const r=C.configureRun(C.newRun('forest',11),{c:{[q.key]:n}},false);r.char=''; assert.deepEqual(C.omenDeal(r),[id]); assert(C.chooseOmen(r,id)); assert(!C.chooseOmen(r,id));
 const base=C.newRun('forest',11),P=C.derive(r),b=C.derive(base);
 switch(id){
 case 'twin':assert.equal(C.initialBallCount(r),2);close(P.atk,b.atk);break;
 case 'focus':assert(C.initialBallChoices(r).every(c=>c.n===3));assert.equal(P.maxHp,b.maxHp);break;
 case 'blast':close(P.bpow,b.bpow*1.25);close(P.atk,b.atk);assert.equal(P.bombs,b.bombs+1);break;
 case 'trader':assert.equal(r.gold,base.gold+70);assert.equal(C.shopPrice(100,r),100);break;
 case 'spectrum':close(P.spd,b.spd);r.balls=[C.mk('fire'),C.mk('ice'),C.mk('poison')];close(C.derive(r).atk,b.atk*1.09);close(C.derive(r).spd,b.spd);break;
 case 'solitary':close(P.atk,b.atk*1.25);assert.equal(P.maxHp,b.maxHp);r.balls=[C.mk('fire'),C.mk('ice'),C.mk('poison')];close(C.derive(r).atk,b.atk);break;
 case 'supplies':assert.equal(r.arts.length,1);assert.equal(D.ARTS[r.arts[0]].r,1);assert.equal(r.gold,base.gold);break;
 case 'herbal':close(P.spd,b.spd);assert.deepEqual(r.items,[{p:'heal'}]);assert.deepEqual(r.known,['heal']);close(P.atk,b.atk*1.08);r.items=[];close(C.derive(r).atk,b.atk);break;
 }
}
for(let seed=0;seed<500;seed++){
 const r=C.configureRun(C.newRun('forest',seed),clone(allMeta),false);r.char='';
 const q=C.omenDeal(r);assert.equal(q.length,3);assert.equal(new Set(q).size,3);assert.deepEqual(q,C.omenDeal(clone(r)));
 assert(!C.chooseOmen(r,'locked')); assert(!C.chooseOmen(r,'all')); if(q.includes('twin')){assert(C.chooseOmen(r,'twin'));const a=C.initialBallChoices(r);assert(a.every(x=>C.availableBalls(r).includes(x.b)));assert(C.chooseInitialBall(r,a[0].b));const t=clone(r),b=C.initialBallChoices(t);assert.equal(t.phase,'start');assert.equal(b.length,3);assert(b.every(x=>!a.some(y=>y.b===x.b)));assert(C.chooseInitialBall(t,b[0].b));assert.equal(t.balls.length,2);assert.equal(t.phase,'map');assert(!C.chooseInitialBall(t,b[1].b));}
}
const legacy=C.newRun('forest',4);legacy.char='';C.migrateRun(legacy,clone(allMeta));assert.equal(C.omenDeal(legacy).length,0);
const oldSnap=C.configureRun(C.newRun('forest',4),{c:{}},false);oldSnap.char='';delete oldSnap.unlockedOmens;assert(!C.migrateRun(oldSnap,clone(allMeta)));assert.equal(C.omenDeal(oldSnap).length,0);
console.log('OK 33 achievement gates, existing eight mechanical effects, 500 seeded deals, twin non-overlap and old-run migration');
// Real title -> course -> character -> contract -> ball handlers, persisted localStorage with reload and failures.
const mem=new Map();let fail=false;
function boot(dev=false){
 const els=new Map(),events=new Map(),handlers=new Map();
 const el=()=>({innerHTML:'',hidden:true,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},querySelectorAll:()=>[],querySelector:()=>null,append:noop,addEventListener(k,f){this['ev_'+k]=f;},click(){(this.onclick||this.ev_click||noop)({target:this});}});
 const getElementById=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k);};
 const screen=getElementById('screen');screen.firstChild=el();screen.querySelector=q=>q==='.mapscroll'?el():null;
 const sel=q=>{let vals=[];const s=screen.innerHTML;if(q==='.diff .seg button')vals=[...s.matchAll(/data-h="([01])"/g)].map(m=>['h',m[1]]);else if(q==='.course:not(.lock)')vals=[...s.matchAll(/data-c="([^"]+)"/g)].map(m=>['c',m[1]]);else if(q==='.chr:not(:disabled)')vals=[...s.matchAll(/<button class="chr[^"]*"[^>]*data-ch="([^"]*)"/g)].filter(m=>!m[0].includes('disabled')).map(m=>['ch',m[1]]);else if(q==='[data-omen]')vals=[...s.matchAll(/data-omen="([^"]+)"/g)].map(m=>['omen',m[1]]);else if(q==='.card')vals=[...s.matchAll(/<button class="card /g)].map((m,i)=>['index',String(i)]);else if(q==='.cards .btn')vals=[...s.matchAll(/<button class="btn(?: need)?"[^>]*>/g)].map((m,i)=>['index',String(i)]);else return [];
 return vals.map(([k,v])=>{const e=el();e.dataset[k]=v;handlers.set(q+':'+v,e);return e;});};
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const ctx={C,D,Image:class{set src(v){}decode(){return Promise.resolve();}},document:{getElementById,querySelectorAll:sel,querySelector:()=>null,addEventListener:noop,createElement:el,body:el(),title:''},localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(fail&&k==='mahoudama.run')throw Error('quota');mem.set(k,v);},removeItem:k=>mem.delete(k)},location:{search:dev?'?dev=1&debug':'?debug'},addEventListener:noop,removeEventListener:noop,matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,SFX:{vol:noop,play:noop},MUS:stub(),ADAPT:stub(),FX:stub(),RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},Battle:{active:false},setTimeout:noop,console};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 return {ui:ctx.__g.UI,screen:()=>screen.innerHTML,click:k=>getElementById(k).click(),on:(s,k)=>{assert(handlers.has(s+':'+k),s+':'+k);handlers.get(s+':'+k).click();}};
}
const reset=c=>{mem.clear();mem.set('mahoudama.meta',JSON.stringify({c,tut:true,perks:[]}));mem.set('mahoudama.set',JSON.stringify({instant:true,soft:true}));};
const start=b=>{b.click('nw');b.on('.course:not(.lock)','forest');b.on('.chr:not(:disabled)','');};
reset({w_forest:1});let b=boot();start(b);assert.match(b.screen(),/旅の契約/);assert.match(b.screen(),/双星の誓い/);assert(!b.screen().includes('代償'));assert(!b.screen().includes('gb bad'));
fail=true;b.on('[data-omen]','twin');assert(!C.omenChosen(b.ui.run));fail=false;
b.on('[data-omen]','twin');assert.match(b.screen(),/最初の玉 1 \/ 2/);const first=C.initialBallChoices(b.ui.run).map(c=>c.b);
b=boot();b.click('go');assert.deepEqual(C.initialBallChoices(b.ui.run).map(c=>c.b),first);b.on('.card','0');assert.match(b.screen(),/最初の玉 2 \/ 2/);
const saved=JSON.parse(mem.get('mahoudama.run'));assert.equal(saved.balls.length,1);const second=C.initialBallChoices(b.ui.run).map(c=>c.b);
for(let j=0;j<3;j++){b=boot();b.click('go');assert.match(b.screen(),/最初の玉 2 \/ 2/);assert.deepEqual(C.initialBallChoices(b.ui.run).map(c=>c.b),second);assert.equal(b.ui.run.balls.length,1);}
b.on('.card','0');assert.equal(b.ui.run.phase,'map');assert.equal(b.ui.run.balls.length,2);assert.match(b.screen(),/契約：双星の誓い/);b=boot();b.click('go');assert.equal(b.ui.run.balls.length,2);
reset({visit_shop:10});b=boot();start(b);const gold=b.ui.run.gold;b.on('[data-omen]','trader');assert.equal(b.ui.run.gold,gold+70);
for(let j=0;j<3;j++){b=boot();b.click('go');assert.equal(b.ui.run.gold,gold+70);assert.match(b.screen(),/最初の玉を選ぶ/);}
b.on('.card','0');assert.equal(b.ui.run.balls.length,1);assert.equal(b.ui.run.gold,gold+70);
// Only awakened Ion can take all. Young Ion uses the ordinary clear-based cap.
reset({w_forest:1,visit_shop:10,fuse:1,w_overworld:1});b=boot();b.click('nw');b.on('.course:not(.lock)','forest');b.click('ionPower');b.on('.chr:not(:disabled)','ion');assert.match(b.screen(),/すべての契約で出発/);const before=b.ui.run.gold;b.click('allOmens');assert(C.omenHas(b.ui.run,'twin'));assert(C.omenHas(b.ui.run,'trader'));assert.equal(b.ui.run.gold,before+70);b=boot();b.click('go');assert.equal(b.ui.run.gold,before+70);assert.match(b.screen(),/最初の玉 1 \/ 2/);
reset({w_forest:1,visit_shop:10,fuse:1,w_overworld:1});b=boot();b.click('nw');b.on('.course:not(.lock)','forest');b.click('ionNormal');b.on('.chr:not(:disabled)','ion');assert(!b.screen().includes('allOmens'));assert.match(b.screen(),/契約 1 \/ 3/);b.on('[data-omen]','twin');assert.deepEqual(C.activeOmens(b.ui.run),['twin']);assert.match(b.screen(),/契約 2 \/ 3/);b.click('skipOmen');assert.match(b.screen(),/最初の玉 1 \/ 2/);
for(const c of D.CHARS){for(const mode of c.id==='ion'?['normal','power']:['normal']) {const run=C.configureRun(C.newRun('forest',33),clone(allMeta),false);run.char=c.id;run.ionMode=mode;const all=C.ionPower(run);const opts=C.omenDeal(run);assert.equal(opts.length,all?33:3);assert.equal(C.chooseOmen(run,'all'),all);if(all){assert.equal(C.activeOmens(run).length,33);assert(C.omenHas(run,'trader'));}else{assert(C.chooseOmen(run,opts[0]));assert.equal(C.activeOmens(run).length,1);}}}
const silence=C.configureRun(C.newRun('forest',19,true),clone(allMeta),false);silence.char='ion';silence.ionMode='power';silence.ascension=['silence'];assert.equal(C.omenDeal(silence).length,0);
reset({w_forest:1});b=boot();start(b);b.click('skipOmen');assert(C.omenChosen(b.ui.run));assert.equal(C.activeOmens(b.ui.run).length,0);b=boot();b.click('go');assert.match(b.screen(),/最初の玉を選ぶ/);
reset({});b=boot();start(b);assert.match(b.screen(),/最初の玉を選ぶ/);assert(!b.screen().includes('旅の契約'));b.on('.card','0');assert.equal(b.ui.run.balls.length,1);
reset({w_forest:1});mem.set('mahoudama.run',JSON.stringify(legacy));b=boot();b.click('go');assert.match(b.screen(),/最初の玉を選ぶ/);
b.ui.title();b.click('ac');assert.match(b.screen(),/双星の誓い/);assert.match(b.screen(),/旅の契約 1\/33/);b.click('omenDex');assert.match(b.screen(),/双星の誓い/);assert(!b.screen().includes('未解放'));assert(!b.screen().includes('class="dx no"'));
console.log('OK real title/routing/reload: twin choice, first and second ball, repeated reload, saved map, trader one-time gold, skip, new players and legacy start, achievements and codex');

// Developer mode has all contracts in its candidate pool; normal progress stays unchanged.
reset({});mem.set('mahoudama.dev.opt',JSON.stringify({omen:'trader'}));b=boot(true);start(b);assert.equal(b.ui.run.unlockedOmens.length,33);assert.equal(C.omenDeal(b.ui.run).length,3);assert.equal(C.omenDeal(b.ui.run)[0],'trader');assert.match(b.screen(),/旅商人の証書/);assert(!mem.has('mahoudama.run'));assert.equal(C.unlockedOmens(JSON.parse(mem.get('mahoudama.meta'))).length,0);
console.log('OK DEV full pool and forced candidate isolated from normal save');


// User's progressive reveal: hard-mode button shows ascension immediately below the difficulty selector.
reset({w_space:1});const m=JSON.parse(mem.get('mahoudama.meta'));m.ascension=['hp','bullet'];mem.set('mahoudama.meta',JSON.stringify(m));b=boot();b.click('nw');
assert(!b.screen().includes('id="ascOpen"'));b.on('.diff .seg button','1');let page=b.screen();assert(page.includes('id="ascOpen"'));assert(page.indexOf('class="diff"')<page.indexOf('id="ascOpen"'));assert(page.indexOf('id="ascOpen"')<page.indexOf('class="courses"'));assert.match(page,/アセンション 4pt/);
b.on('.diff .seg button','0');assert(!b.screen().includes('id="ascOpen"'));b.on('.course:not(.lock)','forest');assert.equal(b.ui.run.hard,false);assert.equal(b.ui.run.ascension.length,0);assert.equal(C.ascPts(b.ui.meta.ascension),4);
reset({w_space:1});mem.set('mahoudama.meta',JSON.stringify(m));b=boot();b.click('nw');b.on('.diff .seg button','1');b.on('.course:not(.lock)','forest');assert(b.ui.run.hard);assert.equal(C.ascPts(b.ui.run.ascension),4);
// No hidden characters in the chooser: no disabled portraits, names, abilities, or bomb spoilers.
for(const c of [{},{w_space:1},{w_space:1,boss_mirror_1:1},{w_space:1,w_mirror:1},{w_space:1,w_mirror:1,w_overworld:1}]){
 reset(c);b=boot();b.click('nw');b.on('.course:not(.lock)','forest');const h=b.screen();
 const want=D.CHARS.filter(q=>C.charUnlocked(b.ui.meta,q.id));assert.deepEqual([...h.matchAll(/data-ch="([^"]*)"/g)].map(q=>q[1]),want.map(q=>q.id));assert(!h.includes('解放条件'));assert(!h.includes('locked-char'));
 for(const q of D.CHARS.filter(q=>!C.charUnlocked(b.ui.meta,q.id))){assert(!h.includes(q.name));assert(!h.includes('assets/'+D.heroImg(q.id)+'.webp'));}
 b.ui.title();b.click('ac');const ac=b.screen();assert(!ac.includes('id="ascOpen"'));for(const q of D.CHARS.filter(q=>!C.charUnlocked(b.ui.meta,q.id))){assert(!ac.includes(q.name+'の旅路'));assert(!ac.includes(q.name+'の伝説'));assert(!ac.includes('assets/'+D.heroImg(q.id)+'.webp'));}
}
console.log('OK actual mode toggle, hidden ascension on normal, preserved saved trials, and character spoiler gating across story unlock stages');


// Old chosen contract is migrated exactly once, and never creates a new benefit twice.
for(const [id,hp,cost] of [['focus',42,8],['solitary',42,5]]){
 const r=C.newRun('forest',12);r.char='';r.omen=id;r.hp=hp;r.phase='map';assert(C.upgradeOmenRewards(r));assert.equal(r.hp,hp+cost);const saved=clone(r);assert(!C.upgradeOmenRewards(saved));assert.equal(saved.hp,hp+cost);
}
const oldSupply=C.newRun('forest',14,true);oldSupply.omen='supplies';oldSupply.phase='map';oldSupply.gold=20;oldSupply.arts=['boots'];oldSupply.ascension=['poor'];assert(C.upgradeOmenRewards(oldSupply));assert.equal(oldSupply.gold,30);assert.deepEqual(oldSupply.arts,['boots']);assert(!C.upgradeOmenRewards(oldSupply));assert.equal(oldSupply.gold,30);
console.log('OK benefit-only pacts and one-time migration of preexisting HP and supply costs');
reset({});const oldChoice=C.newRun('forest',9);oldChoice.omen='focus';oldChoice.char='';oldChoice.phase='map';oldChoice.balls=[C.mk('fire',3)];oldChoice.hp=42;mem.set('mahoudama.run',JSON.stringify(oldChoice));b=boot();assert.equal(b.ui.run.hp,50);assert.equal(b.ui.run.omenVersion,2);b=boot();assert.equal(b.ui.run.hp,50);
console.log('OK resume and repeated reload remove old HP penalty exactly once');
// Full real title path: awakened Ion's list remains 33 actual cards with unique
// names; saved choice remains all 33 after reload and shape offers survive.
reset({...allMeta.c,w_overworld:1});b=boot();b.click('nw');b.on('.course:not(.lock)','forest');b.click('ionPower');b.on('.chr:not(:disabled)','ion');
assert.equal((b.screen().match(/class="omen-card"/g)||[]).length,33);for(const q of Object.values(D.OMENS))assert(b.screen().includes(q.name));
b.click('allOmens');assert.equal(C.activeOmens(b.ui.run).length,33);assert.equal(C.initialBallChoices(b.ui.run).length,4);assert(b.ui.run.items.length<=C.itemMax(b.ui.run));const savedAll=clone(b.ui.run);
b=boot();b.click('go');assert.deepEqual(C.activeOmens(b.ui.run),C.activeOmens(savedAll));assert.equal(b.ui.run.gold,savedAll.gold);assert.deepEqual(clone(b.ui.run.items),savedAll.items);
b.on('.card','3');b=boot();b.click('go');assert.equal(b.ui.run.balls.length,1);assert.equal(C.initialBallChoices(b.ui.run).length,4);b.on('.card','3');assert.equal(b.ui.run.balls.length,2);assert.equal(b.ui.run.phase,'map');
console.log('OK 33-card real UI, awakened Ion all, two distinct shape candidates and saved gifts through reload');

// Clear-based snapshot, fresh offers each round and no repeated grant.
// All 33 unlocked for stress testing; no course/character changes during the choice.
for(const [clear,cap] of [[{},1],[{w_mirror:1},2],[{w_overworld:1},3],[{h_overworld:1},3]]){
 for(let seed=0;seed<100;seed++){
  const m=clone({...allMeta,c:{...allMeta.c,...clear}}),r=C.configureRun(C.newRun('forest',seed),m,false);r.char='';
  assert.equal(r.omenLimit,cap);assert.equal(C.omenLimitFor(m),cap);assert.equal(C.omenLimit(r),cap);
  // Profile changes cannot widen an existing run's snapshot.
  m.c.w_overworld=1;assert.equal(C.omenLimit(r),cap);
  let prior=[],picked=[];
  for(let i=0;i<cap;i++){
   const opts=C.omenDeal(r);assert.equal(opts.length,3);assert(opts.every(k=>!picked.includes(k)&&!prior.includes(k)));
   assert.deepEqual(C.omenDeal(clone(r)),opts);assert(!C.chooseInitialBall(r,C.initialBallChoices(r)[0].b));
   const id=opts[0];assert(C.chooseOmen(r,id));picked.push(id);prior=opts;assert.deepEqual(C.activeOmens(r),picked);
   assert(!C.chooseOmen(r,id));assert.equal(C.omenChosen(r),i===cap-1);
  }
  assert.equal(C.omenDeal(r).length,0);assert(C.chooseInitialBall(r,C.initialBallChoices(r)[0].b));
 }
}
for(const order of [['trader','apothecary','herbal'],['apothecary','herbal','trader'],['supplies','trader','herbal']]){
 const r=C.configureRun(C.newRun('forest',88),{c:{w_overworld:1}},false);r.char='';r.unlockedOmens=order;const g=r.gold;
 for(const id of order){assert(C.omenDeal(r).includes(id));assert(C.chooseOmen(r,id));assert.deepEqual(C.omenDeal(clone(r)),C.omenDeal(r));}
 assert.equal(r.gold,g+70);assert.equal(r.items.filter(it=>it.p==='heal').length,1);assert.equal(r.items.length,order.includes('apothecary')?3:1);assert.equal(r.arts.length,order.includes('supplies')?1:0);assert(C.omenChosen(r));
}
const sparse=C.configureRun(C.newRun('forest',19),{c:{w_overworld:1}},false);sparse.char='';sparse.unlockedOmens=['twin','trader'];
assert.equal(C.omenLimit(sparse),2);assert(C.chooseOmen(sparse,'trader'));assert.deepEqual(C.omenDeal(sparse),['twin']);assert(C.chooseOmen(sparse,'twin'));assert(C.omenChosen(sparse));
const oldMulti=C.configureRun(C.newRun('forest',9),clone(allMeta),false);oldMulti.char='';delete oldMulti.omenLimit;oldMulti.omens=['trader'];oldMulti.omenVersion=3;
assert(C.omenChosen(oldMulti));assert.equal(C.omenDeal(oldMulti).length,0);assert(!C.chooseOmen(oldMulti,'focus'));
const silenceMulti=C.configureRun(C.newRun('forest',9,true),{c:{...allMeta.c,w_overworld:1}},false);silenceMulti.char='';silenceMulti.ascension=['silence'];
assert.equal(C.omenDeal(silenceMulti).length,0);assert(!C.chooseOmen(silenceMulti,'trader'));assert(C.chooseInitialBall(silenceMulti,C.initialBallChoices(silenceMulti)[0].b));
// Actual title -> course -> character -> picks. Failed save retains prior
// selected cards, offers, one-time reward amounts. Reload at each checkpoint.
reset({w_forest:1,w_mirror:1,w_overworld:1,visit_shop:10,fuse:1});b=boot();start(b);assert.match(b.screen(),/契約 1 \/ 3/);
const g=b.ui.run.gold;b.on('[data-omen]','trader');assert.equal(b.ui.run.gold,g+70);assert.match(b.screen(),/契約 2 \/ 3/);assert.match(b.screen(),/選んだ契約 1種/);assert(!b.screen().includes('data-omen="trader"'));const offer=C.omenDeal(b.ui.run);
b=boot();b.click('go');assert.deepEqual(C.omenDeal(b.ui.run),offer);assert.equal(b.ui.run.gold,g+70);
fail=true;b.on('[data-omen]','twin');fail=false;assert.deepEqual(C.activeOmens(b.ui.run),['trader']);assert.deepEqual(C.omenDeal(b.ui.run),offer);
b.on('[data-omen]','twin');assert.match(b.screen(),/契約 3 \/ 3/);assert.equal(C.activeOmens(b.ui.run).length,2);assert.equal(b.ui.run.gold,g+70);
b=boot();b.click('go');assert.match(b.screen(),/契約 3 \/ 3/);b.on('[data-omen]','focus');assert.match(b.screen(),/最初の玉 1 \/ 2/);assert.equal(b.ui.run.gold,g+70);assert(C.initialBallChoices(b.ui.run).every(q=>q.n===3));assert.deepEqual(C.activeOmens(b.ui.run),['trader','twin','focus']);
b=boot();b.click('go');assert.match(b.screen(),/最初の玉 1 \/ 2/);assert.equal(b.ui.run.gold,g+70);
reset({w_forest:1,w_mirror:1,visit_shop:10,fuse:1});b=boot();start(b);assert.match(b.screen(),/契約 1 \/ 2/);b.on('[data-omen]','trader');assert.match(b.screen(),/契約 2 \/ 2/);assert.match(b.screen(),/この契約で進む/);b.click('skipOmen');assert.deepEqual(C.activeOmens(b.ui.run),['trader']);assert(C.omenChosen(b.ui.run));b=boot();b.click('go');assert.match(b.screen(),/最初の玉を選ぶ/);
console.log('PASS clear-based 1/2/3 pick snapshot, 400 seeded fresh rounds, exact one-time gifts, sparse pool, old save/silence, real start UI failure-rollback & reload');

// High-only contract offer: exact visible Hex, once even across three contracts, skip and save failure safe.
reset({w_forest:1,visit_shop:10,fuse:1,w_overworld:1});b=boot();let hxrun=C.configureRun(C.newRun('forest',71,true),clone(allMeta),false);hxrun.char='';hxrun.unlockedOmens=['twin','trader','focus'];hxrun.omenLimit=3;b.ui.run=hxrun;b.ui.resume();
const hx=C.contractHexOffer(hxrun);assert(hx&&b.screen().includes(D.HEXES[hx].name)&&b.screen().includes(D.HEXES[hx].good)&&b.screen().includes(D.HEXES[hx].bad));
const wanted=C.omenDeal(hxrun)[0];fail=true;b.on('[data-omen]',wanted);assert.equal(C.hexes(b.ui.run).length,0);fail=false;b.on('[data-omen]',wanted);assert.deepEqual(C.hexes(b.ui.run),[hx]);
b=boot();b.click('go');assert.deepEqual(C.hexes(b.ui.run),[hx]);assert.equal(C.contractHexOffer(b.ui.run),null);b.on('[data-omen]',C.omenDeal(b.ui.run)[0]);assert.deepEqual(C.hexes(b.ui.run),[hx]);b.click('skipOmen');assert.deepEqual(C.hexes(b.ui.run),[hx]);
const skip=C.configureRun(C.newRun('forest',72,true),clone(allMeta),false);skip.char='';skip.unlockedOmens=['twin'];assert(C.contractHexOffer(skip));assert(C.chooseOmen(skip,null));assert.deepEqual(C.hexes(skip),[]);
const normalHex=C.configureRun(C.newRun('forest',72,false),clone(allMeta),false);normalHex.char='';assert(!C.contractHexOffer(normalHex));assert(C.chooseOmen(normalHex,C.omenDeal(normalHex)[0]));assert.deepEqual(C.hexes(normalHex),[]);
console.log('PASS hard contract one visible Hex, all other pact options unchanged; skip, reload, save failure and normal exclusion');
// Event: a shrine offers a specific Hex with explicit terms; leaving and normal mode never grants one.
function shrine(hard){const r=C.newRun('forest',71,hard);r.char='';r.balls=[C.mk('fire',3)];const n=r.map.flat().find(n=>n.type==='event');assert(n);C.enter(r,n.id);r.evForce='shrine';return r;}
reset({});b=boot();let ev=shrine(true);b.ui.run=ev;b.ui.resume();
const eh=C.eventHexOffer(b.ui.run,'shrine');assert(eh);assert(b.screen().includes(D.HEXES[eh].name));assert(b.screen().includes(D.HEXES[eh].good));
function eventButton(w){const all=[...b.screen().matchAll(/<button class="btn(?: need)?"[^>]*>(.*?)<\/button>/gs)];const i=all.findIndex(a=>a[1].includes(w));assert(i>=0,w);return String(i);}
fail=true;b.on('.cards .btn',eventButton('ヘックス'));assert.equal(C.hexes(b.ui.run).length,0);fail=false;b.on('.cards .btn',eventButton('ヘックス'));assert.deepEqual(C.hexes(b.ui.run),[eh]);assert.equal(b.ui.run.phase,'map');
b=boot();b.click('go');assert.deepEqual(C.hexes(b.ui.run),[eh]);assert(!C.acceptEventHex(b.ui.run,'shrine',eh));
reset({});b=boot();b.ui.run=shrine(true);b.ui.resume();b.on('.cards .btn',eventButton('立ち去る'));assert.equal(C.hexes(b.ui.run).length,0);
reset({});b=boot();b.ui.run=shrine(false);b.ui.resume();assert(!b.screen().includes('ヘックス'));assert(!C.eventHexOffer(b.ui.run,'shrine'));
console.log('PASS event offers only on hard, visible terms, accept or leave, save rollback and reload');
function boss(hard,course='forest',layer=1){const r=C.newRun(course,71,hard);r.char='';r.balls=[C.mk('fire',3)];r.layer=layer;r.map=C.makeMap(r.seed,layer,course);r.node=r.map.flat().find(n=>n.type==='boss').id;r.phase='reward';r.reward={boss:true,gold:60,h:0,cards:[{k:'ball',b:'ice',n:1,r:0}]};return r;}

reset({});b=boot();b.ui.run=boss(true);b.ui.resume();
const pack=C.bossHexChoices(b.ui.run),bh=pack[1];assert.equal(pack.length,3);assert.equal(new Set(pack).size,3);assert(b.screen().includes('呪いが宿った'));assert(b.screen().includes('title_c_clouddark'));assert(b.screen().includes('hex-curse-quiet'));assert(!b.screen().includes('hexSkip'));assert(!b.screen().includes('報酬を1つ選ぶ'));
for(const id of pack){assert(b.screen().includes(D.HEXES[id].name));assert(b.screen().includes(D.HEXES[id].good));assert(b.screen().includes(D.HEXES[id].bad));}
assert(!C.chooseBossHex(b.ui.run,null));assert(!C.chooseBossHex(b.ui.run, Object.keys(D.HEXES).find(q=>!pack.includes(q))));
b=boot();b.click('go');assert.deepEqual(C.bossHexChoices(b.ui.run),pack);assert(b.screen().includes('呪いが宿った'));
fail=true;b.click('hexChoice1');assert.equal(C.hexes(b.ui.run).length,0);assert.deepEqual(C.bossHexChoices(b.ui.run),pack);fail=false;b.click('hexChoice1');assert.deepEqual(C.hexes(b.ui.run),[bh]);assert(b.ui.run.reward.hexDone);assert(b.screen().includes('報酬を1つ選ぶ'));
b=boot();b.click('go');assert.deepEqual(C.hexes(b.ui.run),[bh]);assert(!b.screen().includes('呪いが宿った'));assert(!C.chooseBossHex(b.ui.run,bh));
for(let n=0;n<=8;n++){const r=boss(true);r.hexes=Object.keys(D.HEXES).slice(0,n);r.reward.hexChoices=['invalid',r.hexes[0],r.hexes[0]];const q=C.bossHexChoices(r);assert.equal(q.length,Math.min(3,8-n));assert.equal(new Set(q).size,q.length);assert(q.every(h=>!r.hexes.includes(h)));assert.deepEqual(C.bossHexChoices(clone(r)),q);assert(!C.chooseBossHex(r,null));if(q.length){assert(C.chooseBossHex(r,q[0]));assert.equal(C.hexes(r).length,n+1);assert(!C.chooseBossHex(r,q.at(-1)));}}
reset({});b=boot();b.ui.run=boss(false);b.ui.resume();assert(!b.screen().includes('呪いが宿った'));assert(b.screen().includes('報酬を1つ選ぶ'));
const final=boss(true,'forest',3);assert.deepEqual(C.bossHexChoices(final),[]);
reset({});b=boot();const direct=boss(true,'overworld',3);direct.reward.directDescent=true;delete direct.reward.cards;b.ui.run=direct;b.ui.resume();assert(b.screen().includes('呪いが宿った'));assert.equal(C.bossHexChoices(b.ui.run).length,3);b.click('hexChoice2');assert.equal(b.ui.run.layer,4);assert.equal(C.hexes(b.ui.run).length,1);assert.equal(b.ui.run.phase,'map');assert(b.screen().includes('第4層'));
console.log('PASS boss mandatory 3 distinct Hexes, no skip, fewer eligible fallback, reload and failed save, hard-only, final exemption, OW3 direct descent');

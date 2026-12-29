'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../docs/data.js'),C=require('../docs/core.js'),src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const clone=x=>JSON.parse(JSON.stringify(x)),noop=()=>{},close=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} !== ${b}`);
const allMeta={c:Object.fromEntries(Object.values(D.OMENS).map(q=>[q.key,D.ACH.find(a=>a.k===q.key).need[q.tier-1]])),perks:[],tut:true};
assert.equal(C.unlockedOmens(allMeta).length,8);
for(const [id,q] of Object.entries(D.OMENS)){
 assert(fs.existsSync('docs/assets/'+q.img+'.webp')); const a=D.ACH.find(a=>a.k===q.key),n=a.need[q.tier-1];
 assert(!C.unlockedOmens({c:{[q.key]:n-1}}).includes(id));assert(C.unlockedOmens({c:{[q.key]:n}}).includes(id));
 assert(C.rewardUnlocks(q.key,q.tier-1,q.tier).some(x=>x.id===id));
 assert(!C.rewardUnlocks(q.key,q.tier,q.tier+1).some(x=>x.id===id));
 const r=C.configureRun(C.newRun('forest',11),{c:{[q.key]:n}},false);r.char=''; assert.deepEqual(C.omenDeal(r),[id]); assert(C.chooseOmen(r,id)); assert(!C.chooseOmen(r,id));
 const base=C.newRun('forest',11),P=C.derive(r),b=C.derive(base);
 switch(id){
 case 'twin':assert.equal(C.initialBallCount(r),2);close(P.atk,b.atk*.9);break;
 case 'focus':assert(C.initialBallChoices(r).every(c=>c.n===3));assert.equal(P.maxHp,b.maxHp-8);break;
 case 'blast':close(P.bpow,b.bpow*1.25);close(P.atk,b.atk*.88);assert.equal(P.bombs,b.bombs+1);break;
 case 'trader':assert.equal(r.gold,base.gold+70);assert.equal(C.shopPrice(100,r),115);break;
 case 'spectrum':r.balls=[C.mk('fire'),C.mk('ice'),C.mk('poison')];close(C.derive(r).atk,b.atk*1.09);close(P.spd,b.spd*.95);break;
 case 'solitary':close(P.atk,b.atk*1.25);assert.equal(P.maxHp,b.maxHp-5);r.balls=[C.mk('fire'),C.mk('ice'),C.mk('poison')];close(C.derive(r).atk,b.atk);break;
 case 'supplies':assert.equal(r.arts.length,1);assert.equal(D.ARTS[r.arts[0]].r,1);assert.equal(r.gold,base.gold-15);break;
 case 'herbal':assert.deepEqual(r.items,[{p:'heal'}]);assert.deepEqual(r.known,['heal']);close(P.atk,b.atk*1.08);r.items=[];close(C.derive(r).atk,b.atk);break;
 }
}
for(let seed=0;seed<500;seed++){
 const r=C.configureRun(C.newRun('forest',seed),clone(allMeta),false);r.char='';
 const q=C.omenDeal(r);assert.equal(q.length,3);assert.equal(new Set(q).size,3);assert.deepEqual(q,C.omenDeal(clone(r)));
 assert(!C.chooseOmen(r,'locked')); if(q.includes('twin')){assert(C.chooseOmen(r,'twin'));const a=C.initialBallChoices(r);assert(a.every(x=>!D.BALL_UNLOCKS[x.b]));assert(C.chooseInitialBall(r,a[0].b));const t=clone(r),b=C.initialBallChoices(t);assert.equal(t.phase,'start');assert.equal(b.length,3);assert(b.every(x=>!a.some(y=>y.b===x.b)));assert(C.chooseInitialBall(t,b[0].b));assert.equal(t.balls.length,2);assert.equal(t.phase,'map');assert(!C.chooseInitialBall(t,b[1].b));}
}
const legacy=C.newRun('forest',4);legacy.char='';C.migrateRun(legacy,clone(allMeta));assert.equal(C.omenDeal(legacy).length,0);
const oldSnap=C.configureRun(C.newRun('forest',4),{c:{}},false);oldSnap.char='';delete oldSnap.unlockedOmens;assert(!C.migrateRun(oldSnap,clone(allMeta)));assert.equal(C.omenDeal(oldSnap).length,0);
console.log('OK eight achievement gates, all eight mechanical effects, 500 seeded deals, twin non-overlap and old-run migration');
// Real title -> course -> character -> contract -> ball handlers, persisted localStorage with reload and failures.
const mem=new Map();let fail=false;
function boot(dev=false){
 const els=new Map(),events=new Map(),handlers=new Map();
 const el=()=>({innerHTML:'',hidden:true,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},querySelectorAll:()=>[],querySelector:()=>null,append:noop,addEventListener(k,f){this['ev_'+k]=f;},click(){(this.onclick||this.ev_click||noop)({target:this});}});
 const getElementById=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k);};
 const screen=getElementById('screen');screen.firstChild=el();screen.querySelector=q=>q==='.mapscroll'?el():null;
 const sel=q=>{let vals=[];const s=screen.innerHTML;if(q==='.course:not(.lock)')vals=[...s.matchAll(/data-c="([^"]+)"/g)].map(m=>['c',m[1]]);else if(q==='.chr:not(:disabled)')vals=[...s.matchAll(/<button class="chr[^"]*"[^>]*data-ch="([^"]*)"/g)].filter(m=>!m[0].includes('disabled')).map(m=>['ch',m[1]]);else if(q==='[data-omen]')vals=[...s.matchAll(/data-omen="([^"]+)"/g)].map(m=>['omen',m[1]]);else if(q==='.card')vals=[...s.matchAll(/<button class="card /g)].map((m,i)=>['index',String(i)]);else return [];
 return vals.map(([k,v])=>{const e=el();e.dataset[k]=v;handlers.set(q+':'+v,e);return e;});};
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const ctx={C,D,Image:class{set src(v){}decode(){return Promise.resolve();}},document:{getElementById,querySelectorAll:sel,querySelector:()=>null,addEventListener:noop,createElement:el,body:el(),title:''},localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(fail&&k==='mahoudama.run')throw Error('quota');mem.set(k,v);},removeItem:k=>mem.delete(k)},location:{search:dev?'?dev=1&debug':'?debug'},addEventListener:noop,removeEventListener:noop,matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,SFX:{vol:noop,play:noop},MUS:stub(),ADAPT:stub(),FX:stub(),RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},Battle:{active:false},setTimeout:noop,console};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 return {ui:ctx.__g.UI,screen:()=>screen.innerHTML,click:k=>getElementById(k).click(),on:(s,k)=>{assert(handlers.has(s+':'+k),s+':'+k);handlers.get(s+':'+k).click();}};
}
const reset=c=>{mem.clear();mem.set('mahoudama.meta',JSON.stringify({c,tut:true,perks:[]}));mem.set('mahoudama.set',JSON.stringify({instant:true,soft:true}));};
const start=b=>{b.click('nw');b.on('.course:not(.lock)','forest');b.on('.chr:not(:disabled)','');};
reset({w_forest:1});let b=boot();start(b);assert.match(b.screen(),/旅の契約/);assert.match(b.screen(),/双星の誓い/);
fail=true;b.on('[data-omen]','twin');assert(!Object.hasOwn(b.ui.run,'omen'));fail=false;
b.on('[data-omen]','twin');assert.match(b.screen(),/初期玉 1 \/ 2/);const first=C.initialBallChoices(b.ui.run).map(c=>c.b);
b=boot();b.click('go');assert.deepEqual(C.initialBallChoices(b.ui.run).map(c=>c.b),first);b.on('.card','0');assert.match(b.screen(),/初期玉 2 \/ 2/);
const saved=JSON.parse(mem.get('mahoudama.run'));assert.equal(saved.balls.length,1);const second=C.initialBallChoices(b.ui.run).map(c=>c.b);
for(let j=0;j<3;j++){b=boot();b.click('go');assert.match(b.screen(),/初期玉 2 \/ 2/);assert.deepEqual(C.initialBallChoices(b.ui.run).map(c=>c.b),second);assert.equal(b.ui.run.balls.length,1);}
b.on('.card','0');assert.equal(b.ui.run.phase,'map');assert.equal(b.ui.run.balls.length,2);assert.match(b.screen(),/契約：双星の誓い/);b=boot();b.click('go');assert.equal(b.ui.run.balls.length,2);
reset({visit_shop:10});b=boot();start(b);const gold=b.ui.run.gold;b.on('[data-omen]','trader');assert.equal(b.ui.run.gold,gold+70);
for(let j=0;j<3;j++){b=boot();b.click('go');assert.equal(b.ui.run.gold,gold+70);assert.match(b.screen(),/最初の玉を選択/);}
b.on('.card','0');assert.equal(b.ui.run.balls.length,1);assert.equal(b.ui.run.gold,gold+70);
reset({w_forest:1});b=boot();start(b);b.click('skipOmen');assert.equal(b.ui.run.omen,null);b=boot();b.click('go');assert.match(b.screen(),/最初の玉を選択/);b.on('.card','0');assert.equal(b.ui.run.balls.length,1);
reset({});b=boot();start(b);assert.match(b.screen(),/最初の玉を選択/);assert(!b.screen().includes('旅の契約'));b.on('.card','0');assert.equal(b.ui.run.balls.length,1);
reset({w_forest:1});mem.set('mahoudama.run',JSON.stringify(legacy));b=boot();b.click('go');assert.match(b.screen(),/最初の玉を選択/);
b.ui.title();b.click('ac');assert.match(b.screen(),/双星の誓い/);assert.match(b.screen(),/旅の契約 1\/8/);b.click('omenDex');assert.match(b.screen(),/双星の誓い/);assert.match(b.screen(),/未解放/);
console.log('OK real title/routing/reload: twin choice, first and second ball, repeated reload, saved map, trader one-time gold, skip, new players and legacy start, achievements and codex');

// Developer mode has all contracts in its candidate pool; normal progress stays unchanged.
reset({});mem.set('mahoudama.dev.opt',JSON.stringify({omen:'trader'}));b=boot(true);start(b);assert.equal(b.ui.run.unlockedOmens.length,8);assert.equal(C.omenDeal(b.ui.run)[0],'trader');assert.match(b.screen(),/旅商人の証書/);assert(!mem.has('mahoudama.run'));assert.equal(C.unlockedOmens(JSON.parse(mem.get('mahoudama.meta'))).length,0);
console.log('OK DEV full pool and forced candidate isolated from normal save');

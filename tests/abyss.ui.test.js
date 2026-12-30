'use strict';
// Real UI with deterministic DOM and real core/data. Battle entry/report are
// injected so this test independently proves persistence, UI gating and rewards.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=process.env.ABYSS_CORE_ROOT?path.resolve(process.env.ABYSS_CORE_ROOT,'docs'):path.resolve(__dirname,'../docs');
const C=require(path.join(base,'core.js')),D=require(path.join(base,'data.js'));
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;").replace("return {pause, title, map,","return {pause,title,map,tutorial,dexTabs,abyss,");
const clone=x=>JSON.parse(JSON.stringify(x)),noop=()=>{},mem=new Map();
let fail=false;
function boot(){
 const els=new Map(),handlers=new Map(),reports=[];
 const el=()=>({innerHTML:'',hidden:true,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},querySelectorAll:()=>[],querySelector:()=>null,append:noop,scrollTop:0,clientHeight:700,addEventListener(k,f){this['ev_'+k]=f;},click(){(this.onclick||this.ev_click||noop)({target:this});}});
 const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 const screen=get('screen');screen.firstChild=el();screen.querySelector=q=>q==='.mapscroll'?el():null;
 const sel=q=>{let vals=[];if(q==='.nd.can')vals=[...screen.innerHTML.matchAll(/<button class="nd [^"]*\bcan\b[^"]*" data-n="([^"]+)"/g)].map(m=>['n',m[1]]);
 if(q==='[data-map-detail]')vals=[...screen.innerHTML.matchAll(/data-map-detail="([^"]+)"/g)].map(m=>['mapDetail',m[1]]);
 return vals.map(([k,v])=>{const e=el();e.dataset[k]=v;handlers.set(q+':'+v,e);return e;});};screen.querySelectorAll=sel;
 const stub=()=>new Proxy({},{get:(o,k)=>o[k]||noop});
 const Battle={active:false,stop(){this.active=false;},start(o){reports.push(o);this.active=true;return Promise.resolve();}};
 const ctx={C,D,document:{getElementById:get,querySelector:()=>null,querySelectorAll:sel,createElement:el,addEventListener:noop,body:el()},Image:class{set src(v){}decode(){return Promise.resolve()}},localStorage:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>{if(fail&&k==='mahoudama.run')throw Error('quota');mem.set(k,v)},removeItem:k=>mem.delete(k)},location:{search:'?debug'},matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,addEventListener:noop,SFX:stub(),MUS:stub(),ADAPT:stub(),FX:stub(),Battle,setTimeout:noop,console};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);
 return {ui:ctx.__g.UI,screen:()=>screen.innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),node:k=>{assert(handlers.has('.nd.can:'+k));handlers.get('.nd.can:'+k).click()},reports};
}
const reset=unlocked=>{mem.clear();mem.set('mahoudama.meta',JSON.stringify({tut:true,c:unlocked?{rift_win:1}:{},perks:[]}));mem.set('mahoudama.set',JSON.stringify({soft:true,sound:false,music:false}));};
function fixture(){
 for(let seed=1;seed<10000;seed++){
  const r=C.configureRun(C.newRun('forest',seed),{c:{rift_win:1}},false);r.char='goggle';r.balls=[C.mk('fire',3),C.mk('wave',3)];r.phase='map';
  C.nextLayer(r);let n=r.map.flat().find(n=>n.type==='abyss');
  if(!n){C.nextLayer(r);n=r.map.flat().find(n=>n.type==='abyss');}
  if(!n)continue;
  const parent=r.map.flat().find(q=>q.next.includes(n.id));assert(parent);
  const path=[];let p=parent;while(p){path.unshift(p.id);p=r.map.flat().find(q=>q.next.includes(p.id));}
  r.pos=parent.id;r.path=path;return [r,n.id];
 }
 throw Error('no seeded abyss found');
}
const [template,id]=fixture();
const expected=template.map.flat().find(n=>n.id===id).abyss;
const save=()=>JSON.parse(mem.get('mahoudama.run'));
const R={win:true,abyss:true,abyssDefeated:2,boss:false,big:true,nodmg:true,coins:7,kills:2,bombK:0,time:5,combo:20,hp:55,weaponStats:{}};
// Locked players don't see room/loot in tutorial, legend or dex data.
reset(false);let b=boot();const locked=C.newRun('forest',77);locked.phase='map';locked.char='hero';locked.balls=[C.mk('fire',3)];b.ui.run=locked;b.ui.map();assert(!b.screen().includes('data-map-detail="abyss"'));assert(!b.ui.dexTabs().some(t=>t[0]==='異界'));assert(!JSON.stringify(b.ui.dexTabs()).includes('art_abyss_core'));b.ui.tutorial();for(let i=0;i<6;i++){assert(!b.modal().includes('異界の深淵'));b.click('nx');}
// Unlocked map is marked, room details and decline are safe.
reset(true);b=boot();b.ui.tutorial();for(let i=0;i<6;i++)b.click('nx');assert(b.modal().includes('異界の深淵'));b.click('nx');b.ui.run=clone(template);b.ui.map();assert(b.screen().includes('abyss-danger'));assert(b.screen().includes('異界の深淵：危険、エリート2体'));assert(b.screen().includes('data-map-detail="abyss"'));
b.node(id);assert(b.screen().includes('エリート2体が同時に襲う'));assert(b.screen().includes('共鳴核の効果'));assert(!C.abyssAccepted(b.ui.run));assert(b.ui.meta.z.node_abyss);assert(JSON.stringify(b.ui.dexTabs()).includes('node_abyss'));
const beforePath=clone(b.ui.run.path),beforeGold=b.ui.run.gold;
fail=true;b.click('abyssBack');assert.equal(b.ui.run.phase,'node');assert.equal(b.ui.run.node,id);fail=false;b.click('abyssBack');assert.deepEqual(clone(b.ui.run.path),beforePath);assert.equal(b.ui.run.phase,'map');assert.equal(b.ui.run.gold,beforeGold);
b.node(id);fail=true;b.click('abyssSkip');assert.equal(b.ui.run.phase,'node');assert.equal(b.ui.run.node,id);fail=false;b.click('abyssSkip');assert.equal(b.ui.run.phase,'map');assert.equal(b.ui.run.pos,id);assert.equal(b.ui.run.gold,beforeGold);assert(!b.ui.run.arts.includes('abyss_core'));
// Quota failure must not start the encounter. Then real saved accept, stable seed,
// reload and restart from the pause menu, no alternate path or preaccept skip.
b.ui.run=clone(template);b.ui.map();b.node(id);fail=true;b.click('challenge');assert.equal(b.reports.length,0);assert(!C.abyssAccepted(b.ui.run));assert(!C.abyssAccepted(save()));fail=false;b.click('challenge');
assert.equal(b.reports.length,1);assert(C.abyssAccepted(save()));assert.equal(b.reports[0].seed,expected.seed);assert.equal(b.reports[0].combatSeed,expected.combatSeed);
b=boot();b.ui.resume();assert.equal(b.reports.length,1);assert.equal(b.reports[0].seed,expected.seed);b.ui.pause();assert(b.modal().includes('再挑戦'));b.click('c');assert.equal(b.reports.length,2);assert(C.abyssAccepted(b.ui.run));assert.equal(b.reports[1].combatSeed,expected.combatSeed);
// Debug or one enemy report must never grant anything; genuine report grants
// exactly the fixed artifact and no normal card/extra material/elite chest.
const g=b.ui.run.gold;b.reports[1].onEnd({...R,abyssDefeated:1});assert(!b.ui.run.arts.includes('abyss_core'));assert.equal(b.ui.run.gold,g);assert(C.abyssAccepted(b.ui.run));assert(b.screen().includes('再挑戦'));
b.click('abyssRetry');b.reports.at(-1).onEnd({...R,forcedWin:true});assert(!b.ui.run.arts.includes('abyss_core'));assert.equal(b.ui.run.gold,g);b.click('abyssRetry');
const o=b.reports.at(-1);o.onEnd(R);assert.equal(b.ui.run.phase,'map');assert.equal(b.ui.run.pos,id);assert.equal(b.ui.run.gold,g+7);assert.equal(b.ui.run.arts.filter(a=>a==='abyss_core').length,1);assert.equal(b.ui.run.reward,null);assert(b.screen().includes('深淵の共鳴核'));assert(b.screen().includes('深淵を抜けた'));assert(!b.screen().includes('material-cards'));assert(b.ui.meta.z.art_abyss_core);assert(JSON.stringify(b.ui.dexTabs()).includes('異界の深淵限定'));const won=clone(save());o.onEnd(R);assert.deepEqual(save(),won);
b=boot();b.ui.resume();assert.equal(b.ui.run.phase,'map');assert.equal(b.ui.run.arts.filter(a=>a==='abyss_core').length,1);
// Journal persists a genuine fixed reward exactly once after quota error/reload.
b.ui.run=clone(template);b.ui.map();b.node(id);b.click('challenge');fail=true;b.reports.at(-1).onEnd(R);assert(b.screen().includes('戦闘結果を保存できませんでした'));assert(!save().arts.includes('abyss_core'));fail=false;b=boot();b.ui.resume();assert.equal(b.ui.run.phase,'map');assert.equal(save().arts.filter(a=>a==='abyss_core').length,1);assert.equal(save().reward,null);
// Failed battle follows the ordinary journey-ending result.
b.ui.run=clone(template);b.ui.map();b.node(id);b.click('challenge');b.reports.at(-1).onEnd({...R,win:false,abyssDefeated:1,hp:0});assert.equal(b.ui.run,null);assert(b.screen().includes('旅の終わり'));assert(!b.screen().includes('深淵の共鳴核'));
console.log('PASS abyss UI: hidden while locked, map warning, preaccept back/skip, failed-save rollback, reload/restart stable seeds, strict fixed reward, exact-once, defeat');

'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const C = require('../docs/core.js'), D = require('../docs/data.js');
const fresh = () => { const r = C.newRun('forest', 71); r.phase = 'map'; r.balls=[C.mk('fire',3)]; r.hp=20; return r; };
{
  const r=fresh();r.items=[{p:'heal'}]; assert(!C.preDrinkPlan(r,r.items[0]).ok);assert(!C.drinkBeforeBattle(r,0).ok);assert.equal(r.items.length,1);
  r.known=['heal','power','ice','poison','mist'];assert(C.drinkBeforeBattle(r,0).ok);assert.equal(r.hp,41);assert.equal(r.items.length,0);
  r.curses=['flame'];r.items=[{p:'heal'}];assert(C.drinkBeforeBattle(r,0).ok);assert.equal(r.hp,46);
  r.char='curse';r.items=[{p:'heal'}];r.hp=20;const pm=C.derive(r);assert(C.drinkBeforeBattle(r,0).ok);assert.equal(r.hp,Math.min(pm.maxHp,20+Math.round(pm.maxHp*.3*pm.heal)));
  r.hp=1;r.items=[{p:'poison'}];assert(!C.drinkBeforeBattle(r,0).ok);r.hp=13;assert(C.drinkBeforeBattle(r,0).ok);assert.equal(r.hp,1);
  r.items=[{p:'mix',a:'heal',b:'power'}];assert(C.drinkBeforeBattle(r,0).ok);assert.deepEqual(r.preDrinks,['power']);assert(r.hp>1);
  r.items=[{p:'power'}];assert(!C.drinkBeforeBattle(r,0).ok);assert.equal(r.items.length,1);
  r.items=[{p:'mix',a:'power',b:'ice'}];assert(C.drinkBeforeBattle(r,0).ok);assert.deepEqual(r.preDrinks,['power','ice']);
  const save=JSON.parse(JSON.stringify(r));assert.deepEqual(C.takePreDrinks(save),['power','ice']);assert.deepEqual(C.takePreDrinks(save),[]);assert.equal(save.preDrinks,undefined);
  assert.deepEqual(C.takePreDrinks(fresh()),[]);assert(!C.preDrinkPlan(r,{p:'goldbag'}).ok);
  r.phase='node';r.node=r.map[0][0].id;r.items=[{p:'mist'}];assert(!C.drinkBeforeBattle(r,0).ok);assert(C.drinkBeforeBattle(r,0,{},true).ok);
}
{
  const r=fresh();r.items=[{p:'ward'},{p:'ward'},{p:'twin'}];assert(C.prepareItemBeforeBattle(r,0).ok);assert(!C.prepareItemBeforeBattle(r,0).ok);assert(C.prepareItemBeforeBattle(r,1).ok);assert.deepEqual(r.preItems,['ward','twin']);assert.deepEqual(r.items,[{p:'ward'}]);
  const saved=JSON.parse(JSON.stringify(r));assert.deepEqual(C.takePreItems(saved),['ward','twin']);assert.deepEqual(C.takePreItems(saved),[]);assert(!C.preItemPlan(r,{p:'shardi'}).ok);assert(!C.preItemPlan(r,{p:'barrel'}).ok);assert(!C.preItemPlan(r,{p:'rage'}).ok);assert(!C.preItemPlan(r,{p:'emberh'}).ok);
  for(const k of C.PRE_ITEMS)assert.equal(D.ITEMS[k].kind,'battle');
  r.phase='node';r.node=r.map[0][0].id;r.items=[{p:'fuse'}];assert(!C.prepareItemBeforeBattle(r,0).ok);assert(C.prepareItemBeforeBattle(r,0,true).ok);
}
const noop=()=>{}, grad=()=>({addColorStop:noop,setTransform:noop});
const draw=new Proxy({}, {get(t,k){if(k==='createPattern'||k==='createRadialGradient'||k==='createLinearGradient')return grad;if(k==='getImageData')return ()=>({data:new Uint8ClampedArray(1024)});return noop;}});
const classes={add:noop,remove:noop,toggle:noop};
function el(attrs={}){
  const o={attrs,style:{setProperty:noop},classList:classes,dataset:{},src:'',hidden:false,scrollTop:0,clientHeight:700,disabled:Object.hasOwn(attrs,'disabled'),getContext:()=>draw,addEventListener:noop,querySelectorAll(sel){return this.children.filter(e=>matches(e,sel));},querySelector(sel){return this.querySelectorAll(sel)[0]||null;},getBoundingClientRect:()=>({left:0,top:0,width:50,height:50}),append:noop,remove:noop,children:[]};
  for(const [k,v] of Object.entries(attrs)){if(k.startsWith('data-'))o.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=v;}
  Object.defineProperty(o,'innerHTML',{get(){return this.html||'';},set(html){this.html=html;this.children=[...html.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)].map((m)=>{const a={};for(const p of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))a[p[1]]=p[2]??'';return el(a);});this.firstChild=this.children[0];}});
  return o;
}
function matches(e,sel){const attr=sel.match(/^\[([^\]]+)\]$/);return sel.startsWith('.') ? (e.attrs.class||'').split(' ').includes(sel.slice(1)) : attr ? Object.hasOwn(e.attrs,attr[1]) : sel.startsWith('#') ? e.attrs.id===sel.slice(1) : sel==='button' ? Object.hasOwn(e.attrs,'data-a') : false;}
const staticEls={screen:el(),modal:el(),toasts:el(),items:el(),itemPop:el(),cv:el(),tray:el()};staticEls.modal.hidden=true;staticEls.itemPop.hidden=true;
const document={body:el(),getElementById(k){const e=staticEls.screen.querySelector('#'+k)||staticEls.modal.querySelector('#'+k)||staticEls.itemPop.querySelector('#'+k);return e||staticEls[k]||(staticEls[k]=el());},createElement:()=>el(),querySelectorAll(sel){return [...staticEls.screen.querySelectorAll(sel),...staticEls.modal.querySelectorAll(sel)];},querySelector(){return null;},addEventListener:noop};
class Image {constructor(){this.width=512;this.height=512;}set src(_){this.onload?.();}}
class DOMMatrix {translate(){return this;}scale(){return this;}}
const store=new Map(), calls=[];let failPrepSave=false;
const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(failPrepSave&&k==='mahoudama.run')throw Error('quota');store.set(k,v);},removeItem:k=>store.delete(k)};
const fake=new Proxy({}, {get(t,k){if(k in t)return t[k];return noop;}});
const context={C,D,document,Image,DOMMatrix,location:{search:'?debug'},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance,console,requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout:()=>0,clearTimeout:noop,localStorage,matchMedia:()=>({matches:false}),SFX:{play:noop,vol:noop},MUS:{play:noop,vol:noop,heat:noop,pace:noop},ADAPT:{setVol:noop},FX:{stop:noop,mid:()=>[0,0],hearts(){calls.push('hearts');assert.match(staticEls.screen.innerHTML,/HP 41\/70/);}}};
context.window=context;vm.createContext(context);
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),context);
// UI startup title is unrelated and uses real graphics/animation. Skip only that initial call.
vm.runInContext(fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;"),context);
(async()=>{
 const {UI,Battle:Bt}=context.__g, r=fresh(); r.gold=400; r.known=['heal','power','ice'];r.items=[{p:'heal'},{p:'power'},{p:'ice'}];
 const shopNode=r.map.flat().find(q=>q.type==='shop');assert(shopNode);UI.run=r;UI.enter(shopNode.id);
 assert.match(staticEls.screen.innerHTML,/HP 20\/70/);assert.match(staticEls.screen.innerHTML,/35金で HP \+21/);
 const old=JSON.stringify(r.st.cs);const h=document.getElementById('h');staticEls.screen.scrollTop=297;h.onclick();
 assert.equal(r.hp,41);assert.equal(r.gold,365);assert.equal(staticEls.screen.scrollTop,297);assert.match(staticEls.screen.innerHTML,/HP 41\/70/);assert(document.getElementById('h').disabled);assert.equal(calls.length,1);assert.equal(JSON.stringify(r.st.cs),old);
 h.onclick();assert.equal(r.gold,365,'old disabled callback cannot charge again');
 UI.bag();assert.match(staticEls.modal.innerHTML,/41 \/ 70/);staticEls.modal.querySelector('.box').scrollTop=276;let b=staticEls.modal.querySelectorAll('[data-drink]')[0];b.onclick();assert.match(staticEls.modal.innerHTML,/HP \+21/);
 document.getElementById('no').onclick();assert.equal(r.hp,41);assert.equal(r.items.length,3);assert.equal(staticEls.modal.querySelector('.box').scrollTop,276,'cancel returns to bag location');
 staticEls.modal.querySelectorAll('[data-drink]')[0].onclick();document.getElementById('yes').onclick();
 assert.equal(r.hp,62);assert.equal(r.items.length,2);assert.equal(staticEls.modal.querySelector('.box').scrollTop,276,'item confirm returns to bag location');assert.match(staticEls.screen.innerHTML,/HP 62\/70/);assert.match(staticEls.modal.innerHTML,/62 \/ 70/);
 staticEls.modal.querySelectorAll('[data-drink]')[0].onclick();document.getElementById('yes').onclick();
 assert.deepEqual(r.preDrinks,['power']);assert.equal(r.items.length,1);assert.match(staticEls.modal.innerHTML,/次の戦闘で発動/);assert.match(staticEls.screen.innerHTML,/次の戦闘：薬 1種/);
 let saved=JSON.parse(store.get('mahoudama.run'));assert.deepEqual(saved.preDrinks,['power']);assert.equal(saved.hp,62);
 document.getElementById('mClose').onclick();document.getElementById('nx').onclick();assert.equal(r.phase,'map');
 const n=r.map.flat().find(q=>q.type==='battle');UI.enter(n.id);
 await new Promise(resolve=>setImmediate(resolve));const B=Bt.B;assert(B.ready);assert.deepEqual(r.preDrinks,['power']);while(B.state==='intro')Bt.tick(1/60);
 assert.equal(B.state,'play');assert(B.buf.pow>B.t+14.9);assert.equal(r.preDrinks,undefined);
 saved=JSON.parse(store.get('mahoudama.run'));assert.equal(saved.preDrinks,undefined);assert.equal(saved.hp,62);assert.equal(saved.items.length,1);
 assert.match(staticEls.items.innerHTML,/アイテム/);assert.match(staticEls.items.innerHTML,/タップで選択/);Bt.itemPop(0);assert(Bt.paused);assert.match(staticEls.itemPop.innerHTML,/自分に使う/);assert.match(staticEls.itemPop.innerHTML,/照準の先へ/);
 staticEls.itemPop.querySelectorAll('button').find(e=>e.dataset.a==='no').onclick({stopPropagation:noop});assert(!Bt.paused);assert.equal(B.run.items.length,1);
 Bt.useItem(0,'invalid');assert.equal(B.run.items.length,1);Bt.useItem(0,'drink');assert.equal(B.run.items.length,0);assert(B.buf.def>B.t);
 Bt.stop();UI.run=saved;UI.enter(n.id);await new Promise(resolve=>setImmediate(resolve));const B2=Bt.B;while(B2.state==='intro')Bt.tick(1/60);assert(!B2.buf?.pow,'retry cannot regain consumed pre-battle buff');Bt.stop();
 // Real bag: reserve exactly one of each, cancellation/reload, activation once.
 const rr=fresh();rr.balls.push(C.mk('wave',4));rr.items=[{p:'ward'},{p:'ward'},{p:'twin'}];UI.run=rr;UI.enter(rr.map.flat().find(q=>q.type==='shop').id);UI.bag();
 let ready=staticEls.modal.querySelectorAll('[data-prep-item]');assert.equal(ready.length,3);ready[0].onclick();assert.match(staticEls.modal.innerHTML,/まもりの札/);document.getElementById('no').onclick();assert.equal(rr.items.length,3);
 staticEls.modal.querySelectorAll('[data-prep-item]')[0].onclick();failPrepSave=true;document.getElementById('yes').onclick();failPrepSave=false;assert.equal(rr.items.length,3);assert(!rr.preItems);assert.equal(JSON.parse(store.get('mahoudama.run')).items.length,3);staticEls.modal.querySelectorAll('[data-prep-item]')[0].onclick();document.getElementById('yes').onclick();assert.equal(rr.items.length,2);assert.match(staticEls.modal.innerHTML,/準備済み/);
 ready=staticEls.modal.querySelectorAll('[data-prep-item]');assert.equal(ready.length,1);ready[0].onclick();document.getElementById('yes').onclick();assert.deepEqual(rr.preItems,['ward','twin']);assert.equal(rr.items.length,1);assert.match(staticEls.screen.innerHTML,/次の戦闘：アイテム 2種/);
 const savedPrep=JSON.parse(store.get('mahoudama.run'));assert.deepEqual(savedPrep.preItems,['ward','twin']);assert.deepEqual(savedPrep.items,[{p:'ward'}]);document.getElementById('mClose').onclick();
 UI.run=savedPrep;UI.enter(savedPrep.map.flat().find(q=>q.type==='battle').id);await new Promise(resolve=>setImmediate(resolve));const BB=Bt.B;assert.deepEqual(BB.run.preItems,['ward','twin']);while(BB.state==='intro')Bt.tick(1/60);
 assert.equal(BB.p.ward,2);assert.equal(BB.slots.length,3);assert.equal(BB.slots.at(-1).s.stat.key,C.ballStat(savedPrep.balls[1]).key);assert(!BB.run.preItems);assert.deepEqual(JSON.parse(store.get('mahoudama.run')).items,[{p:'ward'}]);assert(!JSON.parse(store.get('mahoudama.run')).preItems);
 BB.p.inv=0;const hp=BB.hp;Bt.damage(10);assert.equal(BB.hp,hp);assert.equal(BB.p.ward,1);BB.p.inv=0;Bt.damage(10);assert.equal(BB.hp,hp);assert.equal(BB.p.ward,0);
 Bt.useItem(0,'use');assert.equal(BB.p.ward,2);assert.equal(BB.run.items.length,0);Bt.stop();
 // Restart ordinary encounter after activation: no renewed pre-item effects.
 const afterPrep=JSON.parse(store.get('mahoudama.run'));UI.run=afterPrep;UI.enter(afterPrep.node);await new Promise(resolve=>setImmediate(resolve));const BB2=Bt.B;while(BB2.state==='intro')Bt.tick(1/60);assert(!BB2.p.ward);assert.equal(BB2.slots.length,2);Bt.stop();
 // Every supported self-effect uses the same battle USE implementation, with no recursive preparation.
 const allRun=fresh();allRun.items=[];for(const k of C.PRE_ITEMS){allRun.items.push({p:k});assert(C.prepareItemBeforeBattle(allRun,0).ok);}assert.equal(allRun.items.length,0);
 UI.run=allRun;UI.enter(allRun.map[0][0].id);await new Promise(resolve=>setImmediate(resolve));const ALL=Bt.B;while(ALL.state==='intro')Bt.tick(1/60);
 assert.equal(ALL.p.ward,2);assert.equal(ALL.slots.length,2);assert.equal(ALL.small.length,ALL.P.small+4);assert.equal(ALL.bombs_left,ALL.P.bombs+2);
 for(const k of ['roll','scope','quick','cat','inc','soul','smoke'])assert(ALL.buf[k]>ALL.t,k);
 assert.equal(ALL.used.length,C.PRE_ITEMS.length);assert(!ALL.run.preItems);Bt.stop();
 console.log('OK: real shop callback, live bag/HP/gold, cancel/confirm, potion restrictions, next-battle buff and retry snapshot, real battle item choices.');
})().catch(e=>{console.error(e);process.exitCode=1;});

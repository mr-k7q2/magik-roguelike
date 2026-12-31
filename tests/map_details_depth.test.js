'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core.js'),D=require('../docs/data.js');
const cues=[], musicRoutes=[];
const noop=()=>{}, grad=()=>({addColorStop:noop,setTransform:noop});
const draw=new Proxy({}, {get(t,k){if(k==='createPattern'||k==='createRadialGradient'||k==='createLinearGradient')return grad;if(k==='getImageData')return ()=>({data:new Uint8ClampedArray(1024)});return noop;}});
const classes={add:noop,remove:noop,toggle:noop};
function el(attrs={}){
  const o={attrs,style:{setProperty:noop},classList:classes,dataset:{},src:'',hidden:false,scrollTop:0,clientHeight:700,disabled:Object.hasOwn(attrs,'disabled'),getContext:()=>draw,addEventListener(event, fn){this.handlers ||= {}; this.handlers[event]=fn;},querySelectorAll(sel){return this.children.filter(e=>matches(e,sel));},querySelector(sel){return this.querySelectorAll(sel)[0]||null;},closest(sel){return matches(this,sel)?this:null;},getBoundingClientRect:()=>({left:0,top:0,width:50,height:50}),append:noop,remove:noop,children:[]};
  for(const [k,v] of Object.entries(attrs)){if(k.startsWith('data-'))o.dataset[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]=v;}
  Object.defineProperty(o,'innerHTML',{get(){return this.html||'';},set(html){this.html=html;this.children=[...html.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)].map((m)=>{const a={};for(const p of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))a[p[1]]=p[2]??'';return el(a);});this.firstChild=this.children[0];}});
  return o;
}
function matches(e,sel){const attr=sel.match(/^\[([^\]]+)\]$/);return sel.startsWith('.') ? (e.attrs.class||'').split(' ').includes(sel.slice(1)) : attr ? Object.hasOwn(e.attrs,attr[1]) : sel.startsWith('#') ? e.attrs.id===sel.slice(1) : sel==='button' ? Object.hasOwn(e.attrs,'data-a') : false;}
const staticEls={screen:el(),modal:el(),toasts:el(),items:el(),itemPop:el(),cv:el(),tray:el()};staticEls.modal.hidden=true;staticEls.itemPop.hidden=true;
const document={body:el(),getElementById(k){const e=staticEls.screen.querySelector('#'+k)||staticEls.modal.querySelector('#'+k)||staticEls.itemPop.querySelector('#'+k);return e||staticEls[k]||(staticEls[k]=el());},createElement:()=>el(),querySelectorAll(sel){return [...staticEls.screen.querySelectorAll(sel),...staticEls.modal.querySelectorAll(sel)];},querySelector(){return null;},addEventListener:noop};
class Image {constructor(){this.width=512;this.height=512;}set src(_){this.onload?.();}}
class DOMMatrix {translate(){return this;}scale(){return this;}}
const store=new Map(), calls=[];let failSave=false;
const localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>{if(failSave&&k==='mahoudama.run')throw Error('quota');store.set(k,v);},removeItem:k=>store.delete(k)};
const fake=new Proxy({}, {get(t,k){if(k in t)return t[k];return noop;}});
const context={C,D,document,Image,DOMMatrix,location:{search:'?debug'},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance,console,requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout:()=>0,clearTimeout:noop,localStorage,matchMedia:()=>({matches:false}),SFX:{play:k=>cues.push(k),vol:noop},MUS:{songs:[],names:{},titles:{},play:id=>musicRoutes.push(id),playBattle:(co,f,n)=>musicRoutes.push([co,f,n]),recordedEnabled:true,vol:noop,heat:noop,pace:noop},ADAPT:{setVol:noop},FX:{at:noop,stop:noop,mid:()=>[0,0],hearts(){calls.push('hearts');assert.match(staticEls.screen.innerHTML,/HP 41\/70/);}}};
context.window=context;vm.createContext(context);
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),context);
// UI startup title is unrelated and uses real graphics/animation. Skip only that initial call.
vm.runInContext(fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;"),context);

const {UI}=context.__g;
function click(el){assert(el,'missing target');if(el.onclick)el.onclick();else {assert(el.handlers?.click,'click not bound');el.handlers.click({target:el});}}
function delegated(el){assert(el);staticEls.screen.handlers.click({target:el});}
const r=C.newRun('mirror',71);r.phase='map';r.char='kinoko';r.bomb='poison';r.balls=[C.mk('wave',4),C.mk('comet',3)];C.fuse(r,0,1);r.balls.push(C.mk('seed',4));r.pos=r.map[0][0].id;r.path=[r.pos];UI.run=r;UI.map();
const snapshot=JSON.stringify(r);
const legend=staticEls.screen.querySelectorAll('[data-map-detail]').filter(q=>q.dataset.mapDetail!=='hero');
assert.equal(legend.length,Object.keys(D.NODES).filter(k=>k!=='abyss'||r.map.flat().some(n=>n.type==='abyss')).length);
for(const el of legend){click(el);assert(staticEls.modal.innerHTML.includes('<h1>'+D.NODES[el.dataset.mapDetail]+'</h1>'));click(document.getElementById('mClose'));}
click(staticEls.screen.querySelectorAll('[data-map-detail]').find(q=>q.dataset.mapDetail==='hero'));assert.match(staticEls.modal.innerHTML,/ンバルカ/);assert.match(staticEls.modal.innerHTML,/毒の霧/);assert.match(staticEls.modal.innerHTML,/彗星の波/);click(document.getElementById('mClose'));
delegated(staticEls.screen.querySelector('[data-bag]'));assert.match(staticEls.modal.innerHTML,/character-summary/);assert.match(staticEls.modal.innerHTML,/所持玉 2/);assert.match(staticEls.modal.innerHTML,/ンバルカ/);click(document.getElementById('mClose'));assert.equal(JSON.stringify(r),snapshot);
let a;for(let i=1;i<200;i++){a=C.newRun('mirror',i);if(a.map.flat().some(n=>n.type==='altar'))break;}
a.phase='map';a.char='kinoko';a.balls=[C.mk('wave',3),C.mk('seed',4)];const n=a.map.flat().find(n=>n.type==='altar');a.pos=a.map.flat().find(q=>q.next.includes(n.id))?.id||null;a.path=a.pos?[a.pos]:[];UI.run=a;UI.enter(n.id);const snap=JSON.stringify(a);
delegated(staticEls.screen.querySelector('[data-orb-peek]'));assert.match(staticEls.modal.innerHTML,/波 Lv3/);assert.match(staticEls.modal.innerHTML,/種玉 Lv4/);click(document.getElementById('mClose'));
click(document.getElementById('evmap'));click(staticEls.modal.querySelectorAll('[data-map-detail]').find(q=>q.dataset.mapDetail==='altar'));assert.match(staticEls.modal.innerHTML,/<h1>代償の祭壇<\/h1>/);click(document.getElementById('mClose'));assert.match(staticEls.modal.innerHTML,/<h1>地図<\/h1>/);click(document.getElementById('mClose'));assert.equal(JSON.stringify(a),snap);
for(const L of [1,2]){const q=C.newRun('mirror',13);q.layer=L;q.map=C.makeMap(13,L);q.node=q.map.flat().find(n=>n.type==='boss').id;q.phase='reward';q.hp=20;q.balls=[C.mk('fire',3)];q.reward={boss:true,cards:[],gold:0,h:0};UI.run=q;UI.reward();cues.length=0;click(document.getElementById('sk'));assert.match(staticEls.screen.innerHTML,new RegExp('第'+(L+1)+'層'));assert(cues.includes('descend'+(L+1)));assert(!cues.some(k=>['clear','jackpot','boss'].includes(k)));assert.match(staticEls.screen.innerHTML,/HP \+\d+/);assert.doesNotMatch(staticEls.screen.innerHTML,/さらに深くへ|敵の強さ・種類が増加/);}
// Reload between saved boss award and the descent animation: recover from the actual persisted map state.
for(const L of [1,2]){
 const q=C.newRun('forest',71+L);q.layer=L;q.map=C.makeMap(q.seed,L,q.course);q.hp=22;q.balls=[C.mk('fire',3)];q.gold=151;q.phase='node';q.node='boss';const expected=C.derive(q).maxHp;C.leave(q);
 UI.run=q;const stored=JSON.parse(store.get('mahoudama.run'));assert.equal(stored.pos,'boss');assert.deepEqual(C.choices(stored),[]);
 UI.run=stored;UI.resume();assert.equal(UI.run.layer,L+1);assert.equal(UI.run.hp,22+Math.round((expected-22)*.75));assert.equal(UI.run.gold,151);assert.deepEqual(UI.run.path,[]);assert.equal(JSON.parse(store.get('mahoudama.run')).layer,L+1);assert(C.choices(UI.run).length>0);
 const hp=UI.run.hp;UI.resume();assert.equal(UI.run.layer,L+1);assert.equal(UI.run.hp,hp);
}
// A quota failure in descent may be retried without adding a second layer or a second heal.
{
 const q=C.newRun('forest',101);q.hp=20;q.balls=[C.mk('fire',3)];q.phase='node';q.node='boss';C.leave(q);UI.run=q;
 failSave=true;UI.resume();assert.match(staticEls.screen.innerHTML,/保存を再試行/);assert.equal(UI.run.layer,2);const hp=UI.run.hp;assert.equal(JSON.parse(store.get('mahoudama.run')).layer,1);
 click(document.getElementById('descentSaveRetry'));assert.equal(UI.run.layer,2);assert.equal(UI.run.hp,hp);
 failSave=false;click(document.getElementById('descentSaveRetry'));assert.equal(UI.run.layer,2);assert.equal(UI.run.hp,hp);assert.equal(JSON.parse(store.get('mahoudama.run')).layer,2);
}
// Greed plus a capped single orb makes both ordinary rest rewards impossible.
for(const hard of [false,true]){
 const q=C.newRun('forest',52,hard);q.curses=['greed'];q.balls=[C.mk('fire',hard?10:6,q)];q.phase='map';const rest=q.map.flat().find(n=>n.type==='rest');q.hp=20;UI.run=q;UI.enter(rest.id);
 assert(document.getElementById('a').disabled&&document.getElementById('b').disabled);assert.match(staticEls.screen.innerHTML,/何もせず進む/);click(document.getElementById('prepSkip'));assert.equal(UI.run.phase,'map');assert.equal(UI.run.pos,rest.id);assert.equal(UI.run.hp,20);assert(C.choices(UI.run).length>0);
}
const audio=fs.readFileSync(require.resolve('../docs/sfx.js'),'utf8');const sfxctx={window:null,addEventListener:noop,document:{addEventListener:noop},console};sfxctx.window=sfxctx;vm.createContext(sfxctx);vm.runInContext(audio,sfxctx);assert(sfxctx.SFX.names.includes('descend2')&&sfxctx.SFX.names.includes('descend3'));
// The Overworld is one scene per layer, not mirrored copies; normal and peek have identical choices and route geometry.
for(const L of [1,2,3]){
 const r=C.newRun('overworld',71);r.layer=L;r.map=C.makeMap(r.seed,L,r.course);r.balls=[C.mk('fire',3)];r.phase='map';UI.run=r;UI.map();
 const raw=staticEls.screen.innerHTML,snap=JSON.stringify(UI.run);
 assert.equal((raw.match(/class="isle"/g)||[]).length,0);
 assert.equal((raw.match(/map_overworld(?:_L[23])?\.webp/g)||[]).length,1);
 assert(raw.includes(L===1?'single-scene':'class="deepmap"'));
 const route=[...raw.matchAll(/data-n="([^"]+)" style="([^"]+)"/g)].map(q=>q.slice(1));
 assert.equal(route.length,r.map.flat().length);
 assert.equal((raw.match(/\bnd [^"]*\bcan\b/g)||[]).length,C.choices(r).length);
 UI.map(true);const peek=staticEls.modal.innerHTML;
 assert.deepEqual([...peek.matchAll(/data-n="([^"]+)" style="([^"]+)"/g)].map(q=>q.slice(1)),route);
 assert.equal(JSON.stringify(UI.run),snap);click(document.getElementById('mClose'));
}
const css=fs.readFileSync(require.resolve('../docs/style.css'),'utf8');
assert.match(css,/\.mapscroll\.overworld\.single-scene\{[^}]*background-repeat:no-repeat/);
assert.match(css,/\.mapscroll\.overworld \.deepmap\{[^}]*background-repeat:no-repeat/);
console.log('OK Overworld L1-3 single scene and exact same map route in peek, no run mutation');
console.log('OK real UI handlers: room details, character, inventory, altar/peek, no run mutations and distinct descent cues');

// Actual UI map routes to its own layer, returning from settings also preserves route.
for(const L of [1,2,3]){
 const q=C.newRun('forest',81);q.layer=L;q.map=C.makeMap(q.seed,L,q.course);q.balls=[C.mk('fire',3)];q.phase='map';UI.run=q;UI.map();
 assert.deepEqual(musicRoutes.at(-1),['forest',L,'battle']);
 const count=musicRoutes.length;UI.map(true);assert.equal(musicRoutes.length,count);click(document.getElementById('mClose'));
 click(document.getElementById('se'));click(document.getElementById('mClose'));assert.deepEqual(musicRoutes.at(-1),['forest',L,'battle']);
}
console.log('PASS map UI uses layer BGM; peek does not interrupt; settings returns to correct map BGM');

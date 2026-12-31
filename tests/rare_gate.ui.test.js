'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},mem=new Map(),battles=[];
let fail=false;
const clone=x=>JSON.parse(JSON.stringify(x));
const src=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8').replace("$('btnPause').onclick = pause; title();","$('btnPause').onclick = pause;").replace('return {pause, title, map,','return {shop,rareBossGate,room,pause, title, map,');
function boot(){
 const els=new Map(),clicks=new Map(),frames=[];let frameId=0,clock=0;
 const el=()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v;},innerHTML:'',hidden:true,scrollTop:0,clientHeight:300,scrollHeight:1600,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},querySelectorAll:()=>[],querySelector:()=>null,append:noop,addEventListener(k,f){this['ev_'+k]=f;},remove:noop});
 const getElementById=k=>{if(!els.has(k))els.set(k,el());return els.get(k);};
 const screen=getElementById('screen'),field=getElementById('rareGateField');field.getBoundingClientRect=()=>({left:0,top:0,width:320,height:430});screen.firstChild=el();screen.querySelector=q=>q==='.mapscroll'?getElementById('mapscroll'):null;
 let html='';Object.defineProperty(screen,'innerHTML',{get(){return html;},set(v){html=v;this.scrollTop=0;}});
 const querySelectorAll=q=>{
  if(q==='[data-rare-door]')return [...html.matchAll(/data-rare-door="([^"]+)"/g)].map(m=>{const n=el();n.dataset.rareDoor=m[1];clicks.set(m[1],n);return n;});
  return [];
 };
 field.querySelectorAll=q=>querySelectorAll(q);
 const stub=()=>new Proxy({}, {get:(o,k)=>o[k]||noop});
 const ctx={D,C,document:{getElementById,querySelectorAll,addEventListener:noop,createElement:el,body:el()},addEventListener:noop,localStorage:{getItem:k=>mem.get(k)||null,setItem:(k,v)=>{if(fail&&k==='mahoudama.run')throw Error('disk full');mem.set(k,v)},removeItem:k=>mem.delete(k)},requestAnimationFrame:f=>{frames.push(f);return ++frameId;},matchMedia:()=>({matches:false}),location:{search:'?debug'},SFX:stub(),MUS:stub(),ADAPT:stub(),FX:stub(),Battle:{active:false,start(o){battles.push(o);if(o.onBossSelected)assert(o.onBossSelected(o.bossKey));return Promise.resolve();},stop:noop},setTimeout:noop,console};ctx.window=ctx;
 vm.createContext(ctx);vm.runInContext(src,ctx);
 return {ui:ctx.__g.UI,screen,el:getElementById,click(id){getElementById(id).onclick?.()},choose(id){assert(clicks.has(id));clicks.get(id).ev_click();},
  tick(n=1){for(let j=0;j<n&&frames.length;j++){const f=frames.shift();clock+=16;f(clock);}},
  movePoint(x,y,id=1){field.ev_pointerdown({target:{closest:()=>null},button:0,pointerId:id,clientX:x,clientY:y,preventDefault:noop});},
  dragPoint(x,y,id=1){field.ev_pointermove({pointerId:id,clientX:x,clientY:y});},endDrag(id=1){field.ev_pointerup({pointerId:id});}};
}
let b=boot(),r=C.newRun('forest',19);r.char='';r.gold=50;r.balls=[C.mk('fire',3)];r.phase='map';C.enter(r,r.map.flat().find(n=>n.type==='shop').id);r.st={cs:{ball:[],item:[],art:[]},sold:[],healed:false,sale:.25};r.items=[{p:'heal'},{p:'ward'},{p:'scope'}];b.ui.run=r;b.ui.shop();
assert.match(b.screen.innerHTML,/異端の鍵/);assert.match(b.screen.innerHTML,/rare-key-shelf/);assert(b.screen.innerHTML.indexOf('アーティファクト')<b.screen.innerHTML.indexOf('rare-key-shelf'));
b.screen.scrollTop=590;
fail=true;b.click('buyRareGateKey');assert.equal(b.ui.run.gold,50);assert(!b.ui.run.rareGateKey);
fail=false;b.click('buyRareGateKey');assert.equal(b.ui.run.gold,40);assert.equal(b.ui.run.items.length,3);assert(b.ui.run.rareGateKey);assert.equal(b.screen.scrollTop,590);assert.match(b.screen.innerHTML,/所持中/);b.click('buyRareGateKey');assert.equal(b.ui.run.gold,40);
r=b.ui.run;r.layer=3;r.map=C.makeMap(r.seed,3,'forest');r.phase='map';r.node=null;r.pos=r.map.at(-2).find(n=>n.next.includes('boss')).id;r.path=[r.pos];r.st={};b.ui.run=r;b.ui.map();
assert.match(b.screen.innerHTML,/rare-gate-node/);assert.match(b.screen.innerHTML,/異端の門/);assert.match(b.screen.innerHTML,/node_rift/);
const old=clone(r);fail=true;b.ui.enter('boss');assert.deepEqual(clone(b.ui.run),old);assert(!b.screen.innerHTML.includes('rare-door-portrait'));
fail=false;b.ui.enter('boss');assert.equal(b.ui.run.phase,'node');assert.equal(b.ui.run.rareGateKey,true);assert.equal((b.screen.innerHTML.match(/data-rare-door=/g)||[]).length,4);assert.match(b.screen.innerHTML,/id="rareGateEnter" disabled/);assert(!b.screen.innerHTML.includes('rare-field-portrait'));assert(!b.screen.innerHTML.includes('<b>'+D.BOSS_RARE[0].name+'</b>'));assert.equal(battles.length,0);
const selected=D.BOSS_RARE[2];const initial=b.el('rareGatePlayer').style.left;b.choose(selected.id);assert.equal(b.ui.run.rareGateKey,true);assert.equal(battles.length,0);assert.equal(b.el('rareGateEnter').disabled,true);assert.equal(b.el('rareGatePlayer').style.left,initial);
b.tick(7);assert.notEqual(b.el('rareGatePlayer').style.left,initial);assert.equal(b.el('rareGateEnter').disabled,true);
b.tick(240);assert.equal(b.el('rareGateEnter').disabled,false);assert.equal(b.el('rareGateStatus').textContent,selected.name);
fail=true;b.click('rareGateEnter');assert(b.ui.run.rareGateKey);assert(!b.ui.run.rareGateFight);assert.equal(battles.length,0);
fail=false;
// A completely fresh UI VM can recover the gate from the saved, unconsumed item.
const uncommitted=JSON.parse(mem.get('mahoudama.run'));b=boot();b.ui.run=uncommitted;b.ui.resume();assert.match(b.screen.innerHTML,/異端の門/);assert.equal((b.screen.innerHTML.match(/data-rare-door=/g)||[]).length,4);// Drag on the open floor to the lower-right portal, then tap the other door.
b.movePoint(160,385);b.dragPoint(320*.79,430*.74);b.endDrag();b.tick(240);assert.equal(b.el('rareGateEnter').disabled,false);assert.equal(b.el('rareGateStatus').textContent,D.BOSS_RARE[3].name);
b.choose(selected.id);assert(b.el('rareGateEnter').disabled);b.tick(240);assert.equal(b.el('rareGateStatus').textContent,selected.name);b.click('rareGateEnter');
assert.equal(battles.length,1);assert.equal(battles[0].bossKey,selected.img);assert(!b.ui.run.rareGateKey);assert.equal(b.ui.run.rareGateFight.bossId,selected.id);assert.equal(b.ui.run.gold,40);
const committed=JSON.parse(mem.get('mahoudama.run'));b=boot();b.ui.run=committed;b.ui.resume();assert.equal(battles.length,2);assert.equal(battles[1].bossKey,selected.img);assert.equal(b.ui.run.gold,40);assert(!b.ui.run.rareGateKey);
console.log('OK traversable field (tap + drag, actual movement before confirmation) and actual shop bottom purchase, fixed 10 coins despite discount, no double charge, scroll, node gate, four doors, save failures, reload before and after confirmed encounter, exact boss key');

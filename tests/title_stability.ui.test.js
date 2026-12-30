'use strict';
// Exercise the real title layout function with browser-measured rectangles, a
// ResizeObserver and delayed asset decode. No resize event should move scenery
// unless the actual viewport/menu geometry changes.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
global.window={D:require('../docs/data.js')};require('../docs/ritual.js');const R=window.RIT;
const source=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
let W=390,H=844,menuTop=680,menuLeft=0,go=false,callbacks=[],listeners={},now=1000,floorCalls=0,prepared=0,redraws=0;
const element=()=>({style:{setProperty(k,v){this[k]=v}},dataset:{},classList:{add(){}},isConnected:true});
const art=element(),menu=element(),gate=element(),swirl=element(),holy=element(),box=element();
box.parentNode=art;art.parentNode={querySelector:k=>k==='.menu'?menu:null};
box.getBoundingClientRect=()=>({width:W,height:H,left:0,top:0});menu.getBoundingClientRect=()=>({width:W,height:H-menuTop,left:menuLeft,top:menuTop});
art.querySelector=k=>({'.cgate':null,'.cswirl':swirl,'.choly':holy}[k]);
box.children=R.GROUPS.map(q=>{const e=element();e.dataset.g=q.id;return e;});
const api={GROUPS:R.GROUPS,geometry:R.geometry,get state(){return {go}},setFloor(v,x){floorCalls++;R.setFloor(v,x);},prepare(el){prepared++;el._wind={reset(){},step(t){assert.equal(t,now/1000);redraws++;}}}};
const ctx={RIT:api,window:{RIT:api},$:id=>id==='cast'?box:null,performance:{now:()=>now},getComputedStyle:e=>{assert.equal(e,menu);return {paddingTop:'12px',paddingLeft:'14px'};},
 addEventListener:(k,f)=>listeners[k]=f,removeEventListener:k=>delete listeners[k],setInterval:()=>1,clearInterval(){},
 ResizeObserver:class {constructor(fn){callbacks.push(fn)}observe(){}disconnect(){callbacks=[]}}};
vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function castOn(ft)'),source.indexOf('/* 開いた瞬間'))+';castOn(true);',ctx);
const snapshot=()=>({ground:art.style['--ground-fit'],gate:{left:art.style['--mx'],top:art.style['--my']},groups:box.children.map(e=>({left:e.style.left,top:e.style.top,width:e.style.width,height:e.style.height}))});
const check=()=>{const g=R.geometry(W,H);assert.equal(art.style['--ground-fit'],g.groundFit);for(const [i,q] of R.GROUPS.entries()){const [x,y,k]=g.groups[q.id];assert.equal(parseFloat(box.children[i].style.left),x*W);assert.equal(parseFloat(box.children[i].style.top),y*H);assert.equal(parseFloat(box.children[i].style.width),q.size[0]*k);}assert.equal(parseFloat(art.style['--mx']),g.c[0]);assert.equal(parseFloat(art.style['--my']),g.c[1]);assert.equal(g.c[0],g.gate[0]);assert.equal(g.c[1],g.gate[1]);};
assert.equal(prepared,3);assert.equal(floorCalls,1);check();let s=snapshot();
listeners.resize();callbacks[0]();assert.deepEqual(snapshot(),s);assert.equal(floorCalls,1);assert.equal(redraws,0);
menuTop=600;callbacks[0]();assert.equal(floorCalls,2);assert.equal(redraws,3);check();assert.notDeepEqual(snapshot(),s);s=snapshot();
go=true;box.children[0].style.left='900px';listeners.resize();assert.equal(box.children[0].style.left,'900px');
go=false;box.children[0].dataset.titleRelayout='1';listeners.resize();assert.deepEqual(snapshot(),s);assert.equal(box.children[0].dataset.titleRelayout,undefined);check();
W=844;H=390;menuLeft=620;menuTop=180;listeners.resize();check();assert.equal(floorCalls,4);s=snapshot();
callbacks[0]();assert.deepEqual(snapshot(),s);assert.equal(floorCalls,4);
box.isConnected=false;listeners.resize();assert.equal(callbacks.length,0);assert.equal(listeners.resize,undefined);
assert.match(source,/fetchpriority="high" decoding="async"/);
assert.match(fs.readFileSync(require.resolve('../docs/style.css'),'utf8'),/\.title\.rit\.scene-ground\{height:min\(100%,100svh\)\}/);
console.log('PASS stable first measurement, unchanged resize, menu resize, same-size flight restore, rotation, observer cleanup, image priority and stable mobile viewport');

'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;


const start=async (type,auto,soft=false)=>{const run=C.newRun('forest',19);run.balls=Array.from({length:9},()=>C.mk('fire',3));await Bt.start({run,node:{type,r:0},P:C.derive(run),seed:8,combatSeed:44,set:{auto,soft,shake:false},onEnd:noop});return Bt.B;};
const step=n=>{for(let i=0;i<n;i++)Bt.tick(1/60);};
const ev=(t,id,x=200,y=500)=>handlers[t]({pointerId:id,pointerType:'touch',clientX:x,clientY:y,preventDefault:noop,type:t});
const state=B=>JSON.stringify({t:B.t,st:B.st,shots:B.shots||0,balls:B.balls.map(b=>[b.x,b.y,b.vx,b.vy,b.t]),q:B.q.length,warn:B.warn.map(w=>[w.t,w.x,w.y]),p:{x:B.p.x,y:B.p.y,inv:B.p.inv},en:B.en.map(e=>[e.x,e.y,e.hp,e.born]),hp:B.hp});
(async()=>{
for(const kind of ['battle','elite','boss']){
 const results=[];
 for(const [soft,skip] of [[false,false],[true,false],[false,true]]){
  let B=await start(kind,true,soft);const initial=state(B);
  while(B.state==='intro'){
   if(skip&&B.st>.3)ev('pointerdown',1);
   step(1);if(B.state==='intro'){assert.equal(B.t,0);assert.equal(B.shots||0,0);assert.equal(B.q.length,0);assert(B.warn.every(w=>w.t===0));}
  }
  assert.equal(B.t,0);assert.equal(B.shots||0,0);
  const atStart=state(B);step(20);results.push([atStart,state(B)]);Bt.stop();
 }
 assert.deepEqual(results[0],results[1],kind+' soft unchanged');assert.deepEqual(results[0],results[2],kind+' skip unchanged');
}
for(const cancel of ['pause','lostpointercapture','blur']){
 let B=await start('battle',false);while(B.state==='intro')step(1);B.god=true;
 ev('pointerdown',1);ev('pointermove',1,220,500);ev('pointerdown',2,200,200);step(10);
 assert(B.shots>0);
 if(cancel==='pause'){Bt.paused=true;Bt.paused=false;}else if(cancel==='blur')globalHandlers.blur();else ev('lostpointercapture',2);
 // Clear shot queue for intentionally requested burst before testing stale held input.
 for(const s of B.slots){s.ready=true;s.cd=0;}B.q=[];B.qT=0;const before=B.shots;step(10);
 assert.equal(B.shots,before,cancel+' must not latch manual firing');Bt.stop();
}
console.log('PASS intro clock all modes, no stale shot after pause/lost pointer/blur');
})().catch(e=>{console.error(e);process.exitCode=1;});

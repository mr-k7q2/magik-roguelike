'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):noop});
const els=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],hidden:false}),document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:el,body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class Img{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.05;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync('docs/battle.js','utf8'),ctx);
const Bt=ctx.Battle;

const f=(b,l)=>C.spec(C.mk(b,l,{hard:true}),{atk:1,bspd:1,crit:0,bounce:7});
for(const lv of [1,2,3,4,5,6,7,8,9,10]){const k=lv<=6?1:1+(lv-6)*.1;assert.equal(C.rangeScale(lv),k);const q=f('fire',lv);assert(Math.abs(q.r-.2*k)<1e-9);assert(Math.abs(q.dmg-10*(1+.34*(lv-1)))<1e-9);}
assert(Math.abs(f('bomb',10).boom-(1.15+.08*10)*1.4)<1e-9);
assert(Math.abs(f('grav',10).grav-(1.6+.15*10)*1.4)<1e-9);
assert.equal(C.rangeScale(6),1);assert.equal(C.rangeScale(10),1.4);
const r=C.newRun('forest',8,true);r.balls=[C.mk('fire',6,r)];assert.match(C.cardInfo(r,{k:'ball',b:'fire',n:1,r:0}).tag,/範囲\+10%/);
async function init(b,lv){
 const r=C.newRun('forest',14,true);r.balls=[C.mk(b,lv,r)];await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.p.x=5;B.p.y=8;B.aim=0;return B;
}
const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;e.r=.1;e.br=.1;return e};
function fire(B){B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);}
(async()=>{
 // Direct orb actual hit at a distance between Lv6 and Lv10 radii.
 for(const lv of [6,10]){
  const B=await init('fire',lv),e=target(5,5.345),s=B.slots[0].s;
  const b={s,slot:B.slots[0],gen:0,x:4.93,y:5,vx:7,vy:0,t:0,tr:[],bn:7,ret:false,k:1,n:0,rot:0,small:false};
  Bt.stepBall(b,.01);assert.equal(e.hp<e.max,lv===10);Bt.stop();
 }
 // Explosion edge hit and matching visible effect radius.
 for(const lv of [6,10]){
  const B=await init('bomb',lv),e=target(5,8),q=target(7.25,8),s=B.slots[0].s;
  Bt.strike({s,slot:B.slots[0],x:e.x,y:e.y,k:1,n:0,vx:1,vy:0,small:false},e);
  assert.equal(q.hp<q.max,lv===10);assert.equal(B.fx.find(x=>x.k==='boom').r,s.boom);Bt.stop();
 }
 // Form collision: laser path is thickened, not only its visual art.
 for(const lv of [6,10]){
  const B=await init('laser',lv),e=target(7,8.375);fire(B);const f=B.fm.find(q=>q.k==='beam');assert.equal(f.range,C.rangeScale(lv));
  for(let i=0;i<8;i++)Bt.tick(1/60);assert.equal(e.hp<e.max,lv===10);Bt.stop();
 }
 // Lightning arc reaches a separate enemy further away at Lv10.
 for(const lv of [6,10]){
  const B=await init('thunder',lv),e=target(4,8),q=target(8,8),s=B.slots[0].s;
  Bt.strike({s,slot:B.slots[0],x:e.x,y:e.y,k:1,n:0,vx:1,vy:0,small:false},e);
  assert.equal(q.hp<q.max,lv===10);assert.equal(Bt.miniS(s).rangeScale,C.rangeScale(lv));Bt.stop();
 }
 // Every shape has a range multiplier at creation; aura stores and displays its widened radius.
 for(const k of ['wave','aura','tornado','sat','quake','chain','blade']){
  const B=await init(k,10);target(8,10);fire(B);const f=B.fm[0];assert(f&&f.range===1.4,k);
  if(k==='aura')assert(Math.abs(f.r-(1.9+Math.min(.9,f.s.dmg/60))*1.4)<1e-9);Bt.draw();Bt.stop();
 }
 console.log('OK Lv1-6 unchanged, Lv7-10 +10/20/30/40% range; actual ball, blast, beam collisions and all shape form scaling');
})().catch(e=>{console.error(e);process.exitCode=1});

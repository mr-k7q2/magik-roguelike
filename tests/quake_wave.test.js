'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/quake-proof node tests/quake_wave.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
async function init(lv,x=2.5,y=8.5,a=0,split=false,rank=1){
 const r=C.newRun('forest',14,true);
 r.balls=[C.mk('quake',lv,r)];if(rank>1)r.balls[0].fr=rank;if(split){r.balls.push(C.mk('split',lv,r));C.fuse(r,0,1);}
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.p.x=x;B.p.y=y;B.aim=a;B.shLog={};return B;
}
const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;e.r=.07;e.br=.07;return e};
const fire=B=>{B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);const f=B.fm.find(q=>q.k==='quake');assert(f,'actual slot fired arc');return f;};
const advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
(async()=>{
 // Arc spreads radially rather than one projectile; fan targets, actual order, stable origin.
 const B=await init(6), near=target(4.0,8.5), center=target(7.0,8.5), upper=target(6.5,6.8), lower=target(6.5,10.2), outside=target(4.5,12.0),rear=target(1.5,8.5);
 const f=fire(B),r0=f.rad;advance(12);assert(f.rad>r0);assert(near.hp<near.max);assert.equal(center.hp,center.max);assert.equal(upper.hp,upper.max);
 const once=near.hp;B.p.x=2.5;B.p.y=12.5;capture('01-early');advance(29);capture('02-spreading');assert.equal(f.ox,2.5);assert.equal(f.oy,8.5);assert(upper.hp<upper.max&&lower.hp<lower.max,'flanking enemies on growing arc');
 advance(26);capture('03-far');assert(center.hp<center.max);assert.equal(near.hp,once,'single hit per wave');assert.equal(outside.hp,outside.max);assert.equal(rear.hp,rear.max);assert(f.got.has(center)&&f.got.has(upper)&&f.got.has(lower));assert.equal(f.got.size,4);assert(near.slow>=0);Bt.stop();
 // Wall + breakable both stop only their respective angles; flank remains active; after removing blocked tile, no delayed tunneling.
 for(const type of [1,2]){
  const B=await init(6);B.m[8][5]=type;B.hpB['5,8']=6;
  const blocked=target(7.5,8.5),flank=target(7.4,6.4),ahead=target(4.5,8.5);
  const f=fire(B);advance(28);assert(ahead.hp<ahead.max);assert.equal(B.m[8][5],type);assert.equal(B.hpB['5,8'],6);assert(f.rays.some(Number.isFinite));assert(f.rays.some(x=>x===Infinity));capture('04-wall-'+type);B.m[8][5]=0;advance(40);assert.equal(blocked.hp,blocked.max,'blocked direction cannot revive');assert(flank.hp<flank.max,'adjacent open direction keeps advancing');Bt.stop();
 }
 // Level 7–10 widen angle and extend range; old LV6 misses an otherwise clear edge.
 for(const lv of [6,7,8,9,10]){
  const B=await init(lv,5.5,14.5,-Math.PI/2),e=target(8.55,10.58),far=target(5.5,1.65);
  const f=fire(B);assert.equal(f.range,C.rangeScale(lv));assert(Math.abs(f.half-.5*C.rangeScale(lv))<1e-9);assert(Math.abs(f.maxR-6.5*1.8*C.rangeScale(lv))<1e-9);
  advance(160);assert.equal(far.hp<far.max,lv>=7);if(lv===6)assert.equal(e.hp,e.max);if(lv===10)assert(e.hp<e.max);Bt.stop();
 }
 // Split-color derives real miniature arcs, both range and shape remain, bounded simultaneous count.
 {const B=await init(10,2.5,8.5,0,true);for(let i=0;i<10;i++)target(3.5+i*.4,8.2+(i%3)*.25);const f=fire(B);let seen=false;
  for(let i=0;i<105;i++){advance();const m=B.fm.filter(q=>q.mini&&q.k==='quake');assert(m.length<=24);for(const q of m){seen=true;assert(q.maxR<f.maxR);assert(q.half<f.half);assert.equal(q.range,f.range);assert(q.rays.length===13);assert(q.dv<=3);}}
  assert(seen,'split color actually spawned mini quake');Bt.stop();}
 // Form II is one full circle, III exactly two circles at the initial launch origin.
 for(const rank of [2,3])for(const wall of [0,1,2]){
   const B=await init(6,5.5,8.5,0,false,rank);if(wall)B.m[8][7]=wall;
   const right=target(8.5,8.5),left=target(2.5,8.5),top=target(5.5,5.5),bottom=target(5.5,11.5);
   const f=fire(B);assert(f.fullCircle&&f.half===Math.PI&&f.rays.length===73);const waves=new Set([f]);advance(8);B.p.x=4.5;B.p.y=12.5;
   for(let i=0;i<110;i++){advance();for(const q of B.fm)if(q.k==='quake'&&!q.mini){waves.add(q);assert(q.fullCircle);assert.equal(q.ox,5.5);assert.equal(q.oy,8.5);assert.equal(q.th,.3);}if(i===23)capture('rank-'+rank+'-wall-'+wall);}
   assert.equal(waves.size,rank===2?1:2);for(const q of waves){assert(q.got.has(left)&&q.got.has(top)&&q.got.has(bottom));assert.equal(q.got.has(right),!wall);}
   assert.equal(right.hp<right.max,!wall);assert.equal(B.m[8][7],wall);assert(left.hp<left.max&&top.hp<top.max&&bottom.hp<bottom.max);Bt.stop();
 }
 // Uncluttered native proof: vertical aim, expanding arc snapshots before any target collision;
 // second volley with central wall demonstrates a real gap, not a straight projectile.
 if(native&&out){
  const B=await init(10,5.5,13.5,-Math.PI/2);target(5.5,15.5);const f=fire(B);
  advance(14);capture('preview-arc-early');advance(24);capture('preview-arc-middle');advance(22);capture('preview-arc-far');Bt.stop();
  const W=await init(10,5.5,13.5,-Math.PI/2);target(5.5,15.5);W.m[9][5]=1;fire(W);advance(48);capture('preview-arc-wall');Bt.stop();
 }
 console.log('PASS quake: fixed launch origin, true radial arc swept hit, forward-only, no repeated hit, directional solid/breakable obstruction incl. no revival, Lv7+ range, split mini cap; '+(native?'native Canvas / original art rendered':'mock canvas'));
})().catch(e=>{console.error(e);process.exitCode=1});

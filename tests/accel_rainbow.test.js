'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core.js'),D=require('../docs/data.js');
const noop=()=>{},near=(a,b,txt)=>assert(Math.abs(a-b)<1e-5,txt||`${a} != ${b}`),speed=b=>Math.hypot(b.vx,b.vy);
const r=C.newRun('forest',14,true);r.balls=[C.mk('accel',6,r)];
const P=C.derive(r),pure=id=>C.spec(C.mk(id,6,r),P),fusion=(base,color)=>{const run=C.newRun('forest',14,true);run.balls=[C.mk(base,6,run),C.mk(color,6,run)];assert(C.fuse(run,0,1));return C.spec(run.balls[0],C.derive(run));};
assert(pure('accel').accel>0&&!pure('accel').grow);assert(pure('rainbow').grow>0&&!pure('rainbow').accel);
assert(!D.BALLS.accel.desc.includes('威力'));assert(D.BALLS.rainbow.desc.includes('威力'));
const meteor=fusion('accel','star');assert(meteor.meteor);assert(meteor.accel>pure('accel').accel);
const rainbowStar=fusion('rainbow','star');assert(rainbowStar.sure===3&&rainbowStar.growCap===3.4);
const grad={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,p)=>['createPattern','createRadialGradient','createLinearGradient'].includes(p)?()=>grad:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop}),els=new Map();
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
const document={getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:el,querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.99;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync('docs/battle.js','utf8').replace('window.Battle = {','window.AccelTest={bounced,launch,formMake,formStep,formStage,formAccel,formGrow,fHit,meteorCritChance,accelFactor};window.Battle = {'),ctx);
const Bt=ctx.Battle,A=ctx.AccelTest;
async function init(){await Bt.start({run:r,node:{type:'battle',r:0},P,seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});const b=Bt.B;b.manual=true;b.god=true;b.state='play';b.en=[];b.warn=[];b.wave=b.waves.length;b.eb=[];b.grw=[];b.small=[];b.wT=1e9;b.satNodes=[];b.m=b.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===b.m.length-1?1:0));b.p.x=3.5;b.p.y=8.5;b.aim=0;b.t=2;return b;}
const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=0;e.born=3;e.r=.15;e.br=.15;return e;};
const ball=s=>({s,bn:20,n:0,k:1,vx:s.spd,vy:0,x:5,y:8,t:0,tr:[],rot:0,small:false});
(async()=>{
 let B=await init();
 let a=ball(pure('accel')),rb=ball(pure('rainbow')),both=ball(fusion('rainbow','accel'));
 for(let i=1;i<=20;i++){A.bounced(a);A.bounced(rb);A.bounced(both);near(a.k,1,'acceleration never changes damage');near(speed(rb),rb.s.spd,'rainbow never changes speed');assert(speed(a)<=a.s.spd*2+1e-6);assert(both.k<=2.6+1e-6);}
 near(a.accelMul,2);near(speed(a),a.s.spd*2);near(rb.k,2.6);assert(speed(both)>both.s.spd&&both.k>1);
 // Actual wall collision path through stepBall, not just the bounce helper.
 const sl=B.slots[0];A.launch(sl);let shot=B.balls.at(-1);shot.x=9.95;shot.y=8.5;shot.vx=Math.abs(shot.vx);shot.vy=0;const baseSpeed=speed(shot);Bt.stepBall(shot,.04);assert(shot.n>0);assert(speed(shot)>baseSpeed);near(shot.k,1);
 // Each launch starts fresh, even when the previous projectile is still present.
 sl.ready=true;A.launch(sl);const fresh=B.balls.at(-1);near(fresh.k,1);near(fresh.accelMul||1,1);near(speed(fresh),fresh.s.spd);
 // Meteor actual strike uses speed not damage multiplier. Forced no natural crit.
 let e=target(5,8), m=ball(meteor);m.k=3.4;near(A.meteorCritChance(m),0);m.k=1;B.cb=0;let hp=e.hp;Bt.strike(m,e);const baseHit=hp-e.hp;
 for(let i=0;i<8;i++)A.bounced(m);near(m.k,1);near(m.accelMul,2);near(A.meteorCritChance(m),1);B.cb=0;e.hp=e.max;hp=e.hp;Bt.strike(m,e);near(hp-e.hp,baseHit*2);
 Bt.stop();console.log('OK real wall bounce, independent speed/damage, caps and per-launch reset, meteor critical on speed');
 // All nine forms: genuine fused spec plus real fHit damage. No accel direct-damage scaling.
 B=await init();
 for(const shape of ['laser','blade','wave','aura','bolt','tornado','sat','quake','chain']){
  const sa=fusion(shape,'accel'),sr=fusion(shape,'rainbow'),f={s:sa,k:sa.form,t:2.4,n:0,vx:1,vy:0,mult:1,mini:false,got:new Set(),hc:new Map()};
  e=target(5,8);B.cb=0;let hp=e.hp;A.fHit(f,e,1,undefined,0);const d0=hp-e.hp;
  e.hp=e.max;B.cb=0;hp=e.hp;A.fHit(f,e,1,undefined,4);near(hp-e.hp,d0,shape+' acceleration direct hit unchanged');assert(A.formAccel(f,4)>1);near(A.formGrow(f,4),1);
  f.s=sr;e.hp=e.max;B.cb=0;hp=e.hp;A.fHit(f,e,1,undefined,0);const d1=hp-e.hp;
  e.hp=e.max;B.cb=0;hp=e.hp;A.fHit(f,e,1,undefined,4);assert(hp-e.hp>d1,shape+' rainbow strengthens form');near(A.formAccel(f,4),1);
  B.en=[];B.fx=[];B.fm=[];
 }
 // Actual formStep speed: movement, shockwave progression and satellite orbit.
 for(const shape of ['blade','wave','tornado','quake','chain','sat']){
  const s=fusion(shape,'accel');B.p.x=3.5;B.p.y=8.5;A.formMake(s,0,null);const f=B.fm.at(-1);f.t=.8;const prev=f.k==='quake'?f.rad:f.k==='wave'?f.d:f.k==='sat'?(f.o||0):f.x;
  A.formStep(.03);const next=f.k==='quake'?f.rad:f.k==='wave'?f.d:f.k==='sat'?f.o:f.x,baseV=f.k==='sat'?3.2:f.v;
  assert(next-prev>baseV*.03,shape+' real movement accelerated');B.fm=[];
 }
 // Real aura/beam contact cadence. Beam uses both segment reflection & sustained time.
 for(const shape of ['aura','laser']){
  B.p.x=3.5;B.p.y=8.5;e=target(4,8.5);const s=fusion(shape,'accel');A.formMake(s,0,null);const f=B.fm.at(-1);f.t=shape==='aura'?1.6:.31;B.t=3;A.formStep(.01);assert(f.hc.has(e),shape+' real contact');assert(f.hc.get(e)-B.t < (shape==='aura'?.35:.12));B.fm=[];B.en=[];
 }
 // Non-travelling lightning has a shorter re-fire duration, and resets at next launch.
 const bolt= {s:fusion('bolt','accel'),ready:true,cd:0};A.launch(bolt);assert(bolt.reT<3.5&&bolt.reT>=3.5/1.5);Bt.stop();
 console.log('OK all nine real fused forms, pure speed/damage split, movement/orbit/continuous/beam tempo and immediate lightning refill');
})().catch(e=>{console.error(e);process.exitCode=1;});

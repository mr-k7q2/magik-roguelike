'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core.js'),D=require('../docs/data.js');
const noop=()=>{},near=(a,b,txt)=>assert(Math.abs(a-b)<1e-5,txt||`${a} != ${b}`),speed=b=>Math.hypot(b.vx,b.vy);
const r=C.newRun('forest',14,true);r.char='yuki';r.balls=[C.mk('egg',6,r)];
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
vm.runInContext(fs.readFileSync('docs/battle.js','utf8').replace('window.Battle = {','window.AccelTest={launch,eggStep,eggCreate,eggFire,eggAttach,miniForm,eggDraw,solid,finish};window.Battle = {'),ctx);
const Bt=ctx.Battle,A=ctx.AccelTest;
async function init(){await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});const b=Bt.B;b.manual=true;b.god=true;b.state='play';b.en=[];b.warn=[];b.wave=b.waves.length;b.eb=[];b.grw=[];b.small=[];b.wT=1e9;b.satNodes=[];b.m=b.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===b.m.length-1?1:0));b.p.x=3.5;b.p.y=8.5;b.aim=0;b.t=2;return b;}
const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;e.r=.15;e.br=.15;return e;};
const ball=s=>({s,bn:20,n:0,k:1,vx:s.spd,vy:0,x:5,y:8,t:0,tr:[],rot:0,small:false});

(async()=>{
 let B=await init(), sl=B.slots[0],e=target(5,8.5),next=target(8,8.5);
 A.launch(sl);for(let i=0;i<50;i++)Bt.tick(1/60);assert.equal(B.eggs.length,1);const egg=B.eggs[0];assert.equal(egg.host,e);assert.equal(egg.state,'attached');
 e.x=5.4;const hp=e.hp,stat=B.weaponStats[sl.s.stat.key],d=stat.damage;
 for(let i=0;i<60;i++)Bt.tick(1/60);assert.equal(egg.x,e.x);assert.equal(egg.y,e.y);assert(e.hp<hp&&stat.damage>d);
 for(let i=0;i<40;i++)A.launch(sl);assert.equal(B.eggs.length,1);assert.equal(stat.shots,1);
 Bt.hurt(e,e.hp+1,{noChain:true});for(let i=0;i<100;i++)Bt.tick(1/60);assert.equal(egg.host,next);assert(B.eggTransfers>=1);assert.equal(B.eggs[0],egg);
 // No victim in a gap does not destroy persistent eggs; next wave can be acquired.
 next.dead=true;next.hp=0;B.en=[];B.t+=.5;A.eggStep(.5);assert.equal(egg.state,'waiting');const later=target(4,8.5);
 for(let i=0;i<120;i++){B.t+=1/60;A.eggStep(1/60);}assert.equal(egg.host,later);
 Bt.draw();A.finish(false);assert.equal(B.eggs.length,0);Bt.stop();
 // Rank III has exactly three lanes; no additional copies when repeatedly fired.
 r.balls=[{...C.mk('egg',6,r),fr:3}];B=await init();sl=B.slots[0];e=target(5,8.5);e.r=1;
 A.launch(sl);assert.equal(B.eggs.length,3);assert.equal(new Set(B.eggs.map(q=>q.lane)).size,3);
 for(let i=0;i<30;i++)A.launch(sl);assert.equal(B.eggs.length,3);for(let i=0;i<100;i++)Bt.tick(1/60);assert(B.eggs.every(q=>q.host===e));
 // Derived eggs have a per-source cap, short lifetime and no expansion.
 for(let i=0;i<50;i++)A.miniForm(sl.s,B.p.x,B.p.y,0,1);assert.equal(B.eggs.filter(q=>q.kind==='mini').length,D.EGG_RULES.miniPerSource);
 for(let i=0;i<300;i++)Bt.tick(1/60);assert.equal(B.eggs.filter(q=>q.kind==='mini').length,0);assert.equal(B.eggs.length,3);Bt.stop();
 // Color proc comes from real strike, retains fused weapon stats, one parasite per source, expires.
 r.balls=[{...C.mk('fire',6,r),c:'egg'}];B=await init();sl=B.slots[0];assert(sl.s.orbEgg);e=target(5,8.5);next=target(6,8.5);
 for(let i=0;i<12;i++)Bt.strike(ball(sl.s),e);assert.equal(B.eggs.length,1);const color=B.eggs[0];assert.equal(color.kind,'color');assert.equal(color.host,e);
 Bt.hurt(e,e.hp+1,{noChain:true});for(let i=0;i<90;i++)Bt.tick(1/60);assert.equal(color.host,next);
 const elapsed=B.t;for(let i=0;i<200;i++)Bt.tick(1/60);assert(B.t>elapsed);assert.equal(B.eggs.length,0);Bt.stop();
 // When both new attributes are combined, egg migration and virus ally
 // conversion have independent state and the original orb owns their damage.
 r.balls=[{...C.mk('egg',6,r),c:'virus'}];B=await init();sl=B.slots[0];e=target(5,8.5);next=target(8,8.5);
 A.launch(sl);for(let i=0;i<50;i++)Bt.tick(1/60);assert.equal(B.eggs[0].host,e);assert(e.virus&&e.virus.until>B.t);
 Bt.hurt(e,e.hp+1,{noChain:true});assert.equal(B.virusAllies.length,1);assert(!B.en.includes(B.virusAllies[0]));for(let i=0;i<100;i++)Bt.tick(1/60);assert.equal(B.eggs[0].host,next);assert(B.virusAllied>=1);Bt.draw();Bt.stop();
 r.balls=[{...C.mk('virus',6,r),c:'egg'}];B=await init();sl=B.slots[0];e=target(5,8.5);A.launch(sl);for(let i=0;i<60;i++)Bt.tick(1/60);assert(e.virus&&B.eggs.some(q=>q.kind==='color'&&q.host===e));Bt.draw();Bt.stop();
 console.log('PASS egg flight, attachment/follow, attributed DOT, actual death migration, waiting/reacquisition, rank caps, mini lifetime, color hit/transfer/expiry, loss cleanup and draw');
})().catch(e=>{console.error(e);process.exitCode=1;});

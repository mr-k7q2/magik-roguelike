'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/abyss-battle-proof node tests/abyss_battle.test.js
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

const dt=1/60, advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}


const clone=o=>JSON.parse(JSON.stringify(o)),meta={c:{w_forest:1,rift_win:1},z:{},perks:[]};
const start=async (r,n,cb=noop,seen=noop,seed=9)=>{await Bt.start({run:r,node:n,P:C.derive(r),seed,combatSeed:seed,set:{auto:false,soft:true,shake:false},big:0,onEnd:cb,onSeen:seen});const B=Bt.B;B.manual=true;B.god=true;return B;};
function fixture(kind,layer,hard){
 for(let seed=1;seed<10000;seed++){
  const r=C.configureRun(C.newRun('forest',seed,hard),clone(meta));while(r.layer<layer)C.nextLayer(r);
  const n=r.map.flat().find(q=>q.type===kind);if(!n)continue;
  if(kind==='abyss'){const prev=r.map.flat().find(q=>q.next.includes(n.id));r.pos=prev.id;}
  C.enter(r,n.id);assert(kind==='abyss'?C.abyssAccept(r):C.riftAccept(r));
  r.balls=[C.mk('fire',3,r),C.mk('aura',3,r)];return {r,n};
 }throw Error('no '+kind+' fixture');
}
function checkCore(){
 const r=C.configureRun(C.newRun('forest',17,true),clone(meta));
 assert.deepEqual(r.riftMobEligible,['forest_boar','forest_honeybee']);
 const old=clone(r);delete old.riftMobEligible;assert.equal(C.riftMobPool(old).length,0);
 const fresh=C.configureRun(C.newRun('forest',17),{c:{},perks:[]});assert.deepEqual(fresh.riftMobEligible,[]);assert.equal(C.riftMobPool(fresh).length,0);
 const now={...clone(meta),c:{...meta.c,h_desert:1}};C.configureRun(r,now);
 assert.equal(C.riftMobPool(r).length,2);assert.equal(C.riftMobPool(C.configureRun(C.newRun('forest',17),now)).length,4);
 for(const m of D.RIFT_MOBS){assert(!D.EXTRA[m.course].some(q=>D.exImg(m.course,q)===m.img));assert(fs.existsSync(path.join(base,'assets',m.img+'.webp')));assert(D.EXTRA[m.course].some(q=>q.id===m.origin));}
 for(const kind of ['rift','abyss'])for(let i=0;i<200;i++){const plan=C.riftSwarmPlan(r,{seed:i},kind),rules=D.RIFT_SWARM_RULES[kind];assert(plan.length>=rules.min&&plan.length<=rules.max);assert.deepEqual(plan,C.riftSwarmPlan(clone(r),{seed:i},kind));assert(plan.every(q=>q.course==='forest'));}
 console.log('PASS snapshot, legacy, source course isolation, deterministic roster, all art assets');
}
(async()=>{
 checkCore();
 for(const [kind,layer,hard] of [['rift',1,false],['rift',3,true],['abyss',2,false],['abyss',2,true],['abyss',3,true]]){
  let {r,n}=fixture(kind,layer,hard),saved=clone(r),seen=[],result;
  let B=await start(r,n,x=>result=x,key=>seen.push(key),9),plan=B.riftSwarm.plan.map(q=>q.id),first=B.warn.map(x=>[x.x,x.y]),cap=B.riftSwarm.cap;
  const maxFrames=1800;let max=0,oldHp,hit=0;
  for(let i=0;i<maxFrames;i++){
   advance();const count=B.en.filter(e=>e.riftMob&&!e.dead).length+B.warn.filter(w=>w.s?.riftMob&&!w.dead).length;max=Math.max(max,count);assert(count<=cap);
   if(B.en.some(e=>e.riftMob)&&i===320)capture(kind+'-'+layer+'-'+hard);
   for(const e of B.en.filter(e=>e.riftMob)){assert(e.img===e.riftMob.img);assert(e.minion);assert(!e.big);assert(seen.includes(e.img));}
  }
  assert(max>=Math.min(cap,4),String(max));assert(B.riftSwarm.spawned>=4);assert(seen.every(k=>!k.startsWith('en_rift_')||k.startsWith('en_rift_forest_')));
  const old=B.en.find(e=>e.riftMob&&!e.dead);assert(old);oldHp=B.hp;const k0=B.kills,c0=B.coins,B0=B.bombs_left;
  Bt.hurt(old,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});assert(old.dead);assert.equal(B.kills,k0);assert.equal(B.coins,c0);assert.equal(B.bombs_left,B0);
  // Killing mobs frees capacity and allows further arrivals but cannot spawn indefinitely.
  for(let i=0;i<maxFrames&&B.riftSwarm.spawned<plan.length;i++){for(const e of B.en.filter(e=>e.riftMob&&!e.dead))Bt.hurt(e,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});advance();}
  assert.equal(B.riftSwarm.spawned,plan.length);assert.equal(B.coins,c0);assert.equal(B.kills,k0);
  // Restart uses stored encounter seeds, independent of caller seed.
  Bt.stop();r=clone(saved);B=await start(r,n,x=>result=x,noop,777);assert.deepEqual(B.riftSwarm.plan.map(q=>q.id),plan);assert.deepEqual(B.warn.map(x=>[x.x,x.y]),first);
  advance(600);const aliveMobs=B.en.filter(e=>e.riftMob&&!e.dead);assert(aliveMobs.length);
  // Finish elites first. Already-arrived mobs must still be killed but queued mobs cancel.
  for(const e of B.en.filter(e=>e.big?.riftElite&&!e.dead)){e.gone=0;Bt.hurt(e,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});}
  assert(B.riftSwarm.cancelled);assert.equal(B.warn.filter(w=>w.s?.riftMob).length,0);assert(aliveMobs.some(e=>!e.dead));advance(120);assert.equal(B.state,'play');const spawned=B.riftSwarm.spawned;
  for(const e of B.en.filter(e=>e.riftMob&&!e.dead))Bt.hurt(e,1e12,{sub:true,src:C.otherStat('fixture','検証','ic_bomb')});advance(180);
  assert.equal(B.riftSwarm.spawned,spawned);assert(result?.win);assert.equal(result.kills,kind==='rift'?1:2);assert.deepEqual(clone(result.alteredMobs),{spawned,killed:spawned});
  if(kind==='rift')assert.equal(C.riftComplete(r),1);else assert.equal(C.abyssComplete(r,result),'abyss_core');
  Bt.stop();console.log('PASS actual',kind,layer,hard,'cap',cap,'max concurrent',max,'fixed roster',plan.length,'cancelled remainder',plan.length-spawned);
 }

 // Tightened hard fissure: actual movement with no dodge/immunity, then actual contact damage.
 {
  const {r,n}=fixture('abyss',2,true);r.arts=['boots'];const B=await start(r,n);advance(160);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
  B.riftSwarm.at=Infinity;B.hz=[];B.eb=[];B.warn=[];B.p.x=5.5;B.p.y=9.5;
  for(let j=0;j<B.en.length;j++){const e=B.en[j];e.frz=1e6;e.touch=0;e.act=null;e.gOff=1e9;e.x=2.5+j%7;e.y=2.5+Math.floor(j/7);}
  B.god=false;B.p.inv=0;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;B.hp=70;B.abyssStartAt=B.t-2;B.abyssFissureAt=0;advance();
  const marks=B.hz.filter(h=>h.art?.kind==='abyssRift'),hp=B.hp;assert(marks.length);assert(marks.every(h=>h.r===1.52&&h.warn===1.05));const p=B.p,candidates=[];
  for(let x=2;x<=8;x++)for(let y=5;y<=13;y++){const px=x+.5,py=y+.5,d=Math.hypot(px-p.x,py-p.y);if(d<=B.P.spd*1.05*.80&&marks.every(h=>Math.hypot(px-h.x,py-h.y)>h.r+.36))candidates.push([px,py,d]);}
  candidates.sort((a,b)=>a[2]-b[2]);assert(candidates.length);const [x,y]=candidates[0];
  B.bot=(_,move)=>{const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);move(d>.04?[dx/Math.max(d,.45),dy/Math.max(d,.45)]:[0,0]);};
  advance(76);assert.equal(B.hp,hp);assert(marks[0].on);B.bot=null;B.p.x=marks[0].x;B.p.y=marks[0].y;B.p.inv=0;advance();assert(B.hp<hp);Bt.stop();
  console.log('PASS hard 1.52-radius 1.05-second fissure: walking escape, actual damage');
 }
 const {r,n}=fixture('abyss',2,true);delete r.riftMobEligible;const B=await start(r,n);advance(600);assert.equal(B.riftSwarm,undefined);assert(B.en.every(e=>!e.riftMob));Bt.stop();console.log('PASS accepted older snapshot remains unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});

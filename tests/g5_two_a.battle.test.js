'use strict';
// Controlled actual battle events for generation-four science and martial spells. Optional
// G4_BATTLE_SOURCE points to a composed integration snapshot during development.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
for(let i=87;i<=95;i++)D.ASSET_REVISIONS['evo_'+i] ||= 'mock';
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop},draws=[];
const canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createLinearGradient'||p==='createRadialGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):p==='drawImage'?((im,...args)=>{assert(args.every(Number.isFinite));draws.push(im.src||'offscreen');}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=384}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(process.env.G4_BATTLE_SOURCE||path.join(__dirname,'../docs/battle.js'),'utf8').replace('window.Battle = {','window.sci={g4Emit,formMake,g4ScienceTick,g4Sig,orbBarrierGuard,g5TwoATick};window.Battle = {'),ctx);const Bt=ctx.Battle,T=ctx.sci;
const evo=n=>{const i=D.EVOS.findIndex(q=>q.k==='newE'+String(n).padStart(2,'0')),q=D.EVOS[i];assert(q);return {b:q.a,c:q.b,x:[],e:i,lv:6}};
async function init(orb,extra=[]){
 const r=C.newRun('forest',14,true);r.char='';r.balls=[orb,...extra];const p={...C.derive(r),small:0,bombs:0,trait:'audit-neutral'};
 await Bt.start({run:r,node:{type:'battle',r:0},P:p,seed:14,combatSeed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});const B=Bt.B;
 B.manual=true;B.god=true;B.state='play';B.t=B.st=0;B.p.x=5.5;B.p.y=13.5;B.aim=-Math.PI/2;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.wT=1e9;B.lab={hp:1e8};B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 return B;
}
function target(x,y,extra={}){const e=Bt.addEnemy('labDummy',x,y);Object.assign(e,{hp:1e6,max:1e6,born:3},extra);return e;}
function fire(B,slot=0){B.q=[B.slots[slot]];B.qT=0;Bt.tick(1/60);}
function strike(B,e,slot=0){const s=B.slots[slot].s;Bt.strike({s,slot:B.slots[slot],x:e.x,y:e.y,vx:0,vy:-1,k:1,n:0,t:0,tr:[],small:false,dv:0},e);}
function advance(seconds){for(let i=0;i<Math.round(seconds*60);i++){Bt.tick(1/60);if(i%6===0)Bt.draw();}}
function obj(B,k){return (B.g4BioObjects||[]).filter(q=>q.kind===k&&!q.dead);}
const stat=B=>B.weaponStats[B.slots[0].s.stat.key].damage;
function draw(B){Bt.draw();assert(B.state==='play');}
(async()=>{
 const extra=C.mk('fire',6);
 for(let i=54;i<=62;i++){
  const B=await init(evo(i),[extra]),s=B.slots[0].s,e=target(5.5,11.2),f=target(6.0,11.2);
  const o={s,x:e.x,y:e.y,a:0,vx:8,vy:0,slot:B.slots[0],t:0,accelMul:2,n:1};
  const E=(event,more={})=>T.g4Emit(event,s,o,{x:e.x,y:e.y,e,d:1,a:0,...more});
  switch(i){
   case 54: for(let k=0;k<3;k++){e.frz=2;strike(B,e);advance(.39);}break;
   case 55: fire(B);advance(1.8);break;
   case 56: for(let k=0;k<3;k++){const q={x:o.x,y:o.y,vx:0,vy:3,r:.13,bn:0,home:0,wv:0,dmg:8,t:0,l:6};B.eb.push(q);Bt.stepBall({...o,tr:[],rot:0,k:1,bn:3},.01);assert(q.dead);}break;
   case 57:E('trail',{fromX:3.5,fromY:11.2});e.x=6;E('hit');E('trail',{fromX:5.5,fromY:11.2});E('expire');advance(.9);break;
   case 58: B.god=false;B.p.inv=0;B.p.orbBarrier=true;B.p.g4BarrierSource=s;assert(T.orbBarrierGuard({x:B.p.x,y:B.p.y,vx:0,vy:6,dmg:8}));advance(.7);break;
   case 59: strike(B,e);advance(.2);assert(e.orbSealUntil>B.t);break;
   case 60: B.slots[1].ready=false;B.slots[1].reT=2.1;o.x=1.02;o.y=4;o.vx=-8;o.vy=0;o.accelMul=1;o.n=0;o.tr=[];o.rot=0;o.k=1;o.bn=5;Bt.stepBall(o,.04);assert(B.slots[1].reT<2.1);break;
   case 61: strike(B,e);assert((B.g5TwoAObjects||[]).filter(q=>q.type==='bomb').length===3);advance(.8);break;
   case 62: B.hp=B.P.maxHp-8;s.vamp=1;e.poi=5;e.poiT=5;const hp=B.hp;strike(B,e);assert(B.hp>=hp+3);break;
  }
  assert(B.g4N?.[i]>0,'new evolution #'+i+' actual trigger');assert((B.g5TwoAObjects||[]).length<=36);draw(B);Bt.stop();
 }
 // Reverse selected shape still carries the evolution's unique mechanic.
 {const B=await init({...evo(54),shape:'ice'}),e=target(5.5,10);for(let k=0;k<3;k++){e.frz=2;strike(B,e);advance(.39);}assert(B.g4N?.[54]>0);Bt.stop();}
 {const B=await init({...evo(55),shape:'wind'}),e=target(5.5,11.8);fire(B);advance(.7);assert(B.g4N?.[55]>0);Bt.stop();}
 {const B=await init({...evo(57),shape:'aura',add:['aura']}),e=target(5.5,12.5);fire(B);advance(.9);assert(B.g4N?.[57]>0);Bt.stop();}
 {const B=await init({...evo(58),shape:'wave',add:['wave']}),e=target(5.5,11.8);fire(B);B.god=false;B.p.inv=0;assert(T.orbBarrierGuard({x:B.p.x,y:B.p.y,vx:0,vy:6,dmg:8}));assert(B.g4N?.[58]>0);Bt.stop();}
 {const B=await init({...evo(60),shape:'aura',add:['aura']},[C.mk('fire',6)]),e=target(5.5,12.5);B.slots[1].ready=false;B.slots[1].reT=2.5;fire(B);advance(.9);assert(B.g4N?.[60]>0);Bt.stop();}
 {const B=await init({...evo(61),shape:'laser',add:['laser']}),e=target(5.5,11.2);fire(B);advance(.25);assert(B.g4N?.[61]>0);Bt.stop();}
 {const B=await init({...evo(62),shape:'poison'}),e=target(5.5,11.2),s=B.slots[0].s;B.hp=B.P.maxHp-8;s.vamp=1;e.poi=5;e.poiT=5;strike(B,e);assert(B.g4N?.[62]>0);Bt.stop();}
 console.log('PASS new generation two-material #54–62 actual battle events, heal/reflect/absorb/poison/pressure, finite draw and limits');
})().catch(e=>{console.error(e);process.exitCode=1});

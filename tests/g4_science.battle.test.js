'use strict';
// Controlled actual battle events for generation-four science and martial spells. Optional
// G4_BATTLE_SOURCE points to a composed integration snapshot during development.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
for(let i=34;i<=57;i++)D.ASSET_REVISIONS['evo_'+i] ||= 'mock';
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop},draws=[];
const canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createLinearGradient'||p==='createRadialGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):p==='drawImage'?((im,...args)=>{assert(args.every(Number.isFinite));draws.push(im.src||'offscreen');}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=384}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(process.env.G4_BATTLE_SOURCE||path.join(__dirname,'../docs/battle.js'),'utf8').replace('window.Battle = {','window.sci={g4Emit,formMake,g4ScienceTick,g4Sig};window.Battle = {'),ctx);const Bt=ctx.Battle,T=ctx.sci;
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
 for(let i=1;i<=24;i++){
  const B=await init(evo(i)),s=B.slots[0].s,e=target(5.5,10),f=target(6.5,10),h=target(4.8,10),o={s,x:5.5,y:10,a:0,vx:8,vy:0,slot:B.slots[0],t:0,accelMul:2},E=(event,obj=o,more={})=>T.g4Emit(event,s,obj,{x:5.5,y:10,e,d:1,a:0,...more});
  const hit=()=>strike(B,e),abs=()=>E('absorb',o,{q:{dead:true,x:5.5,y:10}}),ref=()=>E('reflect',o,{phase:'wall',a:0});
  switch(i){
   case 1: hit();advance(1.45);break;
   case 2: E('cast',{...o,k:'beam',pts:[[3.5,10],[5.5,10],[8.5,10]]});break;
   case 3: abs();break;
   case 4: hit();advance(.8);break;
   case 5: hit();hit();break;
   case 6: E('cast',{...o,k:'beam',pts:[[4,9],[7,12],[7,9],[4,12]]});advance(.45);break;
   case 7: hit();advance(.45);break;
   case 8: E('step',o);break;
   case 9: ref();advance(.25);break;
   case 10: abs();advance(.72);break;
   case 11: ref();E('trail',o,{fromX:5.5,fromY:10,x:6.5,y:10});advance(.50);break;
   case 12: hit();advance(.35);break;
   case 13: hit();advance(.5);break;
   case 14: E('step',{...o,k:'tornado'},{dt:.1});break;
   case 15: E('step',{...o,k:'aura'},{dt:.1});advance(.3);break;
   case 16: for(let k=0;k<5;k++){hit();advance(.16);}break;
   case 17: E('trail',o,{fromX:4.5,fromY:10,x:5.5,y:10});E('expire');advance(.50);break;
   case 18: hit();advance(.6);break;
   case 19: fire(B);advance(.35);break;
   case 20: E('hit',o);break;
   case 21: for(let k=0;k<4;k++)ref();hit();break;
   case 22: E('hit');break;
   case 23: E('cast',{...o,k:'beam',pts:[[3.5,10],[8.5,10]]});advance(.8);break;
   case 24: ref();advance(.4);break;
  }
  assert(B.g4N?.[i]>0,'evolution #'+i+' event');
  assert((B.g4ScienceFields||[]).length<=48);
  assert((B.g4Lines||[]).length<=64);
  // Registered assets must generate capped non-colliding icons only during real signature events.
  assert((B.g4Signs||[]).length<=4);
  draw(B);Bt.stop();
 }
 const B=await init(evo(1));target(2.5,3);for(let i=1;i<=8;i++)T.g4Sig(i,5.5,10);assert(B.g4Signs.length===4);
 advance(.2);draw(B);assert(draws.some(x=>x.includes('evo_34.webp')));advance(.4);assert(B.g4Signs.length===0);Bt.stop();
 console.log('PASS 24 science/martial signatures: actual battle contact/cast and controlled path/reflect/defense events, delayed updates, bounds, finite rendering');
})().catch(e=>{console.error(e);process.exitCode=1});

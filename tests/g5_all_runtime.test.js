'use strict';
// Controlled actual battle events for generation-four science and martial spells. Optional
// G4_BATTLE_SOURCE points to a composed integration snapshot during development.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
for(let i=87;i<=120;i++)D.ASSET_REVISIONS['evo_'+i] ||= 'mock';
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
 const counts=[];
 for(let i=54;i<=87;i++){
  const B=await init(evo(i),[C.mk('fire',6),C.mk('moon',6)]),s=B.slots[0].s;
  assert(s['newE'+i], 'actual selected evolution spec '+i);
  const enemies=[];for(const pos of [[5.5,12],[5.5,10.2],[4.5,11.5],[6.5,11.5],[6.5,9],[4.5,9]])enemies.push(target(...pos,{frz:2,poi:5,poiT:5}));
  B.hp=Math.max(1,B.P.maxHp-5);B.god=false;B.p.inv=0;
  for(let k=0;k<5;k++){
    fire(B);for(let j=0;j<3;j++){const x=5.5+(j-1)*.8,y=12.2-j*.5;B.eb.push({x,y,vx:0,vy:4,r:.13,bn:1,home:0,wv:0,dmg:1,t:0,l:5});}
    advance(.65);
    // Trigger real contact for selected ball variants as well as natural form path.
    if(s.form==='ball')strike(B,enemies[k%enemies.length]);
    B.p.inv=0;B.hp=Math.max(1,B.P.maxHp-5);
  }
  advance(1.8);Bt.draw();assert((B.g4Signs||[]).length<=4);assert((B.g4Lines||[]).length<=32);
  counts.push([i,B.g4N?.[i]||0]);Bt.stop();
 }
 console.log('PASS all 34 fifth-generation native Battle.start/tick/draw smoke tests; signature counts under general stimulus:',JSON.stringify(counts));
})().catch(e=>{console.error(e);process.exitCode=1;});

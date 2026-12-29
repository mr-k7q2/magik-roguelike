'use strict';
// Actual Battle.start/tick: sword hits its wider rendered footprint, normal beam unchanged. Trio musical phase survives re-launches.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createLinearGradient'||p==='createRadialGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'),ctx);const Bt=ctx.Battle;
async function init(orb){
 const r=C.newRun('forest',14,true);r.char='';r.balls=[orb];const p={...C.derive(r),small:0,bombs:0,trait:'audit-neutral'};
 await Bt.start({run:r,node:{type:'battle',r:0},P:p,seed:14,combatSeed:8,set:{auto:true,soft:true,shake:false},onEnd:noop});const B=Bt.B;
 B.manual=true;B.god=true;B.state='play';B.t=B.st=0;B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.wT=1e9;B.lab={hp:1e8};B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));return B;
}
function target(x,y){const e=Bt.addEnemy('labDummy',x,y);e.hp=e.max=1e6;e.born=3;return e;}
const evo=i=>({b:D.EVOS[i].a,c:D.EVOS[i].b,e:i,lv:6,x:[]});
(async()=>{
 for(const [orb,wide] of [[C.mk('laser',6),false],[evo(11),true]]){
   const B=await init(orb),e=target(6.32,8.0);
   for(let i=0;i<40;i++)Bt.tick(1/60);
   assert.equal(e.hp<e.max,wide,wide?'sword hits edge of blade':'normal beam unchanged and does not hit edge');
   assert(B.slots[0].s.sword===true||!wide);Bt.stop();
 }
 // Distinct projectiles can hit sequentially; the source's fire/ice/thunder cycle must progress.
 const B=await init(evo(16)),e=target(5.5,8.0),s=B.slots[0].s,key=s.stat.key;
 const hit=()=>Bt.strike({s,slot:null,x:e.x,y:e.y,vx:0,vy:-1,k:1,n:0,t:0,tr:[],small:false},e);
 hit();assert.equal(B.trioBeats[key],1);assert(e.burn>=s.dmg*.75);
 e.frz=0;hit();assert.equal(B.trioBeats[key],2);assert(e.frz>=1.2);
 const before=e.hp;hit();assert.equal(B.trioBeats[key],0);
 assert(e.hp<before);assert(B.fx.some(f=>f.k==='bolt'&&f.x===e.x&&f.x2===e.x&&f.y===e.y-1.8),'solo third phase has actual lightning');
 // Fourth hit begins the new sequence, not a fixed first phase for each launch.
 hit();assert.equal(B.trioBeats[key],1);Bt.stop();
 console.log('PASS beam/sword edge hit distinction and actual persistent source-keyed trio cycle, third phase solo strike');
})().catch(e=>{console.error(e);process.exitCode=1});

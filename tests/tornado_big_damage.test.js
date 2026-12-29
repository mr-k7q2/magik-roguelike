'use strict';
// Actual battle update: large foes take direct tornado damage, but are never dragged by its pull.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createLinearGradient'||p==='createRadialGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'),ctx);const Bt=ctx.Battle;
(async()=>{
 for(const rk of [1,2,3])for(const kind of ['elite','boss']){
  const r=C.newRun('forest',14,true);r.char='';r.balls=[{...C.mk('tornado',6),fr:rk}];const p={...C.derive(r),small:0,bombs:0,trait:'audit-neutral'};
  await Bt.start({run:r,node:{type:'battle',r:0},P:p,seed:14,combatSeed:8,set:{auto:true,soft:true,shake:false},onEnd:noop});const B=Bt.B;
  B.manual=true;B.god=true;B.state='play';B.t=B.st=0;B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.wT=1e9;B.lab={hp:1e8};B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
  const def=kind==='boss'?D.BL.forest[0][0]:D.elitePool('forest',1)[0];
  const large=Bt.addEnemy({big:{...def,gim:null,gims:[]},img:def.img,boss:kind==='boss'},5.5,8);
  // Disable AI/gimmick for the test geometry only, retaining real elite/boss hurt path.
  large.labDummy=true;large.gim=null;large.gims=[];large.hp=large.max=1e6;large.born=3;large.touch=0;
  const small=Bt.addEnemy('labDummy',4.2,8);small.hp=small.max=1e6;small.born=3;
  for(let i=0;i<210;i++)Bt.tick(1/60);
  assert(large.hp<large.max,kind+' rank '+rk+' takes damage');
  assert.equal(large.x,5.5);assert.equal(large.y,8);
  assert(Math.abs(small.x-4.2)>.03||Math.abs(small.y-8)>.03,'normal enemy still dragged');
  const loss=large.max-large.hp,stat=B.weaponStats[B.slots[0].s.stat.key];assert(stat.damage>=loss-.001);
  console.log(kind,'rank',rk,'damage',loss.toFixed(2),'no forced movement');Bt.stop();
 }
})().catch(e=>{console.error(e);process.exitCode=1});

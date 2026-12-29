'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},canvas=new Proxy({}, {get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):noop});
const els=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],hidden:false}),document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:el,body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class Img{constructor(){this.width=256;this.height=256}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.05;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync('docs/battle.js','utf8'),ctx);
const Bt=ctx.Battle;
(async()=>{
 const r=C.newRun('forest',14,true);r.arts=['first','bells','gear','mshield','charm','spike','twin'];r.balls=[C.mk('fire',10,r),C.mk('wave',10,r)];r.bomb='normal';
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 const e=Bt.addEnemy('rush',5.5,5.5);e.hp=e.max=1e6;e.frz=999;e.born=3;
 const s=B.slots[0].s;for(let i=0;i<4;i++)Bt.strike({s,slot:B.slots[0],x:e.x,y:e.y,k:1,n:0,vx:1,vy:0,small:false},e);assert.equal(B.fc,3);
 // Form shots count towards gear and duplicate (the old early return skipped both).
 B.gearN=true;B.q=[B.slots[1]];B.qT=0;const f0=(B.fm||[]).length;Bt.tick(1/60);assert.equal(B.fm.length,f0+2);assert(B.fm.slice(f0).some(f=>f.mult===2));assert(!B.gearN);assert(B.bellK>=1);
 // Two nearby bullets are reflected at the updated interval.
 const a={x:B.p.x+1.0,y:B.p.y,vx:0,vy:.1,r:.12,dmg:1,t:0,l:10,bn:0},b={...a,x:B.p.x-1.0};B.eb.push(a,b);B.msT=3;const old=B.msK||0;Bt.tick(1/60);assert(a.dead&&b.dead);assert.equal(B.msK,old+2);
 // Actual legendary revival yields 60% HP and clears bullets.
 B.god=false;B.p.inv=0;B.p.shield=false;Bt.damage(99999);assert(r.revived);assert.equal(B.hp,Math.round(B.P.maxHp*.6));assert.equal(B.eb.length,0);
 Bt.stop();console.log('OK actual battle: initial critical hits, form gear and double bell, double reflection, 60% revival');
})().catch(e=>{console.error(e);process.exitCode=1});

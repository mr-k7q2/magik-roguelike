// Overworld's actual engine: always-changing terrain on every depth and combat mode.
// The canvas API is mocked; actual plate draws (or legacy pattern transforms) verify reduced motion.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'),noop=()=>{};
const pattern=()=>({transforms:0,setTransform(){this.transforms++;}});
const plateDraws=new WeakMap(), gradient={addColorStop:noop},canvas=new Proxy({}, {get:(t,p)=>p==='drawImage'?(im)=>{if(im&&typeof im==='object')plateDraws.set(im,(plateDraws.get(im)||0)+1);}:p==='createPattern'?pattern:p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(), el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:k=>{if(!elements.has(k))elements.set(k,el());return elements.get(k)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=256;}set src(v){this._src=v;queueMicrotask(()=>this.onload?.());}get src(){return this._src;}}
class Matrix {translate(){return this;}scale(){return this;}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;ctx.MUS={on:false,heat:noop,pace:noop};
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
const count=B=>B.m.slice(1,-1).reduce((n,r)=>n+r.slice(1,-1).filter(Boolean).length,0);
function bodyClear(B,o,r){
 if(!Number.isFinite(o.x)||!Number.isFinite(o.y))return false;
 if(o.x-r<1-1e-5||o.x+r>10+1e-5||o.y-r<1-1e-5||o.y+r>16+1e-5)return false;
 for(let y=Math.floor(o.y-r);y<=Math.floor(o.y+r);y++)for(let x=Math.floor(o.x-r);x<=Math.floor(o.x+r);x++)if(B.m[y][x]){
  const dx=o.x-Math.max(x,Math.min(x+1,o.x)),dy=o.y-Math.max(y,Math.min(y+1,o.y));
  if(dx*dx+dy*dy<r*r-1e-7)return false;
 }
 return B.m[Math.floor(o.y)][Math.floor(o.x)]===0;
}
function check(B){
 assert(count(B)<=B.morph.cap,'bounded number of obstacles');
 for(let y=0;y<17;y++)assert(B.m[y][0]===1&&B.m[y][10]===1);
 assert.equal(B.m[0].filter(x=>x===1).length,11);assert.equal(B.m[16].filter(x=>x===1).length,11);
 const p=[Math.floor(B.p.x),Math.floor(B.p.y)],q=[p],seen=new Set([p.join(',')]);
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=a+','+b;if(B.m[b]?.[a]===0&&!seen.has(k)){seen.add(k);q.push([a,b]);}}}
 assert.equal(seen.size,B.m.flat().filter(v=>v===0).length,'no isolated floor or player pocket');
 assert(seen.size>=109,'ample floor, even at highest depth');
}
async function start(layer,kind,hard,soft,seed){
 const run=C.newRun('overworld',seed,hard);run.layer=layer;run.map=C.makeMap(seed,layer);run.balls=[C.mk('fire',2)];run.hp=C.derive(run).maxHp;
 const node={id:'test',type:kind,r:kind==='boss'?9:kind==='elite'?5:4};run.node=node.id;
 await Bt.start({run,node,big:0,seed,P:C.derive(run),set:{soft,auto:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;return B;
}
(async()=>{
 const depthStats=[0,1,2].map(()=>({runs:0,cycles:0,grown:0,removed:0,skipped:0,up:0,down:0,layouts:0,warning:0,total:0,maxGap:0}));
 for(const layer of [1,2,3])for(const kind of ['battle','elite','boss'])for(const hard of [false,true])for(const soft of [false,true]){
   const seed=100*layer+['battle','elite','boss'].indexOf(kind)*10+(hard?2:0)+(soft?1:0);
   const B=await start(layer,kind,hard,soft,seed);
   assert(B.morph?.overworld,'all Overworld battles evolve');
   assert(B.flowArt?.plate||B.flowArt?.pt,'floor art ready');
   const beforeDraws=B.flowArt.plate?(plateDraws.get(B.flowArt.plate)||0):B.flowArt.pt.transforms;
   const r=C.rng(seed*31),layouts=new Set(),st=depthStats[layer-1];
   let previous=JSON.stringify(B.m),counts=count(B),moves=[0,0],lastChange=0,firstChange=null,maxGap=0;
   B.bot=(_,go)=>go(moves);
   // Real engine for 24s. Moving player and independent geometry checked every frame.
   for(let t=0;t<24*30;t++){
     if(t%24===0){const a=r()*Math.PI*2;moves=[Math.cos(a),Math.sin(a)];}
     if(t%75===0&&B.state==='play')Bt.roll(...moves);
     if(B.boss&&t===350){B.boss.hp=B.boss.max*.62;B.boss.lastHit=B.t;}
     Bt.tick(1/30);
     assert(bodyClear(B,B.p,.269),'player intersected wall while moving or rolling');
     for(const e of B.en)if(!e.dead&&!e.fly&&!e.eyeOf&&!e.under)assert(bodyClear(B,e,Math.max(.01,e.br-.025)),'enemy wall intersection');
     const next=JSON.stringify(B.m);
     if(next!==previous){check(B);const n=count(B);st.up+=n>counts?1:0;st.down+=n<counts?1:0;counts=n;layouts.add(next);previous=next;if(firstChange===null)firstChange=B.t;else maxGap=Math.max(maxGap,B.t-lastChange);lastChange=B.t;}
     if(B.state==='play'){st.total++;if(B.morph.erase.length||B.grw.some(w=>w.shift))st.warning++;}
     if(t%24===0)Bt.draw();
   }
   maxGap=Math.max(maxGap,B.t-lastChange);
   assert(firstChange!==null&&firstChange<5,'visible geometry almost immediately');
   assert(B.morph.cycle>=7,'terrain keeps changing across the whole fight');
   assert(B.morph.grown>0&&B.morph.removed>0,'each mode grows and removes walls');
   assert(layouts.size>=6,'six or more visibly distinct actual layouts');
   // Background continuously flows in normal mode, never translates the camera or hitboxes.
   const transforms=(B.flowArt.plate?(plateDraws.get(B.flowArt.plate)||0):B.flowArt.pt.transforms)-beforeDraws;
   assert(soft?transforms===0:transforms>=25,'honors reduced-motion setting');
   st.runs++;st.cycles+=B.morph.cycle;st.grown+=B.morph.grown;st.removed+=B.morph.removed;st.skipped+=B.morph.skipped;st.layouts+=layouts.size;st.maxGap=Math.max(st.maxGap,maxGap);
   assert(maxGap<10,'no extended static gap: '+[layer,kind,hard,soft,maxGap]);
   Bt.stop();
 }
 const getAvg=(key,i)=>depthStats[i][key]/depthStats[i].runs;
 assert(getAvg('cycles',0)<getAvg('cycles',1)&&getAvg('cycles',1)<getAvg('cycles',2),'deeper floors change faster');
 for(const s of depthStats){assert(s.up>0&&s.down>0);assert(s.warning/s.total>.38,'constant warning/activity in combat');}
 // Collision safety rechecked at the exact maturity frame with God mode off,
 // independent of the course's difficulty and art. Same underlying geometry as ？？？.
 for(const hard of [false,true]){
   const B=await start(3,'boss',hard,false,557);
   B.m=Array.from({length:17},(_,y)=>Array.from({length:11},(_,x)=>x===0||y===0||x===10||y===16?1:0));
   B.state='play';B.warn=[];B.en=[];B.boss=null;B.eb=[];B.hz=[];B.later=[];B.q=[];B.grw=[];B.balls=[];B.morph.wait=1000;B.morph.erase=[];B.morph.phase='rest';
   B.p.x=5.5;B.p.y=7.5;B.p.svx=B.p.svy=0;B.p.inv=0;B.hp=47;B.god=false;
   const enemy=Bt.addEnemy('pinata',2.5,2.5,true);enemy.frz=1e6;B.wave=B.waves.length;B.pT=B.kT=1e9;
   B.grw=[{x:5,y:7,t:1.24,w:1.25,v:1,shift:true}];Bt.tick(1/30);
   assert.equal(B.hp,47);assert.equal(B.p.inv,0);assert.equal(B.p.x,5.5);assert.equal(B.p.y,7.5);assert.equal(B.m[7][5],0);Bt.stop();
 }
 console.log('OK Overworld all 3 depths, normal/elite/boss, hard and soft settings:', JSON.stringify(depthStats.map(s=>({...s,warningRatio:s.warning/s.total}))), 'and exact no-crush checks');
})().catch(e=>{console.error(e);process.exitCode=1;});

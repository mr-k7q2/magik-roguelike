'use strict';
// Actual Battle.start/tick & draw, asset loading simulated. No damage formula recreated.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const noop=()=>{},gradient={addColorStop:noop,setTransform:noop},draws=[];
const canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createLinearGradient'||p==='createRadialGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):p==='drawImage'?((im,...args)=>{if(im.src?.includes('fx_thunder_hammer'))draws.push(args);assert(args.every(Number.isFinite));}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img {constructor(){this.width=256;this.height=384}set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix{translate(){return this}scale(){return this}}
// The actual art is supplied on integration; the mocked image load proves its draw size/position.
D.ASSET_REVISIONS.fx_thunder_hammer='test-only';
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'),ctx);const Bt=ctx.Battle;
async function init(orb,auto=false){
 const r=C.newRun('forest',14,true);r.char='';r.balls=[orb];const p={...C.derive(r),small:0,bombs:0,trait:'audit-neutral'};
 await Bt.start({run:r,node:{type:'battle',r:0},P:p,seed:14,combatSeed:8,set:{auto,soft:true,shake:false},onEnd:noop});const B=Bt.B;
 B.manual=true;B.god=true;B.state='play';B.t=B.st=0;B.p.x=5.5;B.p.y=14.5;B.aim=Math.PI/2;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.wT=1e9;B.lab={hp:1e8};B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 return B;
}
function target(x,y,extra={}){const e=Bt.addEnemy('labDummy',x,y);Object.assign(e,{hp:1e6,max:1e6,born:3},extra);return e;}
function fire(B){B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);}
const step=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(1/60);};
(async()=>{
 // Opposite aim, far (>9 tiles) and walls are irrelevant to vertical strike. Absent/neutral enemies stay exempt.
 for(const rank of [1,2,3]){
  const B=await init({...C.mk('bolt',6),fr:rank});
  B.m[6][5]=1;B.m[10][5]=1;
  const alive=[target(5.5,2.5),target(2.5,5.5),target(8.5,7.5),target(5.5,9.5),target(8.5,13.5)];
  const excluded=[target(3.5,3.5,{under:true}),target(7.5,3.5,{peace:true}),target(3.5,10.5,{gone:50})];
  fire(B);assert(alive.every(e=>e.hp===e.max),'no instant horizontal damage');
  step(4);draws.length=0;Bt.draw();const before=draws.map(a=>a.slice());assert.equal(before.length,alive.length,'one clay hammer for every living eligible target');
  step(6);draws.length=0;Bt.draw();assert.equal(draws.length,alive.length);assert.deepEqual(draws.slice(0,alive.length).map(a=>a[0]),before.map(a=>a[0]),'all hammers retain their horizontal centers');assert(draws.slice(0,alive.length).every((a,i)=>a[1]>before[i][1]),'hammers descend vertically');
  const times=alive.map(()=>[]),previous=alive.map(e=>e.hp);
  for(let i=0;i<95;i++){step();for(let j=0;j<alive.length;j++)if(alive[j].hp<previous[j]){times[j].push(B.t);previous[j]=alive[j].hp;}}
  assert(times.every(t=>t.length===rank),'exactly one hit per enemy, per rank wave');
  assert(times.every(t=>JSON.stringify(t)===JSON.stringify(times[0])),'all enemies damaged in same frame in each wave');
  assert(excluded.every(e=>e.hp===e.max),'hidden/peaceful/non-targetable untouched');
  assert(times[0].every((t,i)=>i===0||t-times[0][i-1]>.12),'rank waves time-separated');
  assert.equal(B.boltWaves,rank);assert.equal(B.boltHits,rank*alive.length);
  console.log('rank',rank,'all',alive.length,'synchronized frames',times[0].map(t=>t.toFixed(3)));
  Bt.stop();
 }
 // No target count exception at long distance; health delta/weapon stats are identical.
 {const B=await init(C.mk('bolt',6),true),e=target(5.5,2.5);step(24*60);
 const stat=B.weaponStats[B.slots[0].s.stat.key];assert(stat.damage>0&&stat.shots>=6);assert(Math.abs(e.max-e.hp-stat.damage)<.001);
 console.log('single far target sustained DPS', (stat.damage/24).toFixed(2),'shots',stat.shots);Bt.stop();}
 // Split-derived minis still use bolt shape and keep inherited color, but max2 nearby targets/cast,
 // and only 3 primary targets can trigger offshoots.
 {const B=await init({...C.mk('bolt',6),c:'split'}),all=[];
 for(let i=0;i<12;i++)all.push(target(2.5+(i%4)*2,3+Math.floor(i/4)*3));
 fire(B);step(19);assert(all.every(e=>e.hp<e.max),'all twelve get parent hit');
 const mini=B.fm.filter(f=>f.mini&&f.k==='bolt');assert(mini.length>0&&mini.length<=6,'shared primary derived cap');
 for(const f of mini){assert(f.boltTargets.length<=2);assert(f.s.split>0&&f.s.els.includes('split'));}
 for(let i=0;i<240;i++){step();assert(B.fm.filter(f=>f.mini).length<=24);}
 console.log('derived',mini.length,'mini hammer forms; all inherit split, each at most 2 targets');Bt.stop();}
 // Distinct ordinary thunder and bolt-as-color remain hit/near-neighbor effects (not global spray).
 for(const orb of [C.mk('thunder',6),{...C.mk('fire',6),c:'bolt'}]){
  const B=await init(orb),a=target(5.5,12.5),b=target(6.5,12.5),far=target(5.5,2.5),s=B.slots[0].s;
  Bt.strike({s,slot:null,x:a.x,y:a.y,vx:0,vy:-1,k:1,n:0,t:0,tr:[],small:false,dv:0},a);
  assert(a.hp<a.max&&b.hp<b.max);assert(far.hp===far.max);
  assert(!B.boltWaves&&!(B.fm||[]).some(f=>f.k==='bolt'));
  Bt.stop();
 }
 console.log('PASS overhead parent/mini hammer, exact hit timing, wall bypass, aim independence, rank waves, ordinary thunder/bolt color unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});

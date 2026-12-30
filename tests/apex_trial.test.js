// Actual engine: highest 30-point Overworld-only phase gates and fair failure guards.
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);

const Bt=ctx.Battle;
const all=D.ASCENSION.map(a=>a.id),maxMeta={ascBest:30,c:Object.fromEntries(D.ACH.map(a=>[a.k,Math.max(...a.need)])),perks:D.ACH.map(a=>a.k),ascension:all};
const make=async (co,hard,layer,list,big=0,kind='boss')=>{
 const r=C.newRun(co,22,hard);C.configureRun(r,{...maxMeta,ascension:list},true,true);r.layer=layer;r.room=layer-1;r.balls=[C.mk('fire',1)];r.hp=C.derive(r).maxHp;
 await Bt.start({run:r,node:{type:kind,r:kind==='elite'?5:9,id:'apex'},P:C.derive(r),seed:25,big,set:{auto:false,soft:true},onEnd:noop});
 const B=Bt.B;B.god=true;B.manual=true;require('./mirror_clone_fixture')(Bt,B,C);for(let i=0;i<160&&!B.boss;i++)Bt.tick(1/30);assert(B.boss);return B;
};
(async()=>{
 assert.equal(C.ascPts(all),30);
 for(const [co,hard,layer,ids,expect] of [
  ['forest',true,3,all,false],['mirror',true,3,all,false],['overworld',false,3,all,false],
  ['overworld',true,3,all.filter(k=>k!=='eliteworld'),false],
  ['overworld',true,3,all,true],['overworld',true,2,all,true],['overworld',true,1,all,true]
 ]){const b=await make(co,hard,layer,ids);assert.equal(b.apex,expect);if(!expect||layer===1){Bt.hurt(b.boss,1e9,{dot:true});assert(b.boss.dead,'non-apex or first-layer boss has no phase gate');}Bt.stop();}
 for(const big of [0,1]){
  const b=await make('overworld',true,3,all,big),e=b.boss,max=e.max;
  // A single huge hit or repeated damage cannot skip either threshold.
  for(const [i,floor] of [[0,2/3],[1,1/3]]){
   Bt.hurt(e,1e9,{dot:true});assert(e.apexGate&&e.apexGate.phase===i);
   assert(Math.abs(e.hp-(max*floor-.01))<1e-5);const hp=e.hp;
   for(let k=0;k<20;k++)Bt.hurt(e,1e9,{dot:true});assert.equal(e.hp,hp);
   // Real battle ticks, with only player invulnerability for regression repeatability.
   let cast=false;
   for(let t=0;t<480&&e.apexGate;t++){
    Bt.tick(1/30);if(e.act?.k.startsWith('sp_'))cast=true;
    if(e.wvW||e.waveClear>b.t)assert(!e.act,'no overlapping major warning');
   }
   assert(cast,'signature special was actually executed');assert(!e.apexGate,'phase shield must release');
   assert.equal(e.apexPassed,i+1);if(i===1)assert(e.apexRage,'last layer boss enters rage under 50% HP');
  }
  assert.equal(e.apexPhases,2);assert.equal(e.apexCompleted,2);assert(!e.apexTimeouts);
  Bt.hurt(e,1e9,{dot:true});assert(e.dead,'defeatable after the two signature phases');Bt.stop();
 }
 // Both deeper-layer elites have only one major phase (ordinary battle rewards unchanged).
 for(const layer of [2,3])for(const big of [0,1]){
  const b=await make('overworld',true,layer,all,big,'elite'),e=b.boss,max=e.max;
  Bt.hurt(e,1e9,{dot:true});
  assert(e.apexGate?.elite);const hp=e.hp;
  Bt.hurt(e,1e9,{dot:true});assert.equal(e.hp,hp);
  let cast=false;
  for(let t=0;t<240&&e.apexGate;t++){Bt.tick(1/30);if(e.act?.apexTrial)cast=true;}
  assert(cast&&!e.apexGate,'elite starts a real marked attack and releases barrier');
  assert.equal(e.apexPhases,1);Bt.hurt(e,1e9,{dot:true});assert(e.dead);Bt.stop();
 }
 // Apex fracture telegraphs remain long, limited to two local circles, and each has a safe escape.
 const br=await make('overworld',true,3,all,0,'elite');
 let spawned=false;
 for(let t=0;t<360;t++){
  Bt.tick(1/30);
  const h=br.hz.filter(q=>q.apex&&q.t<.08);
  if(h.length){
   spawned=true;assert(h.length<=2&&h.every(q=>q.warn>=1.25&&q.dur<=.35));
   const p=br.p,start=[Math.floor(p.x),Math.floor(p.y)],q=[{pos:start,n:0}],seen=new Set([start.join(',')]);let escape=false;
   for(let i=0;i<q.length;i++){const {pos:[x,y],n}=q[i];
    if(h.every(a=>Math.hypot(x+.5-a.x,y+.5-a.y)>a.r+.45))escape=true;
    if(n===3)continue;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const k=[x+dx,y+dy],key=k.join(',');if(br.m[k[1]]?.[k[0]]===0&&!seen.has(key)){seen.add(key);q.push({pos:k,n:n+1});}
    }
   }
   assert(escape,'at least one safe floor within three steps');
  }
 }
 assert(spawned,'local apex hazards actually spawn');
 br.run.items=[{p:'heal'}];br.hp=50;const hp0=br.hp;
 Bt.useItem(0,'drink');assert.equal(br.hp-hp0,Math.round(br.P.maxHp*.3*(br.P.heal||1)*.5),'apex potion healing only is halved');
 br.god=false;br.hp=br.P.maxHp;br.p.shield=false;br.p.ward=0;
 const hit=()=>{br.p.inv=0;const prev=br.hp;Bt.damage(5,null);return prev-br.hp;};
 const n0=hit();br.t+=1;const n1=hit();br.t+=1;const n2=hit();
 assert(n0>0&&n1>n0&&n2>n1&&n2<=Math.ceil(n0*1.30)+1,'bounded consecutive damage pressure');
 br.t+=5.1;assert.equal(hit(),n0,'five seconds of good dodging resets pressure');
 br.p.shield=true;br.p.inv=0;const chain=br.apexChain,oldHp=br.hp;Bt.damage(100,null);assert.equal(br.hp,oldHp);assert.equal(br.apexChain,chain,'shielded hits never build pressure');
 Bt.stop();
 // A pathological disable must not leave any invulnerability lock.
 const b=await make('overworld',true,3,all),e=b.boss;
 Bt.hurt(e,1e9,{dot:true});const t=e.apexGate.until;e.down=t+100;
 b.t=t+.01;Bt.tick(1/30);assert(!e.apexGate&&e.apexTimeouts===1,'failsafe unlock at finite deadline');Bt.stop();
 console.log('OK apex 30pt-only scope, both bosses two mandatory real special phases across huge hits, bounded timeout, no old-mode interference');
})().catch(e=>{console.error(e);process.exitCode=1;});

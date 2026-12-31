// node tests/layer_elites.test.js — real Battle VM; asset requests mocked, not game logic
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
const bgmCalls=[];ctx.MUS={on:true,pace:noop,heat:noop,vol:noop};ctx.RAREBGM={prime:(k)=>{bgmCalls.push(['prime',k]);return Promise.resolve(true)},start:(k)=>{bgmCalls.push(['start',k]);return Promise.resolve(true)},stop:()=>{bgmCalls.push(['stop'])}};
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const bodyClear=(B,e)=>{
 const r=e.br-.025;
 if(e.x-r<1||e.y-r<1||e.x+r>10||e.y+r>16)return false;
 for(let y=Math.floor(e.y-r);y<=Math.floor(e.y+r);y++)for(let x=Math.floor(e.x-r);x<=Math.floor(e.x+r);x++)if(B.m[y][x]){
  const dx=e.x-Math.max(x,Math.min(x+1,e.x)),dy=e.y-Math.max(y,Math.min(y+1,e.y));
  if(dx*dx+dy*dy<r*r-1e-8)return false;
 }return true;
};

(async()=>{
 const Bt=ctx.Battle;
 for(const q of D.BOSS_RARE){
  const r=C.newRun('forest',42);r.layer=3;r.map=C.makeMap(r.seed,3,r.course);r.balls=[C.mk('fire',3)];r.hp=70;r.rareGateKey=true;const n=r.map.flat().find(n=>n.type==='boss');C.enter(r,n.id);
  assert(C.chooseRareGate(r,q.id));const committed=JSON.parse(JSON.stringify(r));assert(!committed.rareGateKey);
  for(const reload of [r,committed]){
   const key=C.rareGateSelection(reload).bossKey;
   await Bt.start({run:reload,node:n,big:0,bossKey:key,P:C.derive(reload),seed:41,set:{auto:false,soft:true},onEnd:noop,onSeen:noop});
   const B=Bt.B;assert.equal(B.bossKey,q.img);assert.equal(B.rareBoss,q.id);assert.equal(B.rareBgm,q.bgm);B.god=true;
   for(let j=0;j<180&&!B.boss;j++)Bt.tick(1/30);
   assert.equal(B.boss.big.id,q.id);assert(!reload.rareGateKey);Bt.stop();
  }
 }
 console.log('OK all four chosen rare boss encounters actually spawn in real Battle engine, including reload and developer override, correct BGM');
})().catch(e=>{console.error(e);process.exitCode=1;});

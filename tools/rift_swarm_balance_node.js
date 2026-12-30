'use strict';
// Actual engine no-god benchmark with original challenge_balance_node built L2 loadout; no player permanent upgrades.
// Run: node tools/rift_swarm_balance_node.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;

const dt=1/60, advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}


const clone=o=>JSON.parse(JSON.stringify(o)),meta={c:{w_forest:1,rift_win:1},z:{},perks:[]};
const start=async (r,n,cb=noop,seen=noop,seed=9)=>{await Bt.start({run:r,node:n,P:C.derive(r),seed,combatSeed:seed,set:{auto:true,soft:true,shake:false},big:0,onEnd:cb,onSeen:seen});const B=Bt.B;B.manual=true;B.god=true;return B;};
function fixture(kind,layer,hard){
 for(let seed=Number(process.env.START_SEED||1000);seed<10000;seed++){
  const r=C.configureRun(C.newRun('forest',seed,hard),clone(meta));while(r.layer<layer)C.nextLayer(r);
  const n=r.map.flat().find(q=>q.type===kind);if(!n)continue;
  if(kind==='abyss'){const prev=r.map.flat().find(q=>q.next.includes(n.id));r.pos=prev.id;}
  C.enter(r,n.id);assert(kind==='abyss'?C.abyssAccept(r):C.riftAccept(r));
  r.balls=[C.mk('fire',3,r),C.mk('aura',3,r)];return {r,n};
 }throw Error('no '+kind+' fixture');
}

(async()=>{
for(const profile of (process.env.PROFILES||'upper,delayed,static').split(',')){
 const elite=profile==='upper',ordinary=profile==='delayed',kind='abyss';
 const {r,n}=fixture(kind,2,true);math.random=C.rng(Number(process.env.START_SEED||1000));
 const mk=(k,v)=>C.mk(k,v),fusion=(a,b,v)=>C.fused(mk(a,v),mk(b,v));
 r.balls=[fusion('fire','bomb',4),fusion('laser','moon',3),fusion('split','ice',3),mk('vamp',3)];
 Object.assign(r.stats,{hp:0,atk:.65,def:.16,bounce:2,small:1});r.arts=['boots','glass'];r.items=[];r.hp=70;
 let result;const B=await start(r,n,x=>result=x,noop,1000);B.god=false;B.hp=70;B.P.maxHp=70;
 const legal=(x,y,r=.28)=>{if(x-r<1||x+r>10||y-r<1||y+r>16)return false;
 for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)if(B.m[j][i]){let dx=x-C.clamp(x,i,i+1),dy=y-C.clamp(y,j,j+1);if(dx*dx+dy*dy<r*r)return false;}return true;};
 let last=[0,0],next=0,lastBomb=-99;
 function controller(B,mv){const p=B.p;if(B.state!=='play')return;
  const enemies=B.en.filter(e=>!e.dead&&!e.under&&!e.pin&&!e.peace).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const e=enemies[0];if(e)B.aim=Math.atan2(e.y-p.y,e.x-p.x);
  if(B.t>=next){next=B.t+(elite?.12:ordinary?.45:.22);let best=-Infinity,dir=[0,0];
   const danger=({x,y})=>B.eb.some(b=>Math.hypot(b.x+(b.vx||0)*.18-x,b.y+(b.vy||0)*.18-y)<.75)||B.hz.some(h=>!h.mine&&(h.t>h.warn-.22)&&Math.hypot(h.x-x,h.y-y)<h.r+.30);
   const dirs=ordinary?8:16;for(let i=0;i<=dirs;i++){const an=i*Math.PI*2/dirs,dx=i===dirs?0:Math.cos(an),dy=i===dirs?0:Math.sin(an),x=p.x+dx*.72,y=p.y+dy*.72;if(!legal(x,y))continue;
    let score=-.16*Math.hypot(x-5.5,y-10)-.10*Math.max(0,Math.abs(x-5.5)-3.0);
    if(e)score-=.35*Math.abs(Math.hypot(e.x-x,e.y-y)-(kind==='boss'?4.3:3.7));
    for(const q of enemies)score-=Math.max(0,(q.big?3.0:1.9)-Math.hypot(q.x-x,q.y-y))*(q.big?2.5:2.4);
    for(const b of B.eb){for(const t of ordinary?[.10]:[.10,.26,.42]){const d=Math.hypot(b.x+(b.vx||0)*t-x,b.y+(b.vy||0)*t-y);score-=Math.max(0,1.0-d)*3.5;}}
    for(const h of B.hz)if(!h.mine)score-=Math.max(0,h.r+.45-Math.hypot(h.x-x,h.y-y))*((h.t>h.warn-.3)?6:2.8);
    for(const w of B.grw)score-=Math.max(0,1.12-Math.hypot(w.x+.5-x,w.y+.5-y))*4.0;
    for(const w of B.rw||[])if(!w.hit)score-=Math.max(0,.7-Math.abs(Math.hypot(w.x-x,w.y-y)-(w.r+.22*w.v)))*3.5;
    score+=.12*(last[0]*dx+last[1]*dy);if(score>best){best=score;dir=[dx,dy];}
   }
   last=dir;if((danger(p)||(elite&&(B.rw||[]).some(w=>!w.hit&&Math.abs(Math.hypot(w.x-p.x,w.y-p.y)-(w.r+.15*w.v))<.9)))&&profile!=='static'&&p.rollCd<=0&&!p.roll&&legal(p.x+dir[0]*.8,p.y+dir[1]*.8))Bt.roll(...dir);
  }
  mv(profile==='static'?[0,0]:last);
  if(e&&B.bombs_left&&!B.bombs.length&&B.t-lastBomb>5&&((kind!=='boss'&&enemies.filter(q=>Math.hypot(q.x-p.x,q.y-p.y)<2.5).length>=2)||(kind==='boss'&&Math.hypot(e.x-p.x,e.y-p.y)<2.2&&!e.gone))){lastBomb=B.t;Bt.bomb();}
  const idx=(r.items||[]).findIndex(q=>q.p==='heal');if(idx>=0&&B.hp<B.P.maxHp*.50)Bt.useItem(idx,'drink');
 }

 B.bot=controller;const births=new Map(),ttk=[];let top=0,eliteT=0,initElites=[];
 for(let i=0;i<90*60&&!B.done&&B.state!=='win'&&B.state!=='lose';i++){
 advance();for(const e of B.en){if(e.riftMob&&!births.has(e))births.set(e,B.t);if(e.big?.riftElite&&!initElites.includes(e))initElites.push(e);}
 for(const [e,t] of births)if(e.dead&&!e.logged){ttk.push(B.t-t);e.logged=true;}
 if(initElites.length===2&&initElites.every(e=>e.dead)&&!eliteT)eliteT=B.t;
 }
 ttk.sort((a,b)=>a-b);console.log(JSON.stringify({profile,win:B.state==='win'||!!result?.win,hp:B.hp,t:B.t,eliteT,medianMobTTK:ttk[Math.floor(ttk.length/2)],mobs:ttk.length,stats:B.P.atk,spawn:B.riftSwarm.spawned,seed:r.seed,enemyHP:initElites.map(e=>e.max)}));Bt.stop();
 }
})().catch(e=>{console.error(e);process.exitCode=1})

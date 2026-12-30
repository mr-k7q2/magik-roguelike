'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/mirror-clone-proof node tests/mirror_clones.battle.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;



const dt=1/60;
(async()=>{
 const profile=process.env.PROFILE||'upper',elite=profile==='upper',ordinary=profile==='delayed',kind='boss',seed=Number(process.env.SEED||51);
 const r=C.newRun('mirror',seed,true);r.layer=3;r.map=C.makeMap(seed,3);r.node=r.map.flat().find(n=>n.type==='boss').id;r.char='goggle';r.ascension=D.ASCENSION.map(q=>q.id);
 const mk=(k,v)=>C.mk(k,v),fusion=(a,b,v)=>C.fused(mk(a,v),mk(b,v));
 r.balls=[fusion('fire','bomb',5),fusion('laser','moon',5),fusion('split','ice',5),fusion('blade','thunder',4),fusion('vamp','rainbow',4)];
 Object.assign(r.stats,{hp:45,atk:1,def:.22,bounce:2,small:1,crit:.12,bomb:1});r.arts=['boots','glass','shield','spring'];r.items=[{p:'heal'},{p:'power'}];r.bomb='firework';r.hp=C.derive(r).maxHp;
 let result;const n=r.map.flat().find(q=>q.type==='boss');await Bt.start({run:r,node:n,bossKey:'boss_mirror_0',P:C.derive(r),seed,combatSeed:seed,set:{auto:true,soft:true,shake:false},onEnd:x=>result=x});
 const B=Bt.B;B.manual=true;B.god=false;const legal=(x,y,r=.28)=>{if(x-r<1||x+r>10||y-r<1||y+r>16)return false;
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

 B.bot=controller;let stage=-1,history=[];
 for(let i=0;i<180*60&&!B.done&&B.state!=='win'&&B.state!=='lose';i++){
  Bt.tick(dt);
  if(B.mirrorTrial.stage!==stage){stage=B.mirrorTrial.stage;history.push({stage,time:B.t,hp:B.hp,bombs:B.bombs_left});}
 }
 console.log(JSON.stringify({profile,seed,state:B.state,t:B.t,hp:B.hp,maxHp:B.P.maxHp,stage,history,casts:B.mirrorTrial.casts.length,bossHP:B.boss?.hp,bossMax:B.boss?.max,asc:C.ascPts(r.ascension)}));
 Bt.stop();
})().catch(e=>{console.error(e);process.exitCode=1});

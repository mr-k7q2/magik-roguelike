'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/tower-burst-proof node tests/tower_burst.battle.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
if(native){nc.GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','Noto Sans CJK JP');for(const [file,family] of [['nevra-script.ttf','Nevra'],['mirror-nevra.ttf','MirrorNevra'],['outside-script.ttf','OutsideScript']])nc.GlobalFonts.registerFromPath(path.join(base,'font',file),family);}
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
let rafFn;const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:f=>(rafFn=f,0),console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
const png=name=>{if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}};




const runRare=async(id)=>{
 const run=C.newRun('forest',33);run.layer=3;run.balls=[C.mk('mirror',4)];run.node='boss';
 await Bt.start({run,node:{type:'boss',r:9},big:D.BL.forest[2].length+D.BOSS_RARE.findIndex(q=>q.id===id),P:C.derive(run),seed:18,combatSeed:38,set:{soft:!native,auto:false,shake:native},onEnd:noop});
 const B=Bt.B;B.god=true;B.manual=true;
 for(let i=0;i<720&&B.state==='intro';i++)Bt.tick(1/60);
 assert.equal(B.state,'play');return B;
};


function roomClear(B,x,y,r){
 if(x-r<1||y-r<1||x+r>B.m[0].length-1||y+r>B.m.length-1)return false;
 for(let j=Math.floor(y-r);j<=Math.floor(y+r);j++)for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++){if(!B.m[j][i])continue;const dx=x-Math.max(i,Math.min(i+1,x)),dy=y-Math.max(j,Math.min(j+1,y));if(dx*dx+dy*dy<r*r-1e-8)return false;}
 return true;
}
function frame(B,n){if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,String(n).padStart(4,'0')+'.png'),cv.toBuffer('image/png'));}}
(async()=>{
 const results=[];
 for(const dodge of [false,true]){
  const B=await runRare('l3_towerknight'),e=B.boss;
  // Legitimate clear arena lane positions; no geometry modifications, no scripted attack.
  e.x=5.5;e.y=3.5;B.p.x=5.5;B.p.y=12.5;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.god=false;
  assert(roomClear(B,e.x,e.y,e.br));assert(roomClear(B,B.p.x,B.p.y,.27));
  const start=[e.x,e.y],hp=B.hp;let lock=null,nearAt=null,impact=null,rolled=false,firstMove=null,lastMove=null,frameIndex=0,last=[e.x,e.y];
  for(let i=0;i<450;i++){
   const a=e.act;
   // The normal double-tap roll input is accepted during an enemy turn. Roll after
   // the actual burst has started, before the now-locked slash is committed.
   if(dodge&&!rolled&&a?.k==='tower_slash'&&a.dash&&a.t-a.w>=.10){assert(Bt.roll(1,0));rolled=true;}
   Bt.tick(1/60);
   assert(roomClear(B,e.x,e.y,e.br-.025),'no wall penetration during high-speed motion');
   if(!dodge&&i%2===0&&i<210)frame(B,frameIndex++);
   if(e.act?.dash&&e.act.k==='tower_slash'){
    const d=e.act.dash;lock??=[d.x,d.y];
    assert.deepEqual([d.x,d.y],lock,'target does not chase a moving player mid-dash');
    if(Math.hypot(e.x-last[0],e.y-last[1])>.001){firstMove??=B.t;lastMove=B.t;}
    if(Math.hypot(d.x-e.x,d.y-e.y)<1.70)nearAt??=B.t;
    if(e.act.struck&&!impact){impact=B.t;assert(B.towerFracture&&B.towerFracture.at===B.t);png(dodge?'dodged':'strike-impact');}
   }
   last=[e.x,e.y];
   if(impact&&B.t-impact>.40)break;
  }
  assert(lock&&impact&&firstMove&&lastMove&&nearAt,'actual first card reached strike');
  assert(lastMove-firstMove<=.151&&lastMove-firstMove>=.08,'burst movement is ~150ms, not a long walk');
  assert(nearAt-firstMove<.17,'closes nine-tile distance in the requested burst');
  assert(impact-lastMove>=.04&&impact-lastMove<=.17,'brief readable stop before physical hit');
  assert.equal(B.hz.filter(h=>!h.mine).length,0);assert.equal(B.eb.length,0);assert.equal((B.rw||[]).length,0);
  if(dodge){assert(rolled);assert.equal(B.hp,hp,'a correctly timed dodge succeeds');}else assert(B.hp<hp,'stationary person in slash angle is actually hit');
  results.push({dodge,from:start,lock,firstMove,lastMove,nearAt,impact,hpBefore:hp,hpAfter:B.hp,burstDuration:lastMove-firstMove});
  Bt.stop();
 }
 // Collision case: put the target on the other side of an existing column.
 const B=await runRare('l3_towerknight'),e=B.boss;B.god=true;
 let obstacle=null;
 for(let y=3;y<B.m.length-3&&!obstacle;y++)for(let x=2;x<B.m[0].length-2;x++)if(B.m[y][x]&&roomClear(B,x+.5,y-1.4,e.br)&&roomClear(B,x+.5,y+1.5,.27)){obstacle=[x,y];break;}
 assert(obstacle);const [x,y]=obstacle;e.x=x+.5;e.y=y-1.4;B.p.x=x+.5;B.p.y=y+1.5;
 let sawDash=false;
 for(let i=0;i<240;i++){Bt.tick(1/60);assert(roomClear(B,e.x,e.y,e.br-.025));if(e.act?.k==='tower_slash'&&e.act.dash)sawDash=true;if(e.act?.struck)break;}
 assert(sawDash);assert.equal(B.hz.filter(h=>!h.mine).length,0);assert.equal(B.eb.length,0);Bt.stop();
 // Ordinary bosses never enter the knight-only dash/texture path.
 const run=C.newRun('forest',33);run.layer=3;run.balls=[C.mk('mirror',4)];run.node='boss';
 await Bt.start({run,node:{type:'boss',r:9},big:0,P:C.derive(run),seed:18,combatSeed:38,set:{soft:true,auto:false,shake:false},onEnd:noop});
 const normal=Bt.B;normal.god=true;normal.manual=true;for(let i=0;i<600;i++)Bt.tick(1/60);
 assert(!normal.boss.towerTurn&&!normal.towerFracture);Bt.stop();
 console.log(JSON.stringify({ok:true,results,obstacle},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});

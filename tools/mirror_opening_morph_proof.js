'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/mirror-clone-proof node tests/mirror_clones.battle.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=true,nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT||"/tmp/mirror-opening-proof";
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;nc.GlobalFonts.registerFromPath(path.join(base,'font/nevra-script.ttf'),'Nevra');nc.GlobalFonts.registerFromPath(path.join(base,'font/mirror-nevra.ttf'),'MirrorNevra');document.fonts={load:()=>Promise.resolve([1])};vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.openingProof={floorSpots,bodyClear,los};window.Battle = {'),ctx);
const Bt=ctx.Battle;



(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const run=C.newRun('mirror',51,true);run.layer=3;run.map=C.makeMap(51,3);run.char='yuki';run.balls=[C.fused(C.mk('laser',4),C.mk('split',4)),C.mk('aura',4),C.mk('wave',4)];run.bomb='ice';run.hp=70;
 const node=run.map.flat().find(n=>n.type==='boss');run.node=node.id;
 await Bt.start({run,node,bossKey:'boss_mirror_0',P:C.derive(run),seed:51,combatSeed:51,set:{auto:false,soft:false,shake:false},onEnd:noop});const B=Bt.B;B.manual=true;B.god=true;
 const S=ctx.openingProof;let frame=0;
 const tick=()=>Bt.tick(1/60),advance=(n=4)=>{for(let i=0;i<n;i++)tick()},render=()=>{Bt.draw();fs.writeFileSync(path.join(out,String(frame++).padStart(4,'0')+'.png'),cv.toBuffer('image/png'))};
 if(process.env.MODE==='cast'){
  while(!B.mirrorTrial.opening)tick();
  while(B.state==='intro'){render();advance(5);}
  for(let f=0;f<6;f++){render();advance(5);}
  assert(B.en.length===1&&B.en[0].mirrorClone&&B.boss===null);console.log('cast clip frames',frame, 'combat seconds',B.t);Bt.stop();return;
 }
 if(process.env.MODE!=='terrain'){
  while(B.state==='intro'){render();advance();}
  for(let f=0;f<35;f++){render();advance();}
  assert(B.en.length===1&&B.en[0].mirrorClone&&B.boss===null);console.log('opening complete',frame,'combat seconds',B.t,'clone position',B.en[0].x,B.en[0].y);Bt.stop();return;
 }
 // Reach the real original final boss via the real gauntlet. Scripted defeats
 // are for the short terrain illustration only, not a claim of player skill.
 require('../tests/mirror_clone_fixture')(Bt,B,C);
 const boss=B.boss;boss.frz=1e6;boss.touch=0;boss.act=null;boss.cd=1e9;boss.gOff=1e9;B.pT=B.kT=1e9;B.eb=[];B.hz=[];B.god=false;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;B.hp=70;
 const m=B.morph,start=m.cycle,initial=B.t,counts=()=>B.m.slice(1,-1).reduce((v,row)=>v+row.slice(1,-1).filter(Boolean).length,0);
 while(m.phase==='rest'&&m.wait>.25)tick();
 const t0=B.t,wall0=counts();let eraseT,growT,finishT;
 for(let i=0;i<56;i++){render();advance();
  if(eraseT==null&&m.phase==='erase')eraseT=B.t;
  if(growT==null&&B.grw.some(w=>w.shift))growT=B.t;
  if(growT!=null&&finishT==null&&!B.grw.some(w=>w.shift))finishT=B.t;
 }
 assert(m.removed>0&&m.grown>0);assert.equal(B.hp,70);console.log('actual natural morph:',{wall0,wallNow:counts(),initial,eraseT,growT,finishT,removed:m.removed,grown:m.grown,hp:B.hp});
 // A separate isolated overlap case: wait for the next actual planned growth
 // and set a demonstrator position before recording. Walk into the marked tile
 // by the genuine movement controller, letting normal commit cancel growth.
 B.god=false;B.p.inv=0;
 for(let i=0;i<1000&&!B.grw.some(w=>w.shift);i++)tick();
 const w=B.grw.find(w=>w.shift);assert(w,'actual growth mark');
 const target=[w.x+.5,w.y+.5];const candidates=S.floorSpots(.28).filter(([x,y])=>Math.hypot(x-target[0],y-target[1])>=2.4&&Math.hypot(x-target[0],y-target[1])<=3.25&&S.los(x,y,...target));
 assert(candidates.length,'safe demonstration start');[B.p.x,B.p.y]=candidates[0];B.p.svx=B.p.svy=0;const skip0=m.skipped,hp=B.hp;
 console.log('overlap demo start',frame,'mark',target,'p',[B.p.x,B.p.y],'warning',w.w,'elapsed',w.t);
 B.bot=(_,mv)=>{const dx=target[0]-B.p.x,dy=target[1]-B.p.y,d=Math.hypot(dx,dy);mv(d>.12?[dx/Math.max(.5,d),dy/Math.max(.5,d)]:[0,0]);};
 for(let i=0;i<30;i++){render();advance();}
 B.bot=null;assert.equal(B.m[w.y][w.x],0);assert.equal(B.hp,hp);assert(m.skipped>skip0);assert(S.bodyClear(B.p.x,B.p.y,.27));console.log('overlap cancelled',{frame,hp:B.hp,player:[B.p.x,B.p.y],wall:B.m[w.y][w.x],skipped:m.skipped-skip0});Bt.stop();
})().catch(e=>{console.error(e);process.exitCode=1});

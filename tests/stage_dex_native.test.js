'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/stage-dex-native-proof node tests/stage_dex_native.test.js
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
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:2,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.stageArtTest={dgGroundTick,earlyTerrain,magmaVents,smStageStep,morphStep,owTerrainPulse,waveAdvance,owCausalWake,owWakeEcho,apexFracture,dims:()=>({W,H,T,OX,OY,DPR})};window.Battle = {'),ctx);
const Bt=ctx.Battle;

const S=ctx.stageArtTest;let B,seen;const rec={};
const advance=n=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
async function init(co,layer=1,hard=false,kind='battle',bossKey=null){
 const r=C.newRun(co,14,hard);r.layer=layer;r.char='';r.balls=[C.mk('fire',2,r)];if(hard&&co==='overworld')r.ascension=D.ASCENSION.map(q=>q.id);
 seen=new Set();await Bt.start({run:r,node:{type:kind,r:kind==='boss'?8:2},P:C.derive(r),seed:8,combatSeed:21,big:0,bossKey,set:{auto:false,soft:process.env.SOFT==='1',shake:false},onEnd:noop,onSeen:k=>seen.add(k)});
 B=Bt.B;B.manual=true;B.god=true;if(B.mirrorTrial)require('./mirror_clone_fixture')(Bt,B,C);B.state='play';if(kind==='boss'&&!B.mirrorTrial)advance(60);
 B.t=10;B.st=10;B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.eb=[];B.hz=[];B.rw=[];B.small=[];B.grw=[];B.q=[];B.fx=[];B.txt=[];B.wT=1e9;B.wave=B.waves.length;B.p.x=4.4;B.p.y=9.0;B.p.inv=0;B.p.svx=B.p.svy=0;B.p.ldx=1;B.p.ldy=0;
 if(kind==='boss'){assert(B.boss);B.en=[B.boss];B.boss.x=7.7;B.boss.y=5.9;}else{B.en=[];B.boss=null;const e=Bt.addEnemy('rush',8.5,3.5);e.hp=e.max=1e6;}
 for(const e of B.en){e.born=3;e.frz=1e6;e.touch=0;e.act=null;e.cd=1e9;e.gOff=1e9;e.wvC=1e9;e.sks=[];}
 if(B.morph)B.morph.wait=1e6;
}
function state(){return JSON.stringify({t:B.t,p:[B.p.x,B.p.y,B.p.inv],hp:B.hp,m:B.m,hz:B.hz.map(h=>[h.x,h.y,h.r,h.t,h.warn,h.dur,h.dmg,h.art]),rw:B.rw?.map(w=>[w.x,w.y,w.r,w.previewR,w.age,w.live,w.th,w.dmg,w.v]),grw:B.grw.map(w=>[w.x,w.y,w.t,w.w,w.v]),dg:B.dgGround,sm:B.smStage&&[B.smStage.x,B.smStage.y,B.smStage.r,B.smStage.kind,B.smStage.sign],en:B.en.map(e=>[e.x,e.y,e.hp,e.dead])});}
function shot(id,x,y,side,proof=true){
 if(proof)assert(seen.has(id),'genuine stage discovery '+id);const before=state();B.shLog={};Bt.draw();assert.equal(state(),before,'draw does not mutate '+id);rec[id]=JSON.parse(before);
 const cue=id==='sg_ow_pulse'||id==='sg_ow_pulse-live'?'warning_wave':id==='sg_desert_current'||id==='sg_glacier_slide'?'warning_ground':'warning_patch';
 assert(B.shLog[cue]?.size,id+' visible actual '+cue);if(id==='sg_ow_shards')assert(B.shLog.warning_ray?.size);
 if(native&&out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,id+'-full.png'),cv.toBuffer('image/png'));
   const {T,OX,OY,DPR}=S.dims(),sz=Math.min(cv.width,side*T*DPR),cx=(OX+x*T)*DPR,cy=(OY+y*T)*DPR,
    sx=Math.max(0,Math.min(cv.width-sz,cx-sz/2)),sy=Math.max(0,Math.min(cv.height-sz,cy-sz/2)),art=nc.createCanvas(512,512);
   art.getContext('2d').drawImage(cv,sx,sy,sz,sz,0,0,512,512);fs.writeFileSync(path.join(out,id+'.png'),art.toBuffer('image/png'));}
}
function marks(id,side=6.5){assert(B.hz.length);const xs=B.hz.map(h=>h.x),ys=B.hz.map(h=>h.y);for(const h of B.hz)h.t=h.warn*.63;shot(id,(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2,side);}
(async()=>{
 for(const [co,id] of [['desert','sg_desert_current'],['glacier','sg_glacier_slide']]){await init(co);S.dgGroundTick();assert(B.dgGround);const q=B.dgGround;B.t=q.start+.45;B.p.x=q.x+(q.horiz?0:.8);B.p.y=q.y+(q.horiz?.8:0);shot(id,q.x,q.y,4.6);Bt.stop();}
 await init('glacier');S.earlyTerrain();marks('sg_glacier_fissure',7);Bt.stop();
 await init('volcano');S.magmaVents();marks('sg_volcano_vent',7.1);Bt.stop();
 for(const [i,id] of [[0,'sg_space_pull'],[1,'sg_space_repel']]){await init('space');B.smStageCount=i;S.smStageStep(1/60);assert(B.smStage&&B.smStage.sign===(i?-1:1));B.t=B.smStage.born+1.10;shot(id,B.smStage.x,B.smStage.y,5.3);Bt.stop();}
 await init('mirror');B.p.x=3.5;B.p.y=8.5;S.smStageStep(1/60);assert(B.smStage);B.smStage.h.t=B.smStage.h.warn*.63;shot('sg_mirror_reflect',(B.smStage.x+B.smStage.sx)/2,(B.smStage.y+B.smStage.sy)/2,7.5);Bt.stop();
 for(const [co,id,kind,key] of [['mirror','sg_mirror_morph','boss','boss_mirror_0'],['overworld','sg_ow_morph','battle',null]]){await init(co,3,false,kind,key);assert(B.morph);B.m[6][4]=1;B.m[6][6]=2;B.hpB['6,6']=6;B.morph.wait=0;S.morphStep(.01);assert(B.morph.erase.length);B.morph.t=.58;const q=B.morph.erase[0];shot(id+'-erase',q.x+.5,q.y+.5,4.4,false);S.morphStep(.60);assert(B.grw.length);const g=B.grw[0];g.t=(g.w||1.25)*.65;shot(id,g.x+.5,g.y+.5,4.4);Bt.stop();}
 await init('overworld',3);B.p.x=5.5;B.p.y=12.7;B.en[0].x=5.5;B.en[0].y=7.3;S.owTerrainPulse();assert(B.rw?.length&&B.rw[0].owTerrain);
 S.waveAdvance(.36);shot('sg_ow_pulse',B.rw[0].x,B.rw[0].y,7.2);S.waveAdvance(.98);shot('sg_ow_pulse-live',B.rw[0].x,B.rw[0].y,7.7,false);Bt.stop();
 await init('overworld',2);S.owCausalWake();marks('sg_ow_wake',6.9);Bt.stop();
 await init('overworld',3);B.p.x=5.5;B.p.y=8.5;for(const d of [[1,0],[0,1],[.7,.7],[.7,-.7]]){B.hz=[];B.owWakeAt=0;B.p.ldx=d[0];B.p.ldy=d[1];S.owCausalWake();if(B.hz.some(h=>h.art?.kind==='owWakeShards'))break;}assert(B.hz.some(h=>h.art?.kind==='owWakeShards'));marks('sg_ow_shards',8);
 // The live root queues a true secondary hazard in tick; move player to another
 // location before its own warning to show the separately fixed footprint.
 const root=B.hz.find(h=>h.art?.owEcho);for(const h of B.hz)h.t=h.warn-.01;B.owTerrainAt=1e9;B.owWakeAt=1e9;if(B.morph)B.morph.wait=1e9;B.p.x=3.0;B.p.y=11.3;advance(2);assert(B.owWakeEchoAt>0&&root.on);B.p.x=3.0;B.p.y=12.0;B.t=B.owWakeEchoAt+.01;S.owWakeEcho();assert(B.hz.some(h=>h.art?.kind==='owWakeEcho'));for(const h of B.hz.filter(h=>h.art?.kind==='owWakeEcho'))h.t=h.warn*.55;const q=B.hz.find(h=>h.art?.kind==='owWakeEcho');shot('sg_ow_echo',q.x+1,q.y-1.0,8.6);Bt.stop();
 await init('overworld',3,true,'boss','boss_overworld_3_0');assert(B.apex);S.apexFracture();marks('sg_ow_apex',7);Bt.stop();
 for(const q of D.STAGE_GIMMICKS)assert(rec[q.id],q.id);
 if(out)fs.writeFileSync(path.join(out,'states.json'),JSON.stringify(rec,null,2));
 console.log('PASS all 14 stage gimmicks actual trigger and discovery, native crop fixtures plus live pulse and morph erase, no draw mutation');
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/abyss-battle-proof node tests/abyss_battle.test.js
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
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.telegraphTest={abyssFracture,abyssVolleyDraw,riftAttackDraw,smStageDraw}; window.Battle = {'),ctx);
const Bt=ctx.Battle;

const dt=1/60, advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}

function fixture(layer,hard,index=0){
 // Exact 0.36.3 legacy map seeds, before the nineteen-entry weighted draw.
 const seed=({2:[462,302],3:[117,276]})[layer][index];
 const r=C.configureRun(C.newRun('forest',seed,hard),{c:{rift_win:1,...Object.fromEntries(D.COURSES.map(c=>['w_'+c.id,1]))},z:Object.fromEntries(D.RIFT_ELITES.map(e=>[e.originImg,1])),perks:[]});while(r.layer<layer)C.nextLayer(r);
 const n=r.map.flat().find(q=>q.type==='abyss');assert(n);
 n.abyss.pair=D.LEGACY_ABYSS_PAIRS[layer][index].slice();r.riftEligible=null; // legacy save predates eligibility snapshot
 const parent=r.map.flat().find(q=>q.next.includes(n.id));assert(parent);r.pos=parent.id;C.enter(r,n.id);r.balls=[C.mk('fire',3,r),C.mk('aura',3,r)];assert(C.abyssAccept(r));return {r,n};
}
async function start(run,node,cb=noop,seed=9){await Bt.start({run,node,P:C.derive(run),seed,combatSeed:seed,set:{auto:false,soft:process.env.SOFT!=='0',shake:false},big:0,onEnd:cb});const B=Bt.B;B.manual=true;B.god=true;return B;}
const open=B=>B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
const alive=B=>B.abyssEnemies.filter(e=>e&&!e.dead);
function stopMotion(B){for(const e of B.en){e.frz=1e6;e.touch=0;e.act=null;e.gOff=1e9;e.hp=Math.max(1,e.hp);}}

// The two versions execute real Battle.start + tick; only forecasting fixtures are
// deliberately positioned. Compare numeric state and hazard plan, not pixel color.
const state=B=>JSON.stringify({t:B.t,hp:B.hp,p:[B.p.x,B.p.y,B.p.inv],en:B.en.map(e=>({id:e.big?.id||e.k,x:e.x,y:e.y,hp:e.hp,act:e.act&&{k:e.act.k,t:e.act.t,w:e.act.w,riftRays:e.act.riftRays,riftMarks:e.act.riftMarks,abyssVolley:e.act.abyssVolley}})),hz:B.hz.map(h=>({x:h.x,y:h.y,r:h.r,warn:h.warn,t:h.t,dmg:h.dmg,dur:h.dur,art:h.art?.kind})),eb:B.eb.map(e=>[e.x,e.y,e.vx,e.vy,e.r,e.dmg]),walls:B.m,gravity:B.smStage&&[B.smStage.kind,B.smStage.x,B.smStage.y,B.smStage.r]});
const states={};
function scene(name,B,expect){
 const before=state(B);B.shLog={};Bt.draw();assert.equal(state(B),before,'draw must not mutate gameplay:'+name);
 if(!process.env.BATTLE_SRC){for(const k of expect||[])assert(B.shLog[k]?.size>0,name+' renders '+k);}
 states[name]=JSON.parse(before);
 if(native&&out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}
}
(async()=>{
 let {r,n}=fixture(2,true,0),B=await start(r,n,noop,13);advance(130);B.state='play';B.god=true;B.st=10;B.aim=-Math.PI/2;
 let [a,b]=B.abyssEnemies;
 B.p.x=5.5;B.p.y=12.3;
 a.x=2.5;a.y=5.5;b.x=8.0;b.y=5.5;
 for(const e of [a,b]){e.born=3;e.gOff=0;e.frz=0;e.act=null;e.gone=0;e.hp=e.max;}
 let p=Bt.PAT.rift_lens;
 a.act={k:'rift_lens',t:.55,w:p.w};p.wind(a,a.act);
 B.hz=[];B.eb=[];scene('01-signature-rays',B,['warning_ray','fx_clay_spark']);
 a.act=null;
 const theta=Math.atan2(B.p.y-a.y,B.p.x-a.x);
 a.act={k:'fan5',w:1.05,t:.60,abyssVolley:{x:a.x,y:a.y,delay:.44,done:false,rays:[-.42,-.21,0,.21,.42].map(d=>({angle:theta+d,len:7}))}};
 B.hz=[{x:5.5,y:9.0,r:1.52,warn:1.05,t:.55,dmg:17,dur:.65,k:'dark',art:{kind:'abyssRift'}}];
 scene('02-supplement-and-fracture',B,['warning_ray','warning_patch','fx_quake_sheet']);
 a.act=null;B.t=6;B.abyssStartAt=0;B.abyssFissureAt=0;B.p.x=5.5;B.p.y=9.5;open(B);stopMotion(B);B.hz=[];B.eb=[];ctx.telegraphTest.abyssFracture();
 assert(B.hz.length);for(const h of B.hz)h.t=h.warn*.60;
 scene('03-real-fracture',B,['warning_patch','fx_quake_sheet']);
 // New hard radius and warning timing from the later balance can be rendered
 // without touching those values. No replacement visual constants.
 for(const h of B.hz){h.r=1.52;h.warn=1.05;h.t=.55;}
 scene('04-hard-fracture-radius-1-52',B,['warning_patch','fx_quake_sheet']);
 Bt.stop();
 // Floor warnings of other palettes: stage-only damage and mirror safe source.
 for(const [co,kind,col] of [['volcano','magmaVent','fire'],['glacier','earlyTerrain','ice'],['mirror','stageMirror','dark']]){
   const run=C.newRun(co,17,true);run.layer=1;B=await start(run,{type:'battle',r:2});advance(130);B.state='play';B.st=10;open(B);B.warn=[];B.eb=[];B.hz=[{x:5.5,y:9.5,r:1.85,warn:1.35,t:.8,dmg:10,dur:1.6,k:col,art:{kind}}];
   if(co==='mirror')B.smStage={kind:'mirror',x:5.5,y:9.5,sx:2.5,sy:7.5,r:1.85,born:B.t,axis:'vertical',h:B.hz[0]};
   scene('05-'+co+'-palette',B,['warning_patch']);Bt.stop();
 }
 if(out)fs.writeFileSync(path.join(out,'states.json'),JSON.stringify(states,null,2));
 console.log('PASS 7 native-capable deterministic forecast scenes, true warning coordinates/radii/times and gameplay unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});

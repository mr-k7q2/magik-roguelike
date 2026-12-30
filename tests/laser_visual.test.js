'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/laser-proof node tests/laser_visual.test.js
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
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.laserTest={formMake}; window.Battle = {'),ctx);
const Bt=ctx.Battle;

const states={},advance=n=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
let B;
const fuse=keys=>keys.slice(1).reduce((z,k)=>C.fused(z,C.mk(k,3)),C.mk(keys[0],3));
function state(){return {t:B.t,hp:B.hp,p:[B.p.x,B.p.y,B.p.inv],en:B.en.map(e=>[e.x,e.y,e.hp,e.dead]),fm:B.fm.map(f=>({t:f.t,l:f.l,pts:f.pts,range:f.range,echo:f.echoReplay,mini:f.mini,hc:[...f.hc].map(([e,t])=>[e.x,e.y,t]),col:f.s.col})),walls:B.m,echo:B.echoBeamN,radiation:B.radiationN};}
function scene(name,expectHit=true){const before=JSON.stringify(state());B.shLog={};Bt.draw();assert.equal(JSON.stringify(state()),before);states[name]=JSON.parse(before);
 if(!process.env.BATTLE_SRC){assert(B.shLog.laser_light?.size,'optical laser strip');if(expectHit){assert(B.shLog.laser_hit?.size,'actual hit contact');assert(B.shLog.laser_reflect?.size,'actual reflection');}else assert(!B.shLog.laser_hit,'thermal afterglow has no live hit spark');}
 if(native&&out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
async function init(ball){
 const run=C.newRun('forest',19);run.balls=[ball];await Bt.start({run,node:{type:'battle',r:0},P:C.derive(run),seed:19,combatSeed:21,set:{auto:false,soft:process.env.SOFT==='1',shake:false},onEnd:noop});
 B=Bt.B;B.manual=true;B.state='play';B.st=10;B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.p.x=3.2;B.p.y=12.8;B.p.inv=0;B.god=true;B.aim=-1.1;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 const e=Bt.addEnemy('rush',3.2+Math.cos(B.aim)*4,12.8+Math.sin(B.aim)*4);e.hp=e.max=1e6;e.frz=999;e.born=3;
 let far=Bt.addEnemy('shot',2,5);far.hp=far.max=1e6;far.frz=999;far.born=3;
 B.hz=[{x:2.5,y:7.8,r:1.05,warn:4,t:0,dmg:10,dur:1.6,k:'dark'}];
 const f=ctx.laserTest.formMake(B.slots[0].s,B.aim,null);assert.equal(f.k,'beam');assert(f.pts.length>=3);advance(5);assert(e.hp<e.max);return f;
}
(async()=>{
 await init(C.mk('laser',3));scene('01-normal');Bt.stop();
 await init(fuse(D.EVOS[22].els));advance(20);assert(B.fm.some(f=>f.echoReplay));scene('02-echo');Bt.stop();
 await init(fuse(D.EVOS[27].els));scene('03-radiation');advance(36);assert(B.fm.some(f=>f.t>f.beamLive));scene('04-thermal-afterglow',false);Bt.stop();
 await init(fuse(['laser','blade']));scene('05-sword-wide');Bt.stop();
 if(out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'states.json'),JSON.stringify(states,null,2));}
 console.log('PASS actual laser, echo, radiation, sword, unchanged paths/HP/timing and enemy warning');
})().catch(e=>{console.error(e);process.exitCode=1});

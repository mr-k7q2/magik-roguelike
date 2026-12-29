'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/comet-proof node tests/comet_tail.test.js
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
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
// Reproduce the reported mirror/Luna loadout using the real battle entry point.
(async()=>{
 const r=C.newRun('mirror',14,true);r.char='luna';r.balls=[C.mk('sat',10,r),C.mk('laser',10,r),C.mk('fire',10,r)];r.balls[0].c='moon';r.balls[0].fr=2;r.balls[1].c='comet';r.balls[2].c='comet';
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.p.x=5.5;B.p.y=8.5;B.aim=.3;
 for(const [x,y] of [[3,6],[8,9],[3.6,11.5],[7,6.5]]){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;}
 B.q=[B.slots[0],B.slots[1],B.slots[2]];B.qT=0;
 for(let i=0;i<24;i++)Bt.tick(1/60);
 assert(B.fm.some(f=>f.k==='sat'));assert(B.cometTails.length>0);
 B.shLog={};Bt.draw();if(!process.env.BATTLE_SRC)for(const n of ['fx_orbit_trail','fx_comet_trail','fx_clay_spark'])assert(B.shLog[n]?.size>0,n+' drawn');
 if(native&&out){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'mirror-luna.png'),cv.toBuffer('image/png'));}
 Bt.stop();console.log('PASS actual mirror Luna with orbit and comet texture draw');
})().catch(e=>{console.error(e);process.exitCode=1});

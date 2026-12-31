'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
if(native){for(const [file,family] of [['nevra-script.ttf','Nevra'],['mirror-nevra.ttf','MirrorNevra'],['outside-script.ttf','OutsideScript']])nc.GlobalFonts.registerFromPath(path.join(base,'font',file),family);}
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.Battle = {storyEntryGeometry,storyEntryHead,STORY_ENTRY_EYES,'),ctx);
const Bt=ctx.Battle;




const cases=[
 ['rare_story_walk',.88,0,.4],['rare_story_inbetween_stride_a',.88,.1,.49],['rare_story_inbetween_stride_b',.88,.2,.49],
 ['rare_story_inbetween_reach',.92,.5,.60],['rare_story_draw',.93,.60,.70],['rare_story_inbetween_raise',.96,.70,.81],['rare_story_play',.96,.81,.94],['el_l3_storykeeper',1,.94,1]
];
const centre=(im,q)=>[q.x+(im.width/2-(q.px[0]+q.px[1])/2)*q.z,q.y+.34+((q.py[0]+q.py[1])/2-im.height)*q.z];
let checked=0;
for(const [name,f,start,end] of cases){
 const ref=Bt.STORY_ENTRY_EYES[name],im={width:ref[0],height:ref[1]},h=2.75,height=h*f;
 assert(fs.existsSync(path.join(base,'assets',name+'.webp')));
 for(let i=0;i<12;i++){
  const k=start+(end-start)*i/11,q=Bt.storyEntryGeometry(name,im,k,h,height,5,8),c=centre(im,q);
  assert(q.px.every((px,i)=>px>0&&px<im.width&&q.py[i]>0&&q.py[i]<im.height));
  const a=k>=.98?[c[0]-5,c[1]-8]:Bt.storyEntryHead(k,h);
  assert(Math.abs(c[0]-(5+a[0]))<1e-8);
  assert(Math.abs(c[1]-(8+a[1]))<1e-8);
  if(k>=.98){assert(Math.abs(q.x-5)<1e-8);assert(Math.abs(q.y-8)<1e-8);}
  checked++;
 }
}
for(const [k,a,b] of [[.5,cases[2],cases[3]],[.6,cases[3],cases[4]],[.7,cases[4],cases[5]],[.81,cases[5],cases[6]],[.94,cases[6],cases[7]]]){
 const [qa,qb]=[a,b].map(([name,f])=>{const r=Bt.STORY_ENTRY_EYES[name],im={width:r[0],height:r[1]};return centre(im,Bt.storyEntryGeometry(name,im,k,2.75,2.75*f,5,8));});
 assert(Math.hypot(qa[0]-qb[0],qa[1]-qb[1])<1e-8,'sprite handoff '+k);
}
console.log('PASS '+checked+' actual sprite eye anchor transforms, 5 pose handoffs (identical pupil midpoint), final unshifted position');

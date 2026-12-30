'use strict';
// Deterministic execution of real battle.js through its exported Battle.start/tick/draw.
// Canvas and DOM mocked only. A separate Playwright test exercises the live browser.
const assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const D = require('../docs/data.js'), C = require('../docs/core.js'), A = path.join(__dirname, '../docs/assets');
const drawn = new Set(), els = new Map(), noop = () => {};
const grad = () => ({addColorStop: noop,setTransform:noop});
function el(){
  const o = {width:390,height:844,style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop},src:'',addEventListener:noop,querySelectorAll:()=>[]};
  let ctx; ctx = new Proxy({canvas:o,drawImage(im,...args){
    assert(im && im.width > 0 && im.height > 0, 'drawImage receives existing image');
    assert(args.every(Number.isFinite), 'drawImage receives finite coordinates');
    if(im.src) drawn.add(im.src);
  },createRadialGradient:grad,createLinearGradient:grad,createPattern:grad,
  measureText:t=>({width:String(t).length*16}),getImageData:()=>({data:new Uint8ClampedArray(16*16*4)})},{
    get(t,k){return k in t?t[k]:noop;}
  });o.getContext=()=>ctx;return o;
}
const getElementById = id => { if(!els.has(id))els.set(id,el());return els.get(id); };
class ImageMock { constructor(){this.width=512;this.height=512;} set src(v){this._src=v;assert(fs.existsSync(path.join(A,v.replace(/^assets\//,'').split('?')[0])),'loaded file exists: '+v);this.onload();} get src(){return this._src;} }
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:ImageMock,document:{body:el(),getElementById,createElement:el,querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},
  innerWidth:390,innerHeight:844,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'), context);


const Bt=context.Battle,shapes=['fire','laser','blade','wave','aura','bolt','tornado','sat','quake','chain','egg','virus'];
const z=(a,b)=>C.fused(C.mk(a,3),C.mk(b,3));
async function setup(base,color,positions=[[6.8,7.5]]){
 const r=C.newRun('forest',19);r.char='';r.balls=[z(base,color)];r.items=[];await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;B.q=[B.slots[0]];B.qT=0;
 for(const [x,y] of positions){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.stun=999;e.born=3;}
 Bt.tick(1/60);return B;
}
const carrier=B=>B.balls.find(o=>o.slot===B.slots[0])||(B.fm||[]).find(o=>!o.mini&&!o.rankExtra)||(B.eggs||[]).find(o=>o.owner===B.slots[0]);
const ticks=(n)=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
(async()=>{
 for(const a of shapes){
  if(a==='aura'||a==='bolt'){const B=await setup(a,'moon',[[5.5,8.7],[6.5,7.0]]);ticks(100);assert.equal(B.formMoonFollowN,1,a+' moon followup');Bt.stop();continue;}
  const B=await setup(a,'moon'),f=carrier(B);assert(f,a);
  if(a==='laser'){const p=f.pts[1];assert(p[0]>5.6,'beam corrected initial angle');}
  else if(a==='quake')assert(f.a> -Math.PI/2+.1,'quake corrected initial angle');
  else if(a==='sat'){const before=f.a;ticks(20);assert(f.a>before+.02,a+' satellite axis');}
  else{const b0=Math.atan2(f.vy,f.vx);ticks(15);const b1=Math.atan2(f.vy,f.vx);assert(b1>b0+.025,a+' actual steering '+b0+' '+b1);}
  Bt.stop();
 }
 for(const a of shapes){
  if(a==='laser'||a==='blade')continue; // blade+laser is the existing named light-sword recipe.
  const measure=async color=>{const B=await setup(a,color,[[5.5,a==='aura'||a==='bolt'?8.8:6.3]]),f=carrier(B),start={x:f.x,y:f.y,rad:f.rad||0};ticks(9);let value;
    if(a==='bolt')value=1/f.boltDrop;
    else if(a==='aura'){ticks(150);value=B.weaponStats[B.slots[0].s.stat.key].hits;}
    else if(a==='sat')value=f.o;
    else if(a==='wave')value=f.d;
    else if(a==='quake')value=f.rad-start.rad;
    else value=Math.hypot(f.x-start.x,f.y-start.y);
    Bt.stop();return value;};
  const neutral=await measure('barrier'),fast=await measure('laser');
  assert(fast>neutral+.025,a+' laser tempo '+neutral+' '+fast);
  console.log(a,'baseline',neutral.toFixed(3),'laser',fast.toFixed(3));
 }
 // Actual two lined-up targets: an unmodified virus stops after the first;
 // piercing virus continues to the second while the main egg remains attached.
 for(const a of ['virus','egg'])for(const color of ['barrier','pierce']){
  const B=await setup(a,color,[[5.5,8.0],[5.5,6.5]]);ticks(60);
  if(a==='virus')assert.equal(B.en.filter(e=>e.virus?.until>B.t).length,color==='pierce'?2:1);
  else {assert.equal(B.eggs.filter(q=>q.kind==='main'&&q.state==='attached').length,1);assert.equal(B.eggs.filter(q=>q.kind==='mini'&&q.state==='attached').length,color==='pierce'?1:0);}
  Bt.stop();
 }
 console.log('PASS all 12 moon shape effects, laser tempo, two-target virus and egg piercing with bounded original attack');
})().catch(e=>{console.error(e);process.exitCode=1});

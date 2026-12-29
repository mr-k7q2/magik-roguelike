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

(async()=>{
 const Bt=context.Battle, summary={};
 for(const [key,j] of Object.entries(D.JACKPOTS)){
  const r=C.newRun('forest',19),set={auto:false,soft:true,shake:false};r.balls=[j.base,...j.colors].map(k=>C.mk(k,3));C.fuse(r,0,1);C.fuse(r,0,1);r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop,onHud:noop});
  const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];
  B.p.x=5.5;B.p.y=9.5;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.orbBarrier=false;B.god=key!=='sanctuary';
  B.hp=40;B.aim=-Math.PI/2; const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;return e;};
  let es=[];
  if(key==='venom') {for(let i=0;i<8;i++){const a=i*Math.PI/4;es.push(target(5.5+1.35*Math.cos(a),9.5+1.1*Math.sin(a)));}}
  else {
    es.push(target(5.5,8.25),target(5.9,7.5),target(5.5,7),target(4.9,8.4),target(6.2,8.8));
  }
  if(key==='wildfire')for(let i=0;i<8;i++) B.eb.push({x:6.4+i*.08,y:8.25,vx:0,vy:0,r:.13,dmg:1,t:0,l:8,bn:0});
  if(key==='sanctuary') {B.en=[];es=[target(2,2)];}
  B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);assert(!B.slots[0].ready);
  if(key==='sanctuary'){
    assert(B.p.jpWard&&B.p.orbBarrier);B.eb.push({x:B.p.x,y:B.p.y,vx:0,vy:0,r:.13,dmg:7,t:0,l:8,bn:0});Bt.tick(1/60);
    assert.equal(B.hp,42);assert.equal(B.orbBlocks,1);assert(!B.p.jpWard);
  }
  let minis=[], seenTur=false;
  for(let i=0;i<210;i++){Bt.tick(1/60);for(const f of B.fm||[]){if(f.mini&&f.k===C.spec(r.balls[0],C.derive(r)).form&&!minis.includes(f))minis.push(f);}
   if((B.tur||[]).some(t=>t.l===5&&t.src&&t.src.name===j.name))seenTur=true;
   if(i%25===0)Bt.draw();
  }
  assert.equal(B.jpN?.[key],1,key+' triggered exactly once');
  if(key==='blizzard'||key==='prism'){assert(minis.length >= (key==='prism'?2:1),key+' creates mini shapes');for(const f of minis){assert.deepEqual(f.s.els,C.els(r.balls[0]));assert.equal(f.s.stat.name,j.name);}}
  if(key==='rootquake')assert(seenTur,'special fixed-life seed actually planted');
  if(key==='wildfire')assert.equal(B.eb.length,0,'nearby bullets cleared');
  if(key==='venom')assert(es.some(e=>e.poi>=3),'poison spread to adjacent targets');
  summary[key]={trigger:B.jpN[key],minis:minis.length};
  Bt.stop();
 }
 console.log('OK all real jackpot battle effects:',summary);
})().catch(e=>{console.error(e);process.exitCode=1;});

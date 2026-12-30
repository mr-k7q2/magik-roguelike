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
  const Bt=context.Battle,set={auto:false,soft:true,shake:false};
  const start=async(co,depth,hard,kind='battle')=>{
    const r=C.newRun(co,17,hard);r.layer=depth;r.balls=[C.mk('fire',3)];
    await Bt.start({run:r,node:{type:kind,r:3},P:C.derive(r),seed:17,set,big:0,onEnd:noop});
    const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
    B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
    B.warn=[];B.wave=B.waves.length;B.eb=[];B.hz=[];B.wT=1e9;B.grw=[];B.small=[];B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.x=5.5;B.p.y=9.5;B.hp=70;
    return B;
  };
  // Normal first-layer mixed enemies: one eligible caster releases the visible, delayed wave.
  for(const key of ['shot','x:bloom','x:echo'])for(const dodge of [false,true]){
   const B=await start('overworld',1,false);B.en=[];if(B.morph)B.morph.wait=1e9;
   const e=Bt.addEnemy(key,5.5,5.5),other=Bt.addEnemy('shot',7.5,6.5);
   for(const q of [e,other]){q.hp=q.max=10000;q.born=3;q.cd=1000;q.wvC=0;q.wind=0;q.rs=null;q.spd=0;q.sks=[];q.touch=0;}
   B.p.x=5.5;B.p.y=11.5;
   Bt.tick(1/60);const w=B.rw.find(w=>w.ow);
   assert(w&&w.owner===e);assert.equal(B.rw.filter(q=>q.ow).length,1);
   assert.equal(w.maxR,12);assert.equal(w.v,5.9);assert.equal(w.dmg,17);assert.equal(w.th,.55);
   const hp=B.hp,x=w.x,y=w.y;e.cd=0;
   for(let i=0;i<58;i++){Bt.tick(1/60);assert.equal(w.x,x);assert.equal(w.y,y);assert(!w.live);assert.equal(B.hp,hp);assert(!e.wind&&!e.rs);}
   Bt.draw();
   for(let i=0;i<120&&!w.hit;i++){if(dodge&&w.live&&Math.hypot(B.p.x-x,B.p.y-y)-w.r<1.15){B.p.rollCd=0;Bt.roll(0,0);}Bt.tick(1/60);}
   assert(w.hit);if(dodge){assert.equal(B.hp,hp);assert(B.justN>0);}else assert(B.hp>0&&B.hp<hp);
   assert.equal(B.eb.length,0);Bt.draw();Bt.stop();
  }
  // Cancel before the wave is live; no second overlapping wave from another caster.
  {const B=await start('overworld',1,false);B.en=[];B.morph.wait=1e9;
   const e=Bt.addEnemy('shot',5.5,5.5),q=Bt.addEnemy('x:bloom',7.5,6.5);
   for(const n of [e,q]){n.hp=n.max=10000;n.born=3;n.cd=1000;n.wvC=0;n.wind=0;n.rs=null;n.spd=0;n.sks=[];n.touch=0;}
   Bt.tick(1/60);const w=B.rw[0];for(let i=0;i<30;i++)Bt.tick(1/60);assert.equal(B.rw.length,1);
   e.dead=true;e.hp=0;Bt.tick(1/60);assert(!B.rw.includes(w));assert.equal(B.hp,70);Bt.stop();
  }
  for(const [course,layer,hard,kind] of [['overworld',1,true,'battle'],['overworld',2,false,'battle'],['overworld',3,false,'battle'],['forest',1,false,'battle'],['overworld',1,false,'elite'],['overworld',1,false,'boss']]){
    const B=await start(course,layer,hard,kind);B.en=[];if(B.morph)B.morph.wait=1e9;
    const e=Bt.addEnemy('shot',5.5,5.5);e.hp=e.max=10000;e.born=3;e.cd=1000;e.wvC=0;e.wind=0;e.spd=0;e.sks=[];e.touch=0;
    Bt.tick(1/60);assert(!B.rw?.some(w=>w.ow));Bt.stop();
  }
  console.log('PASS normal OW L1 one-caster soft wave: exact warning, actual roll, fixed geometry, no double cast, cancellation, hard and later layers unchanged.');
})().catch(e=>{console.error(e);process.exitCode=1;});

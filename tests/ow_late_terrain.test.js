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
  // Real engine terrain ring in both OW late layers; source is environmental,
  // not a boss which can be frozen and permanently prevented from casting.
  for(const layer of [3,4])for(const hard of [false,true])for(const dodge of [false,true]){
   const B=await start('overworld',layer,hard,layer===4?'boss':'battle');
   const prior=B.boss;B.en=[];if(B.morph)B.morph.wait=1e9;B.owWakeAt=1e9;B.st=10;
   const e=layer===4?(prior||Bt.addEnemy(B.waves[0][0],5.5,5.5)):Bt.addEnemy('rush',5.5,5.5);assert(e);B.en=[e];e.x=5.5;e.y=5.5;e.hp=e.max=1e6;e.born=3;e.frz=1e6;e.touch=0;e.spd=0;
   B.boss=layer===4?e:null;B.p.x=5.5;B.p.y=11.5;B.t=8;
   const hp=B.hp;Bt.tick(1/60);const w=B.rw.find(w=>w.owTerrain);assert(w);assert(w.owner!==e);assert.equal(w.x,5.5);assert.equal(w.y,5.5);assert.equal(w.th,.55);
   const cfg=layer===4?(hard?[7.1,25]:[6.8,23]):(hard?[6.8,23]:[6.5,21]);assert.equal(w.v,cfg[0]);assert.equal(w.dmg,cfg[1]);assert(!w.live);
   for(let i=0;i<58;i++){Bt.tick(1/60);assert(!w.live);assert.equal(B.hp,hp);assert.equal(w.x,5.5);assert.equal(w.y,5.5);assert.equal(B.rw.filter(w=>w.owTerrain).length,1);}
   Bt.draw();
   for(let i=0;i<120&&!w.hit;i++){if(dodge&&w.live&&Math.hypot(B.p.x-w.x,B.p.y-w.y)-w.r<1.15){B.p.rollCd=0;Bt.roll(0,0);}Bt.tick(1/60);}
   assert(w.hit);if(dodge){assert.equal(B.hp,hp);assert(B.justN>0);}else assert(B.hp<hp);Bt.draw();Bt.stop();
  }
  // In the final chamber, a causal floor warning uses a genuine reachable
  // safe floor and remains separate from a pending terrain ring.
  for(const hard of [false,true]){
   const B=await start('overworld',4,hard,'boss'),e=B.boss||Bt.addEnemy(B.waves[0][0],5.5,5.5);assert(e);B.boss=e;B.en=[e];B.st=10;e.x=5.5;e.y=5.5;
   e.frz=1e6;e.touch=0;e.hp=e.max=1e6;B.boss=e;B.t=8;
   B.owTerrainAt=0;B.owWakeAt=0;Bt.tick(1/60);assert(B.rw.some(w=>w.owTerrain));assert(!B.hz.length);
   B.rw=[];B.owTerrainAt=1e9;Bt.tick(1/60);const marks=B.hz.filter(h=>h.r===(hard?1.6:1.45));assert(marks.length>=1);assert(marks.every(h=>h.warn>=1.2));assert([3,4,5,6,7,8].some(x=>[6,7,8,9,10,11].some(y=>Math.hypot(x+.5-B.p.x,y+.5-B.p.y)<=3&&marks.every(h=>Math.hypot(x+.5-h.x,y+.5-h.y)>h.r+.45))));Bt.draw();Bt.stop();
  }
  for(const [course,depth,hard] of [['overworld',1,false],['overworld',2,false],['overworld',2,true],['forest',3,false],['space',3,true]]){
   const B=await start(course,depth,hard);B.en=[];if(B.morph)B.morph.wait=1e9;B.t=8;const e=Bt.addEnemy('rush',5.5,5.5);e.frz=1e6;e.touch=0;Bt.tick(1/60);assert(!B.rw?.some(w=>w.owTerrain));Bt.stop();
  }
  console.log('PASS OW late terrain rings: exact warning, real roll, fixed origin, no duplicate, floor safe tile and non-OW/earlier boundaries.');
})().catch(e=>{console.error(e);process.exitCode=1;});

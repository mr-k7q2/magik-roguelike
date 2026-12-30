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
  const start=async(co,depth,hard,kind='battle',row=3)=>{
    const r=C.newRun(co,17,hard);r.layer=depth;r.balls=[C.mk('fire',3)];
    await Bt.start({run:r,node:{type:kind,r:row},P:C.derive(r),seed:17,set,big:0,onEnd:noop});
    const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
    B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
    B.warn=[];B.wave=B.waves.length;B.eb=[];B.hz=[];B.wT=1e9;B.grw=[];B.small=[];B.p.inv=0;B.p.shield=false;B.p.ward=0;B.p.x=5.5;B.p.y=9.5;B.hp=70;
    return B;
  };
  function idleEnemy(B){B.en=[];const e=Bt.addEnemy('rush',2.5,2.5);e.hp=e.max=1e6;e.born=3;e.frz=999;e.touch=0;B.earlyTerrainAt=1e9;B.t=8;B.st=8;B.p.svx=B.p.svy=0;B.bot=(b,mv)=>mv([0,0]);return e;}
  const tickN=n=>{for(let i=0;i<n;i++)Bt.tick(1/60);};
  for(const hard of [false,true]){
    const B=await start('desert',2,hard),e=idleEnemy(B);Bt.tick(1/60);
    const q=B.dgGround;assert(q&&q.kind==='sand');assert(Math.abs(q.start-B.t-1.25)<1e-8);assert(Math.abs(q.end-q.start-(hard?4.8:4))<1e-8);
    const map=JSON.stringify(B.m),ehp=e.hp,ex=e.x,ey=e.y;B.p.x=q.x;B.p.y=q.y;const hp=B.hp;
    tickN(50);assert(B.t<q.start);assert.equal(B.p.x,q.x);assert.equal(B.p.y,q.y);assert.equal(B.hp,hp);Bt.draw();
    while(B.t<q.start+.02)Bt.tick(1/60);const startPos=[B.p.x,B.p.y];tickN(30);
    const drift=(q.horiz?B.p.x-startPos[0]:B.p.y-startPos[1])*q.dir;
    assert(Math.abs(drift-(hard?.75:.52)*.5)<.04,'physical lateral movement observed');
    assert.equal(B.hp,hp);assert.equal(JSON.stringify(B.m),map);assert.equal(e.hp,ehp);assert.equal(e.x,ex);assert.equal(e.y,ey);Bt.draw();
    B.p.x=q.x;B.p.y=q.y;B.p.svx=B.p.svy=0;B.p.rollCd=0;assert(Bt.roll(1,0));tickN(8);assert(Math.hypot(B.p.x-q.x,B.p.y-q.y)<.01,'roll disables passive drift');
    // Lateral exit can be taken immediately; no forced push outside the belt.
    B.p.roll=null;B.p.x=q.x;B.p.y=q.y;B.bot=(b,mv)=>mv(q.horiz?[0,1]:[1,0]);tickN(22);
    assert(q.horiz?Math.abs(B.p.y-q.y)>q.hy:Math.abs(B.p.x-q.x)>q.hx);assert.equal(B.hp,hp);
    Bt.stop();
  }
  for(const hard of [false,true]){
    const B=await start('glacier',2,hard);idleEnemy(B);Bt.tick(1/60);const q=B.dgGround;assert(q&&q.kind==='ice');Bt.draw();
    B.p.x=q.x;B.p.y=q.y;while(B.t<q.start+.01)Bt.tick(1/60);
    const dx=q.horiz?1:0,dy=q.horiz?0:1;B.p.svx=dx;B.p.svy=dy;const hp=B.hp,px=B.p.x,py=B.p.y;
    tickN(6);const slide=Math.hypot(B.p.x-px,B.p.y-py);
    assert(slide>.25,'ice preserves short movement momentum');assert(slide<.6,'no long uncontrolled slide');assert.equal(B.hp,hp);Bt.draw();
    // Deliberate reversal gives normal .06s acceleration rather than delay.
    B.p.x=q.x;B.p.y=q.y;B.p.svx=dx;B.p.svy=dy;B.bot=(b,mv)=>mv([-dx,-dy]);tickN(10);
    assert(B.p.svx*dx+B.p.svy*dy<-.6);assert.equal(B.hp,hp);
    // Leave patch laterally without damage. The floor never modifies HP or grid.
    B.p.x=q.x;B.p.y=q.y;B.p.svx=B.p.svy=0;B.bot=(b,mv)=>mv(q.horiz?[0,1]:[1,0]);tickN(27);
    assert(q.horiz?Math.abs(B.p.y-q.y)>q.hy:Math.abs(B.p.x-q.x)>q.hx);assert.equal(B.hp,hp);Bt.stop();
  }
  // Exclusion and safety geometry. A narrow one-cell corridor has no pair of exits.
  for(const [co,depth,kind,row] of [['desert',1,'battle',0],['glacier',1,'battle',0],['desert',2,'boss',3],['glacier',2,'elite',3],['forest',2,'battle',3],['space',3,'battle',3]]){
    const B=await start(co,depth,false,kind,row);idleEnemy(B);Bt.tick(1/60);assert(!B.dgGround,co+kind+row);Bt.stop();
  }
  {
    const B=await start('desert',2,false);idleEnemy(B);B.m=B.m.map((r,y)=>r.map((_,x)=>x===5&&y>0&&y<r.length+4?0:1));B.p.x=5.5;B.p.y=8.5;
    Bt.tick(1/60);assert(!B.dgGround,'unsafe one-cell corridor never marked');Bt.stop();
  }
  console.log('PASS desert and glacier ground: warning, drift/slide, roll, safe side exits, no HP/enemy/grid changes, excluded areas and corridor safety');
})().catch(e=>{console.error(e);process.exitCode=1;});

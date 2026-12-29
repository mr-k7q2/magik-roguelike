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
  const Bt=context.Battle,r=C.newRun('forest',19),set={auto:false,soft:true,shake:false};r.balls=[C.mk('barrier',1)];r.bomb='meteor_legend';r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop,onHud:noop});const B=Bt.B;
  const go=dt=>{assert(Bt.B===B&&B.state==='play','unexpected battle end');Bt.tick(dt);};
  while(B.state==='intro')Bt.tick(1/60);
  assert.equal(B.state,'play'); B.m=B.m.map((r,y)=>r.map((_,x)=>x===0||y===0||x===r.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];
  const e=Bt.addEnemy('rush',2.5,3.5);e.hp=e.max=1e6;e.frz=999;e.born=3;
  B.small=[];B.p.shield=false;B.p.ward=0;B.p.inv=0;B.p.slow=0;B.p.orbBarrier=false;
  const arm=()=>{B.q=[];B.balls=[];B.slots[0].ready=true;B.slots[0].cd=0;B.qT=0;set.auto=true;go(1/60);set.auto=false;B.q=[];B.balls=[];};
  const projectile=(slow=true)=>{B.eb.push({x:B.p.x,y:B.p.y,vx:0,vy:0,r:.13,dmg:9,t:0,l:8,bn:0,slow});go(1/60);};
  arm();assert(B.p.orbBarrier);Bt.draw();const hp=B.hp;arm();
  projectile();assert.equal(B.hp,hp);assert.equal(B.eb.length,0);assert(!B.p.orbBarrier);assert.equal(B.orbBlocks,1);assert.equal(B.p.slow,0);assert(B.fx.some(f=>f.k==='barrierBreak'));Bt.draw();
  projectile(false);assert(B.hp<hp);assert.equal(B.orbBlocks,1);
  B.stop=0;B.p.inv=.5;B.eb=[];arm();projectile(false);assert(B.p.orbBarrier);assert.equal(B.orbBlocks,1);
  B.eb=[];B.p.inv=0;const old=B.hp;Bt.damage(4,null);assert(B.hp<old&&B.p.orbBarrier);B.stop=0;
  B.god=true;B.en=[];B.eb=[];B.warn=[];B.wave=B.waves.length;B.q=[];B.balls=[];B.small=[];
  for(let y=0;y<5;y++)for(let x=0;x<3;x++){const z=Bt.addEnemy('rush',1+(x+.5)*3,1+(y+.5)*3);z.hp=z.max=1e6;z.frz=999;z.born=3;}
  const targets=B.en.slice(),initial=B.bombs_left;Bt.bomb();assert.equal(B.bombs_left,initial-1);
  let firstT,lastT,oldN=0,maxFx=0,seenFall=false,seenImpact=false;const cells=new Set();
  for(let i=0;i<660;i++){go(1/60);if(B.meteorN!==undefined&&B.meteorN!==oldN){if(firstT===undefined)firstT=B.t;lastT=B.t;oldN=B.meteorN;}
    for(const f of B.fx){if(f.k==='meteorFall'){seenFall=true;cells.add(Math.floor((f.y-1)/3)*3+Math.floor((f.x-1)/3));}if(f.k==='meteorImpact')seenImpact=true;}
    maxFx=Math.max(maxFx,B.fx.length);if(i%12===0)Bt.draw();
  }
  const span=lastT-firstT, hit=targets.filter(z=>z.hp<z.max).length;
  assert.equal(B.meteorN,40);assert(span>=7.5);assert.equal(hit,15);assert.equal(cells.size,15);assert.equal(B.bombT.meteor_legend,1);assert(seenFall&&seenImpact);
  for(const src of ['fx_barrier_active','fx_barrier_break','bo_meteor_legend','fx_meteor_fall','fx_meteor_impact'])assert(drawn.has(D.assetUrl(src)),src+' actually drawn');
  Bt.stop();console.log('OK battle logic + canvas asset callbacks:', {blocks:B.orbBlocks,meteors:B.meteorN,span,hit,cells:cells.size,maxFx});
})().catch(e=>{console.error(e);process.exitCode=1;});

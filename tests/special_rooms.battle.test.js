'use strict';
// Execute normal and rift versions of the same battle with real Battle.start/tick/draw.
// Canvas and DOM mocked only.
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
  const Bt=context.Battle, r=C.newRun('forest',1), set={auto:false,soft:true,shake:false};r.balls=[C.mk('fire',3)];
  const node=r.map.flat().find(q=>q.type==='rift');assert(node);r.phase='map';C.enter(r,node.id);assert(C.riftAccept(r));
  const p=C.derive(r), cfg={run:r,P:p,seed:42,set,onEnd:noop,onHud:noop};
  await Bt.start({...cfg,node:{...node,type:'battle'}});let B=Bt.B;
  const sc=B.sc, count=B.total;assert(!B.rift);Bt.stop();
  let calls=0, result;
  await Bt.start({...cfg,node,onEnd(q){calls++;result=q; if(q.win) C.riftComplete(r);}});B=Bt.B;
  assert(B.rift&&B.kind==='battle'&&!B.rare&&!B.title);
  assert.equal(B.P.ebul,p.ebul*1.3);assert.equal(B.P.bounce,p.bounce-2);
  assert.equal(B.slots[0].s.bounce,p.bounce-2);assert.equal(B.sc,sc*.85);assert.equal(B.total,count);
  assert.equal(C.derive(r).ebul,p.ebul);assert.equal(C.prismRank(r),0);
  B.god=true;
  for(let i=0;i<3000&&!B.done;i++){
    Bt.tick(1/60);
    if(B.state==='play')for(const e of B.en) if(!e.dead) Bt.hurt(e,1e6,{src:C.ballStat(r.balls[0])});
    if(i%60===0)Bt.draw();
  }
  assert(B.done&&calls===1&&result.win&&!result.boss&&!result.big);
  assert.equal(C.prismRank(r),1);assert.equal(r.phase,'map');assert(!C.riftComplete(r));assert.equal(r.path.at(-1),node.id);
  for(let i=0;i<100;i++)Bt.tick(1/60);
  assert.equal(calls,1);Bt.stop();
  console.log('OK real rift battle victory: '+count+' enemies, '+sc.toFixed(2)+' → '+B.sc.toFixed(2)+' scale; exactly one prism claim');
})().catch(e=>{console.error(e);process.exitCode=1;});

'use strict';
// Deterministic execution of real battle.js through its exported Battle.start/tick/draw.
// Canvas and DOM mocked only. A separate Playwright test exercises the live browser.
const assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const D = require('../docs/data.js'), C = require('../docs/core.js'), A = path.join(__dirname, '../docs/assets');
const hashes=new Set();
for(const k of Object.keys(D.BOMBS)){
 const id=D.bombImg(k);assert.equal(id,'bo_'+k);
 const b=fs.readFileSync(path.join(A,id+'.webp')), sha=require('node:crypto').createHash('sha256').update(b).digest('hex');
 assert(!hashes.has(sha),'duplicate bomb sprite '+id);hashes.add(sha);
 const r=C.newRun('forest',1);
 assert.equal(C.cardInfo(r,{k:'bomb',t:k,r:3}).img,id);
 assert.equal(C.bombStat(k).img,id);
}
assert.equal(hashes.size,Object.keys(D.BOMBS).length);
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
class ImageMock { constructor(){this.width=512;this.height=512;} set src(v){this._src=v;const exists=fs.existsSync(path.join(A,v.replace(/^assets\//,'').split('?')[0])); assert(exists || process.env.ALLOW_PENDING_ORB_ART==='1' && /^assets\/b_(echo|clock|deflect|comet|seal|resonance)\.webp$/.test(v),'loaded file exists: '+v);this.onload();} get src(){return this._src;} }
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:ImageMock,document:{body:el(),getElementById,createElement:el,querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},
  innerWidth:390,innerHeight:844,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/battle.js'),'utf8'), context);

(async()=>{
const Bt=context.Battle;
for(const k of [null,...Object.keys(D.BOMBS)]){
 const r=C.newRun('forest',82);r.bomb=k;r.balls=[C.mk('fire',2)];r.stats.bomb=1;
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:82,set:{auto:false,soft:true,shake:false},onEnd:noop,onHud:noop});
 const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
 drawn.clear();Bt.bomb();assert.equal(B.bombs.length,1);assert.equal(B.bombs[0].type,k);
 Bt.draw();const wanted=D.assetUrl(k?D.bombImg(k):'ic_bomb');assert(drawn.has(wanted),wanted+' is drawn at bomb position');
 assert(Bt.IMG[k?D.bombImg(k):'ic_bomb']?.width>0);
 Bt.stop();
}
console.log('OK placed bomb sprite for all 14 equipped bombs and the default');
})().catch(e=>{console.error(e);process.exitCode=1;});

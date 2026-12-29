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
 const Bt=context.Battle,qi=D.EVOS.findIndex(q=>q.k==='queen'),queen={b:'bug',c:'poison',e:qi,lv:3};
 for(const reverse of [false,true]){
  const r=C.newRun('forest',19),set={auto:false,soft:true,shake:false};
  r.balls=reverse?[C.mk('wave',3),queen]:[queen,C.mk('wave',3)];assert(C.fuse(r,0,1));r.items=[];
  await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:19,set,onEnd:noop});
  const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
  B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.warn=[];B.wave=B.waves.length;B.en=[];B.eb=[];B.wT=1e9;B.grw=[];B.small=[];B.god=true;
  B.p.x=5.5;B.p.y=9.5;B.aim=-Math.PI/2;
  for(const [x,y] of [[5.5,8.8],[5.4,7.9],[5.8,7.3],[6.7,8.8],[4.3,8.8]]){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;}
  const stat=B.slots[0].s;assert.equal(stat.form,reverse?'wave':'ball');assert(stat.queen&&stat.bugP&&stat.poison>0);
  B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);
  let wave=false, bugs=0,poison=false, bugDamage=0;
  for(let i=0;i<210;i++){
   Bt.tick(1/60);
   if((B.fm||[]).some(f=>f.k==='wave'&&!f.mini))wave=true;
   const minions=B.balls.filter(q=>q.small&&q.s.img==='b_bug');
   bugs=Math.max(bugs,minions.length);for(const q of minions){assert(q.s.poison>0);bugDamage=Math.max(bugDamage,q.s.poison);}
   if(B.en.some(e=>e.poi>0&&e.poiT>0))poison=true;
   if(i%25===0)Bt.draw();
  }
  assert.equal(wave,reverse,'selected shape is used in real projectile creation');
  assert(bugs>0&&poison&&bugDamage>0,'actual spawned poison insect and poisoned target');
  console.log('OK '+(reverse?'wave shape, queen color':'queen shape, wave color')+': waves='+wave+', insects='+bugs+', insect poison='+bugDamage);
  Bt.stop();
 }
})().catch(e=>{console.error(e);process.exitCode=1;});

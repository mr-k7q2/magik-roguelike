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
 const Bt=context.Battle;
 const close=(a,b,m)=>assert(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b)),m+': '+a+' != '+b);
 const cases=[{b:'split',c:'rainbow',x:[],e:null,lv:5},C.mk('virus',5),C.mk('ice',5),{b:'poison',c:'rainbow',e:null,lv:4}];
 for(const ball of cases){
  const r=C.newRun('forest',19);r.char='';r.balls=[ball];r.items=[];
  const P=C.derive(r),baseline={...P,trait:'no-affinity'},ratio=C.weaponAffinity(ball,'').multiplier;
  const damage=async(p,mini=false)=>{
   math.random=C.rng(19);
   await Bt.start({run:r,node:{type:'battle',r:0},P:p,seed:19,set:{auto:false,soft:true,shake:false},onEnd:noop});const B=Bt.B;
   while(B.state==='intro')Bt.tick(1/60);
   B.en=[];B.warn=[];B.god=true;B.cb=0;B.wave=B.waves.length;B.wT=1e9;
   const en=Bt.addEnemy('rush',5.5,7.5);en.hp=en.max=1e6;en.born=3;
   const base=B.slots[0].s,s={...(mini?Bt.miniS(base):base),crit:0,split:0,bug:0,chain:0,seed:0,boom:0,orbEgg:false,orbResonance:false};
   const shot={s,x:en.x,y:en.y,vx:0,vy:-1,k:1,n:0,small:mini,dv:0};
   Bt.strike(shot,en);const d=1e6-en.hp;assert(d>0);Bt.stop();return d;
  };
  for(const mini of [false,true]){const a=await damage(P,mini),b=await damage(baseline,mini);close(a,b*ratio,'actual strike '+ball.b+' '+mini);}
 }
 console.log('OK 16 real Battle strike/mini damage checks including ×1.375, ×0.75, neutral and mixed; no duplicate scaling.');
})().catch(e=>{console.error(e);process.exitCode=1;});

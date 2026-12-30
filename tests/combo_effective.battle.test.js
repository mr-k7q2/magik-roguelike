// node tests/result_battle.test.js — browser-free battle simulation (DOM/Canvas stubs, real Battle code)
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8').replace('window.Battle = {force, start,','window.Battle = {orbBarrierGuard, launch, force, start,'),ctx);
(async()=>{
 const Bt=ctx.Battle,r=C.newRun('forest',5);r.balls=[C.mk('fire'),C.mk('fire'),C.mk('barrier')];r.hp=70;
 await Bt.start({run:r,node:r.map.flat().find(x=>x.type==='battle'),P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:noop});
 const B=Bt.B;B.state='play';B.manual=true;B.god=false;B.p.inv=0;B.en=[];B.wave=B.waves.length;
 const x=B.slots[0].s.stat,y=B.slots[1].s.stat,z=B.slots[2].s.stat;
 const e=Bt.addEnemy('rush',4,6);e.hp=e.max=10000;e.under=false;e.born=3;
 Bt.hurt(e,5,{src:x});assert.equal(B.cb,1);
 for(let i=0;i<40;i++)Bt.hurt(e,1,{src:x,sub:true});assert.equal(B.cb,1);
 Bt.hurt(e,1,{src:y,sub:true});assert.equal(B.cb,2,'distinct orb same name gets its own credit');
 B.t+=.17;Bt.hurt(e,1,{src:x,sub:true});assert.equal(B.cb,3);
 B.t+=.2;Bt.hurt(e,1,{src:x,dot:true});assert.equal(B.cb,4);
 for(let i=0;i<20;i++) {B.t+=.02;Bt.hurt(e,1,{src:x,dot:true});} assert.equal(B.cb,4);
 B.t+=.4;Bt.hurt(e,1,{src:x,dot:true});assert.equal(B.cb,5);
 Bt.hurt(e,0,{src:x});assert.equal(B.cb,5);
 B.t+=.2;B.p.orbBarrier=true;B.p.g4BarrierSource=B.slots[2].s;assert(Bt.orbBarrierGuard({x:5,y:8,dmg:12,dead:false}));assert.equal(B.cb,5);assert.equal(B.cbT,B.t);
 Bt.stop();console.log('OK real positive damage, .16s shared per source/target, .8s DoT, separate same-name source and real defense preserves combo without extra hit');
})().catch(e=>{console.error(e);process.exitCode=1;});

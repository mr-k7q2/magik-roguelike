// Exercise actual Battle.draw cut-in at portrait/landscape sizes and sprite ratios.
// Mock canvas records the actual drawImage destination rectangle (not a copied formula).
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'),noop=()=>{},calls=[];
const gradient={addColorStop:noop,setTransform:noop},canvas=new Proxy({},{
 get:(t,p)=>p==='drawImage'?((img,...d)=>{calls.push({img,d});}):p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop
});
const els=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:k=>{if(!els.has(k))els.set(k,el());return els.get(k)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img{constructor(){this.width=480;this.height=480;}set src(s){this._src=s;queueMicrotask(()=>this.onload?.());}get src(){return this._src;}}
class Matrix{translate(){return this;}scale(){return this;}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:360,innerHeight:640,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;ctx.MUS={on:false,heat:noop,pace:noop};
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),ctx);
(async()=>{
 const Bt=ctx.Battle;let tested=0,wide=0;
 for(const [W,H] of [[360,640],[390,844],[1280,720],[844,390]])for(const kind of ['boss','elite'])for(const soft of [false,true]){
  ctx.innerWidth=W;ctx.innerHeight=H;
  const run=C.newRun('forest',41);run.layer=3;run.map=C.makeMap(41,3);run.balls=[C.mk('fire',2)];
  await Bt.start({run,node:{id:'test',type:kind,r:kind==='boss'?9:5},seed:41,big:0,P:C.derive(run),set:{auto:false,soft},onEnd:noop});
  const B=Bt.B,im=Bt.IMG[B.waves[0][0].img];assert(im);
  for(const ratio of [.42,1,1.65,2.4,3.5]){
    im.height=480;im.width=480*ratio;B.state='intro';B.st=.28;
    calls.length=0;Bt.draw();
    const rec=calls.filter(c=>c.img===im&&c.d.length===4).at(-1);assert(rec,'boss cut-in rendered');
    const [x,y,w,h]=rec.d;
    assert(x>=0&&x+w<=W-7.99&&y>=0&&y+h<=H,[W,H,kind,ratio,rec.d]);
    assert(Math.abs(w/h-ratio)<1e-9,'original aspect ratio preserved');
    const center=W/2+Math.min(W,620)*.27;
    assert(Math.abs(x+w/2-center)<1e-9,'same final center');
    if(ratio>=2.4)wide++;
    // At an early introduction frame the sprite still slides from right to its final center.
    B.st=.015;calls.length=0;Bt.draw();const early=calls.filter(c=>c.img===im&&c.d.length===4).at(-1);assert(early);
    assert(early.d[0]>x+W*.4,'slide entrance retained');
    // During the post-intro fade the image stays in frame as well.
    B.state='play';B.st=.1;calls.length=0;Bt.draw();const fade=calls.filter(c=>c.img===im&&c.d.length===4).at(-1);assert(fade);
    assert(fade.d[0]>=0&&fade.d[0]+fade.d[2]<W);
    tested++;
  }
  Bt.stop();
 }
 console.log('OK actual cut-in draw rectangle: '+tested+' viewport/aspect/style cases, '+wide+' very wide cases; final/fade fit, aspect/center and slide retained');
})().catch(e=>{console.error(e);process.exitCode=1;});

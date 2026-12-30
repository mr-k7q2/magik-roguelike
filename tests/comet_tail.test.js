'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/comet-proof node tests/comet_tail.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
async function init(shape='comet',lv=6,split=false){
 const r=C.newRun('forest',14,true);
 r.balls=[C.mk(shape,lv,r)];if(shape!=='comet'){r.balls.push(C.mk('comet',lv,r));C.fuse(r,0,1);}
 if(split){r.balls.push(C.mk('split',lv,r));C.fuse(r,0,1);}
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.p.x=2.5;B.p.y=8.5;B.aim=0;return B;
}
const target=(x,y)=>{const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;e.r=.07;e.br=.07;return e};
const fire=B=>{B.q=[B.slots[0]];B.qT=0;Bt.tick(1/60);};
const advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
(async()=>{
 // The real launched orb leaves a lasting trail; a target walking into it takes damage
 // even after the orb is removed. Source is the fused/selected orb; no combo or chain.
 const B=await init();const e=target(2,10.5);fire(B);advance(24);
 assert(B.cometTails.length>0);assert.equal(B.slots[0].s.stat.key,B.cometTails[0].src.key);const q=B.cometTails.find(q=>q.ax>3&&q.bx<5);assert(q);
 B.balls=[];e.x=(q.ax+q.bx)/2;e.y=(q.ay+q.by)/2;const hp=e.hp,combo=B.cb;advance();assert(e.hp<hp);assert.equal(B.cb,combo+1);assert(B.weaponStats[q.src.key].damage>0);assert.equal(B.unlockN.comet,1);const hp2=e.hp;advance(20);assert.equal(e.hp,hp2);advance(8);assert(e.hp<hp2);capture('trail-contact');advance(70);assert.equal(B.cometTails.length,0);const hp3=e.hp;advance(60);assert.equal(e.hp,hp3);Bt.stop();
 // High levels widen tails; wall never gets a tail on far side just because a returning orb passes through it.
 const low=await init('comet',6);target(8,14);fire(low);advance(8);const width=low.cometTails[0].r;Bt.stop();
 const hi=await init('comet',10);const blocked=target(5.05,8.5);hi.m[8][4]=1;fire(hi);advance(35);assert(hi.cometTails[0].r>width*1.39);assert.equal(blocked.hp,blocked.max);assert(hi.cometTails.every(q=>q.ax<4.01&&q.bx<4.01));capture('wall-tail');Bt.stop();
 for(const shape of ['laser','blade','wave','aura','bolt','tornado','sat','quake','chain']){
  const B=await init(shape,10),near=target(3.6,8.5),other=target(7,8.5);fire(B);advance(35);
  assert(B.cometTails?.length>0,shape+' has real path or lingering impact');assert(B.cometTails.every(q=>Number.isFinite(q.ax+q.ay+q.bx+q.by+q.r+q.damage)),shape+' finite geometry');
  const q=B.cometTails[0];B.fm=[];B.balls=[];near.x=(q.ax+q.bx)/2;near.y=(q.ay+q.by)/2;near.cometNext=0;const hp=near.hp;advance();assert(near.hp<hp,shape+' tail deals damage independently');
  capture('shape-'+shape);Bt.stop();
 }
 // Split descendants inherit the trail, but their combined geometry and damage rate are bounded.
 const S=await init('comet',10,true);for(let i=0;i<14;i++)target(3.5+i*.24,8.1+(i%3)*.25);fire(S);
 let mini=false;for(let i=0;i<190;i++){advance();const t=S.cometTails||[];assert(t.length<=420);assert(t.filter(q=>q.mini).length<=96);if(t.some(q=>q.mini))mini=true;}
 assert(mini);Bt.stop();
 console.log('PASS comet: retained trail damage, expiry, cooldown, source, Lv10, wall, nine shape paths, bounded descendants; '+(native?'native canvas':'mock canvas'));
})().catch(e=>{console.error(e);process.exitCode=1});

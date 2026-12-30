'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/ion-proof node tests/ion_power.test.js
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


const normal=C.newRun('forest',19);normal.char='ion';normal.ionMode='normal';normal.bomb=D.initialBomb('ion','normal');
assert.equal(normal.bomb,'rainbow_flash');assert.equal(D.initialBomb('ion','power'),'hole');
assert.equal(C.derive({...normal,bomb:'hole'}).bombT,'hole','a preexisting equipped bomb is not migrated');
assert.equal(C.derive({...normal,bomb:'firework'}).bombT,'firework','replacement bombs remain equipped');
assert(D.BOMBS.rainbow_flash.ch);
async function init(r,shape='fire'){r.balls=[C.mk(shape,3)];await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});const B=Bt.B;B.manual=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;B.p.x=5.5;B.p.y=8.5;B.p.inv=0;B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));const e=Bt.addEnemy('rush',9,13);e.hp=e.max=1e6;e.frz=999;e.born=3;return B}
const advance=n=>{for(let i=0;i<n;i++)Bt.tick(1/60)};
const bullet=(x,y)=>({x,y,vx:0,vy:0,t:0,l:10,dmg:10,r:.13,bn:0});

(async()=>{
 let B=await init(normal),e=B.en[0];e.x=5.5;e.y=4.8;e.frz=999;e.born=3;const hp=e.hp,bombs=B.bombs_left;
 B.eb.push(bullet(8.5,8.5));Bt.bomb();assert(B.eb[0].dead,'normal bomb blank retained');assert.equal(B.bombs_left,bombs-1);assert.equal(B.bombs[0].type,'rainbow_flash');advance(62);
 assert.equal(B.rainbowLightN,7);assert.equal(B.rainbowShots.length,7);assert.equal(new Set(B.rainbowShots.map(q=>q.col)).size,7);assert(Bt.IMG.bo_rainbow_flash);Bt.draw();
 advance(100);assert.equal(B.rainbowLightHits,7);assert.equal(B.rainbowShots.length,0);assert.equal(B.bombs_left,bombs-1);assert(Math.abs(hp-e.hp-12*7*B.P.bpow)<1e-6,'7 real hits and no generic blast at distant enemy');assert.equal(B.weaponStats['bomb:rainbow_flash'].shots,1);assert.equal(B.weaponStats['bomb:rainbow_flash'].damage,12*7*B.P.bpow);Bt.stop();
 // In a clear arena with seven separated enemies the seven lights actually spread.
 B=await init(normal);B.en=[];const targets=[];
 for(let i=0;i<7;i++){const a=i*Math.PI*2/7,e=Bt.addEnemy('rush',5.5+3.6*Math.cos(a),8.5+3.6*Math.sin(a));e.hp=e.max=1e6;e.frz=999;e.born=3;targets.push(e);}
 Bt.bomb();advance(62);assert.equal(new Set(B.rainbowShots.map(q=>q.target)).size,7);
 advance(100);assert.equal(B.rainbowLightHits,7);assert.equal(targets.filter(e=>e.hp<e.max).length,7,'all seven separated enemies hit');Bt.stop();
 // A real floor-wall barrier stops light projectiles: no hidden direct target damage.
 B=await init(normal);e=B.en[0];e.x=5.5;e.y=3.5;e.frz=999;e.born=3;const h=e.hp;for(let x=1;x<B.m[5].length-1;x++)B.m[5][x]=1;
 Bt.bomb();advance(62);assert.equal(B.rainbowShots.length,7);advance(110);assert.equal(B.rainbowShots.length,0);assert.equal(e.hp,h);assert.equal(B.rainbowLightHits||0,0);Bt.stop();
 // AWAKENED mode is still exactly the existing black-hole bomb.
 const aw={...normal,ionMode:'power',bomb:D.initialBomb('ion','power')};B=await init(aw);Bt.bomb();assert.equal(B.bombs[0].type,'hole');advance(62);assert(!B.rainbowLightN);Bt.stop();
 console.log('PASS initial bomb modes, saved equipped bombs, seven real colorful projectiles, actual damage budget, bomb cost, walls, normal blank, awakened black-hole unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});

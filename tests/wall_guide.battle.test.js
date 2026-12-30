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
 const Bt=context.Battle,r=C.newRun('forest',5,false);
 r.char='mocha';r.layer=1;r.balls=[C.mk('seed',2)];r.items=[];
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:5,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;while(B.state==='intro')Bt.tick(1/60);
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 B.en=[];B.eb=[];B.warn=[];B.wave=B.waves.length;B.manual=true;B.god=true;B.balls=[];B.small=[];B.grw=[];B.wT=1e9;B.p.x=7.5;B.p.y=12.5;B.hp=20;
 const x=4,y=5,key=x+','+y;
 const setWall=v=>{B.m[y][x]=v;delete B.hpB[key];};
 const hit=(small,ret=false)=>{
  const sl=B.slots[0],s=small?Bt.miniS(sl.s):sl.s;
  const q={s,slot:small?null:sl,x:3.95,y:5.5,vx:7,vy:0,bn:4,t:0,ret,k:1,n:0,tr:[],rot:0,small,ig:0};
  Bt.stepBall(q,.02);
  return B.m[y][x]===0?0:B.hpB[key]??null;
 };
 const hp=B.hp;setWall(2);
 assert.deepEqual([hit(false),hit(false),hit(false)],[4,2,0],'ordinary real wall reflections');
 assert.equal(B.P.trait,'mocha');assert.equal(B.hp-hp,2,'Mocha recovers 2 on destruction');
 setWall(2);assert.deepEqual(Array.from({length:6},()=>hit(true)),[5,4,3,2,1,0],'mini orbs count half');
 setWall(2);assert.deepEqual([hit(false),hit(true),hit(true),hit(false)],[4,3,2,0],'mixed hits');
 setWall(2);assert.equal(hit(false,true),null,'returning orb does not break wall');
 setWall(1);assert.deepEqual([hit(false),hit(false),hit(false)],[null,null,null],'solid wall undamaged');
 assert.equal(B.m[y][x],1);
 setWall(2);B.m[5][5]=1;B.p.x=3.5;B.p.y=5.5;B.P.bombT='root';B.bombs_left=2;B.bombs=[];
 const enemy=Bt.addEnemy('rush',8.5,10.5);enemy.hp=enemy.max=1e6;enemy.frz=99;enemy.born=3;
 Bt.bomb();assert.equal(B.bombs.length,1);assert.equal(B.bombs_left,1);
 for(let i=0;i<70;i++)Bt.tick(1/60);
 assert.equal(B.m[5][4],0,'actual bomb fuse/explosion destroys breakable wall');
 assert.equal(B.m[5][5],1,'ordinary wall survives bomb');
 assert.equal(B.bombs.length,0);
 Bt.stop();console.log('PASS actual Battle.start, normal 3 / small 6 / mixed collisions, return and solid immunity, Mocha heal, real bomb fuse');
})().catch(e=>{console.error(e);process.exitCode=1});

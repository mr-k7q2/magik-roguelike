// Real Battle.start/tick and canvas draw in a headless VM. Collision/graph checks below
// are independent of the game's bodyClear/opens implementations.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), noop=()=>{};
const gradient={addColorStop:noop,setTransform:noop}, ctx2d=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>ctx2d,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;ctx.MUS={on:false,pace:noop,heat:noop,vol:noop};
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),ctx);
const Bt=ctx.Battle, size=[11,17], edges=[[1,0],[-1,0],[0,1],[0,-1]];
const floor=()=>Array.from({length:17},(_,y)=>Array.from({length:11},(_,x)=>x===0||y===0||x===10||y===16?1:0));
const countWalls=B=>B.m.slice(1,-1).reduce((n,r)=>n+r.slice(1,-1).filter(Boolean).length,0);
function clear(B,o,r){
 if (!Number.isFinite(o.x)||!Number.isFinite(o.y)) return false;
 for(let y=0;y<size[1];y++)for(let x=0;x<size[0];x++)if(B.m[y][x]){
   const dx=o.x-Math.max(x,Math.min(x+1,o.x)),dy=o.y-Math.max(y,Math.min(y+1,o.y));
   if(dx*dx+dy*dy<r*r-1e-7)return false;
 }
 return B.m[Math.floor(o.y)]?.[Math.floor(o.x)]===0;
}
function assertConnected(B){
 const p=[Math.floor(B.p.x),Math.floor(B.p.y)], todo=[p], visited=new Set([p.join(',')]);
 for(let i=0;i<todo.length;i++){
   const [x,y]=todo[i];
   for(const [dx,dy] of edges){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(B.m[ny]?.[nx]===0&&!visited.has(k)){visited.add(k);todo.push([nx,ny]);}}
 }
 assert.equal(visited.size,B.m.flat().filter(x=>x===0).length,'all free floor reachable from player');
 assert(visited.size>100,'large safe arena');
 for(let y=0;y<17;y++)assert(B.m[y][0]===1&&B.m[y][10]===1,'horizontal boundary must remain');
 assert(B.m[0].every(v=>v===1)&&B.m[16].every(v=>v===1),'vertical boundary must remain');
}
async function start(course,layer,kind,seed,forced=0){
 const run=C.newRun(course,seed);run.layer=layer;run.map=C.makeMap(seed,layer);run.balls=[C.mk('fire',2)];run.hp=70;
 const node=run.map.flat().find(n=>n.type===kind)||{type:kind,r:8,id:'test'};
 run.node=node.id;
 await Bt.start({run,node,big:forced,seed,P:C.derive(run),set:{soft:true,auto:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;require('./mirror_clone_fixture')(Bt,B,C);return B;
}
(async()=>{
 let simulations=0,removed=0,grown=0,skipped=0,distinct=0,totalCycles=0,countsUp=0,countsDown=0;
 for(let seed=1;seed<=18;seed++){
   const B=await start('mirror',3,'boss',seed,0);
   assert(B.morph,'literal ？？？ battle only');
   assert.equal(B.waves[0][0].img,'boss_mirror_0');
   const r=C.rng(seed*29), layouts=new Set(), m0=JSON.stringify(B.m);
   let moves=[0,0],cnt=countWalls(B),last=m0;
   B.bot=(_,go)=>go(moves);
   for(let t=0;t<30*45;t++){
     if(t%30===0){const a=r()*Math.PI*2;moves=[Math.cos(a),Math.sin(a)];}
     if(t%90===0&&B.state==='play')Bt.roll(...moves);
     if(t===550&&B.boss){B.boss.hp=B.boss.max*.62;B.boss.lastHit=B.t;}
     if(t===1000&&B.boss){B.boss.hp=B.boss.max*.25;B.boss.lastHit=B.t;}
     Bt.tick(1/30);
     assert(clear(B,B.p,.269),'moving/rolling player circle clear at every tick');
     const next=JSON.stringify(B.m);
     if(next!==last){
       assertConnected(B);const n=countWalls(B);assert(n<=15,'bounded interior walls');
       if(n>cnt)countsUp++;if(n<cnt)countsDown++;cnt=n;last=next;layouts.add(next);
     }
     for(const e of B.en)if(!e.dead&&!e.fly&&!e.eyeOf)assert(clear(B,e,Math.max(.01,e.br-.025)), 'enemy still has clear body');
     // Real renderer, including both warning modes and reflected permanent walls.
     if(t%9===0&&(B.morph.erase.length||B.grw.some(w=>w.shift)))Bt.draw();
   }
   assert(B.morph.removed>0&&B.morph.grown>0,'layout must grow AND recede '+seed+' '+JSON.stringify(B.morph));
   assert(layouts.size>=3,'seed should visibly change terrain at least 3 times');
   assert(B.morph.cycle>=5);
   removed+=B.morph.removed;grown+=B.morph.grown;skipped+=B.morph.skipped;distinct+=layouts.size;totalCycles+=B.morph.cycle;simulations++;
   Bt.stop();
 }
 // Force a real warning to mature while the player is occupying its tile. No god mode,
 // no invulnerability, no damage and no arbitrary push/teleport.
 const B=await start('mirror',3,'boss',201);
 B.m=floor();B.state='play';B.warn=[];B.en=[];B.boss=null;B.eb=[];B.hz=[];B.later=[];B.q=[];B.grw=[];B.balls=[];B.morph.wait=1000;B.morph.erase=[];
 B.p.x=5.5;B.p.y=7.5;B.p.svx=B.p.svy=0;B.p.inv=0;B.hp=47;B.god=false;
 const enemy=Bt.addEnemy('pinata',2.5,2.5,true);
 enemy.frz=1e6;B.wave=B.waves.length;B.pT=B.kT=1e9;
 B.grw=[{x:5,y:7,t:1.24,w:1.25,v:1,shift:true}];
 const before=B.hp;
 Bt.tick(1/30);
 assert.equal(B.hp,before);assert.equal(B.p.x,5.5);assert.equal(B.p.y,7.5);assert.equal(B.p.inv,0);
 assert.equal(B.m[7][5],0,'cancel growth under player after warning');assert.equal(B.morph.skipped,1);
 // Player could evade through this only gap, even when currently far from the wall.
 B.m=floor(); for(let y=1;y<16;y++)if(y!==8)B.m[y][5]=1;
 B.p.x=2.5;B.p.y=14.5;B.grw=[{x:5,y:8,t:1.26,w:1.25,v:1,shift:true}];
 Bt.tick(1/30);assert.equal(B.m[8][5],0,'never close the only connected passage');
 // Warned enemy spawn, safe circle and gate must remain floor at commit.
 B.m=floor();B.warn=[{x:7.5,y:4.5,t:0,s:'shot'}];B.gate={x:7.5,y:7.5};B.forbid={safe:[[3.5,5.5,1.1]],t:0,w:100,R:4,x:5.5,y:5.5};B.grw=[{x:7,y:4,t:1.25,w:1.25,v:1,shift:true},{x:7,y:7,t:1.25,w:1.25,v:1,shift:true},{x:3,y:5,t:1.25,w:1.25,v:1,shift:true}];
 Bt.tick(1/30);for(const [x,y] of [[7,4],[7,7],[3,5]])assert.equal(B.m[y][x],0,'guard pending danger/safe spots');
 // A deliberate removal neither calls crack() nor produces coins, rewards or boss damage.
 B.forbid=null;B.gate=null;B.warn=[];B.m=floor();B.m[5][5]=2;B.hpB['5,5']=1;B.coins=12;B.pk=[];B.morph.phase='erase';B.morph.t=1.06;B.morph.want=0;B.morph.erase=[{x:5,y:5}];
 const hp=enemy.hp;Bt.tick(1/30);
 assert.equal(B.m[5][5],0);assert.equal(B.hpB['5,5'],undefined);assert.equal(B.coins,12);assert.equal(B.pk.length,0);assert.equal(enemy.hp,hp);
 Bt.stop();
 // Every other mirror layer, ordinary/elite and rare replacement final boss remains unchanged.
 const controls=[['mirror',1,'boss',0],['mirror',2,'boss',0],['mirror',3,'battle',0],['mirror',3,'elite',0],['mirror',3,'boss',D.BL.mirror[2].length],['forest',3,'boss',0],['space',3,'boss',0]];
 for(const [co,l,k,f] of controls){
   const B=await start(co,l,k,501,f);assert(!B.morph,co+' '+l+' '+k+' '+f); const opts=JSON.stringify(B.m);
   for(let n=0;n<30*8;n++)Bt.tick(1/30);
   assert(!B.morph);assertConnected(B);Bt.stop();
 }
 assert(countsUp>50&&countsDown>50,'wall count increases and decreases repeatedly');
 console.log('OK actual ？？？ boss live fight,', {simulations,totalCycles,grown,removed,skipped,distinct,countsUp,countsDown,controls:controls.length}, 'safe moving and rolling circle, all floors connected, no crush damage even at commit, spawn/gate/safe spot preservation, no free rewards');
})().catch(e=>{console.error(e);process.exitCode=1;});

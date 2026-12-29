'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/satellite-proof node tests/satellite_orbit.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const ellipseCalls=[];
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='ellipse'?((...a)=>ellipseCalls.push(a)):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};cv.addEventListener=noop;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;ctx.orbitDrawCalls=[];vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8').replace(/\}\)\(\);\s*$/,"const prevShDraw=shDraw;shDraw=function(...args){if(args[0]==='fx_orbit_trail')orbitDrawCalls.push(args);return prevShDraw(...args);};window.testScale=()=>T;})();"),ctx);
const Bt=ctx.Battle;
// Capture the actual sprite renderer parameters instead of the removed geometric stroke.


const dt=1/60,advance=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(dt)};
async function init(kind,color=null,lv=6,a=0,rank=1,extraColor=null){
 const r=C.newRun('forest',14,true),orb=C.mk(kind,lv,r);if(color)orb.c=color;if(extraColor)orb.x=[extraColor];if(rank>1)orb.fr=rank;r.balls=[orb];
 await Bt.start({run:r,node:{type:'battle',r:0},P:C.derive(r),seed:8,set:{auto:false,soft:true,shake:false},onEnd:noop});
 const B=Bt.B;B.manual=true;B.god=true;B.state='play';B.en=[];B.warn=[];B.wave=B.waves.length;B.eb=[];B.grw=[];B.small=[];B.wT=1e9;
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));B.p.x=5.5;B.p.y=8.5;B.aim=a;
 return B;
}
function target(x,y){const e=Bt.addEnemy('rush',x,y);e.hp=e.max=1e6;e.frz=999;e.born=3;e.r=.08;e.br=.08;return e;}
function fire(B){B.q=[B.slots[0]];B.qT=0;advance();}
function capture(name){if(out&&native){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
const shot=(x,y,extra={})=>({x,y,vx:0,vy:0,r:.1,bn:0,home:0,wv:0,dmg:9,t:0,l:10,...extra});
const P={atk:1,bspd:1,crit:0,bounce:7};
const spec=(base,color)=>{const q=C.mk(base,3);q.c=color;return C.spec(q,P)};
assert(spec('fire','sat').orbSat);assert.equal(spec('fire','sat').home,0);assert(spec('fire','moon').home>0);assert(!spec('fire','moon').orbSat);
assert.equal(spec('sat',null).form,'sat');assert(!spec('sat',null).orbSat);
(async()=>{
 // Rotated, elongated ellipse, same geometry after aim and player movement, contact (not area) damage.
 for(const a of [0,Math.PI/4,-Math.PI/2])for(const lv of [6,10]){
  const B=await init('sat',null,lv,a),center=target(B.p.x,B.p.y),far=target(9.5,14.5);fire(B);
  const f=B.fm[0],rr=C.rangeScale(lv);assert.equal(f.a,a);assert.equal(f.blocks,4);
  function check(){
   const nodes=B.satNodes.filter(n=>n.owner===f),c=Math.cos(a),s=Math.sin(a);assert.equal(nodes.length,f.n2);
   for(const n of nodes){const x=n.x-B.p.x,y=n.y-B.p.y,u=x*c+y*s,v=-x*s+y*c;assert(Math.abs((u/(2.4*rr))**2+(v/(.9*rr))**2-1)<1e-9);assert(Math.abs(n.r-.4*rr)<1e-9);}
   return nodes;
  }
  let nodes=check();const contact=target(nodes[0].x,nodes[0].y);advance();assert(contact.hp<contact.max);
  assert.equal(center.hp,center.max,'center is not an attack area');assert.equal(far.hp,far.max);
  B.aim=a+1;B.p.x+=.15;advance();nodes=check();assert.equal(f.a,a);capture('sat-'+lv+'-'+a.toFixed(2));
  // The orbit's visible satellites block at most four shots per launch, spaced .45s apart.
  let count=0;
  for(let j=0;j<5;j++){
   const n=check()[0],b=shot(n.x,n.y);B.eb=[b];advance();
   assert.equal(!!b.dead,j<4);if(b.dead)count++;const spare=shot(B.satNodes[0].x,B.satNodes[0].y);B.eb=[spare];advance();assert(!spare.dead,'cooldown or exhausted');
   B.eb=[];advance(28);
  }
  assert.equal(count,4);assert.equal(B.satBlocks,4);assert.equal(f.blocks,0);Bt.stop();
 }
 // Ranked satellite shapes: 2/3 crossed long ellipses, each with an opposite dynamic pair.
 for(const rank of [2,3])for(const a of [0,Math.PI/4,-Math.PI/2]){
  const B=await init('sat',null,6,a,rank),center=target(B.p.x,B.p.y);fire(B);const f=B.fm[0],rr=C.rangeScale(6),offsets=rank===2?[0,Math.PI/2]:[0,Math.PI/3,-Math.PI/3],budget=rank===2?5:6;
  assert.equal(f.n2,rank*2);assert.equal(f.blocks,budget);
  function check(){
   const all=B.satNodes.filter(n=>n.owner===f),nodes=all.filter(n=>!n.sub),kids=all.filter(n=>n.sub);
   assert.equal(nodes.length,rank*2);assert.equal(kids.length,rank*2*(rank-1));assert.equal(new Set(all.map(n=>n.lane)).size,all.length);
   for(const parent of nodes){const children=kids.filter(n=>n.parent.lane===parent.lane);assert.equal(children.length,rank-1);for(const n of children){assert(Math.abs(Math.hypot(n.x-parent.x,n.y-parent.y)-.65*rr)<1e-9);assert(Math.abs(n.r-.16*rr)<1e-9);}}
   for(let j=0;j<rank;j++){
    const pair=nodes.filter(n=>n.orbit===j);assert.equal(pair.length,2);
    const theta=a+offsets[j],c=Math.cos(theta),s=Math.sin(theta);
    for(const n of pair){const x=n.x-B.p.x,y=n.y-B.p.y,u=x*c+y*s,v=-x*s+y*c;assert(Math.abs((u/(2.4*rr))**2+(v/(.9*rr))**2-1)<1e-9);}
    assert(Math.abs(pair[0].x+pair[1].x-2*B.p.x)<1e-9);assert(Math.abs(pair[0].y+pair[1].y-2*B.p.y)<1e-9);
   }
   return nodes;
  }
  let nodes=check();capture('sat-rank-clean-'+rank+'-'+a.toFixed(2));const hits=nodes.map(n=>target(n.x,n.y));advance();assert(hits.every(e=>e.hp<e.max),'every visible satellite has contact damage');assert.equal(center.hp,center.max,'crossed paths do not fill their interior');
  const children=B.satNodes.filter(n=>n.owner===f&&n.sub),parents=B.satNodes.filter(n=>n.owner===f&&!n.sub),separate=children.find(n=>parents.every(q=>Math.hypot(q.x-n.x,q.y-n.y)>.64));
  assert(separate,'independent small satellite');const kidTarget=target(separate.x,separate.y);advance();assert(kidTarget.hp<kidTarget.max,'small satellite deals real contact damage');assert(f.childHC.has(kidTarget));
  B.aim=a+1;B.p.x+=.1;advance();check();assert.equal(f.a,a);
  ellipseCalls.length=0;ctx.orbitDrawCalls.length=0;Bt.draw();const traces=ctx.orbitDrawCalls;const scale=ctx.testScale(),im=Bt.IMG.fx_orbit_trail;for(const theta of offsets.map(x=>a+x)){assert(traces.some(q=>Math.abs(q[8]-theta)<1e-9&&Math.abs(q[5]-(2*2.4*rr*scale/.88))<1e-8&&Math.abs(q[5]*im.height/im.width*q[10]-(2*.9*rr*scale/.88))<1e-8),'orbit sprite matches the ellipse angle and both axes');}capture('sat-rank-'+rank+'-'+a.toFixed(2));
  for(let j=0;j<=budget;j++){
   const n=j===0?B.satNodes.find(n=>n.owner===f&&n.sub):check()[j%(rank*2)],b=shot(n.x,n.y);B.eb=[b];advance();assert.equal(!!b.dead,j<budget);B.eb=[];if(j<budget)advance(28);
  }
  assert.equal(f.blocks,0);assert.equal(B.satBlocks,budget);Bt.stop();
 }
 // Moon tint rotates the true damage geometry towards a nearby enemy, without a snap.
 for(const rank of [1,2,3]){
  const B=await init('sat','moon',6,0,rank),angle=.68,e=target(B.p.x+Math.cos(angle)*3.6,B.p.y+Math.sin(angle)*3.6);fire(B);
  const f=B.fm[0];assert(f.a>0&&f.a<=2.4*dt+1e-9);advance(24);assert(f.a>.5&&f.a<=angle+.01);
  const rr=C.rangeScale(6),nodes=B.satNodes.filter(n=>n.owner===f&&!n.sub&&n.orbit===0);
  for(const n of nodes){const x=n.x-B.p.x,y=n.y-B.p.y,c=Math.cos(f.a),s=Math.sin(f.a);assert(Math.abs(((x*c+y*s)/(2.4*rr))**2+((-x*s+y*c)/(.9*rr))**2-1)<1e-9);}
  const prev=f.a;e.dead=true;B.aim=-1;advance(3);assert.equal(f.a,prev);Bt.stop();
 }
 // Six independently tracked comet lanes follow the same contacts; acceleration changes actual orbital phase.
 {const B=await init('sat','comet',6,.3,3,'accel'),e=target(B.p.x,B.p.y);fire(B);const f=B.fm[0],before=f.o;advance(36);
  assert(f.o-before>36*dt*3.2,'accel increases true orbit angular velocity');assert.equal(f.cometSat.length,6);assert.equal(f.cometLanes.length,6);assert.equal(B.satNodes.filter(n=>n.owner===f).length,18);
  for(const n of B.satNodes.filter(n=>n.owner===f&&!n.sub)){const prev=f.cometSat[n.lane];assert(Math.hypot(prev[0]-n.x,prev[1]-n.y)<1e-9);assert(f.cometLanes[n.lane]);}
  assert(B.cometTails.length<=420);assert.equal(e.hp,e.max);Bt.draw();Bt.stop();
 }
 // Artificially saturate the live fire queue: full sets of child satellites, no unbounded growth.
 {const B=await init('sat',null,6,0,3),dummy=target(1.5,14.5);for(let i=0;i<20;i++){B.slots[0].ready=true;B.slots[0].cd=0;fire(B);}
  assert(B.fm.filter(f=>f.k==='sat').length>=20);assert(B.satNodes.filter(n=>n.sub).length<=144);
  assert(B.fm.filter(f=>f.k==='sat').every(f=>f.satChildren===0||f.satChildren===2));Bt.stop();}
 // Aura covers its interior but does not acquire defensive satellites.
 {const B=await init('aura'),e=target(B.p.x,B.p.y);fire(B);assert(e.hp<e.max);const q=shot(B.p.x+.8,B.p.y);B.eb=[q];advance();assert(!q.dead);assert.equal(B.satNodes.length,0);capture('aura');Bt.stop();}
 // Colors work on actual projectile, laser, blade and all other non-ball forms, including instant bolt.
 for(const kind of ['fire','laser','blade','wave','aura','bolt','tornado','quake','chain']){
  const B=await init(kind,'sat'),dummy=target(8.5,12.5);fire(B);
  assert.equal(B.satColors.length,1,kind);const q=B.satColors[0];assert(q.node&&Number.isFinite(q.node.x),kind);assert.equal(q.blocks,1);
  const e=target(q.node.x,q.node.y);advance();assert(e.hp<e.max,kind+' contact');assert(B.weaponStats[B.slots[0].s.stat.key].damage>0);
  const n=q.node,b=shot(n.x,n.y,{orb:true,sp:999});B.eb=[b];advance();assert(!b.dead,kind+' special orb exempt');
  // Projectile center may cancel a very close bullet independently; distinguish satellite contact by placing on outer edge.
  const n2=q.node,c=q.carrier,dx=n2.x-c.x,dy=n2.y-c.y,d=Math.hypot(dx,dy)||1,b2=shot(n2.x+dx/d*.12,n2.y+dy/d*.12);
  B.eb=[b2];advance();assert(b2.dead,kind+' satellite intercept');assert.equal(q.blocks,0,kind+' consumed own block budget');
  assert.equal(B.satBlocks,1);capture('color-'+kind);Bt.stop();
 }
 // An instant chain strike should not erase the secondary satellite before it can be used.
 {const B=await init('chain','sat'),e=target(5.85,8.5);fire(B);assert.equal(B.fm.length,0);assert(B.satColors.length===1);advance(25);assert(B.satColors.length===1);advance(55);assert(!B.satColors.length);Bt.stop();}
 // Active color companions are limited, including derived projectiles. No runaway proc inheritance.
 {const B=await init('fire','sat'),dummy=target(1.5,14.5);fire(B);const b=B.balls[0];
  for(let i=0;i<40;i++)B.balls.push({...b,slot:null,small:true,dv:1,x:2.5+i%6,y:4.5+Math.floor(i/6),tr:[],satAdded:false});
  advance(3);assert(B.satColors.length<=12);assert(B.satNodes.length<=12);Bt.stop();
 }
 console.log('PASS satellite: rank I/II/III crossed ellipse geometry + orbiting child satellites and aim lock at six combinations; contact only, budget 4, .45s cooldown, aura unchanged; all nine shape/color combinations including instant bolt, special orbs exempt, capped derived effects; '+(native?'native canvas actual sprite proof':'mock canvas'));
})().catch(e=>{console.error(e);process.exitCode=1});

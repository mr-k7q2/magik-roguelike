'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../notes/g5-four-b.jsfrag'),'utf8');
let ctx,B,events,queue,walls;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),hyp=Math.hypot;
function reset(){
 B={t:0,state:'play',en:[],eb:[],slots:[],q:[],p:{x:2,y:3}};events={count:{},damage:[],visual:[],lines:[],launch:[],absorbs:[]};queue=[];walls=[];
 const solid=(x,y)=>!Number.isFinite(x)||!Number.isFinite(y)||x<1||y<1||x>=11||y>=17||walls.some(w=>Math.floor(x)===w[0]&&Math.floor(y)===w[1]);
 const quakeWall=(x,y,a,len)=>{for(let d=0;d<=len;d+=.005)if(solid(x+Math.cos(a)*d,y+Math.sin(a)*d))return Math.max(0,d-.005);return solid(x+Math.cos(a)*len,y+Math.sin(a)*len)?Math.max(0,len-.005):Infinity;};
 const los=(x,y,bx,by)=>quakeWall(x,y,Math.atan2(by-y,bx-x),hyp(bx-x,by-y))===Infinity;
 const clip=(x,y,bx,by)=>{const d=hyp(bx-x,by-y),a=Math.atan2(by-y,bx-x);if(d<.001||solid(x,y))return null;const l=Math.min(d,quakeWall(x,y,a,d));return l<.01?null:[x+Math.cos(a)*l,y+Math.sin(a)*l]};
 const live=e=>!!e&&!e.dead&&!e.under&&!e.peace&&e.hp>0;
 const damage=(s,e,d)=>{if(live(e)&&d>0&&!e.immune){const v=Math.min(e.hp,d);e.hp-=d;if(e.hp<=0)e.dead=true;events.damage.push({e,d:v,s,t:B.t});return v;}return 0;};
 const area=(s,x,y,r,d,max=6)=>{if(solid(x,y))return [];const ts=B.en.filter(e=>live(e)&&hyp(x-e.x,y-e.y)<=r+(e.r||0)&&los(x,y,e.x,e.y)).slice(0,max);for(const e of ts)damage(s,e,d);return ts;};
 ctx=vm.createContext({B,hyp,clamp,solid,quakeWall,los,g4Clip:clip,g4Live:live,g4Later:(d,fn)=>{if(queue.length>=96)return false;queue.push({t:B.t+Math.max(.02,d),fn});return true;},g4Damage:damage,g4Area:area,
  g4Line:(s,ax,ay,bx,by,w,d,max,art)=>events.lines.push({ax,ay,bx,by,w,d,max,art,t:B.t}),g4Visual:(...a)=>events.visual.push(a),g4Count:id=>events.count[id]=(events.count[id]||0)+1,g4Sig:()=>{},IMG:{fx_thunder_hammer:1},
  g4Emit:(ev,s,o,c)=>{if(ev==='absorb')events.absorbs.push(c.q)},slotBlocked:q=>!!q.blocked,launch:q=>{if(q.ready&&!q.blocked){q.ready=false;q.reT=3.5;events.launch.push(q)}},
  move:(e,dx,dy)=>{if(!solid(e.x+dx,e.y+dy)){e.x+=dx;e.y+=dy;}}});
 vm.runInContext(code,ctx);
}
function enemy(x,y,opts={}){const e={x,y,hp:1000,r:.2,br:.2,...opts};B.en.push(e);return e;}
function spec(id,p={}){return {dmg:20,rangeScale:1,spd:7,stat:{key:'evo'+id},col:'#eee',['newE'+id]:true,...p};}
function emit(id,ev,o,props={},bank={},s=spec(id)){ctx.g5FourB(ev,{s,o,state:o.g5||(o.g5={}),bank,x:o.x??2,y:o.y??3,a:o.a??0,...props});}
function tick(t){while(B.t<t-1e-9){B.t=Math.min(t,B.t+.02);for(let i=0;i<queue.length;){if(queue[i].t<=B.t+1e-9){const q=queue.splice(i,1)[0];q.fn();}else i++;}ctx.g5FourBTick(.02);}}
function n(id){return events.count[id]||0;}
function wall(){for(let y=1;y<17;y++)walls.push([6,y]);}
function slot(k,ready=false){const q={s:{stat:{key:k}},ready,reT:ready?0:2,cd:0};B.slots.push(q);return q;}
// 77: real quake crack/wall, root pull followed by sequential explosion. Color hit variant.
reset();wall();{
 const e=enemy(4.2,3),far=enemy(7,3),o={k:'quake',x:2,y:3,a:0,maxR:8,v:6.5};
 emit(77,'cast',o);emit(77,'cast',o);assert.equal(queue.length,2);
 tick(.43);assert(e.x<4.2);assert.equal(e.hp,1000);tick(1.8);assert(e.hp<1000);assert.equal(far.hp,1000);assert.equal(n(77),2);
}
reset();{const e=enemy(3,3),o={x:2,y:3};emit(77,'hit',o,{e,d:0,x:3,y:3});assert.equal(queue.length,0);emit(77,'hit',o,{e,d:20,x:3,y:3});tick(2);assert(n(77)>0);}
// 78: actual wall reflection replay then real visible link, delayed two-end echo.
reset();wall();{
 const a=enemy(3,3),b=enemy(4,4),far=enemy(7,3),o={x:2,y:3};
 emit(78,'reflect',o,{phase:'enemy'});emit(78,'trail',o,{fromX:2,fromY:3,x:4,y:3});assert.equal(queue.length,0);
 emit(78,'reflect',o,{phase:'wall'});emit(78,'trail',o,{fromX:2,fromY:3,x:4,y:3});tick(.30);assert.equal(a.hp,1000);tick(1);assert(a.hp<1000&&b.hp<1000);assert.equal(far.hp,1000);assert(n(78)>0);
}
reset();{const a=enemy(3,3),b=enemy(4,3,{immune:true}),o={x:2,y:3};emit(78,'hit',o,{e:a,d:20});tick(.9);assert.equal(n(78),0);assert.equal(a.hp,1000);}
// 79: positive simultaneous impacts required, overlapping targets only.
reset();wall();{
 const a=enemy(3,3),b=enemy(4,3),far=enemy(7,3),o={k:'bolt'};
 for(const e of [a,b,far])emit(79,'hit',o,{e,d:20});tick(.2);assert.equal(a.hp,1000);tick(.6);assert(a.hp<1000&&b.hp<1000);assert.equal(far.hp,1000);assert.equal(n(79),2);
}
reset();{const a=enemy(3,3),o={k:'bolt'};emit(79,'hit',o,{e:a,d:20});tick(1);assert.equal(n(79),0);}
// 80: only genuinely intersecting actual segments explode; reflected and crit scale.
reset();{
 const a=enemy(4,4),off=enemy(8,8),o={vx:9,vy:0,accelMul:1.3};
 emit(80,'trail',o,{fromX:2,fromY:4,x:6,y:4});emit(80,'reflect',o,{phase:'wall'});emit(80,'trail',o,{fromX:6,fromY:4,x:6,y:6});
 emit(80,'hit',o,{e:a,d:20,crit:true});emit(80,'trail',o,{fromX:6,fromY:6,x:2,y:2});
 tick(.5);assert(a.hp<1000);assert.equal(off.hp,1000);assert.equal(n(80),1);
}
reset();wall();{const a=enemy(7,3),o={};emit(80,'trail',o,{fromX:2,fromY:3,x:8,y:3});emit(80,'trail',o,{fromX:7,fromY:2,x:7,y:4});tick(.6);assert.equal(a.hp,1000);assert.equal(n(80),0);}
// 81: three seasons from a genuine positive hit, no out-of-sight shooting.
reset();wall();{
 const e=enemy(3,3),far=enemy(7,3),o={x:2,y:3};
 emit(81,'hit',o,{e,d:0});assert(!B.g5FourB);emit(81,'hit',o,{e,d:20});emit(81,'hit',o,{e,d:20});assert.equal(B.g5FourB.garden.length,1);
 tick(2.6);assert(e.hp<1000);assert.equal(far.hp,1000);assert(e.slow>0);assert.equal(n(81),1);tick(4);assert.equal(B.g5FourB.garden.length,0);
}
// 85: multi-season tree simultaneously, only real projectile cancellation, three lifetime blocks.
reset();{
 const e=enemy(4,4),o={x:2,y:3};emit(85,'hit',o,{e,d:20});const tree=B.g5FourB.garden[0];assert.equal(tree.nodes.length,3);
 for(let i=0;i<5;i++)B.eb.push({x:4.1,y:4,r:.1,dead:false});B.eb.push({x:4,y:4,orb:true});
 tick(2.2);assert.equal(events.absorbs.length,3);assert.equal(tree.blocks,0);assert(!B.eb.at(-1).dead);assert(e.hp<1000);assert.equal(n(85),1);ctx.g5FourBReset();assert.equal(B.g5FourB,null);
}
// 86: no idle or free refill. Actual reflected path and hit then expiry returns energy once.
reset();{
 const target=slot('other'),o={x:2,y:3},bank={};emit(86,'expire',o,{},bank);assert.equal(target.reT,2);
 emit(86,'trail',o,{fromX:2,fromY:3,x:5,y:3},bank);emit(86,'reflect',o,{phase:'wall'},bank);
 emit(86,'trail',o,{fromX:5,fromY:3,x:3,y:3},bank);emit(86,'hit',o,{e:enemy(3,3),d:20},bank);
 emit(86,'expire',o,{},bank);assert(target.reT<2);const saved=target.reT;emit(86,'expire',o,{},bank);assert.equal(target.reT,saved);assert.equal(n(86),1);
}
reset();wall();{const t=slot('other'),o={k:'bolt'},e=enemy(7,3);emit(86,'hit',o,{e,d:20});tick(.7);assert.equal(t.reT,2);}
// 87: only actual completed orbit + real hit. Two loaded slots actually fire at once; no forced ready.
for(const color of [false,true]){
 reset();const a=slot('a',true),b=slot('b',true),blocked=slot('c',false),o={k:color?'form':'sat',o:0},bank={};
 emit(87,color?'satstep':'step',o,{angle:6.4},bank);tick(.2);assert.equal(events.launch.length,0);
 emit(87,color?'sathit':'hit',o,{e:enemy(3,3),d:20},bank);o.o=12.8;emit(87,color?'satstep':'step',o,{angle:12.8},bank);tick(.35);
 assert.deepEqual(events.launch,[a,b]);assert(!blocked.ready);assert.equal(blocked.reT,2);assert.equal(n(87),1);
}
console.log('PASS g5 four-b #77–81,85–87 real hit/path/rotation, walls, finite attacks and source-safe reload/launch.');

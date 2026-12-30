'use strict';
// Handler-level deterministic contract test; independent of integration hooks.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
let ctx,B,events,queue,walls;
function reset(){
 B={t:0,state:'play',en:[],p:{x:2,y:3}};events={count:{},lines:[],visual:[],damage:[],moves:[]};queue=[];walls=[];
 const solid=(x,y)=>x<1||y<1||x>11||y>17||walls.some(w=>Math.floor(x)===w[0]&&Math.floor(y)===w[1]);
 const quakeWall=(x,y,a,len)=>{for(let d=0;d<=len;d+=.005)if(solid(x+Math.cos(a)*d,y+Math.sin(a)*d))return Math.max(0,d-.005);return solid(x+Math.cos(a)*len,y+Math.sin(a)*len)?Math.max(0,len-.005):Infinity;};
 const los=(x,y,bx,by)=>quakeWall(x,y,Math.atan2(by-y,bx-x),Math.hypot(bx-x,by-y))===Infinity;
 const damage=(s,e,d)=>{if(!e.dead&&!e.under&&!e.peace&&d>0){e.hp-=d;if(e.hp<=0)e.dead=true;events.damage.push({e,d,s,t:B.t});}};
 const area=(s,x,y,r,d,max=6)=>{for(const e of B.en.filter(e=>!e.dead&&Math.hypot(x-e.x,y-e.y)<r+(e.r||0)&&los(x,y,e.x,e.y)).slice(0,max))damage(s,e,d);};
 ctx=vm.createContext({B,solid,quakeWall,los,g4Later:(delay,fn)=>{if(queue.length>=96)return;queue.push({t:B.t+delay,fn});},g4Damage:damage,g4Area:area,
  g4Line:(s,ax,ay,bx,by,w,d,max,art)=>events.lines.push({ax,ay,bx,by,w,d,max,art,t:B.t}),g4Visual:(...a)=>events.visual.push(a),g4Count:id=>events.count[id]=(events.count[id]||0)+1,
  move:(e,dx,dy)=>{if(!solid(e.x+dx,e.y+dy)){e.x+=dx;e.y+=dy;events.moves.push(e);}}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../notes/g4-terrain.jsfrag'),'utf8'),ctx);
 return ctx;
}
function enemy(x,y,opts={}){const e={x,y,hp:1000,r:.2,br:.2,...opts};B.en.push(e);return e;}
function emit(id,ev,o,props={},bank={}){const s={dmg:20,rangeScale:1,stat:{key:'g4test'+id},['newE'+id]:true},c={s,o,state:o.g4||(o.g4={}),bank,x:o.x??2,y:o.y??3,a:o.a??0,...props};ctx.g4Terrain(ev,c);}
function time(t){while(B.t<t-1e-8){B.t=Math.min(t,B.t+.02);for(let i=0;i<queue.length;){if(queue[i].t<=B.t+1e-8){const q=queue.splice(i,1)[0];q.fn();}else i++;}ctx.g4TerrainTick(.02);}}
function count(id){return events.count[id]||0;}
function wall(){for(let y=1;y<=16;y++)walls.push([6,y]);}
// 43/49: sequential floor pillars / frost-then-shatter, nothing behind wall.
for(const id of [43,49]){
 reset();wall();const near=enemy(3.35,3),far=enemy(7.4,3),o={k:'quake',x:2,y:3,ox:2,oy:3,a:0,maxR:10,v:6.5};
 emit(id,'cast',o);emit(id,'cast',o);assert.equal(queue.length,2); // only 1.35 and 2.70 fit before x=6
 time(.19);assert.equal(near.hp,1000);if(id===49){time(.35);assert(near.slow>0);assert.equal(near.hp,1000);}
 time(2);assert(near.hp<1000);assert.equal(far.hp,1000);assert.equal(count(id),2);
}
// 44: no enemy bounce or duplicate wall attacks; blast delay and wall LOS.
reset();wall();{
 const n=enemy(5.1,3),f=enemy(6.8,3),o={k:'wave',x:5.7,y:3};
 emit(44,'reflect',o,{phase:'enemy'});assert.equal(queue.length,0);
 emit(44,'reflect',o,{phase:'wall'});emit(44,'reflect',o,{phase:'wall'});assert.equal(queue.length,1);
 time(.4);assert.equal(n.hp,1000);time(.6);assert(n.hp<1000);assert.equal(f.hp,1000);assert.equal(count(44),1);
}
// 45: three increasing crests, movement only along unobstructed first beam leg.
reset();wall();{
 const n=enemy(3,3),off=enemy(3,5),far=enemy(7,3),o={k:'beam',x:2,y:3,pts:[[2,3],[5.99,3],[2,3]]};
 emit(45,'cast',o);time(.5);assert.equal(count(45),3);assert(n.x>3&&n.hp<1000);assert.equal(far.hp,1000);assert.equal(off.hp,1000);
 assert(events.lines.every(q=>q.bx<6&&q.d===0&&q.max===0));assert(events.damage.filter(q=>q.e===n).length<=2);
}
// 46: replay only actual trace, after delay; clipping and cooldown.
reset();wall();{
 const n=enemy(3,3),off=enemy(3,4.5),f=enemy(7,3),o={x:2,y:3};
 for(let x=2;x<7;x+=.1)emit(46,'trail',o,{fromX:x,fromY:3,x:x+.1,y:3});
 emit(46,'expire',o);time(.2);assert.equal(n.hp,1000);time(.6);assert(n.hp<1000);assert.equal(off.hp,1000);assert.equal(f.hp,1000);assert(events.lines.every(q=>q.bx<6));assert(count(46)<=16);
}
// 47: no heat on outbound only; real return overlap creates bounded persistent patches.
reset();wall();{
 const n=enemy(3.5,3),f=enemy(7,3),o={x:2,y:3,ret:false};
 for(let x=2;x<5;x+=.1)emit(47,'trail',o,{fromX:x,fromY:3,x:x+.1,y:3});
 assert(!B.g4TerrainHeat?.length);o.ret=true;
 for(let x=5;x>2;x-=.1)emit(47,'trail',o,{fromX:x,fromY:3,x:x-.1,y:3});
 assert(B.g4TerrainHeat.length>0&&B.g4TerrainHeat.length<=6);time(.8);assert(n.hp<1000);assert.equal(f.hp,1000);time(2);assert.equal(B.g4TerrainHeat.length,0);
}
// 48: actual crit only; duplicate mark ignored, no wall spread, delayed damage.
reset();wall();{
 const n=enemy(5.2,3),q=enemy(5.1,4),f=enemy(6.2,3),o={x:5.2,y:3},bank={};
 emit(48,'hit',o,{e:n,d:20,crit:false},bank);assert.equal(queue.length,0);
 emit(48,'hit',o,{e:n,d:20,crit:true},bank);emit(48,'hit',o,{e:n,d:20,crit:true},bank);assert.equal(queue.length,1);
 time(.6);assert.equal(n.hp,1000);time(1.4);assert(n.hp<q.hp&&q.hp<1000);assert.equal(f.hp,1000);assert.equal(count(48),1);
}
// 50: delayed real wave only hits previously-hit targets that stay in path.
reset();wall();{
 const n=enemy(3,3),off=enemy(4,3),unmarked=enemy(3,3.3),f=enemy(7,3),o={k:'wave',x:2,y:3,w:1};
 emit(50,'hit',o,{e:n,d:20});emit(50,'hit',o,{e:off,d:20});emit(50,'hit',o,{e:f,d:20});off.y=6;
 for(let x=2;x<7;x+=.1)emit(50,'trail',o,{fromX:x,fromY:3,x:x+.1,y:3});
 emit(50,'expire',o);time(.3);assert.equal(n.hp,1000);time(.7);assert(n.hp<1000);assert.equal(off.hp,1000);assert.equal(unmarked.hp,1000);assert.equal(f.hp,1000);assert.equal(count(50),1);
}
// 51: positive hits require time and real hit event; charge retained across
// casts, only one three-way release at threshold; walls stop each light blade.
reset();wall();{
 const n=enemy(3,3),far=enemy(7,3),bank={},o={x:2,y:3,a:0};
 emit(51,'cast',o,{},bank);assert.equal(events.lines.length,0);
 emit(51,'hit',o,{e:n,d:0},bank);assert.equal(bank.g4DawnCharge,undefined);
 for(let i=0;i<5;i++){emit(51,'hit',o,{e:n,d:20},bank);emit(51,'hit',o,{e:n,d:20},bank);time(B.t+.22);}
 assert.equal(bank.g4DawnCharge,5);const next={x:2,y:3,a:0};
 emit(51,'cast',next,{},bank);emit(51,'cast',next,{},bank);assert.equal(bank.g4DawnCharge,0);
 assert.equal(events.lines.length,3);assert(n.hp<1000);assert.equal(far.hp,1000);assert.equal(count(51),1);
}
console.log('PASS g4 terrain #43–51: actual triggers; wall clipping; delayed path/mark/contact; per-cast caps; no recursive damage.');

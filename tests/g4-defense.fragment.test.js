// Isolated deterministic contract tests for the common battle event API.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const fragment=fs.readFileSync(path.join(__dirname,'../notes/g4-defense.jsfrag'),'utf8');
let B,queue,damage,visual,lines,areas,absorbed;
const api={Math, get B(){return B}, g4Visual:(...v)=>visual.push(v),g4Damage:(s,e,d)=>{e.hp-=d;damage.push([s,e,d]);},
 g4Area:(...a)=>areas.push(a),g4Line:(...a)=>lines.push(a),g4Later:(t,f)=>queue.push({at:B.t+t,f}),solid:()=>false,los:()=>true,quakeWall:()=>Infinity,g4Emit:(ev,s,o,d)=>absorbed.push([ev,s,o,d])};
vm.createContext(api);vm.runInContext(fragment,api);
const e=(x,y)=>({x,y,r:.25,hp:100,poiT:0}),reset=()=>{B={t:0,p:{x:0,y:0},en:[],slots:[],eb:[]};queue=[];damage=[];visual=[];lines=[];areas=[];absorbed=[];};
const setup=(id)=>{const s={['newE'+id]:true,dmg:20,stat:{key:'orb'+id}},o={};const state={},bank={};return {s,o,state,bank,ev:(ev,info={})=>api.g4Defense(ev,{s,o,state,bank,x:0,y:0,a:0,...info})};};
function advance(t){B.t=t;for(const q of queue.splice(0).sort((a,b)=>a.at-b.at)){if(q.at<=t)q.f();else queue.push(q)}}
reset();let h=setup(33);h.ev('cast');h.ev('step');assert.equal(areas.length,0);for(let i=0;i<10;i++)h.ev('block',{q:{}});assert.equal(h.bank.aurora,4);h.ev('cast');h.ev('step');assert.equal(areas.length,1);advance(1.6);h.ev('step');assert.equal(areas.length,1);
reset();h=setup(34);let target=e(2,0),other=e(0,2);B.en=[target,other];h.ev('block',{q:{x:1,y:0},global:true});assert.equal(queue.length,0);h.ev('block',{q:{x:1,y:0}});advance(.4);assert.equal(damage.length,1);assert(target.frz>0);assert.equal(other.hp,100);
reset();h=setup(35);h.o.ret=true;h.ev('trail',{fromX:0,fromY:0,x:1,y:0});assert.equal(lines.length,0);for(let i=0;i<5;i++)h.ev('reflect',{phase:'wall'});assert.equal(h.state.rondo,3);for(let i=0;i<20;i++){advance(i*.11);h.ev('trail',{fromX:0,fromY:0,x:1,y:0});}assert.equal(lines.length,12);
reset();h=setup(36);target=e(0,1);B.en=[target];h.ev('reflect',{phase:'wall',a:0,reflectA:Math.PI/2});for(let i=0;i<10;i++){advance(i*.05);api.g4DefenseTick(.05)}assert.equal(damage.length,1);assert(target.hp<100);
reset();h=setup(37);target=e(1,0);h.ev('cast');h.ev('hit',{e:target,d:10});assert.equal(queue.length,0);for(let i=0;i<3;i++)h.ev('absorb',{q:{}});h.ev('cast');h.ev('hit',{e:target,d:10});h.ev('hit',{e:target,d:10});advance(.3);assert.equal(damage.length,1);assert.equal(h.bank.magnet,0);
reset();h=setup(38);target=e(1,0);other=e(2,0);h.ev('hit',{e:target,d:10});h.ev('damage',{e:target,d:10});assert.equal(damage.length,0);h.ev('hit',{e:other,d:10});h.ev('damage',{e:target,d:10});assert.equal(damage.length,1);assert.equal(damage[0][1],other);h.ev('damage',{e:other,d:10});assert.equal(damage.length,1);advance(4);h.ev('damage',{e:other,d:10});assert.equal(damage.length,1);
reset();h=setup(39);h.o.k='sat';h.o.o=2;const slot={s:{stat:{key:'different'}},ready:false,reT:2};B.slots=[slot];h.ev('step');assert.equal(slot.reT,2);h.ev('hit',{d:10});h.o.o=7;h.ev('step');assert.equal(slot.reT,1.35);h.o.o=14;h.ev('hit',{d:10});h.ev('step');assert.equal(slot.reT,1.35);
reset();h=setup(40);target=e(1,0);other=e(2,0);h.ev('hit',{e:target,d:10});assert.equal(lines.length,0);h.ev('hit',{e:other,d:10});assert.equal(lines.length,1);h.ev('hit',{e:other,d:10});assert.equal(lines.length,1);
reset();h=setup(41);target=e(1,0);other=e(2,0);other.poiT=4;h.ev('hit',{e:target,d:10});h.ev('hit',{e:other,d:10});h.ev('hit',{e:target,d:10});assert.equal(queue.length,1);advance(.8);assert.equal(damage.length,2);assert(damage[1][2]>damage[0][2]);
reset();h=setup(42);for(let i=0;i<5;i++)h.ev('absorb',{q:{}});let dst={s:{stat:{key:'other'}}};h.ev('precast',{slot:{s:h.s}});assert.equal(h.bank.prism,3);h.ev('precast',{slot:dst});assert.equal(dst.g4Boost,1.42);assert.equal(h.bank.prism,0);
reset();h=setup(52);target=e(1,0);h.ev('hit',{e:target,d:10});B.eb=Array.from({length:12},()=>({x:1,y:0}));api.g4DefenseTick(.016);assert.equal(B.eb.filter(q=>q.dead).length,8);assert.equal(absorbed.length,8);advance(.1);api.g4DefenseTick(.016);assert.equal(areas.length,1);assert(areas[0][4]>0);assert.equal(B.eb.filter(q=>q.dead).length,8);
console.log('11 defense/support evolution contract tests passed');

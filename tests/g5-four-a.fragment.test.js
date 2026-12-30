const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let B,queue,damage,events,lines,areas,counts;
const hyp=Math.hypot,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function segD(x,y,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,u=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1);return hyp(x-ax-u*dx,y-ay-u*dy)}
const api={Math,hyp,clamp,segD,get B(){return B},los:()=>true,solid:()=>false,g4Clip:(a,b,x,y)=>[x,y],g4Count:id=>counts.push(id),g4Sig:()=>{},g4Visual:()=>{},g4Damage:(s,e,d)=>{e.hp-=d;damage.push([s,e,d]);return d},g4Area:(...a)=>areas.push(a),g4Line:(...a)=>lines.push(a),g4Later:(n,fn)=>queue.push({t:B.t+n,fn}),g4Targets:(x,y,r,n)=>B.en.filter(e=>e.hp>0&&hyp(x-e.x,y-e.y)<r).slice(0,n),g4Emit:(...a)=>events.push(a),statusSource:()=>{},move:(e,x,y)=>{e.x+=x;e.y+=y}};
vm.createContext(api);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../notes/g5-four-a.jsfrag'),'utf8'),api);
function reset(){B={t:0,p:{x:0,y:0},en:[],eb:[]};queue=[];damage=[];events=[];lines=[];areas=[];counts=[];}
function setup(id){const s={['newE'+id]:true,dmg:20,stat:{key:'a'+id}},o={x:0,y:0},state={},bank={};return {s,o,get state(){return state.g5FourA?.[id]||{}},get bank(){return bank.g5FourA?.[id]||{}},emit:(ev,extra={})=>api.g5FourA(ev,{s,o,state,bank,x:0,y:0,a:0,d:10,...extra})};}
const e=(x,y)=>({x,y,r:.25,hp:100,cd:0});
function step(n,dt=.05){for(let i=0;i<n;i++){B.t+=dt;api.g5FourATick(dt);for(const q of queue.splice(0)){if(q.t<=B.t)q.fn();else queue.push(q)}}}
for(const id of [72,84]){
 reset();const h=setup(id),t=e(1.25,0);B.en=[t];h.emit('hit',{e:t});step(50);assert.equal(damage.length,0);assert.equal(events.length,0);
 reset();const j=setup(id),u=e(1.25,0);B.en=[u];const bullets=Array.from({length:6},()=>({x:1.85,y:0,r:.1}));const protectedShot={x:.5,y:0,orb:true};B.eb=[...bullets,protectedShot];j.emit('hit',{e:u});step(60);assert.equal(events.length,5);assert.equal(bullets.filter(q=>q.dead).length,5);assert(!protectedShot.dead);assert(damage.length>0);assert(counts.includes(id));if(id===84)assert(u.g5LabSeal>0);
}
for(const id of [73,83]){
 reset();const h=setup(id),t=e(1,0);B.en=[t];h.emit('hit',{e:t,crit:false});assert.equal(h.bank.flareHeat,undefined);
 for(let i=0;i<3;i++){h.emit('hit',{e:t,crit:true});step(4);}step(20);assert(counts.includes(id));assert(lines.length>=3);if(id===83)assert(damage.length>0);
}
reset();let h=setup(74);h.emit('cast');api.g5FourATick(.01);let n=B.g5FourAData.domes[0].nodes[0];B.eb=[{x:n[0],y:n[1],r:.2}];step(1,.01);assert(B.eb[0].dead);assert.equal(events.length,1);h.emit('absorb',{q:B.eb[0]});assert.equal(areas.length,0);h.emit('absorb',{q:{dead:true}});assert.equal(areas.length,1);
reset();h=setup(75);const t=e(0,0);B.en=[t];h.emit('cast');step(56);assert.equal(counts.filter(x=>x===75).length,3);assert(t.slow>0&&t.burn>0);assert.equal(damage.length,3);
reset();h=setup(76);B.en=[e(0,1),e(0,-1)];h.emit('hit',{e:B.en[0]});step(9);assert.equal(damage.length,2);assert.equal(lines.length,2);
reset();h=setup(82);B.en=Array.from({length:6},(_,i)=>e(i/2,0));for(const t of B.en)h.emit('hit',{e:t});assert.equal(h.bank.skyCharge,4);h.state.skyTargets.clear();for(const t of B.en.slice(0,2))h.emit('hit',{e:t});step(8);assert(counts.includes(82));assert(B.en.every(t=>t.hp<100));
// Multiple evolved flags retain full source spec but separate heat/charge states and exact IDs.
reset();const multiS={newE73:true,newE83:true,newE74:true,newE72:true,newE84:true,dmg:20,stat:{key:'combo'}},multiO={x:0,y:0},multiState={},multiBank={};
const multi=(ev,extra={})=>api.g5FourA(ev,{s:multiS,o:multiO,state:multiState,bank:multiBank,x:0,y:0,a:0,d:10,...extra});
const target=e(1,0);B.en=[target];multi('hit',{e:target,crit:true});assert.equal(B.g5FourAData.wells.length,2);assert.deepEqual(Array.from(B.g5FourAData.wells,w=>w.id),[72,84]);assert(B.g5FourAData.wells.every(w=>w.s===multiS));
step(4);multi('hit',{e:target,crit:true});step(4);multi('hit',{e:target,crit:true});step(20);assert(counts.includes(73)&&counts.includes(83));assert.equal(multiBank.g5FourA[73].flareHeat,0);assert.equal(multiBank.g5FourA[83].flareHeat,0);
console.log('Eight g5 high-tier defense/element event contracts passed');

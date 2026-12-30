'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const ui=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8');
const noop=()=>{};
for(const action of ['workshop','life','orb']){
 const r=C.newRun('forest',1);r.char='';r.balls=[C.mk('fire',3),C.mk('wave',3)];r.phase='map';const kind=action==='workshop'?'workshop':'altar';const n=r.map.flat().find(q=>q.type===kind);assert(n);C.enter(r,n.id);
 const els=new Map(),records=[],events=new Map();
 const ctx=vm.createContext({C,D,run:r,meta:{z:{b_fire:1,b_wave:1}},DEV:false,dev:{},P:()=>C.derive(r),perm:()=>({}),scr:{scrollTop:0},MUS:{play:noop},SFX:{play:noop},roomHead:()=>'',scene:()=>'',img:()=>'',page:noop,ballTile:()=>'',chips:()=>'',specialNav:noop,on:(s,f)=>events.set(s,f),fold:()=>'',attributeFullDetail:()=>'',doubleInspect:noop,orbDetail:noop,attributeDetail:noop,save:noop,done:noop,ach:(k,n=1)=>records.push(k),confirmBox:(s,t,f)=>f(),open:noop,close:noop,head:()=>'', $:k=>{if(!els.has(k))els.set(k,{});return els.get(k);}});
 const code=ui.slice(ui.indexOf('function workshop('),ui.indexOf('function rift()'))+'\n'+ui.slice(ui.indexOf('function altar()'),ui.indexOf('function rest()'));
 vm.runInContext('const activeSlot=1;'+ui.match(/^const roomKey=.*;$/m)[0]+code+';'+(action==='workshop'?"workshop(0,1,'wave')":'altar()'),ctx);
 if(action==='workshop')els.get('make').onclick();
 else if(action==='life')els.get('life').onclick();
 else {els.get('orb').onclick();events.get('#modal .ball')({disabled:false},1);}
 assert.equal(r.phase,'map');assert.deepEqual(records,action==='workshop'?['visit_workshop','work_done']:['visit_altar','altar_paid']);
 // Guarded stale callback cannot grant a second visit or reward.
 if(action==='workshop')els.get('make').onclick();else if(action==='life')els.get('life').onclick();else events.get('#modal .ball')({disabled:false},0);
 assert.equal(records.length,2);
}
console.log('PASS actual workshop and both altar actions count the room visit exactly once');

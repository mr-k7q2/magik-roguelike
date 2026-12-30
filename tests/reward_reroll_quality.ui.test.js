'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),C=require('../docs/core'),D=require('../docs/data');
const ui=fs.readFileSync(require.resolve('../docs/ui.js'),'utf8'),code=ui.slice(ui.indexOf('function reward(show){'),ui.indexOf('function artPick(){'));
const noop=()=>{},clone=x=>JSON.parse(JSON.stringify(x));
for(const boss of [true,false])for(let seed=0;seed<100;seed++){
 const run=C.newRun('forest',seed);run.char='';run.balls=[C.mk('fire',3)];run.reroll=1;run.phase='reward';
 const reserved=Object.keys(D.ARTS).filter(k=>!D.ARTS[k].sp&&D.ARTS[k].r>=2).slice(0,12).map(a=>({k:'art',a,r:D.ARTS[a].r}));
 run.reward={cards:C.cards(run,C.rng(9),3,{min:2,max:boss?3:2}),gold:10,arts:reserved,boss,elite:!boss};
 const els=new Map();let html='',saved=null;const page=h=>html=h;
 const ctx=vm.createContext({C,D,outcomeCopy:clone,run,busy:false,page,img:()=>'',rimg:()=>'',card:c=>'<div>'+c.k+'</div>',P:()=>C.derive(run),R:()=>C.rng(seed),ballBtn:()=>'',chips:()=>'',on:noop,save:()=>saved=clone(run),$:k=>{if(!els.has(k))els.set(k,{});return els.get(k);}});
 vm.runInContext('const activeSlot=1;'+ui.match(/^const roomKey=.*;$/m)[0]+code+';reward(false)',ctx);els.get('rr').onclick();
 assert.equal(saved.reroll,0);assert.equal(saved.reward.cards.length,3);
 for(const c of saved.reward.cards){assert(c.r>=2&&c.r<=(boss?3:2),JSON.stringify(c));if(c.k==='art')assert(!reserved.some(x=>x.a===c.a));}
}
const r=C.newRun('forest',1,true);r.char='';r.omens=['choice'];r.ascension=['narrow'];r.reward={cards:C.cards(r,C.rng(9),3),gold:0};r.reroll=1;const els=new Map();let html='';const ctx=vm.createContext({C,D,outcomeCopy:clone,run:r,busy:false,page:x=>html=x,img:()=>'',rimg:()=>'',card:c=>'<div>'+c.k+'</div>',P:()=>C.derive(r),R:()=>C.rng(1),ballBtn:()=>'',chips:()=>'',on:noop,save:noop,$:k=>{if(!els.has(k))els.set(k,{});return els.get(k);}});vm.runInContext('const activeSlot=1;'+ui.match(/^const roomKey=.*;$/m)[0]+code+';reward(false)',ctx);assert.match(html,/狭き門：報酬3択/);els.get('rr').onclick();assert.equal(r.reward.cards.length,3);
console.log('PASS 200 actual boss/elite reward rerolls preserve rarity and disjoint artifact offers, and choice/narrow text matches 3');

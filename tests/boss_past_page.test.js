'use strict';
// Real UI and battle entrypoints, with one synthetic opt-in boss. No production lore/assets added.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const base=path.resolve(__dirname,'../docs'),native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,noop=()=>{},grad={addColorStop:noop,setTransform:noop};
const clone=x=>JSON.parse(JSON.stringify(x));
const fixture={...D.BL.overworld[2][0],id:'test_master',name:'TEST CURRENT',img:'hero_ion_young',past:{img:'hero_ion',name:'TEST PAST',diary:'TEST PAST DIARY'},gim:'armor',gims:['armor']};
D.NORMAL_FINAL_BOSSES.overworld=fixture;D.HARD_FINAL_BOSSES.overworld={...D.BL.overworld[2][1],name:'test hard finale'};D.NOTE[fixture.img]='TEST MECHANICS';D.EN_FLAVOR[fixture.img]='TEST CURRENT DIARY';
function boot(dev,stored){
 const mem=stored||new Map();if(!stored)for(const prefix of ['mahoudama.','mahoudama.dev.']){
  const r=C.newRun('cave',6621);r.char='yuki';r.balls=[C.mk('ice',3)];r.phase='map';r.hp=51;
  mem.set(prefix+'run',JSON.stringify(r));mem.set(prefix+'meta',JSON.stringify({c:{w_forest:1,w_cave:1},tut:true,z:{b_fire:1},zn:['b_fire'],snd:{bgm_title:1},perks:[]}));mem.set(prefix+'set',JSON.stringify({sound:true,music:true,auto:true}));
  mem.set(prefix+'slot2.run',JSON.stringify({...r,seed:801}));mem.set(prefix+'slot2.meta',JSON.stringify({c:{kill:51}}));
 }
 const els=new Map(),events=new Map(),classes=new Set(),writes=[];let dx=new Map(),slots=new Map();
 const mockCtx=new Proxy({globalAlpha:1},{get:(o,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k in o?o[k]:noop});
 const canvas=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};canvas.addEventListener=noop;canvas.style={};
 const el=()=>({innerHTML:'',hidden:false,scrollTop:0,style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener(k,f){this['ev_'+k]=f},querySelector:()=>null,querySelectorAll:()=>[],append:noop,remove:noop,getContext:()=>mockCtx,click(){if(this.onclick)this.onclick({target:this});else if(this.ev_click)this.ev_click({target:this});}});
 const body=el();body.append=e=>{if(e.id)els.set(e.id,e)};body.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
 els.set('cv',canvas);const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX=new Proxy({stop:noop,burst:noop},{get:(x,k)=>x[k]||noop});
 const queryAll=sel=>{const h=get('screen').innerHTML,m=get('modal').innerHTML;if(sel==='.dx:not(.no)'){dx=new Map();return [...h.matchAll(/<button class="dx" data-k="([^"]+)"/g)].map(a=>{const e=el();e.dataset.k=a[1];dx.set(a[1],e);return e;});}if(sel==='#modal [data-slot]:not(:disabled)'){slots=new Map();return [...m.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(a=>!a[0].includes('disabled')).map(a=>{const e=el();e.dataset.slot=a[1];slots.set(a[1],e);return e;});}return [];};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:queryAll,addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){writes.push(k);mem.set(k,v)},removeItem(k){writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8'),ctx);
 const {UI,Battle}=ctx.__g;return{UI,Battle,mem,writes,canvas,events,get,screen:()=>get('screen').innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),change:(k,v)=>get(k).onchange({target:{value:String(v)}}),snapshot:()=>clone([...mem]),classes,detail:k=>dx.get(k)?.click(),slot:n=>{get('saveSelect').click();slots.get(String(n))?.click();}};
}
async function ready(b){for(let i=0;i<1000&&!b.Battle.B?.ready;i++)await new Promise(r=>setTimeout(r,4));assert(b.Battle.B?.ready,'actual lab Battle.start completed');b.Battle.B.manual=true;return b.Battle.B;}
function ticks(b,n){for(let i=0;i<n&&b.Battle.B;i++)b.Battle.tick(1/60);}

function finalRun(){const r=C.newRun('overworld',913);r.layer=4;r.map=C.makeMap(r.seed,4,'overworld');r.balls=[C.mk('fire',2)];r.hp=70;r.char='';r.phase='map';r.pos='prep-workshop';r.path=['prep-rest','prep-shop','prep-workshop'];return r;}
function bossId(r){return r.map.flat().find(n=>n.type==='boss').id;}
function openDetail(b){b.UI.dex(2,'overworld');b.detail(fixture.img);}
function noPast(b){assert(!b.modal().includes('dexPast'));assert(!b.modal().includes('TEST PAST DIARY'));assert(!b.modal().includes('TEST PAST</h1>'));}
(async()=>{
 let b=boot(false);const r=finalRun(),node=bossId(r);
 // Old clear counts, developer discovery, and a sighting cannot fabricate a defeat.
 b.UI.meta.c.w_overworld=8;b.UI.meta.z[fixture.img]=1;
 openDetail(b);assert.match(b.modal(),/TEST CURRENT DIARY/);noPast(b);b.click('mClose');
 assert(!C.recordBossPast(b.UI.meta,r,{win:true,boss:true,bossKey:fixture.img}),'wrong phase/node cannot record');
 b.UI.run=r;b.UI.enter(node);let B=await ready(b);ticks(b,180);assert.equal(B.bossKey,fixture.img);assert.equal(B.boss.big,fixture);assert(b.UI.meta.z[fixture.img]);assert(!C.bossPastUnlocked(b.UI.meta,fixture.img));
 // A real loss cannot unlock despite discovery.
 b.Battle.force(false);ticks(b,120);assert(!b.Battle.active);assert(!C.bossPastUnlocked(b.UI.meta,fixture.img));openDetail(b);noPast(b);b.click('mClose');
 // Replay; real damage path (not force-win) leads to victory and saves the past-form flag.
 const w=finalRun();b.UI.run=w;b.UI.enter(bossId(w));B=await ready(b);ticks(b,180);B.god=true;B.boss.gOff=B.t+20;b.Battle.hurt(B.boss,1e12,{dot:true,src:C.ballStat(w.balls[0])});ticks(b,240);
 assert(!b.Battle.active);assert(C.bossPastUnlocked(b.UI.meta,fixture.img));assert(JSON.parse(b.mem.get('mahoudama.meta')).bossPast[fixture.img]);
 openDetail(b);assert.match(b.modal(),/dexPast/);assert.match(b.modal(),/TEST CURRENT DIARY/);assert(!b.modal().includes('TEST PAST DIARY'));b.click('dexPast');
 assert.match(b.modal(),/TEST PAST DIARY/);assert.match(b.modal(),/hero_ion.webp/);assert.match(b.modal(),/イオンの観察日記/);assert(!b.modal().includes('TEST MECHANICS'));
 b.click('dexCurrent');assert.match(b.modal(),/TEST MECHANICS/);assert(!b.modal().includes('TEST PAST DIARY'));b.click('mClose');
 // Reload retains the journal. A different save slot and DEV's separate saves do not.
 b=boot(false,b.mem);assert(C.bossPastUnlocked(b.UI.meta,fixture.img));openDetail(b);b.click('dexPast');assert.match(b.modal(),/TEST PAST DIARY/);b.click('mClose');b.UI.title();b.slot(2);assert.equal(b.UI.slot,2);assert(!C.bossPastUnlocked(b.UI.meta,fixture.img));b.UI.meta.z[fixture.img]=1;openDetail(b);noPast(b);b.click('mClose');b.UI.title();b.slot(1);assert(C.bossPastUnlocked(b.UI.meta,fixture.img));
 let d=boot(true,b.mem);assert(!C.bossPastUnlocked(d.UI.meta,fixture.img));openDetail(d);assert.match(d.modal(),/TEST CURRENT DIARY/);noPast(d);d.click('mClose');
 // DEV actual forced victory does not count, including the force-win path in main adventure.
 const u=finalRun();d.UI.run=u;d.UI.enter(bossId(u));B=await ready(d);ticks(d,180);d.Battle.force(true);ticks(d,240);assert(!d.Battle.active);assert(!C.bossPastUnlocked(d.UI.meta,fixture.img));
 // Lab actual defeat is also isolated from persistent/active adventure records.
 d.UI.title();const before=d.snapshot();d.click('labEntry');d.change('labCo','overworld');d.change('labLayer',4);d.change('labTarget','boss');d.change('labEnemy',D.bossPool('overworld',4,false).indexOf(fixture));d.click('labStart');B=await ready(d);ticks(d,180);B.boss.gOff=B.t+20;d.Battle.hurt(B.boss,1e12,{dot:true,src:C.ballStat(B.run.balls[0])});ticks(d,240);assert.match(d.screen(),/実験結果/);d.click('labLeave');assert.deepEqual(d.snapshot(),before);assert(!C.bossPastUnlocked(d.UI.meta,fixture.img));
 console.log('PASS actual adventure victory, loss, DEV force, DEV sighting, lab defeat, current/past navigation and slot/reload isolation');
})().catch(e=>{console.error(e);process.exitCode=1;});

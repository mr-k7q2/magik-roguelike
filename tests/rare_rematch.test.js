'use strict';
// Real UI and Battle entry, plus in-memory storage with reload and fault tests.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const base=path.resolve(__dirname,'../docs'),native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,noop=()=>{},grad={addColorStop:noop,setTransform:noop};
const clone=x=>JSON.parse(JSON.stringify(x));
let failWrites=false,failAt=()=>false;
function boot(dev,stored){
 const mem=stored||new Map();if(!stored)for(const prefix of ['mahoudama.','mahoudama.dev.']){
  const r=C.newRun('cave',6621);r.char='yuki';r.balls=[C.mk('ice',3),C.mk('fire',4)];r.phase='map';r.hp=51;r.gold=123;r.items=[{p:'heal'}];r.rareGateKey=true;
  mem.set(prefix+'run',JSON.stringify(r));mem.set(prefix+'meta',JSON.stringify({c:{w_forest:1,w_cave:1},tut:true,z:{b_fire:1,[D.BOSS_RARE[0].img]:1,[D.BOSS_RARE[1].img]:1,[D.BOSS_RARE[2].img]:1,[D.BOSS_RARE[3].img]:1,[Object.values(D.RARE)[0].img]:1,[D.BL.forest[0][0].img]:1},zn:['b_fire'],snd:{bgm_title:1},perks:[]}));mem.set(prefix+'set',JSON.stringify({sound:true,music:true,auto:true}));
  mem.set(prefix+'slot2.run',JSON.stringify({...r,seed:801}));mem.set(prefix+'slot2.meta',JSON.stringify({c:{kill:51}}));
 }
 const els=new Map(),events=new Map(),classes=new Set(),writes=[];let dx=new Map(),slots=new Map();
 const mockCtx=new Proxy({globalAlpha:1},{get:(o,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k in o?o[k]:noop});
 const canvas=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};canvas.addEventListener=noop;canvas.style={};
 const el=()=>({firstChild:{classList:{add:noop,remove:noop}},innerHTML:'',hidden:false,scrollTop:0,style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener(k,f){this['ev_'+k]=f},querySelector:()=>null,querySelectorAll:()=>[],append:noop,remove:noop,getContext:()=>mockCtx,click(){if(this.onclick)this.onclick({target:this});else if(this.ev_click)this.ev_click({target:this});}});
 const body=el();body.append=e=>{if(e.id)els.set(e.id,e)};body.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
 els.set('cv',canvas);const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX=new Proxy({stop:noop,burst:noop},{get:(x,k)=>x[k]||noop});
 const queryAll=sel=>{const h=get('screen').innerHTML,m=get('modal').innerHTML;if(sel==='.dx:not(.no)'){dx=new Map();return [...h.matchAll(/<div class="dx" data-k="([^"]+)"/g)].map(a=>{const e=el();e.dataset.k=a[1];dx.set(a[1],e);return e;});}if(sel==='#modal [data-slot]:not(:disabled)'){slots=new Map();return [...m.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(a=>!a[0].includes('disabled')).map(a=>{const e=el();e.dataset.slot=a[1];slots.set(a[1],e);return e;});}return [];};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:queryAll,addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){if(failWrites&&k.endsWith(".run")||failAt(k,v))throw Error("quota");writes.push(k);mem.set(k,v)},removeItem(k){if(failWrites&&k.endsWith(".run")||failAt(k,null))throw Error("quota");writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8').replace('return {pause, title, map,','return {dexTabs, pause, title, map,'),ctx);
 const {UI,Battle}=ctx.__g;return{UI,Battle,mem,writes,canvas,events,get,screen:()=>get('screen').innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),change:(k,v)=>get(k).onchange({target:{value:String(v)}}),snapshot:()=>clone([...mem]),classes,detail:k=>dx.get(k)?.click(),slot:n=>{get('saveSelect').click();slots.get(String(n))?.click();}};
}
async function ready(b){for(let i=0;i<1000&&!b.Battle.B?.ready;i++)await new Promise(r=>setTimeout(r,4));assert(b.Battle.B?.ready,'actual lab Battle.start completed');b.Battle.B.manual=true;return b.Battle.B;}
function ticks(b,n){for(let i=0;i<n&&b.Battle.B;i++)b.Battle.tick(1/60);}



(async()=>{
 let b=boot(false);
 // Generic anomalies and ordinary bosses never get the rematch action.
 b.UI.dex(1,'rare');b.detail(Object.values(D.RARE)[0].img);assert(!b.modal().includes('dexRareRematch'));
 b.UI.dex(2,'forest');b.detail(D.BL.forest[0][0].img);assert(!b.modal().includes('dexRareRematch'));b.click('mClose');
 const first=D.BOSS_RARE[0],locked=first.img;
 // A merely cleared course or unlocked general dex cannot reveal unknown bosses.
 const lockedMem=new Map(b.mem);const m=JSON.parse(lockedMem.get('mahoudama.meta'));delete m.z[locked];lockedMem.set('mahoudama.meta',JSON.stringify(m));
 let l=boot(false,lockedMem);l.UI.dex(2,'rare');assert(!l.screen().includes('data-k="'+locked+'"'));l.detail(locked);assert(!l.modal().includes('dexRareRematch'));
 // Enter from actual production dex detail, carrying current build only in a clone.
 b.UI.dex(2,'rare');b.detail(first.img);assert.match(b.modal(),/dexRareRematch/);
 const saved=b.snapshot(),oldRun=clone(b.UI.run),oldMeta=clone(b.UI.meta),w=b.writes.length;
 b.click('dexRareRematch');assert.match(b.screen(),/今の冒険の装備/);assert.match(b.screen(),/鍵や金貨は不要/);
 b.click('practiceStart');let B=await ready(b);
 assert.equal(B.rareBoss,first.id);assert.equal(B.bossKey,first.img);assert.equal(B.kind,'boss');assert.equal(B.depth,3);assert.equal(B.rareBgm,first.bgm);
 assert.notEqual(B.run,b.UI.run);assert.deepEqual(clone(B.run.balls),oldRun.balls);assert.equal(B.run.gold,123);assert.equal(B.run.hp,B.P.maxHp);assert(!B.god);assert(!B.lab);assert(B.o.practice);
 // Mutate working clone only and actually lose (no award callback).
 ticks(b,300);assert(B.boss&&B.state==='play');B.run.items=[];B.run.gold=1;B.p.shield=false;B.p.ward=0;B.p.inv=0;B.run.arts=[];b.Battle.damage(1e6);ticks(b,300);
 assert.match(b.screen(),/再戦・敗北/);assert(!b.Battle.B);assert.deepEqual(clone(b.UI.run),oldRun);assert.deepEqual(clone(b.UI.meta),oldMeta);assert.deepEqual(b.snapshot(),saved);
 b.click('practiceRetry');B=await ready(b);assert.equal(B.run.gold,123);assert.equal(B.run.items.length,1);
 // Every retry starts fresh, and can return during normal and intro states.
 b.click('btnPause');assert.match(b.modal(),/再戦・一時停止/);b.click('practiceRetry');B=await ready(b);assert(B.bossKey===first.img);
 b.click('btnPause');b.click('practiceLeave');assert.match(b.modal(),/dexRareRematch/);assert(!b.Battle.B);
 assert.deepEqual(clone(b.UI.run),oldRun);assert.deepEqual(clone(b.UI.meta),oldMeta);assert.deepEqual(b.snapshot(),saved);assert.equal(b.writes.length,w);
 // Use actual encounter and genuine victory, including mandatory multi-stage boss logic elsewhere.
 // Choose night hunter (single boss) and defeat it with real damage.
 b.detail(D.BOSS_RARE[2].img);b.click('dexRareRematch');b.change('practiceMode','preset');b.change('practiceChar','goggle');b.click('practiceStart');B=await ready(b);assert.equal(B.rareBoss,D.BOSS_RARE[2].id);assert.equal(B.run.char,'goggle');assert.equal(B.run.balls.length,6);assert(B.P.maxHp>=100);assert.equal(B.run.bomb,D.initialBomb('goggle'));
 ticks(b,300);assert(B.boss&&B.state==='play');B.boss.gOff=B.t+1000;B.boss.under=false;
 b.Battle.hurt(B.boss,1e8,{dot:true,src:B.slots[0].s.stat});ticks(b,360);assert.match(b.screen(),/再戦・勝利/);assert(!b.Battle.B);b.click('practiceRetry');B=await ready(b);assert.equal(B.rareBoss,D.BOSS_RARE[2].id);b.click('btnPause');b.click('practiceLeave');
 assert.deepEqual(b.snapshot(),saved);assert.deepEqual(clone(b.UI.run),oldRun);assert.deepEqual(clone(b.UI.meta),oldMeta);assert.equal(b.writes.length,w);
 // Every one of the four encounter-specific keys launches its actual boss and normal moves.
 for(const q of D.BOSS_RARE.slice(1)){
   b.detail(q.img);b.click('dexRareRematch');b.click('practiceStart');B=await ready(b);ticks(b,300);assert.equal(B.boss.big.id,q.id);assert.equal(B.rareBgm,q.bgm);assert(!B.lab);b.click('btnPause');b.click('practiceLeave');
 }
 assert.deepEqual(b.snapshot(),saved);assert.equal(b.writes.length,w);
 // No active adventure: the normal title still enables repeatable combat with unlocked character preset.
 const empty=new Map(b.mem);empty.delete('mahoudama.run');const m2=JSON.parse(empty.get('mahoudama.meta'));delete m2.c.w_space;delete m2.c.w_mirror;delete m2.c.w_overworld;empty.set('mahoudama.meta',JSON.stringify(m2));
 b=boot(false,empty);b.UI.dex(2,'rare');b.detail(D.BOSS_RARE[1].img);const snap=b.snapshot(),writes=b.writes.length;
 b.click('dexRareRematch');assert(!b.screen().includes('practiceMode'));assert.match(b.screen(),/practiceChar/);assert(!b.screen().includes('value="ion"'));assert(!b.screen().includes('value="curse"'));b.click('practiceStart');B=await ready(b);assert.equal(B.run.balls.length,6);assert.equal(b.UI.run,null);b.click('btnPause');b.click('practiceLeave');assert.deepEqual(b.snapshot(),snap);assert.equal(b.writes.length,writes);
 // Cancel during asset load, refresh: no practice state is persisted.
 b.detail(D.BOSS_RARE[3].img);b.click('dexRareRematch');b.click('practiceStart');b.click('practiceCancel');await new Promise(r=>setTimeout(r,50));assert(!b.Battle.B);assert.deepEqual(b.snapshot(),snap);
 b=boot(false,b.mem);assert.equal(b.UI.run,null);assert(!b.screen().includes('practiceRetry'));
 console.log('PASS production dex rematch access only for encountered four, actual boss mechanics, copied build, full-health preset, real loss/win, retry/exit/cancel/reload, zero run/meta/settings/localStorage writes across slots');
})().catch(e=>{console.error(e);process.exitCode=1;});

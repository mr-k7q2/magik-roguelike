'use strict';
// Actual UI and Battle: fourth-layer registration/route, no production boss placeholders.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const base=path.resolve(__dirname,'../docs'),native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,noop=()=>{},grad={addColorStop:noop,setTransform:noop};
const clone=x=>JSON.parse(JSON.stringify(x));
let failWrites=false;
const baseline=D.COURSES.flatMap(c=>[1,2,3].map(l=>JSON.stringify(C.makeMap(169,l,c.id))));
function boot(dev,stored){
 const mem=stored||new Map();if(!stored)for(const prefix of ['mahoudama.','mahoudama.dev.']){
  const r=C.newRun('cave',6621);r.char='yuki';r.balls=[C.mk('ice',3)];r.phase='map';r.hp=51;
  mem.set(prefix+'run',JSON.stringify(r));mem.set(prefix+'meta',JSON.stringify({c:{w_forest:1,w_cave:1},tut:true,z:{b_fire:1},zn:['b_fire'],snd:{bgm_title:1},perks:[]}));mem.set(prefix+'set',JSON.stringify({sound:true,music:true,auto:true}));
  mem.set(prefix+'slot2.run',JSON.stringify({...r,seed:801}));mem.set(prefix+'slot2.meta',JSON.stringify({c:{kill:51}}));
 }
 const els=new Map(),events=new Map(),classes=new Set(),writes=[];let dx=new Map(),slots=new Map(),nodes=new Map();
 const mockCtx=new Proxy({globalAlpha:1},{get:(o,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k in o?o[k]:noop});
 const canvas=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};canvas.addEventListener=noop;canvas.style={};
 const el=()=>({innerHTML:'',hidden:false,scrollTop:0,style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener(k,f){this['ev_'+k]=f},querySelector:()=>null,querySelectorAll:()=>[],append:noop,remove:noop,getContext:()=>mockCtx,click(){if(this.onclick)this.onclick({target:this});else if(this.ev_click)this.ev_click({target:this});}});
 const mapScroll={scrollTop:0,clientHeight:400};
 const body=el();body.append=e=>{if(e.id)els.set(e.id,e)};body.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
 els.set('cv',canvas);const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());const e=els.get(k);if(k==='screen'){e.firstChild??=el();e.querySelector=q=>q==='.mapscroll'?mapScroll:null;}return e};
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX=new Proxy({stop:noop,burst:noop},{get:(x,k)=>x[k]||noop});
 const queryAll=sel=>{const h=get('screen').innerHTML,m=get('modal').innerHTML;if(sel==='.nd.can'){nodes=new Map();return [...h.matchAll(/<button class="nd [^"]*\bcan\b[^"]*" data-n="([^"]+)"/g)].map(a=>{const e=el();e.dataset.n=a[1];nodes.set(a[1],e);return e;});}if(sel==='.dx:not(.no)'){dx=new Map();return [...h.matchAll(/<div class="dx" data-k="([^"]+)"/g)].map(a=>{const e=el();e.dataset.k=a[1];dx.set(a[1],e);return e;});}if(sel==='#modal [data-slot]:not(:disabled)'){slots=new Map();return [...m.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(a=>!a[0].includes('disabled')).map(a=>{const e=el();e.dataset.slot=a[1];slots.set(a[1],e);return e;});}return [];};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:queryAll,addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){if(failWrites&&k.endsWith(".run"))throw Error("quota");writes.push(k);mem.set(k,v)},removeItem(k){if(failWrites&&k.endsWith(".run"))throw Error("quota");writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8'),ctx);
 const {UI,Battle}=ctx.__g;return{UI,Battle,mem,writes,canvas,events,get,screen:()=>get('screen').innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),change:(k,v)=>get(k).onchange({target:{value:String(v)}}),snapshot:()=>clone([...mem]),classes,detail:k=>dx.get(k)?.click(),slot:n=>{get('saveSelect').click();slots.get(String(n))?.click();},node:k=>{assert(nodes.has(k),'visible accessible map node '+k);nodes.get(k).click();},can:()=>[...nodes.keys()]};
}
async function ready(b){for(let i=0;i<1000&&!b.Battle.B?.ready;i++)await new Promise(r=>setTimeout(r,4));assert(b.Battle.B?.ready,'actual lab Battle.start completed');b.Battle.B.manual=true;return b.Battle.B;}
function ticks(b,n){for(let i=0;i<n&&b.Battle.B;i++)b.Battle.tick(1/60);}



const bossId=r=>r.map.flat().find(n=>n.type==='boss').id;
const run3=(hard=false)=>{const r=C.newRun('overworld',400,hard);r.layer=3;r.map=C.makeMap(r.seed,3,r.course);r.balls=[C.mk('fire',3)];r.hp=40;r.gold=137;r.char='';r.phase='map';r.perkSnapshot={};r.pos='final-shop';r.path=['final-shop'];r.past=20;return r;};
delete D.NORMAL_FINAL_BOSSES.overworld;delete D.HARD_FINAL_BOSSES.overworld;
const normal={...D.BL.overworld[2][0],id:'test_mentor',name:'TEST MENTOR',img:'hero_ion_young',gim:'armor',gims:['armor'],past:{img:'hero_ion_young',diary:'テストの旧姿'},phase2:{img:'hero_hoshi',pats:['ring'],gim:'regen',hp:.65,sp:{t:'nova',name:'TEST SECOND'}}};
const hard={...D.BL.overworld[2][1],id:'test_threat',name:'TEST THREAT',img:'hero_ion',gim:'armor',gims:['armor']};
const old=run3();old.node='boss';old.phase='node';old.rewindCheckpoint=C.rewindCheckpoint(old,7,-1);old.rewindCheckpoint.bossKey=D.BL.overworld[2][0].img;old.rewindPending={win:false,boss:true,bossKey:old.rewindCheckpoint.bossKey};
D.NORMAL_FINAL_BOSSES.overworld=normal;assert.equal(C.finalLayer('overworld'),3,'one missing finale must never activate an unfinished fourth floor');D.HARD_FINAL_BOSSES.overworld=hard;
assert.equal(C.finalLayer('overworld'),4);for(const c of D.COURSES.filter(c=>c.id!=='overworld'))assert.equal(C.finalLayer(c.id),3);assert.deepEqual(D.COURSES.flatMap(c=>[1,2,3].map(l=>JSON.stringify(C.makeMap(169,l,c.id)))),baseline);
assert(C.upgradeMap(old));assert.equal(C.finalLayer(old),3);assert(C.rewindLoss(old,old.rewindPending));const restored=C.restoreRewind(old);assert.equal(C.finalLayer(restored),3);assert(restored.rewindUsed);
const go4=C.makeMap(77,4,'overworld');assert.deepEqual(go4.map(row=>row.map(n=>n.type)),[['rest'],['shop'],['workshop'],['boss']]);assert.deepEqual(go4.map(row=>row[0].next),[['prep-shop'],['prep-workshop'],['boss'],[]]);
// Migration of any previous preparation choice preserves visited/current room and inventory.
const oldPrep=()=>[[{id:'prep-rest',r:0,c:0,type:'rest',next:['boss']},{id:'prep-shop',r:0,c:2,type:'shop',next:['boss']},{id:'prep-workshop',r:0,c:4,type:'workshop',next:['boss']}],[{id:'boss',r:1,c:2,type:'boss',next:[]}]];
for(const id of ['prep-rest','prep-shop','prep-workshop']){
 const r=run3();r.layer=4;r.map=oldPrep();r.path=[id];r.pos=id;r.gold=91;r.hp=17;r.st={sold:['art0']};
 assert(C.upgradeMap(r));assert.equal(r.map[0][0].id,id);assert.equal(r.map.length,4);assert.equal(r.gold,91);assert.equal(r.hp,17);assert.deepEqual(r.st,{sold:['art0']});assert.deepEqual(r.path,[id]);assert.notEqual(C.choices(r)[0],'boss');assert(!C.upgradeMap(r));
 const pending=run3();pending.layer=4;pending.map=oldPrep();pending.path=[];pending.pos=null;pending.node=id;pending.phase='node';pending.st={sold:['art0']};assert(C.upgradeMap(pending));assert.deepEqual(C.choices(pending),[id]);assert.deepEqual(pending.st,{sold:['art0']});
}
const oldFight=run3();oldFight.layer=4;oldFight.map=oldPrep();oldFight.path=['prep-workshop'];oldFight.pos='prep-workshop';oldFight.node='boss';oldFight.phase='node';assert(!C.upgradeMap(oldFight));assert.equal(C.totalRooms(oldFight),33);
async function killBoss(b){const B=b.Battle.B;B.god=true;B.boss.gOff=B.t+20;b.Battle.hurt(B.boss,1e12,{dot:true,src:C.ballStat(B.run.balls[0])});ticks(b,240);}
(async()=>{
 for(const mode of [false,true]){
  for(const roll of [.1,.9])assert(D.BL.overworld[2].includes(D.pickBoss('overworld',3,roll,.1,-1,mode)));
  assert.strictEqual(D.pickBoss('overworld',4,.9,.1,-1,mode),mode?hard:normal);
  let b=boot(false);const r=run3(mode);if(mode)r.ascension=['hp'];b.UI.run=r;const initialClear=b.UI.meta.c.w_overworld||0,initialAsc=b.UI.meta.c.asc_overworld||0;
  b.UI.enter(bossId(r));let B=await ready(b);ticks(b,240);assert(D.BL.overworld[2].includes(B.boss.big));assert(!r.rewindCheckpoint);const sc=B.sc,dmg=B.dmg,hp=B.hp;
  if(!mode)failWrites=true;await killBoss(b);if(!mode){assert.match(b.screen(),/保存を再試行/);const retained=b.UI.run.gold;failWrites=false;b.click('outcomeSaveRetry');assert.equal(b.UI.run.gold,retained);}assert(!b.Battle.active);if(mode){assert.equal(b.UI.run.layer,3);assert.match(b.screen(),/呪いが宿った/);const q=C.bossHexChoices(b.UI.run);assert.equal(q.length,3);assert.equal(new Set(q).size,3);assert(!C.chooseBossHex(b.UI.run,null));const gold=b.UI.run.gold;assert(!b.UI.run.reward.cards);b=boot(false,b.mem);b.click('go');assert.deepEqual(C.bossHexChoices(b.UI.run),q);b.click('hexChoice1');assert.deepEqual(C.hexes(b.UI.run),[q[1]]);assert.equal(b.UI.run.gold,gold);}assert.equal(b.UI.run.layer,4);assert.equal(b.UI.run.hp,hp);assert.equal(b.UI.meta.c.w_overworld||0,initialClear);assert.equal(b.UI.meta.c.asc_overworld||0,initialAsc);assert(!C.charUnlocked(b.UI.meta,'ion'));assert.equal(b.UI.meta.c.boss_overworld_3,1);
  assert.match(b.screen(),/第4層/);assert.doesNotMatch(b.screen(),/最後の戦いへ|休憩・ショップ・魔法工房を経て進む/);assert.equal(C.totalRooms(b.UI.run),35);assert(!b.UI.run.reward);const carried=b.UI.run.gold;assert(carried>137);
  b=boot(false,b.mem);assert.equal(b.UI.run.layer,4);assert.equal(b.UI.run.gold,carried);b.click('go');assert.match(b.screen(),/第4層/);assert.deepEqual(b.can(),['prep-rest']);
  b.node('prep-rest');assert.match(b.screen(),/休憩/);b.click(mode?'prepSkip':'a');assert.equal(b.UI.run.path.length,1);assert(b.UI.run.hp>=hp);b.click('nx');assert.deepEqual(b.can(),['prep-shop']);const after=b.UI.run.hp;b.UI.enter('boss');assert.equal(b.UI.run.hp,after);assert.equal(b.UI.run.path.length,1);
  b.node('prep-shop');assert.match(b.screen(),/ショップ/);const stock=clone(b.UI.run.st.cs);b=boot(false,b.mem);b.click('go');assert.match(b.screen(),/ショップ/);assert.deepEqual(clone(b.UI.run.st.cs),stock);b.click('nx');assert.deepEqual(b.can(),['prep-workshop']);b.node('prep-workshop');assert.match(b.screen(),/魔法工房/);b.click('nx');assert.deepEqual(b.can(),['boss']);assert.deepEqual(clone(b.UI.run.path),['prep-rest','prep-shop','prep-workshop']);
  b.node('boss');B=await ready(b);ticks(b,240);assert.strictEqual(B.boss.big,mode?hard:normal);assert.equal(B.depth,4);assert.equal(B.li,2);assert(Math.abs(B.sc-sc)<1e-6&&Math.abs(B.dmg-dmg)<1e-6,'short map must not reduce boss scaling');assert(b.UI.run.rewindCheckpoint);
  if(!mode){
    assert.equal(B.phaseIndex,1);assert.equal(b.get('bossSecond').hidden,false);
    const hp0=B.hp,gold0=B.run.gold,bombs0=B.bombs_left,kills0=B.kills,weaponKills0=Object.values(B.weaponStats).reduce((n,q)=>n+(q.kills||0),0),pre=clone(B.run.rewindCheckpoint);
    B.eb.push({x:B.p.x,y:B.p.y});B.hz.push({x:B.p.x,y:B.p.y});B.rw=[{age:0}];B.grw.push({x:2,y:2});B.warn.push({x:2,y:2});B.later.push({t:B.t+.1,f:()=>{throw Error('old phase callback survived')}});
    B.boss.gOff=B.t+30;b.Battle.hurt(B.boss,1e12,{dot:true,src:C.ballStat(B.run.balls[0])});
    assert.equal(B.state,'phaseChange');assert(!C.bossPastUnlocked(b.UI.meta,normal.img));assert.equal(b.UI.meta.c.w_overworld||0,initialClear);assert.equal(B.kills,kills0);assert.equal(Object.values(B.weaponStats).reduce((n,q)=>n+(q.kills||0),0),weaponKills0);assert.equal(B.hp,hp0);assert.equal(B.run.gold,gold0);assert.equal(B.bombs_left,bombs0);assert.deepEqual(clone(B.run.rewindCheckpoint),pre);assert.equal(b.get('bossMask').style.width,'62%');
    for(const k of ['eb','hz','rw','grw','warn','bombs','balls','eggs'])assert.equal(B[k].length,0,k);
    ticks(b,60);assert.equal(B.state,'phaseChange');b.Battle.draw();assert.equal(B.hp,hp0);ticks(b,60);assert.equal(B.state,'play');assert.equal(B.phaseIndex,2);assert.equal(B.boss.img,'hero_hoshi');assert.equal(B.boss.big.name,normal.name);assert.equal(B.boss.gim,'regen');assert.deepEqual(clone(B.boss.big.pats),['ring']);assert.equal(B.boss.sp.name,'TEST SECOND');assert.equal(B.bossKey,normal.img);assert(B.boss.hp>0);assert.equal(B.boss.hp,B.boss.max);assert.equal(B.hp,hp0);
    b.Battle.force(false);ticks(b,120);assert.match(b.screen(),/時を戻す/);assert(!C.bossPastUnlocked(b.UI.meta,normal.img));b.click('rewindYes');b.click('rewindFight');B=await ready(b);B.god=true;ticks(b,240);assert.equal(B.phaseIndex,1);assert.equal(B.boss.img,normal.img);assert(b.UI.run.rewindUsed);assert.equal(B.run.gold,gold0);
    await killBoss(b);assert(B.phaseIndex===2&&B.state==='play');assert(!C.bossPastUnlocked(b.UI.meta,normal.img));assert.equal(b.UI.meta.c.w_overworld||0,initialClear);
  }
  if(mode){assert(!B.phase2Def);b.Battle.force(false);ticks(b,120);assert.match(b.screen(),/時を戻す/);b.click('rewindYes');b.click('rewindFight');B=await ready(b);B.god=true;ticks(b,240);assert.strictEqual(B.boss.big,hard);}
  await killBoss(b);assert(!b.Battle.active);assert.equal(b.UI.run,null);assert.equal(b.UI.meta.c.w_overworld,initialClear+1);assert.equal(b.UI.meta.c.boss_overworld_4,1);assert(C.charUnlocked(b.UI.meta,'ion'));if(!mode)assert(C.bossPastUnlocked(b.UI.meta,normal.img));assert.equal(b.UI.meta.c.h_overworld||0,mode?1:0);assert.equal(b.UI.meta.c.asc_overworld||0,initialAsc+(mode?1:0));
 }
 // Apex final boss keeps all late-floor mechanics and finite scale; 4F nonboss entry rejects before allocating a battle.
 let b=boot(false);const r=run3(true);r.layer=4;r.map=C.makeMap(r.seed,4,'overworld');r.pos='prep-workshop';r.path=['prep-rest','prep-shop','prep-workshop'];r.ascension=D.ASCENSION.map(q=>q.id);b.UI.run=r;b.UI.enter('boss');const B=await ready(b);B.god=true;ticks(b,240);assert(B.apex&&B.depth===4&&B.li===2&&Number.isFinite(B.sc)&&Number.isFinite(B.dmg));assert(C.ascPts(r.ascension)>=30);assert(!b.UI.meta.c.asc_overworld_30hard);B.boss.apexPassed=99;await killBoss(b);assert.equal(b.UI.meta.c.asc_overworld_30hard,1);
 b=boot(true);const labRun=run3();labRun.layer=4;labRun.map=C.makeMap(labRun.seed,4,'overworld');
 const before=b.snapshot();b.click('labEntry');b.change('labCo','overworld');b.change('labLayer',4);assert.match(b.screen(),/第二形態から/);b.change('labPhase',2);b.click('labStart');
 const lb=await ready(b);lb.god=true;ticks(b,240);assert.equal(lb.phaseIndex,2);assert.equal(lb.boss.img,'hero_hoshi');assert.equal(lb.bossKey,normal.img);b.click('btnPause');b.click('labLeave');assert.deepEqual(b.snapshot(),before);
 assert(!D.bossPool('forest',4).length);assert(!D.elitePool('overworld',4).length);
 console.log('PASS Overworld 4F feature gate, legacy rewind, 3F ordinary boss -> all three prep rooms -> fixed normal/hard 4F, reload, clear/unlock and 4F rewind, apex scale');
})().catch(e=>{console.error(e);process.exitCode=1});

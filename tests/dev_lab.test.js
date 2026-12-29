'use strict';
// Real UI entrypoint and actual battle engine, with headless DOM/canvas; optional native Canvas for render proof.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const base=path.resolve(__dirname,'../docs'),native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,noop=()=>{},grad={addColorStop:noop,setTransform:noop};
const clone=x=>JSON.parse(JSON.stringify(x));
function boot(dev){
 const mem=new Map();for(const prefix of ['mahoudama.','mahoudama.dev.']){
  const r=C.newRun('cave',6621);r.char='yuki';r.balls=[C.mk('ice',3)];r.phase='map';r.hp=51;
  mem.set(prefix+'run',JSON.stringify(r));mem.set(prefix+'meta',JSON.stringify({c:{w_forest:1,w_cave:1},tut:true,z:{b_fire:1},zn:['b_fire'],snd:{bgm_title:1},perks:[]}));mem.set(prefix+'set',JSON.stringify({sound:true,music:true,auto:true}));
  mem.set(prefix+'slot2.run',JSON.stringify({...r,seed:801}));mem.set(prefix+'slot2.meta',JSON.stringify({c:{kill:51}}));
 }
 const els=new Map(),events=new Map(),classes=new Set(),writes=[];
 const mockCtx=new Proxy({globalAlpha:1},{get:(o,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k in o?o[k]:noop});
 const canvas=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};canvas.addEventListener=noop;canvas.style={};
 const el=()=>({innerHTML:'',hidden:false,scrollTop:0,style:{setProperty:noop},dataset:{},classList:{values:new Set(),add(k){this.values.add(k)},remove(k){this.values.delete(k)},toggle(k,v){v?this.values.add(k):this.values.delete(k)},contains(k){return this.values.has(k)}},addEventListener(k,f){this['ev_'+k]=f},querySelector:()=>null,querySelectorAll:()=>[],append:noop,remove:noop,getContext:()=>mockCtx,click(){if(this.onclick)this.onclick({target:this});else if(this.ev_click)this.ev_click({target:this});}});
 const body=el();body.append=e=>{if(e.id)els.set(e.id,e)};body.classList={add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)};
 els.set('cv',canvas);const get=k=>{if(k==='cast')return null;if(!els.has(k))els.set(k,el());return els.get(k)};
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX={stop:noop,burst:noop};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){writes.push(k);mem.set(k,v)},removeItem(k){writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8'),ctx);
 const {UI,Battle}=ctx.__g;return{UI,Battle,mem,writes,canvas,events,get,screen:()=>get('screen').innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),change:(k,v)=>get(k).onchange({target:{value:String(v)}}),snapshot:()=>clone([...mem]),classes};
}
async function ready(b){for(let i=0;i<1000&&!b.Battle.B?.ready;i++)await new Promise(r=>setTimeout(r,4));assert(b.Battle.B?.ready,'actual lab Battle.start completed');b.Battle.B.manual=true;return b.Battle.B;}
function ticks(b,n){for(let i=0;i<n&&b.Battle.B;i++)b.Battle.tick(1/60);}
(async()=>{
 let b=boot(false);assert(!b.screen().includes('id="labEntry"'),'production title hides lab');assert(!b.get('devBtn').onclick,'no dev menu in production');
 b=boot(true);const initial=b.snapshot(),initialRun=clone(b.UI.run),initialMeta=clone(b.UI.meta),initialSettings=clone(b.UI.set),writes=b.writes.length;
 assert(b.screen().includes('id="labEntry"'));b.click('labEntry');assert.match(b.screen(),/実験室/);assert.match(b.screen(),/卵/);
 // Dedicated bomb panel appears first; selects all bombs including exclusive variants and uses the real pointer button.
 assert(b.screen().indexOf('爆弾の実験')<b.screen().indexOf('玉の構成'));for(const q of Object.values(D.BOMBS))assert(b.screen().includes(q.name));assert.match(b.screen(),/無制限/);
 for(const k of Object.keys(D.BOMBS)){b.change('labBomb',k);assert(b.screen().includes(D.assetUrl('bo_'+k)),'real lab preview for '+k);}
 b.change('labBomb','ice');b.change('labBombCount','1');b.change('labTarget','dummy');b.change('labCount',1);b.change('labHp',5000);b.click('labStart');let bombB=await ready(b);ticks(b,180);const dummy=bombB.en[0];bombB.p.x=dummy.x;bombB.p.y=dummy.y;assert.equal(bombB.bombs_left,1);const tapBomb=()=>b.get('btnBomb').ev_pointerdown({preventDefault:noop,stopPropagation:noop});tapBomb();assert.equal(bombB.bombs[0].type,'ice');assert.equal(bombB.bombs_left,0);tapBomb();assert.equal(bombB.bombs.length,1);ticks(b,90);assert(dummy.hp<dummy.max);assert.equal(bombB.statBombs,1);b.click('btnPause');b.click('labConfigure');
 b.change('labBomb','hole');b.change('labBombCount','unlimited');b.click('labStart');bombB=await ready(b);ticks(b,180);assert.equal(b.get('bombNum').textContent,'∞');assert(bombB.labUnlimitedBombs);for(let i=0;i<16;i++)tapBomb();assert.equal(bombB.bombs.length,12);assert.equal(bombB.bombs_left,10);ticks(b,160);tapBomb();assert(bombB.statBombs>=13);assert.equal(b.get('bombNum').textContent,'∞');b.click('btnPause');b.click('labConfigure');b.click('labExit');b.click('labEntry');
b.change('labMode','basic');b.change('labChar','ion');b.change('labLv',1);b.change('labBase','egg');b.change('labLv',1);b.change('labFormRank',3);assert.match(b.screen(),/卵/);b.change('labTarget','dummy');b.change('labCount',1);b.change('labHp',5000);b.change('labAuto',0);b.click('labStart');let eggB=await ready(b);assert.equal(eggB.run.char,'ion');assert.equal(eggB.run.balls[0].lv,1);assert.equal(eggB.slots[0].s.form,'egg');assert.equal(eggB.slots[0].s.formRank,3);ticks(b,180);const eggTarget=eggB.en[0];eggB.aim=Math.atan2(eggTarget.y-eggB.p.y,eggTarget.x-eggB.p.x);eggB.q=[eggB.slots[0]];eggB.qT=0;ticks(b,120);assert(eggB.eggs.some(q=>q.host===eggTarget));b.click('btnPause');b.click('labConfigure');b.click('labExit');b.click('labEntry');assert.match(b.screen(),/本編・図鑑・実績・セーブ/);
 // First slot a secret level-10 shockwave. Second slot a named evolution with an additional color.
 b.change('labMode','secret');b.change('labJ','rootquake');b.change('labLv',10);b.change('labFormRank',3);assert.match(b.screen(),/根脈の地鳴り/);assert.match(b.screen(),/140%/);
 b.click('labAdd');b.change('labMode','evo');b.change('labEvo',0);b.change('labLv',7);b.change('labColor0','wind');
 b.change('labTarget','dummy');b.change('labCount',3);b.change('labHp',5000);b.change('labAuto',0);b.change('labGod',1);b.click('labStart');let B=await ready(b);
 assert.notEqual(B.run,b.UI.run);assert.equal(B.run.balls.length,2);assert.equal(B.run.balls[0].lv,10);assert.equal(C.formRank(B.run.balls[0]),3);assert.equal(C.jackpotKey(B.run.balls[0]),'jackpot_rootquake');assert.equal(B.run.balls[1].lv,7);assert(C.els(B.run.balls[1]).includes('wind'));assert.equal(B.slots[0].s.form,'quake');assert.equal(B.slots[0].s.formRank,3);assert.equal(B.slots[0].s.rangeScale,1.4);assert.equal(B.small.length,0);assert(B.god);
 ticks(b,180);assert.equal(B.en.length,3);assert(B.en.every(e=>e.labDummy&&e.hp===5000));assert(B.m.slice(1,-1).every(row=>row.slice(1,-1).every(v=>v===0)));
 // Aim the actual slot at the central dummy, using actual engine input via launch queue.
 const t=B.en[1];B.aim=Math.atan2(t.y-B.p.y,t.x-B.p.x);B.q=[B.slots[0]];B.qT=0;ticks(b,120);assert(B.en.some(e=>e.hp<e.max),'actual attack damaged dummy');assert.equal(B.eb.length,0);if(native&&process.env.OUT){fs.mkdirSync(process.env.OUT,{recursive:true});b.Battle.draw();fs.writeFileSync(path.join(process.env.OUT,'lab-combat.png'),b.canvas.toBuffer('image/png'));}
 // No seen/achievement/music writes; pause and test identical conditions, then show result.
 b.click('btnPause');assert.match(b.modal(),/実験室・一時停止/);assert(b.Battle.paused);b.click('labRetry');B=await ready(b);assert.equal(B.run.balls[0].lv,10);ticks(b,180);assert(B.en.every(e=>e.hp===e.max));
 b.click('btnPause');b.click('labFinish');assert.match(b.screen(),/実験結果/);assert(!b.Battle.active);
 b.click('labConfigure');assert.match(b.screen(),/根脈の地鳴り/);
 // Edit actual elite encounter; no random rare substitutions; then run an ultimate orb selection.
 b.click('labSlot0');b.change('labMode','ult');b.change('labEvo',0);b.change('labLv',1);b.change('labTarget','elite');b.change('labEnemy',1);b.change('labWalls',0);b.click('labStart');B=await ready(b);assert.equal(B.run.balls[0].lv,1);assert(B.run.balls[0].e2!=null);assert.equal(B.title,D.elitePool(B.co.id,1)[1].name);assert.equal(B.kind,'elite');
 ticks(b,180);b.click('btnPause');b.click('labConfigure');
 // Exact live ordinary enemy selection and normal victory callback must not advance adventure.
 b.change('labTarget','normal');b.change('labEnemy','shot');b.change('labCount',2);b.click('labStart');B=await ready(b);ticks(b,180);assert.equal(B.en.length,2);assert(B.en.every(e=>e.k==='shot'&&!e.labDummy));b.Battle.force(true);ticks(b,150);assert.match(b.screen(),/実験結果/);assert(!b.Battle.active);
 b.click('labConfigure');b.change('labTarget','boss');b.change('labEnemy',1);b.click('labStart');B=await ready(b);assert.equal(B.title,D.bossPool(B.co.id,1)[1].name);ticks(b,180);b.click('btnPause');b.click('labLeave');assert.match(b.screen(),/続きから/);assert(!b.Battle.active);assert.deepEqual(clone(b.UI.run),initialRun);assert.deepEqual(clone(b.UI.meta),initialMeta);assert.deepEqual(clone(b.UI.set),initialSettings);assert.deepEqual(b.snapshot(),initial);assert.equal(b.writes.length,writes,'no localStorage write during lab');
 // Synthetic hard final roster, scoped exclusively to the real lab difficulty control.
 const fixture={...D.BL.overworld[2][0],id:'test_exclusive',name:'test exclusive'};
 const prior=D.HARD_FINAL_BOSSES.overworld,priorNormal=D.NORMAL_FINAL_BOSSES.overworld;D.HARD_FINAL_BOSSES.overworld=fixture;D.NORMAL_FINAL_BOSSES.overworld={...D.BL.overworld[2][1],name:'test normal finale'};
 b.click('labEntry');b.change('labCo','overworld');b.change('labLayer',4);b.change('labTarget','boss');
 assert(!b.screen().includes(fixture.name));b.change('labHard',1);assert(b.screen().includes(fixture.name));b.change('labEnemy',D.bossPool('overworld',4,true).indexOf(fixture));b.click('labStart');B=await ready(b);
 assert.equal(B.run.hard,true);assert.equal(B.title,fixture.name);ticks(b,180);assert.strictEqual(B.boss.big,fixture);
 b.click('btnPause');b.click('labConfigure');b.change('labHard',0);assert(!b.screen().includes(fixture.name));b.click('labExit');assert.deepEqual(b.snapshot(),initial);
 if(prior)D.HARD_FINAL_BOSSES.overworld=prior;else delete D.HARD_FINAL_BOSSES.overworld;if(priorNormal)D.NORMAL_FINAL_BOSSES.overworld=priorNormal;else delete D.NORMAL_FINAL_BOSSES.overworld;
 // User-facing lab has no artificial slot ceiling; 20 actual engine slots and tray entries.
 b.click('labEntry');for(let i=1;i<20;i++)b.click('labAdd');assert.match(b.screen(),/id="labSlot19"/);assert(!/id="labAdd" disabled/.test(b.screen()));
 b.change('labTarget','dummy');b.change('labCount',1);b.change('labHp',50000);b.change('labAuto',0);b.click('labStart');B=await ready(b);
 assert.equal(B.run.balls.length,20);assert.equal(B.slots.length,20);assert.equal(C.slots(B.run),20);assert.equal((b.get('tray').innerHTML.match(/class="slot"/g)||[]).length,20);assert(b.get('tray').classList.contains('many-orbs'));assert(b.get('tray').classList.contains('wide-tray'));
 ticks(b,180);const d=B.en[0];B.aim=Math.atan2(d.y-B.p.y,d.x-B.p.x);B.q=[...B.slots];B.qT=0;ticks(b,300);assert(B.en.some(q=>q.hp<q.max),'many-slot volley hits');assert(B.slots.every(q=>Number.isFinite(q.cd)));b.click('btnPause');b.click('labConfigure');b.click('labExit');assert.deepEqual(b.snapshot(),initial);
 // DEV menu entry also works; production saved run remains separate and no lab persistent config survives exit.
 b.click('devBtn');assert.match(b.modal(),/実験室/);b.click('devLab');assert.match(b.screen(),/実験室/);b.click('labExit');assert.deepEqual(b.snapshot(),initial);
 console.log('PASS DEV lab UI entry, secret/evo/ultimate level selection, independent battle, dummy HP/attack, retry/result, exact selected elite, no persisted or in-memory run/meta/settings mutations; production gated');
})().catch(e=>{console.error(e);process.exitCode=1});

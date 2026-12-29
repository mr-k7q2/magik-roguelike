'use strict';
// Actual UI and Battle: fourth-layer registration/route, no production boss placeholders.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const base=path.resolve(__dirname,'../docs'),native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,noop=()=>{},grad={addColorStop:noop,setTransform:noop};
const clone=x=>JSON.parse(JSON.stringify(x));
let failWrites=false;
const M=D.NORMAL_FINAL_BOSSES.overworld,H=D.HARD_FINAL_BOSSES.overworld,art=[M.img,M.phase2.img,M.past.img,H.img,...M.past.images.map(q=>q.img),H.arenaImg];
assert.equal(art.length,10);assert.equal(art.at(-1),'boss_overworld_4_threat_arena');assert.equal(M.past.images.length,5);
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
 class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0]))||art.some(k=>s.startsWith('assets/'+k+'.webp')));queueMicrotask(()=>this.onload?.())}}
 const Img=native?class extends nc.Image{set src(s){const p=path.join(base,s.split('?')[0]);super.src=fs.readFileSync(fs.existsSync(p)?p:art.some(k=>s.startsWith('assets/'+k+'.webp'))?path.join(base,'assets/boss_overworld_3_0.webp'):p)}}:ImageMock;
 class Matrix{translate(){return this}scale(){return this}}
 const math=Object.create(Math);math.random=C.rng(37425);
 const SFX={vol:noop,play(k){this.heard?.(k)}},MUS={cur:null,vol:noop,heat:noop,pace:noop,stop(){this.cur=null},play(k){this.cur=k;this.heard?.(k)}},ADAPT={setVol:noop,stop:noop,feed:noop,on:false},FX=new Proxy({stop:noop,burst:noop},{get:(x,k)=>x[k]||noop});
 const queryAll=sel=>{const h=get('screen').innerHTML,m=get('modal').innerHTML;if(sel==='.nd.can'){nodes=new Map();return [...h.matchAll(/<button class="nd [^"]*\bcan\b[^"]*" data-n="([^"]+)"/g)].map(a=>{const e=el();e.dataset.n=a[1];nodes.set(a[1],e);return e;});}if(sel==='.dx:not(.no)'){dx=new Map();return [...h.matchAll(/<button class="dx" data-k="([^"]+)"/g)].map(a=>{const e=el();e.dataset.k=a[1];dx.set(a[1],e);return e;});}if(sel==='#modal [data-slot]:not(:disabled)'){slots=new Map();return [...m.matchAll(/<button class="save-slot[^"]*" data-slot="([123])"[^>]*>/g)].filter(a=>!a[0].includes('disabled')).map(a=>{const e=el();e.dataset.slot=a[1];slots.set(a[1],e);return e;});}return [];};
 const doc={getElementById:get,createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body,querySelector:()=>null,querySelectorAll:queryAll,addEventListener:noop,hidden:false,title:''};
 const ctx=vm.createContext({C,D,Math:math,SFX,MUS,ADAPT,FX,RIT:{MIRROR:'m',GROUPS:[],start:noop,enter:cb=>cb()},document:doc,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:dev?'?dev=1&debug':'?debug'},localStorage:{getItem:k=>mem.get(k)??null,setItem(k,v){if(failWrites&&k.endsWith(".run"))throw Error("quota");writes.push(k);mem.set(k,v)},removeItem(k){if(failWrites&&k.endsWith(".run"))throw Error("quota");writes.push(k);mem.delete(k)}},matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>events.set(k,f),removeEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(base,'ui.js'),'utf8'),ctx);
 const {UI,Battle}=ctx.__g;return{UI,Battle,mem,writes,canvas,events,get,resize:(w,h)=>{ctx.innerWidth=w;ctx.innerHeight=h;events.get('resize')();},screen:()=>get('screen').innerHTML,modal:()=>get('modal').innerHTML,click:k=>get(k).click(),change:(k,v)=>get(k).onchange({target:{value:String(v)}}),snapshot:()=>clone([...mem]),classes,detail:k=>dx.get(k)?.click(),slot:n=>{get('saveSelect').click();slots.get(String(n))?.click();},node:k=>{assert(nodes.has(k),'visible accessible map node '+k);nodes.get(k).click();},can:()=>[...nodes.keys()]};
}
async function ready(b){for(let i=0;i<1000&&!b.Battle.B?.ready;i++)await new Promise(r=>setTimeout(r,4));assert(b.Battle.B?.ready,'actual lab Battle.start completed');b.Battle.B.manual=true;return b.Battle.B;}
function ticks(b,n){for(let i=0;i<n&&b.Battle.B;i++)b.Battle.tick(1/60);}




const actual=art.every(k=>Object.hasOwn(D.ASSET_REVISIONS,k));
if(!actual){
 // Test ten exact asset contracts; these mock representations cannot activate the shipped game.
 assert.equal(C.finalLayer('overworld'),3);assert.equal(D.specialFinalBosses('overworld').length,0);
 for(const k of art.slice(0,-1))D.ASSET_REVISIONS[k]='test';assert.equal(C.finalLayer('overworld'),3);
 D.ASSET_REVISIONS[art.at(-1)]='test';for(const o of [M,H]){D.EN_FLAVOR[o.img]=o.diary;D.NOTE[o.img]=o.note;}
}
// Verify that every individual required asset is essential, even after release.
for(const k of art){const rev=D.ASSET_REVISIONS[k];delete D.ASSET_REVISIONS[k];assert.equal(C.finalLayer('overworld'),3,k+' missing');assert.equal(D.specialFinalBosses('overworld').length,0);D.ASSET_REVISIONS[k]=rev;}
assert.equal(C.finalLayer('overworld'),4);assert.equal(D.pickBoss('overworld',4,0,0,-1,false),M);assert.equal(D.pickBoss('overworld',4,0,0,-1,true),H);
assert.equal(D.nameScript(M.past.name).reading,D.nameScript(M.name).reading);assert.notEqual(D.nameScript(M.past.name).glyph,D.nameScript(M.name).glyph);
function run(hard=false,solo=false){const r=C.newRun('overworld',812,hard);r.layer=4;r.map=C.makeMap(r.seed,4,r.course);r.pos='prep-workshop';r.path=['prep-rest','prep-shop','prep-workshop'];r.phase='map';r.hp=65;r.balls=solo?[C.mk('fire',3)]:[C.mk('fire',3),C.mk('ice',2)];r.perkSnapshot={};return r;}
async function openFight(b,r){b.UI.run=r;b.UI.enter('boss');const B=await ready(b);B.god=true;ticks(b,220);return B;}
function cycle(b,B,keys){const e=B.boss;for(const k of keys){const P=b.Battle.PAT[k];assert(P,k);const a={k,t:0,w:P.w};P.wind?.(e,a);a.t=P.w-.05;assert(B.state==='play');P.go?.(e,a);a.t=P.w+.01;P.tick?.(e,a,1/60);for(let q=1;q<Math.ceil((P.dur||0)*60);q++){a.t=P.w+q/60;P.tick?.(e,a,1/60);}P.end?.(e,a);e.act=null;for(const z of B.hz)assert(z.warn>0&&Number.isFinite(z.dmg));B.eb=[];B.hz=[];B.fx=[];}}
(async()=>{
 let b=boot(false);const prepared=run();prepared.items=[{p:'ward'},{p:'twin'},{p:'fuse'}];for(let i=0;i<3;i++)assert(C.prepareItemBeforeBattle(prepared,0).ok);let B=await openFight(b,prepared);assert.equal(B.slots.length,3);assert.equal(B.p.ward,2);assert.equal(B.bombs_left,B.P.bombs+2);assert(!B.run.preItems);assert.equal(B.used.filter(k=>k.startsWith('use:')).length,3);assert.equal(B.boss.big,M);assert(!B.whiteArena);assert.equal(B.phaseIndex,1);cycle(b,B,[...M.pats,'sp_'+M.sp.t]);assert(!C.bossPastUnlocked(b.UI.meta,M.img));b.UI.dex(2,'overworld');b.detail(M.img);assert(!b.modal().includes(M.past.img));for(const q of M.past.images)assert(!b.modal().includes(q.img));b.click('mClose');
 B.boss.gOff=B.t+30;b.Battle.hurt(B.boss,1e12,{dot:true});assert.equal(B.state,'phaseChange');B.p.ward=1;const carriedBombs=B.bombs_left;ticks(b,110);assert.equal(B.phaseIndex,2);assert.equal(B.p.ward,1);assert.equal(B.slots.length,3);assert.equal(B.bombs_left,carriedBombs);assert.equal(B.used.filter(k=>k.startsWith('use:')).length,3);assert.equal(B.boss.img,M.phase2.img);cycle(b,B,[...M.phase2.pats,'sp_'+M.phase2.sp.t]);B.boss.gOff=B.t+30;b.Battle.hurt(B.boss,1e12,{dot:true});ticks(b,240);assert(C.bossPastUnlocked(b.UI.meta,M.img));assert.equal(b.UI.meta.c.w_overworld,1);b.UI.dex(2,'overworld');b.detail(M.img);assert.match(b.modal(),/かつての姿/);b.click('dexPast');assert(b.modal().includes(M.past.img));assert(b.modal().includes(M.past.diary));for(let i=0;i<M.past.images.length;i++){b.click('dexMemory'+(i+1));assert(b.modal().includes('aria-pressed="true"'));assert(b.modal().includes('class="dxbig'));assert(b.modal().includes(M.past.images[i].img));assert(b.modal().includes(M.past.images[i].label));}b.click('mClose');
 for(const solo of [false,true]){
 b=boot(false);B=await openFight(b,run(true,solo));assert.strictEqual(B.boss.big,H);assert.equal(B.whiteArena,H.arenaImg);assert(!B.phase2Def);cycle(b,B,[...H.pats,'sp_'+H.sp.t]);const P=b.Battle.PAT.threat_erasure,e=B.boss;
 B.p.x=e.x+1;B.p.y=e.y;B.god=false;B.hp=10000;B.p.inv=0;B.p.shield=false;B.p.ward=0;const a={k:'threat_erasure',w:P.w,t:0};P.wind(e,a);assert(!B.erased);B.p.inv=1;a.t=P.w+.05;P.tick(e,a);assert(!B.erased,'invulnerability blocks loss');B.p.inv=0;const h=B.hp,actual={...a,erased:false};P.tick(e,actual);assert(B.hp<h&&B.erased?.until-B.t===4);assert.equal(B.slots.length,solo?1:2);assert.equal(B.run.balls.length,solo?1:2);const erased=B.erased.slot,stat=B.weaponStats[erased.s.stat.key],shots=stat.shots;B.god=true;B.q=[erased];B.qT=0;erased.ready=true;erased.cd=0;ticks(b,1);assert.equal(stat.shots,shots+(solo?1:0),'solo slot may still launch; multi slot sealed only temporarily');B.erased.until=B.t;erased.ready=true;erased.cd=0;B.q=[erased];B.qT=0;ticks(b,1);assert(stat.shots>shots);b.Battle.stop();
 }


 // Compound attacks: pull is not damage; its beam is locked after the pull, affords 1.15s and can be dodged.
 b=boot(false);B=await openFight(b,run(true,true));{
 const e=B.boss,P=b.Battle.PAT.threat_pull_beam;
 B.p.x=5.5;B.p.y=13;B.god=false;B.p.inv=0;B.p.shield=false;B.p.ward=0;B.hp=10000;B.erased=null;
 const a={k:'threat_pull_beam',w:P.w,t:0};P.wind(e,a);
 a.t=a.w+.4;P.tick(e,a,.3);assert(B.p.y<13);assert.equal(B.hp,10000);assert(!B.erased);
 a.t=a.w+.72;P.tick(e,a,.02);assert(a.beamAt&&a.a);const lock=a.a;
 a.t=a.beamAt+1.14;P.tick(e,a,.02);assert.equal(B.hp,10000);assert(!B.erased);assert.equal(a.a,lock);
 B.p.x=e.x+1.2;B.p.y=e.y+3;a.t=a.beamAt+1.16;P.tick(e,a,.02);assert.equal(B.hp,10000);assert(!B.erased);
 B.p.x=e.x;B.p.y=e.y+3;P.tick(e,a,.02);assert(B.hp<10000&&B.erased?.until===B.t+4);
 // Reflected fans originate at two warned ports with a gap and one bounce, not the hidden background.
 B.god=true;B.eb=[];const Q=b.Battle.PAT.threat_split,f={k:'threat_split',w:Q.w,t:0};Q.wind(e,f);f.t=f.w+.01;Q.tick(e,f);assert.equal(B.eb.length,4);assert(B.eb.every(q=>q.x===f.spots[0][0]&&q.bn===1));f.t=f.w+.49;Q.tick(e,f);assert.equal(B.eb.length,8);assert(B.eb.slice(4).every(q=>q.x===f.spots[1][0]&&q.bn===1));
 // Summons are marked before their standard .85s spawn and fans wait one more second.
 B.eb=[];B.warn=[];B.p.x=5.5;B.p.y=14;const G=b.Battle.PAT.threat_gate_fan,g={k:'threat_gate_fan',t:0,w:G.w};G.wind(e,g);
 assert(g.summon.length>0);assert.equal(B.warn.length,0);G.go(e,g);assert.equal(B.warn.length,g.summon.length);assert(B.warn.every(q=>q.t===0&&q.mi));g.t=g.w+.99;G.tick(e,g);assert.equal(B.eb.length,0);g.t=g.w+1.01;G.tick(e,g);assert.equal(B.eb.length,4);g.t=g.w+1.02;G.tick(e,g);assert.equal(B.eb.length,4);g.t=g.w+1.47;G.tick(e,g);assert.equal(B.eb.length,8);
 b.Battle.stop();}
 // Fixed giant nucleus, real lower-field walls and collision, all actual orb shapes.
 for(const k of ['fire',...D.RANK_FORMS]){
  b=boot(false);const r=run(true,true);r.balls=[C.mk(k,3)];B=await openFight(b,r);const e=B.boss;
  assert(e.whiteCore&&e.touch===0&&e.spd===0);assert.deepEqual([e.x,e.y,e.r],[5.5,5.55,1.08]);
  assert(B.m.slice(0,5).every(row=>row.every(v=>v===1)));
  assert(B.m.slice(5,7).every(row=>row.slice(1,-1).every(v=>v===0)));
  // Closest short-range form is able to damage with a normal aim/launch.
  B.p.x=5.5;B.p.y=6.45;B.aim=-Math.PI/2;B.pT=B.kT=1e9;e.gOff=B.t+180;e.gone=0;e.frz=999;e.hp=e.max=1e8;e.act=null;B.eb=[];B.hz=[];B.grw=[];
  B.q=[B.slots[0]];B.qT=0;B.slots[0].ready=true;B.slots[0].cd=0;
  ticks(b,170);assert(Object.values(B.weaponStats).some(q=>q.damage>0),k+' can attack giant core');assert.deepEqual([e.x,e.y],[5.5,5.55]);
  // Real steering/roll into the top edge is stopped; repeated morphing cannot open it.
  B.god=false;B.hp=10000;B.p.inv=0;B.eb=[];B.hz=[];B.en=[e];B.rw=[];e.wvW=0;e.wvC=1e9;B.q=[];B.balls=[];B.fm=[];B.eggs=[];B.small=[];B.slots.forEach(q=>{q.ready=false;q.cd=q.reT=1e9;});B.bot=(_,steer)=>steer([0,-1]);
  ticks(b,120);assert(B.p.y>=5.27-1e-6&&B.p.y<5.35);assert.equal(B.hp,10000,'no touch/contact damage');
  B.god=true;B.bot=null;ticks(b,480);assert(B.m.slice(0,5).every(row=>row.every(v=>v===1)));assert(B.m.slice(5,7).every(row=>row.slice(1,-1).every(v=>v===0)));
  if(k==='fire'){B.p.x=5.5;B.p.y=11.5;B.aim=-Math.PI/2;for(const [w,h] of [[390,844],[360,640],[844,390]]){b.resize(w,h);b.Battle.draw();if(native&&process.env.PROOF_DIR){fs.mkdirSync(process.env.PROOF_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.PROOF_DIR,w+'x'+h+(actual?'':'-fixture')+'.png'),b.canvas.toBuffer('image/png'));}}B.god=false;b.Battle.force(false);ticks(b,120);assert.match(b.screen(),/時を戻す/);b.click('rewindYes');b.click('rewindFight');B=await ready(b);ticks(b,220);assert(B.whiteArena&&B.run.rewindUsed);assert.deepEqual([B.boss.x,B.boss.y],[5.5,5.55]);}
  b.Battle.stop();
 }
 console.log('PASS actual finale definitions, ten asset gate, two stages, locked memories, compound pull/beam, reflected fan, warned summon, delayed fire, fixed white core and all orb shapes, solid protected edge, 3 viewports, rewind, temporary slot loss; raster'+(actual?' assets present':' mocked'));
})().catch(e=>{console.error(e);process.exitCode=1});

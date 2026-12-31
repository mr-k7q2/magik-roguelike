'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/hole-proof node tests/black_hole_visual.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
if(native){nc.GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','Noto Sans CJK JP');for(const [file,family] of [['nevra-script.ttf','Nevra'],['mirror-nevra.ttf','MirrorNevra'],['outside-script.ttf','OutsideScript']])nc.GlobalFonts.registerFromPath(path.join(base,'font',file),family);}
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
let rafFn;const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:f=>(rafFn=f,0),console});ctx.window=ctx;vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;
const png=name=>{if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}};




const runRare=async(id)=>{
 const run=C.newRun('forest',33);run.layer=3;run.balls=[C.mk('mirror',4)];run.node='boss';
 await Bt.start({run,node:{type:'boss',r:9},big:D.BL.forest[2].length+D.BOSS_RARE.findIndex(q=>q.id===id),P:C.derive(run),seed:18,combatSeed:38,set:{soft:true,auto:false,shake:false},onEnd:noop});
 const B=Bt.B;B.god=true;B.manual=true;
 for(let i=0;i<240&&B.state==='intro';i++)Bt.tick(1/60);
 assert.equal(B.state,'play');return B;
};

(async()=>{
 let B=await runRare('l3_towerknight');let e=B.boss;Bt.tick(1/60);assert.equal(e.towerTurn.side,'enemy');
 // Prove physical Bash can hurt only at its locked, nearby strike direction, and a real HP hit applies vulnerability.
 const oldPos=[B.p.x,B.p.y];B.p.x=e.x;B.p.y=e.y;B.p.inv=0;B.god=false;B.p.shield=false;B.p.ward=0;
 const before=B.hp,attack={t:1.50,w:.85,a:0};Bt.PAT.tower_slash.tick(e,attack,1/60);assert(B.hp<before);assert(B.p.towerVulnerableUntil>B.t);
 B.hp=before;B.god=true;B.p.x=oldPos[0];B.p.y=oldPos[1];B.p.inv=0;
 const pos=[B.p.x,B.p.y];B.bot=(b,fn)=>fn([0,-1]);for(let i=0;i<15;i++)Bt.tick(1/60);delete B.bot;assert(Math.hypot(B.p.x-pos[0],B.p.y-pos[1])>.1);
 const startHP=e.hp,stats=JSON.stringify(B.weaponStats),bombs=B.bombs_left;Bt.hurt(e,1e9);Bt.hurt(e,200,{dot:true});Bt.bomb();assert.equal(e.hp,startHP);assert.equal(JSON.stringify(B.weaponStats),stats);assert.equal(B.bombs_left,bombs);assert(Bt.roll(1,0));
 const pausedAt=B.t;B.manual=false;Bt.paused=true;rafFn(1000);rafFn(2000);assert.equal(B.t,pausedAt); Bt.paused=false;B.manual=true;
 for(let i=0;i<60;i++)Bt.tick(1/60);png('enemy-turn');
 const casts=new Set();for(let i=0;i<2000&&e.towerTurn.side==='enemy';i++){if(e.act)casts.add(e.act.k);Bt.tick(1/60);}assert.deepEqual([...casts],['tower_slash','tower_whirl','tower_block']);
 assert.equal(e.towerTurn.side,'player');assert.equal(e.towerTurn.until-e.towerTurn.start,7);assert(!B.eb.length&&!B.rw.length&&!B.hz.some(h=>!h.mine));
 png('player-turn');
 const beforeShots=B.shots||0;handlers.pointerdown({pointerType:'mouse',button:0,clientX:180,clientY:150,preventDefault:noop});Bt.tick(1/60);handlers.pointerup({pointerType:'mouse'});assert((B.shots||0)>beforeShots);
 const block=e.towerBlock,hp=e.hp;assert(block>0);Bt.hurt(e,block/2);assert.equal(e.hp,hp);assert(Math.abs(e.towerBlock-block/2)<.001);Bt.hurt(e,block/2+23);assert.equal(e.towerBlock,0);assert.equal(e.hp,hp-23);
 B.god=false;B.p.inv=0;let life=B.hp;Bt.damage(999,e,true);assert.equal(B.hp,life);B.god=true;
 const begin=e.towerTurn.start;for(let i=0;i<500&&e.towerTurn.side==='player';i++)Bt.tick(1/60);assert.equal(e.towerTurn.side,'enemy');assert(Math.abs(e.towerTurn.start-begin-7)<.018);
 Bt.stop();
 B=await runRare('l3_storykeeper');e=B.boss;for(let i=0;i<50;i++)Bt.tick(1/60);for(const q of B.en.filter(q=>q.cardBeast))Bt.hurt(q,1e9);
 Bt.hurt(e,1e9);assert(!e.dead);assert(Math.abs(e.hp-e.max/3)<.001);let moon=B.en.find(q=>q.cardBeast==='moon');assert(moon&&!moon.dead&&moon.img==='rare_story_moon');
 // Mask-specific hazards are concrete attacks and the Angler is a target-locked hook.
 const mask={};Bt.PAT.cabin_prospector.wind(e,mask);Bt.PAT.cabin_prospector.go(e,mask);assert(B.hz.some(h=>h.art?.kind==='storyGold'&&h.art.img==='rare_story_gold'));
 const trap={};Bt.PAT.cabin_trapper.wind(e,trap);Bt.PAT.cabin_trapper.go(e,trap);assert(B.hz.some(h=>h.art?.kind==='storyTrap'&&h.art.img==='rare_story_trap'));
 const mHP=e.hp;Bt.hurt(e,1e9);assert.equal(e.hp,mHP);for(let i=0;i<50;i++)Bt.tick(1/60);Bt.hurt(moon,1e9);assert(moon.dead);
 for(const q of B.en.filter(q=>q.cardBeast&&!q.dead)){q.cardShown=0;Bt.hurt(q,1e9);}
 Bt.hurt(e,1e9);assert(e.dead);Bt.stop();
 console.log('PASS tower card hand sequential, enemy immune to attacks/bomb/DoT with roll available, exact 7s player clock, block absorption, no incoming damage on player turn, moon actor mandatory even on burst and shield until slain.');
})().catch(e=>{console.error(e);process.exitCode=1;});

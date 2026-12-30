'use strict';
// Real Battle.start/tick/draw; default mock DOM/canvas, optional native renderer + actual WebP files.
// NATIVE_CANVAS=1 OUT=/tmp/mirror-clone-proof node tests/mirror_clones.battle.test.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),C=require('../docs/core'),D=require('../docs/data');
const native=process.env.NATIVE_CANVAS==='1',nc=native?require('@napi-rs/canvas'):null,base=path.resolve(__dirname,'../docs'),out=process.env.OUT;
const noop=()=>{},grad={addColorStop:noop,setTransform:noop},els=new Map();
const mockCtx=new Proxy({globalAlpha:1},{get:(t,k)=>k==='createPattern'||k==='createLinearGradient'||k==='createRadialGradient'?()=>grad:k==='getImageData'?()=>({data:new Uint8Array(1024)}):k==='measureText'?()=>({width:24}):k==='drawImage'?((im,...a)=>{assert(im.width>0);assert(a.every(Number.isFinite))}):k in t?t[k]:noop});
const cv=native?nc.createCanvas(390,844):{getContext:()=>mockCtx};const handlers={};cv.addEventListener=(k,f)=>handlers[k]=f;cv.style={};
const el=()=>({style:{setProperty:noop},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>mockCtx,querySelector:()=>null,querySelectorAll:()=>[],hidden:false});
els.set('cv',cv);const document={getElementById:id=>{if(!els.has(id))els.set(id,el());return els.get(id)},createElement:tag=>tag==='canvas'&&native?nc.createCanvas(1,1):el(),body:el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,hidden:false};
class ImageMock{constructor(){this.width=384*9;this.height=192}set src(s){assert(fs.existsSync(path.join(base,s.split('?')[0])));queueMicrotask(()=>this.onload?.())} }
const Img=native?class extends nc.Image{set src(s){super.src=fs.readFileSync(path.join(base,s.split('?')[0]))}}:ImageMock;
class Matrix{translate(){return this}scale(){return this}}
const math=Object.create(Math);math.random=()=>.01;
const globalHandlers={};const ctx=vm.createContext({C,D,Math:math,document,Image:Img,DOMMatrix:native?nc.DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:(k,f)=>globalHandlers[k]=f,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});ctx.window=ctx;document.fonts={load:()=>Promise.resolve([1])};if(native){nc.GlobalFonts.registerFromPath(path.join(base,'font/nevra-script.ttf'),'Nevra');nc.GlobalFonts.registerFromPath(path.join(base,'font/mirror-nevra.ttf'),'MirrorNevra');}vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(process.env.BATTLE_SRC||path.join(base,'battle.js'),'utf8'),ctx);
const Bt=ctx.Battle;


const copy=q=>JSON.parse(JSON.stringify(q)),step=(n=1)=>{for(let i=0;i<n;i++)Bt.tick(1/60);},until=(f,cap=360)=>{for(let i=0;i<cap;i++){if(f())return;step();}assert(f(),'timed out')},live=B=>B.en.filter(e=>!e.dead);
function capture(name){if(native&&out){fs.mkdirSync(out,{recursive:true});Bt.draw();fs.writeFileSync(path.join(out,name+'.png'),cv.toBuffer('image/png'));}}
const src=C.otherStat('fixture','検証','ic_bomb');
const start=async({char='yuki',forms=['laser','fire','aura','wave'],hard=true,soft=false,seed=51,bossKey='boss_mirror_0',done=noop,seen=noop}={})=>{
 const run=C.newRun('mirror',seed,hard);run.layer=3;run.map=C.makeMap(seed,3);run.node=run.map.flat().find(n=>n.type==='boss').id;run.char=char;
 run.balls=forms.map(k=>C.mk(k,4));run.bomb=char==='yuki'?'ice':'firework';if(char==='yuki')run.balls[0]=C.fused(C.mk('laser',4),C.mk('split',4));run.hp=70;run.items=[{p:'heal'}];const node=run.map.flat().find(n=>n.type==='boss');
 await Bt.start({run,node,bossKey,P:C.derive(run),seed,combatSeed:seed,set:{auto:false,soft,shake:false},onEnd:done,onSeen:seen});
 const B=Bt.B;B.manual=true;B.god=true;return B;
};
async function drive(soft,forms,char,captureName){
 let result,seen=[];let B=await start({soft,forms,char,done:x=>result=x,seen:x=>seen.push(x)});
 assert.equal(B.bossKey,'boss_mirror_0');assert.equal(B.t,0);assert.equal(live(B).length,0);assert.equal(B.warn.length,0);assert(B.mirrorTrial);
 step(35);assert.equal(B.t,0);assert.equal(B.eb.length,0);capture(captureName+'-intro');
 const initHp=B.hp,initInv=B.p.inv,initBomb=B.bombs_left,initItems=copy(B.run.items);
 until(()=>B.mirrorTrial.opening);const opening=B.mirrorTrial.opening,planned=copy(opening.clone);assert.equal(opening.chant.n,'neth-en na ish orva ka');assert(opening.chant.g.includes(String.fromCharCode(0xe10d)));
 assert.equal(B.state,'intro');assert.equal(B.boss,null);assert.equal(B.en.length,0);assert.equal(B.warn.length,0);
 assert(Math.hypot(opening.boss[0]-opening.clone[0],opening.boss[1]-opening.clone[1])>=2.55);
 assert.equal(B.t,0);assert.equal(B.hp,initHp);assert.equal(B.p.inv,initInv);assert.equal(B.bombs_left,initBomb);
 step(Math.max(2,Math.floor(opening.dur*60*.22)));capture(captureName+'-summon-boss');assert(!opening.cast);
 step(Math.floor(opening.dur*60*.35));capture(captureName+'-summon-light');assert(opening.cast);assert.equal(B.en.length,0);assert.equal(B.eb.length,0);
 Bt.bomb();assert.equal(Bt.roll(1,0),false);Bt.useItem(0,'drink');assert.deepEqual(copy(B.run.items),initItems);assert.equal(B.bombs_left,initBomb);assert.equal(B.hp,initHp);assert.equal(B.t,0);
 step(Math.floor(opening.dur*60*.24));capture(captureName+'-summon-arrives');assert(opening.arrived);
 assert.equal(B.state,'intro');assert.equal(B.boss,null);assert.equal(B.en.length,0);assert.equal(B.t,0);assert.equal(B.p.inv,initInv);assert.equal(seen.length,0);

 until(()=>B.state==='play');assert.equal(B.t,0);assert.equal(B.boss,null);assert.equal(B.morph,null);assert.deepEqual(copy(B.mirrorTrial.history),[1]);assert(opening.done);assert.deepEqual([B.en[0].x,B.en[0].y],planned);assert(B.st>=.25,'do not repeat cut-in');
 const hp=B.hp,bombs=B.bombs_left,coins=B.coins;
 const plan=B.mirrorTrial.build.map(q=>({form:q.form,img:q.img,els:copy(q.els)})),expected=B.slots.map(q=>({form:q.s.form,img:q.s.img,els:copy(q.s.els)}));assert.deepEqual(copy(plan),copy(expected));
 for(const [stage,n] of [1,3,5].entries()){
   assert.equal(live(B).length,n);assert.equal(B.mirrorTrial.stage,stage);assert(live(B).every(e=>e.mirrorClone&&e.img===B.hk&&!e.big&&e.hp>70));assert.equal(new Set(live(B).map(e=>e.x+','+e.y)).size,n);
   step(20);capture(captureName+'-'+n);
   const before=B.mirrorTrial.casts.length;for(let i=0;i<60*20;i++){step();if(i%30===0&&native)Bt.draw();assert(B.en.filter(e=>e.mirrorTell&&!e.dead).length<=1);assert(B.eb.filter(b=>b.mirrorShot&&!b.dead).length<=12);}
   assert(B.mirrorTrial.casts.length>before,'at least one real copy attack fires');assert(B.mirrorTrial.casts.every(q=>q.form==='bomb'?q.img===B.mirrorTrial.bomb.img:plan.some(p=>q.form===p.form&&q.img===p.img&&JSON.stringify(q.els)===JSON.stringify(p.els))));
   assert.equal(B.state,'play');
   for(const e of [...live(B)])Bt.hurt(e,1e12,{sub:true,src});
   assert.equal(B.state,'phaseChange');assert.equal(B.phaseChange.next,stage+1);assert.equal(B.boss,null);assert(!result);assert.equal(B.coins,coins);assert.equal(B.kills,0);
   const t=B.t,held=B.hp,inv=B.p.inv,left=B.bombs_left,items=copy(B.run.items);
   const frames=Math.ceil(B.phaseChange.dur*60/2);
   step(frames);capture(captureName+'-transition-'+n);assert.equal(B.state,'phaseChange');assert.equal(B.t,t);assert.equal(B.hp,held);assert.equal(B.p.inv,inv);assert.equal(B.eb.length,0);assert.equal(B.en.length,0);
   Bt.bomb();assert.equal(B.bombs_left,left);assert.equal(Bt.roll(1,0),false);Bt.useItem(0,'drink');assert.deepEqual(copy(B.run.items),items);
   until(()=>B.state==='play');assert.equal(B.t,t);assert.equal(B.hp,hp);assert.equal(B.bombs_left,left);assert(!result);
 }
 assert.deepEqual(copy(B.mirrorTrial.history),[1,3,5,0]);assert.equal(B.mirrorTrial.killed,9);assert(B.morph);assert.equal(B.wave,1);
 until(()=>B.boss);assert.equal(B.boss.img,'boss_mirror_0');assert.deepEqual(copy(B.boss.big.pats),copy(D.BL.mirror[2][0].pats));
 const expectedHp=1400*(B.boss.big.hp||1)*B.sc*(B.P.wrath?1.2:1)*(B.P.wrathI?.88:1)*(B.P.hexEliteHp||1)*(B.T?.bigHp||1)*D.LONG.hp[B.li];
 assert(Math.abs(B.boss.max-expectedHp)<1e-8);assert.deepEqual(seen,['boss_mirror_0']);step(20);capture(captureName+'-actual-boss');
 B.boss.gone=0;B.boss.gOff=1e8;Bt.hurt(B.boss,1e12,{sub:true,src});until(()=>result,720);assert(result.win);assert.equal(result.bossKey,'boss_mirror_0');assert.equal(result.kills,1);assert.deepEqual(copy(result.mirrorTrial),{history:[1,3,5,0],killed:9});
 const casts=copy(B.mirrorTrial.casts),formsUsed=[...new Set(casts.map(x=>x.form))];console.log('PASS real sequence',soft,char,formsUsed.join(','),'boss HP',expectedHp,'casts',casts.length);Bt.stop();return {plan,casts};
}
(async()=>{
 const a=await drive(false,['laser','fire','aura','wave'],'yuki','snow');
 const b=await drive(true,['blade','quake','tornado','sat'],'goggle','fire');
 assert.notDeepEqual(a.plan,b.plan);assert(a.casts.some(q=>q.form==='beam'));assert(b.casts.some(q=>q.form==='spin'));assert(a.casts.some(q=>q.form==='bomb'&&q.img==='bo_ice'));assert(b.casts.some(q=>q.form==='bomb'&&q.img==='bo_firework'));
 const B=await start({char:'goggle',forms:['laser'],soft:true});until(()=>B.state==='play');
 B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 const e=live(B)[0];e.x=5.5;e.y=5.5;e.cd=0;B.p.x=5.5;B.p.y=9.5;B.p.inv=0;B.p.shield=false;B.p.orbBarrier=false;B.p.ward=0;B.god=false;B.hp=70;B.mirrorTrial.next=0;
 until(()=>e.mirrorTell,240);const tell=e.mirrorTell;assert.equal(tell.form,'beam');const fixed=[tell.x,tell.y,tell.rays[0].x,tell.rays[0].y];B.bot=(_,mv)=>mv([1,0]);step(30);B.bot=null;assert.deepEqual([tell.x,tell.y,tell.rays[0].x,tell.rays[0].y],fixed);until(()=>!e.mirrorTell);assert.equal(B.hp,70,'walking away avoids actual beam');
 B.p.x=5.5;B.p.y=9.5;e.x=5.5;e.y=5.5;e.cd=0;B.mirrorTrial.next=0;B.p.inv=0;B.eb=[];B.hz=[];until(()=>e.mirrorTell,240);until(()=>!e.mirrorTell,180);assert(B.hp<70,'standing on announced ray deals real damage');Bt.stop();console.log('PASS real walking escape and stationary beam damage');
 const repeat=[];for(const soft of [false,true]){const X=await start({char:'goggle',forms:['wave','fire'],seed:77,soft});until(()=>X.state==='play');const positions=live(X).map(e=>[e.x,e.y,e.hp,e.img]);until(()=>X.mirrorTrial.casts.length,600);repeat.push({positions,first:copy(X.mirrorTrial.casts[0])});Bt.stop();}assert.deepEqual(repeat[0],repeat[1]);console.log('PASS deterministic reload and soft-mode equal first clone and attack');
 const S=await start({seed:96,soft:false});step(24);handlers.pointerdown({pointerId:1,pointerType:'touch',clientX:195,clientY:400,preventDefault:noop});until(()=>S.mirrorTrial.opening,60);const q=S.mirrorTrial.opening;
 step(24);handlers.pointerdown({pointerId:1,pointerType:'touch',clientX:195,clientY:400,preventDefault:noop});until(()=>S.state==='play',12);assert(q.done&&q.cast&&q.arrived);assert.equal(S.t,0);assert.equal(S.en.length,1);assert.equal(S.boss,null);assert.equal(S.eb.length,0);assert.equal(S.q.length,0);Bt.stop();console.log('PASS cut-in and summon touch skip never releases a shot');
 const run=await start({bossKey:'el_l3_exile'});assert(!run.mirrorTrial);assert(run.warn.length);Bt.stop();console.log('PASS rare replacement unchanged');
})().catch(e=>{console.error(e);process.exitCode=1});

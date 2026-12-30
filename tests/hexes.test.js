// node tests/hexes.test.js — high-only reward pool/real Battle VM effect paths
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8').replace('window.Battle = {','window.HexTest={shoot,launch,pkUse};window.Battle = {'),ctx);
const ids=Object.keys(D.HEXES);assert.equal(ids.length,8);
const make=(hard,hex=[],ch='')=>{const r=C.newRun('forest',5,hard);r.char=ch;r.balls=[C.mk('fire',2),C.mk('ice',2)];r.hexes=hex;r.hp=50;r.bomb='firework';return r};
const hc=k=>({k:'hex',h:k,r:4});
(async()=>{
 let got=new Set(),curses=new Set(),normal=0;
 for(let seed=0;seed<2000;seed++)for(const hard of [false,true]){
  const r=make(hard), cards=C.cards(r,C.rng(seed),3,{curse:1}), contracts=cards.filter(c=>['hex','curse'].includes(c.k));assert(contracts.length<=1);
  for(const c of contracts){if(c.k==='hex'){assert(hard);got.add(c.h)}else curses.add(c.c)}
  if(!hard){normal+=contracts.filter(c=>c.k==='hex').length;assert(!C.cards(r,C.rng(seed),3,{force:5}).some(c=>c.k==='hex'))}
  assert(!C.cards(r,C.rng(seed),3,{min:1}).some(c=>c.k==='hex'),'ordinary chest/event pool');
  assert(!C.cards(r,C.rng(seed),5,{only:'ball'}).some(c=>c.k==='hex'),'shop pool');
 }
 assert.equal(normal,0);assert.equal(got.size,0);assert(C.cards(make(true),C.rng(4),8,{force:5}).every(c=>c.k==='hex'));assert.equal(curses.size,Object.keys(D.CURSES).length);
 const r=make(true);for(const h of ids){assert(fs.existsSync(path.join(base,'assets',D.HEXES[h].img+'.webp')));assert(C.cardInfo(r,hc(h)).name);C.apply(r,hc(h));C.apply(r,hc(h));}
 assert.deepEqual(r.hexes,ids);assert(!r.curses.length);assert.equal(C.hexPool(r).length,0);
 const serialized=JSON.parse(JSON.stringify(r));assert.deepEqual(C.hexes(serialized),ids);assert.deepEqual(C.derive(serialized),C.derive(r));
 const norm=make(false);C.apply(norm,hc('scar'));assert(!norm.hexes.length);C.apply(norm,{k:'curse',c:'heart',r:4});assert(norm.curses.includes('heart'),'ordinary curse still possible in normal via event');
 norm.hexes=ids;assert.deepEqual(C.hexes(norm),[]);assert(C.normalizeHexes(norm)&&!norm.hexes.length);
 const p=make(true,['hollow']);p.hp=10;assert.equal(C.heal(p,20),7);const pi=make(true,['hollow'],'curse');pi.hp=10;assert.equal(C.heal(pi,20),25);
 const h=make(true,['hourglass']);assert.equal(C.derive(h).hexReload,7);assert.equal(C.derive(h).bounce,C.derive(make(true)).bounce+3);
 const t=make(true,['tithe']),ti=make(true,['tithe'],'curse');assert.equal(C.price({k:'ball',r:0},t),64);assert.equal(C.price({k:'ball',r:0},ti),32);assert.equal(C.shopPrice(35,t),56);assert.equal(C.shopPrice(35,ti),28);
 assert.equal(C.hexRewardGold(make(true,['trial']),true),1.45);assert.equal(C.hexRewardGold(make(true,['trial']),false),1);
 const s=make(true,['scar']);const before=C.derive(s).maxHp;assert.equal(C.fusionHexCost(s),4);assert.equal(C.fuse(s,0,1).lv,3);assert.equal(C.derive(s).maxHp,before-4);
 const si=make(true,['scar'],'curse'), max=C.derive(si).maxHp;assert.equal(C.fuse(si,0,1).lv,3);assert.equal(C.derive(si).maxHp,max+2);
 const low=make(true,['scar']);low.stats.hp=-39;assert.equal(C.derive(low).maxHp,31);assert.equal(C.fusionHexCost(low),1);C.fuse(low,0,1);assert.equal(C.derive(low).maxHp,30);
 const Bt=ctx.Battle;
 async function fight(hex, ch='',type='battle'){const r=make(true,hex,ch);await Bt.start({run:r,node:r.map.flat().find(x=>x.type===type),big:type==='elite'?0:undefined,P:C.derive(r),seed:7,set:{auto:false,soft:true},onEnd:()=>{}});const B=Bt.B;B.manual=true;B.god=true;B.state='play';for(let i=0;i<60&&!B.en.length;i++)Bt.tick(.03);return B;}
 let B=await fight(['hourglass','sacrifice','stride']);const n=B.bombs_left;B.hp=25;Bt.bomb();assert.equal(B.hp,19);assert.equal(B.bombs_left,n-1);B.hp=6;Bt.bomb();assert.equal(B.hp,6);assert.equal(B.bombs_left,n-1);
 ctx.HexTest.launch(B.slots[0]);assert.equal(B.slots[0].reT,7);
 B.p.rollCd=0;assert(Bt.roll(1,0));assert.equal(B.p.rollCd,1.875);Bt.stop();
 B=await fight(['sacrifice','stride','hourglass'],'curse');B.hp=15;Bt.bomb();assert.equal(B.hp,18);ctx.HexTest.launch(B.slots[0]);assert.equal(B.slots[0].reT,2.5);B.p.rollCd=0;assert(Bt.roll(1,0));assert(Math.abs(B.p.rollCd-.4875)<1e-8);Bt.stop();
 B=await fight(['aftershot']);B.eb=[];B.later=[];B.hexEchoAt=0;const e=B.en[0];ctx.HexTest.shoot(e.x,e.y,0,2);assert.equal(B.eb.length,1);assert.equal(B.later.length,1);ctx.HexTest.shoot(e.x,e.y,0,2);assert.equal(B.later.length,1);const delay=B.later[0];assert(delay.t-B.t>.69);B.t=delay.t;delay.f();assert.equal(B.eb.length,4);assert.equal(B.later.length,1,'echo must never recurse');Bt.stop();
 B=await fight(['aftershot'],'curse');B.later=[];ctx.HexTest.shoot(B.en[0].x,B.en[0].y,0,2);assert.equal(B.later.length,0);Bt.stop();
 B=await fight(['trial'],'','elite');assert(B.boss);B.hz=[];B.hexTrialAt=B.t;Bt.tick(.02);assert(B.hz.some(q=>q.r===1.12&&q.warn>=1.3&&q.k==='dark'));Bt.stop();
 B=await fight(['trial'],'curse','elite');assert(!B.P.hexTrial&&B.P.hexEliteHp===.9);B.hz=[];Bt.tick(.02);assert(!B.hz.some(q=>q.r===1.12));Bt.stop();
 // Render real UI card function in a small VM.
 const ui=fs.readFileSync(path.join(base,'ui.js'),'utf8'), start=ui.indexOf('function card(c,'), end=ui.indexOf('const curses =',start);
 // The compact-card implementation registers shared popup listeners and uses
 // the real detail formatter, which lives just after the extracted card block.
 const detailFormat=ui.slice(ui.indexOf('function detailLines('),ui.indexOf('function orbSummary('));
 const uc=vm.createContext({run:r,C,D,img:k=>'<img src="'+k+'">',pimg:()=>'',document:{addEventListener:()=>{}}});
 const html=vm.runInContext(ui.slice(start,end)+detailFormat+"card({k:'hex',h:'scar',r:4})",uc);
 const face=html.split('</button>')[0],detail=html.match(/<template class="detail-content">([\s\S]*?)<\/template>/)?.[1]||'';
 assert(face.includes('curse hex')&&face.includes('ヘックス・高難易度限定')&&face.includes('解除不可'));
 assert(detail.includes(D.HEXES.scar.bad),'full irreversible penalty stays in the independent detail popup');
 console.log('OK 4000 normal/hard roll batches, No reward hexes, 8 debug hexes & all ordinary curses, normal chest/shop/event exclusion, persistence, separate UI card, real battle echo/elite warning/bomb cost/reload/roll & Curse inversion, healing/pricing/fusion/HP floor.');
})().catch(e=>{console.error(e);process.exitCode=1});

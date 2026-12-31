// node tests/overworld.test.js — actual battle and save progress, art loading is mocked here and covered by dex_art.test.js.
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);
const bodyClear=(B,e)=>{
 const r=e.br-.025;
 if(e.x-r<1||e.y-r<1||e.x+r>10||e.y+r>16)return false;
 for(let y=Math.floor(e.y-r);y<=Math.floor(e.y+r);y++)for(let x=Math.floor(e.x-r);x<=Math.floor(e.x+r);x++)if(B.m[y][x]){
  const dx=e.x-Math.max(x,Math.min(x+1,e.x)),dy=e.y-Math.max(y,Math.min(y+1,e.y));
  if(dx*dx+dy*dy<r*r-1e-8)return false;
 }return true;
};
(async()=>{
 const Bt=ctx.Battle, co=C.course('overworld'),depths=[1,2,3];
 const countByDepth=depths.map(l=>D.EXTRA.overworld.filter(q=>q.layer===l).length+(l===1?2:0));
 assert.deepEqual(countByDepth,[6,12,8]);assert.equal(co.lv,8);
 const origins=D.EXTRA.overworld.filter(q=>q.layer===2).map(q=>q.origin).sort(),
  expected=D.COURSES.slice(0,6).flatMap(c=>D.BL[c.id][2].map(b=>b.img)).sort();
 assert.deepEqual(origins,expected);
 assert.equal(C.opened({c:{w_space:1}}),7);assert.equal(C.opened({c:{w_mirror:1}}),8);
 let m=C.normalizeMeta({c:{w_mirror:1,w_space:1}});assert(!C.charUnlocked(m,'ion'));assert(C.charUnlocked(m,'curse'));
 const make=(l,seed,hard)=>{const r=C.newRun('overworld',seed,hard);r.layer=l;r.map=C.makeMap(seed,l,'overworld');r.hp=70;r.balls=[C.mk('fire',3)];return r};
 let r=make(C.finalLayer('overworld'),9,false);C.enter(r,'boss');assert.equal(C.storyKind(m,r,'victory'),'ion');
 C.count(m,'w_overworld');assert(C.charUnlocked(m,'ion'));assert(!C.storyKind(m,r,'victory'));
 assert(!C.charUnlocked(C.normalizeMeta({c:{boss_overworld_2:1}}),'ion'));
 const ch=D.CHARS.find(c=>c.id==='ion');assert(D.BOMBS[ch.bomb]&&D.BALLS[ch.ball]&&D.MOVE.ion.fly);
 const p=C.derive(r),ion=C.derive({...r,char:'ion',ionMode:'power'});
 for(let n=1;n<=4;n++){
  const ball=C.mk('rainbow',2);if(n>1)ball.c='wind';ball.x=['mirror','star'].slice(0,Math.max(0,n-2));
  const a=C.spec(ball,p),b=C.spec(ball,ion),am=C.weaponAffinity(ball,p.trait,p.ionPower?'power':'normal').multiplier,bm=C.weaponAffinity(ball,ion.trait,ion.ionPower?'power':'normal').multiplier;assert(Math.abs((b.dmg/bm)/(a.dmg/am)-2*(1+.08*(n-1)))<1e-9); // Innate Ion bonus still multiplies independently.
 }
 const seen=new Set(), waveRuns=0;
 let wavesN=0;
 for(const l of depths)for(const hard of [false,true])for(let seed=0;seed<10;seed++){
  const r=make(l,seed,hard),row=seed?2+seed%6:0,node={id:'test',type:'battle',r:row};
  r.forceRare=l===3?'wanderer':'maskbook';
  await Bt.start({run:r,node,P:C.derive(r),seed,set:{auto:false,soft:true},big:-1,onEnd:noop,onSeen:k=>seen.add(k)});
  const B=Bt.B; B.god=true;B.manual=true;assert(!B.rare);
  const keys=B.waves.flat();
  for(const k of keys){assert(typeof k==='string');if(k==='rush'||k==='shot'){assert.equal(l,1);}else{const q=D.EXTRA.overworld.find(x=>'x:'+x.id===k);assert(q&&q.layer===l,k);}}
  assert(keys.length>=4);
  // Role diversity does not alter the strict-depth roster or its uniform bag frequency.
  const roster=D.EXTRA.overworld.filter(q=>q.layer===l).map(q=>'x:'+q.id);
  if(l===1)roster.push('shot','rush');
  const roles=new Map(D.EXTRA.overworld.map(q=>['x:'+q.id,D.FAM[q.role]||'近接']));
  roles.set('shot','狙い');roles.set('rush','近接');
  let remaining=new Set(roster);
  for(const wave of B.waves){
   const used=new Map();
   for(const k of wave){
    if(!remaining.size)remaining=new Set(roster);
    assert(remaining.has(k),'each bag must consume every roster member once');
    const n=used.get(roles.get(k))||0;
    if(l>1)assert.equal(n,Math.min(...[...remaining].map(q=>used.get(roles.get(q))||0)),'avoid overfilled attack family while alternatives exist');
    remaining.delete(k);used.set(roles.get(k),n+1);
   }
  }
  for(let j=0;j<150;j++)Bt.tick(1/30);
  assert(B.en.length>0);
  for(const e of B.en){assert(Number.isFinite(e.hp));if(!e.fly&&!e.under)assert(bodyClear(B,e));if(e.xq)assert.equal(e.xq.layer,l);}
  // Explicitly exercise each regular roster entity via the actual spawn function.
  for(const k of keys){const e=Bt.addEnemy(k,5.5,4.5);assert(Bt.IMG[e.img],e.img);assert(e.hp>0);assert(Number.isFinite(e.spd));}
  Bt.stop();wavesN++;
 }
 assert.equal([...seen].filter(k=>k.startsWith('en_')).length,26,JSON.stringify([...seen]));assert(seen.has('sg_ow_morph'),'actual stage encounter also registers independently');
 // Endgame pressure comes from the chosen difficulty, never automatic scaling with unlocked rewards.
 // HP, drops, and enemy-number multipliers still use the existing HARD/ascension settings.
 for(const coId of ['forest','mirror','overworld'])for(const l of depths){
  const result=[];
  for(const hard of [false,true]){
   const r=C.newRun(coId,77,hard);r.layer=l;r.map=C.makeMap(77,l);r.balls=[C.mk('fire',1)];
   await Bt.start({run:r,node:{id:'pressure',type:'boss',r:9},P:C.derive(r),seed:77,set:{auto:false,soft:true},big:0,onEnd:noop});
   result.push({dmg:Bt.B.dmg,sc:Bt.B.sc});
   if(hard&&l===3&&coId!=='overworld'){
    const b=Bt.B;b.god=true;b.manual=true;require('./mirror_clone_fixture')(Bt,b,C);let waves=0,actions=0;
    for(let j=0;j<1200;j++){Bt.tick(1/30);const e=b.boss;if(!e||e.rare)continue;
     if(e.wvW||e.waveClear>b.t){assert(!e.act,'hard boss warning overlap');waves++;}
     if(e.act)actions++;
    }
    assert(waves>0&&actions>0,'both attack types still occur during the fight');
   }
   Bt.stop();
  }
  const extra=l===1?1:coId==='overworld'?[1,1.08,1.12][l-1]:coId==='mirror'?[1,1.05,1.08][l-1]:1;
  assert(Math.abs(result[1].sc/result[0].sc-D.HARD.hp)<1e-9,'no additive HP inflation');
  assert(Math.abs(result[1].dmg/result[0].dmg-D.HARD.dmg*extra)<1e-9,'fixed pressure by course and depth');
 }
 let major=0,specials=0;const tested=new Set();
 for(const l of depths)for(const kind of ['elite','boss'])for(let i=0;i<2;i++){
  const r=make(l,100+l+i,false),node={id:'test',type:kind,r:kind==='boss'?9:5},q=(kind==='boss'?D.BL.overworld[l-1]:D.elitePool('overworld',l))[i];
  let out=null;await Bt.start({run:r,node,P:C.derive(r),seed:100+i,set:{auto:false,soft:true},big:i,onEnd:v=>out=v});
  const B=Bt.B;B.god=true; B.manual=true;
  for(let j=0;j<180&&!B.boss;j++)Bt.tick(1/30);
  const e=B.boss;assert(e&&e.big===q);assert(Bt.IMG[q.img]);assert(e.hp>0);assert(e.big.pats.every(p=>Bt.PAT[p]));
  const acts=new Set();
  for(let j=0;j<1500;j++){
   Bt.tick(1/30);assert(Number.isFinite(e.hp));assert(B.eb.length<=181);assert(bodyClear(B,e));
   if(e.act)acts.add(e.act.k);
   if(e.boss&&!e.rare&&(e.wvW||e.waveClear>B.t))assert(!e.act,'challenge wave and major attack cannot telegraph concurrently');
  }
  for(const p of e.big.pats)assert(acts.has(p),q.name+' '+p);
  if(kind==='boss'){
   assert(e.sp&&Bt.PAT['sp_'+e.sp.t]);
   for(const hp of [.63,.29]){e.hp=e.max*hp;e.lastHit=B.t;
    let special=false;for(let j=0;j<1250;j++){e.lastHit=B.t;Bt.tick(1/30);if(e.act?.k==='sp_'+e.sp.t&&e.act.went)special=true;if(e.spN>=(hp>.5?1:2)&&!e.act)break;}
    assert(special,q.name+' special '+hp);specials++;
   }
  }
  for(let j=0;j<600&&!out;j++){if(j%30===0)Bt.force(true);Bt.tick(1/30);}
  assert(out?.win,q.name);assert.equal(out.boss,kind==='boss');assert(!out.rare&&!out.rareBoss);Bt.stop();major++;tested.add(q.img);
 }
 assert.equal(tested.size,12);assert.equal(major,12);
 console.log('OK Overworld',JSON.stringify(countByDepth),wavesN+' actual wave battles',seen.size+' distinct ordinary sprites',major+' elite/boss battles with complete pattern cycles',specials+' specials, strict progression & ion fusion trait');
})().catch(e=>{console.error(e);process.exitCode=1;});

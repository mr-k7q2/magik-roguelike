// Deterministic headless counterpart to difficulty.py: real Battle.start/tick + tests/bot.js.
// Usage: node tools/difficulty_node.js --out /tmp/difficulty.json [--root <other checkout>]
// Canvas/DOM/images mocked; no rendering/audio, no permanent bonuses, no actual clicks.
// Damage restored immediately by B.meter (like difficulty.py); survival is a proxy, not a win rate.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {performance} = require('node:perf_hooks');
const {parseArgs} = require('node:util');
const {values:a} = parseArgs({options:{out:{type:'string'}, root:{type:'string',default:path.join(__dirname,'..')}, cap:{type:'string',default:'150'}, seed:{type:'string',default:'7'}, only:{type:'string'},kinds:{type:'string',default:'battle,elite,boss'},builds:{type:'string',default:'low,mid,high'},layers:{type:'string',default:'1,2,3'}}});
if (!a.out) throw new Error('--out required');
const courses = a.only ? a.only.split(',') : ['forest','cave','desert','glacier','volcano','space','mirror'];
const builds = {
  low:[{b:'fire',c:null,e:null,lv:2}],
  mid:[{b:'fire',c:null,e:null,lv:3},{b:'ice',c:null,e:null,lv:3},{b:'split',c:'poison',e:null,lv:3}],
  high:[{b:'laser',c:'aura',e:null,lv:4},{b:'split',c:'aura',e:null,lv:4},{b:'fire',c:'bomb',x:[],e:5,lv:4}]
};
const gradient={addColorStop(){}};
const draw=new Proxy({}, {get(t,k){if(k in t)return t[k];if(k==='createPattern')return ()=>({setTransform(){}});if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>gradient;if(k==='getImageData')return ()=>({data:new Uint8ClampedArray(1024)});return ()=>{};}});
const classes={add(){},remove(){},toggle(){}};
const element=()=>({style:{setProperty(){}},classList:classes,dataset:{},src:'',getContext:()=>draw,addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null});
const els={};
const document={body:element(),createElement:element,getElementById:k=>els[k]||(els[k]=element()),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},hidden:false};
class Image {constructor(){this.width=512;this.height=512;}set src(_){this.onload?.();}}
class DOMMatrix {translate(){return this;}scale(){return this;}}
const context={document,Image,DOMMatrix,location:{search:'?debug'},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance,console,requestAnimationFrame:()=>0,cancelAnimationFrame(){},addEventListener(){},setTimeout,clearTimeout};
context.window=context;vm.createContext(context);
for(const f of ['docs/data.js','docs/core.js','docs/battle.js'])vm.runInContext(fs.readFileSync(path.join(a.root,f),'utf8'),context,{filename:f});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../tests/bot.js'),'utf8'),context,{filename:'tests/bot.js'});
const fight = vm.runInContext(`async ([bl,co,L,ty,seed,cap])=>{
  const {Battle:Bt,C,D}=window;window.__g={Battle:Bt,C,D};
  Math.random=C.rng(seed);
  const r=C.newRun(co,1000+seed); r.layer=L; r.map=C.makeMap(r.seed,L); r.char=''; r.balls=bl; r.items=[]; r.arts=[];r.hp=C.derive(r).maxHp;
  const n=r.map.flat().find(n=>n.type===ty&&(ty!=='battle'||n.r>1))||r.map.flat().find(n=>n.type===ty);if(!n)throw Error('no room '+ty);
  const q=r.map.flat().find(q=>q.next.includes(n.id));if(q){r.pos=q.id;r.path=[q.id];}C.enter(r,n.id);
  let result=null; const arenaSeed=L>1?C.hash(r.seed,r.node,'arena',L):C.hash(r.seed,r.node,'arena');
  await Bt.start({run:r,node:n,P:C.derive(r),seed:arenaSeed,set:{auto:true,soft:false,shake:true},big:-1,onEnd(res){result=res;}});
  const B=Bt.B; B.manual=true;
  while(B.state==='intro'&&B.t<3)Bt.tick(1/60);
  const hp0=B.hp;B.bot=window.__bot;const hits=[];B.meter=(d,src)=>{hits.push([Math.round(B.t*100)/100,d,src?(src.pat||(src.d&&src.d.pat)||(src.vx!==undefined?(src.big?'大弾':'弾'):'')||src.k||src.kind||'床'):'床']);B.hp+=d;};
  const seen=new Map();let k=0,maxEb=0,dan=0,ebSum=0,rareT=null;
  try{
    for(;k<60*cap&&Bt.B===B&&!B.done&&B.state==='play';k++){
      Bt.tick(1/60);
      for(const e of B.en)if(!seen.has(e))seen.set(e,e.max||0);
      maxEb=Math.max(maxEb,B.eb.length);ebSum+=B.eb.length;
      const p=B.p;if(B.eb.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<1.6)||B.hz.some(h=>!h.mine&&Math.hypot(h.x-p.x,h.y-p.y)<h.r+.4)||(B.forbid&&Math.hypot(B.forbid.x-p.x,B.forbid.y-p.y)<B.forbid.R))dan++;
      if(B.rareE&&rareT===null)rareT=B.t;
    }
    const tot=hits.reduce((x,h)=>x+h[1],0),ehp=[...seen.values()].reduce((x,y)=>x+y,0),win=B.state==='win',src={};
    let multi=0;for(let i=1;i<hits.length;i++)if(hits[i][0]-hits[i-1][0]<1.5)multi++;
    for(const h of hits){const k2=h[2]||'?';src[k2]=src[k2]||[0,0];src[k2][0]++;src[k2][1]=Math.max(src[k2][1],h[1]);}
    return {win,state:B.state,timeout:B.state==='play'&&k>=60*cap,survive:win&&tot<hp0,t:Math.round(B.t*10)/10,hp0,tot,hits:hits.length,max:hits.reduce((x,h)=>Math.max(x,h[1]),0),multi,src,ehp:Math.round(ehp),dps:Math.round(ehp/Math.max(1,B.t)),maxEb,title:B.title||'',rare:B.rare||'',danger:Math.round(dan/Math.max(1,k)*1000)/10,ebAvg:Math.round(ebSum/Math.max(1,k)*10)/10,rareT,rareWin:B.rareWin||null,rareLeft:!!(B.rareE&&B.rareE.left),row:B.row,node:n.id,arenaSeed,wallEscape:B.wallEscape||0,remaining:B.en.length};
  } finally {if(Bt.B===B)Bt.stop();}
}`,context);
(async()=>{
  const out=[],start=performance.now();
  for(const co of courses)for(const L of a.layers.split(',').map(Number))for(const ty of a.kinds.split(','))for(const build of a.builds.split(',')){
    const t=performance.now();let o;
    try{o=await fight([JSON.parse(JSON.stringify(builds[build])),co,L,ty,+a.seed,+a.cap]);}catch(e){o={err:String(e),stack:String(e.stack).slice(0,800)};try{context.Battle.stop();}catch(_){}}
    o={co,L,ty,build,seed:+a.seed,...o,wallMs:Math.round(performance.now()-t)};out.push(o);
    fs.writeFileSync(a.out,JSON.stringify(out));console.log(JSON.stringify(o));
  }
  console.error('done',out.length,Math.round((performance.now()-start)/1000),'s');
})().catch(e=>{console.error(e);process.exitCode=1;});

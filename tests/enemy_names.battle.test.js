// node tests/overworld.test.js — actual battle and save progress, art loading is mocked here and covered by dex_art.test.js.
const assert=require('node:assert/strict'), fs=require('fs'),path=require('path'),vm=require('vm');
const C=require('../docs/core.js'),D=require('../docs/data.js'), base=path.join(__dirname,'../docs');
const seenText=[],noop=()=>{}, gradient={addColorStop:noop,setTransform:noop}, canvas=new Proxy({}, {get:(t,p)=>p==='createPattern'||p==='createRadialGradient'||p==='createLinearGradient'?()=>gradient:p==='getImageData'?()=>({data:new Uint8Array(1024)}):p==='measureText'?()=>({width:24}):p==='fillText'?(n)=>seenText.push([n,t.font]):p in t?t[p]:noop});
const elements=new Map(),el=()=>({style:{},dataset:{},classList:{toggle:noop,add:noop,remove:noop},addEventListener:noop,getContext:()=>canvas,querySelector:()=>null,querySelectorAll:()=>[],src:'',innerHTML:'',textContent:'',hidden:false});
const document={fonts:{load:()=>Promise.resolve([{}])},getElementById:x=>{if(!elements.has(x))elements.set(x,el());return elements.get(x)},createElement:()=>el(),querySelector:()=>null,querySelectorAll:()=>[],body:el(),addEventListener:noop,hidden:false};
class Img { constructor(){this.width=256;this.height=256} set src(s){this._src=s;queueMicrotask(()=>this.onload?.())}get src(){return this._src}}
class Matrix {translate(){return this}scale(){return this}}
const ctx=vm.createContext({C,D,document,Image:Img,DOMMatrix:Matrix,location:{search:''},innerWidth:390,innerHeight:844,performance:{now:()=>0},setTimeout,clearTimeout,addEventListener:noop,cancelAnimationFrame:noop,requestAnimationFrame:()=>0,console});
ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(base,'chant.js'),'utf8'),ctx);
vm.runInContext(fs.readFileSync(path.join(base,'battle.js'),'utf8'),ctx);

(async()=>{
 const Bt=ctx.Battle;
 async function check(course,layer,kind,i,name,system,translate=false){const r=C.newRun(course,749);r.layer=layer;r.map=C.makeMap(r.seed,layer);r.balls=[C.mk('fire',3)];r.char='';await Bt.start({run:r,node:{type:kind,r:0},big:i,P:C.derive(r),seed:11,set:{auto:false,soft:true,shake:false,dexTranslated:translate},onEnd:noop});const B=Bt.B,ns=D.nameScript(name);assert.equal(B.title,name,'canonical name for chant and logic unchanged');assert.equal(ns.system,system);const display=(translate&&system==='mirror')?name:ns.glyph;assert.equal(document.getElementById('bossName').textContent,display);B.st=.6;seenText.length=0;Bt.draw();const text=seenText.find(([k])=>k===display);assert(text,'actual canvas cutin draws true name');if(system&&!translate)assert(text[1].includes(system==='outer'?'OutsideScript':system==='mirror'?'MirrorNevra':'Nevra'),text.join(' '));if(system&&!translate)assert(!seenText.some(([k])=>k===name));if(system==='mirror'&&!translate){B.state='play';B.chants=[{kind:'g',e:{x:3,y:4,h:1},t:.5,l:2,c:ctx.CHANT.chantOf(name,'g',course)}];seenText.length=0;Bt.draw();assert(seenText.some(([k,font])=>k===B.chants[0].c.g&&font.includes('MirrorNevra')),'actual mirror chant render '+name);}Bt.stop();}
 for(const n of ['星くずのクジラ','氷の竜','火の鳥','地底の盲目竜'])for(const [co,rows] of Object.entries(D.BL)){const l=rows.findIndex(row=>row.some(b=>b.name===n));if(l>=0)await check(co,l+1,'boss',rows[l].findIndex(b=>b.name===n),n,'nevra');}
 for(const [course,id] of [['space','space_jelly'],['space','space_beast'],['forest','l3_sphere'],['forest','l3_organ']]){const e=[...D.ELITE_LAYERS.flat(),...(D.ELITE_C[course]||[])].find(q=>q.id===id);assert(e,id);const pool=D.elitePool(course,e.layer);await check(course,e.layer,'elite',pool.indexOf(e),e.name,'nevra');}
 const celestial=D.ELITE_C.space.find(e=>e.id==='space_beast');await check('space',3,'elite',D.elitePool('space',3).indexOf(celestial),celestial.name,'nevra');
 for(let L=1;L<=3;L++){for(let i=0;i<D.BL.overworld[L-1].length;i++)await check('overworld',L,'boss',i,D.BL.overworld[L-1][i].name,'outer');for(let i=0;i<D.elitePool('overworld',L).length;i++)await check('overworld',L,'elite',i,D.elitePool('overworld',L)[i].name,'outer');}
 await check('cave',1,'boss',0,D.BL.cave[0][0].name,'nevra');await check('forest',1,'boss',0,D.BL.forest[0][0].name,null);await check('desert',1,'boss',1,D.BL.desert[0][1].name,'nevra');await check('cave',2,'boss',0,D.BL.cave[1][0].name,null);await check('mirror',3,'boss',0,'？？？',null);
 for(const [course,id] of [['forest','forest_imp'],['forest','forest_treant'],['cave','cave_lizard'],['desert','desert_mummy'],['glacier','glacier_yeti'],['volcano','volcano_imp'],['cave','cave_bats'],['glacier','glacier_wolf']]){
  const e=D.ELITE_C[course].find(q=>q.id===id),pool=D.elitePool(course,e.layer),i=pool.indexOf(e);assert(i>=0);await check(course,e.layer,'elite',i,e.name,'nevra');if(['cave_bats','glacier_wolf'].includes(id))await check(course,e.layer,'elite',i,e.name,'nevra',true);
 }
 for(const name of ['キノコの王さま', '星読みの賢者', 'ミイラの番人', '雪だるま大王', '雪男の長老', '鍛冶屋の魔法使い', '小鬼の親分', '宇宙人の船長','光るスライムの母','隕石のゴーレム王']){
  for(const [course,rows] of Object.entries(D.BL)){const li=rows.findIndex(row=>row.some(q=>q.name===name));if(li>=0){const i=rows[li].findIndex(q=>q.name===name);await check(course,li+1,'boss',i,name,'nevra');if(['光るスライムの母','隕石のゴーレム王'].includes(name))await check(course,li+1,'boss',i,name,'nevra',true);}}
 }
 for(const name of ['石頭の騎士', '鐘鳴らしの番人', '蝋燭の修道鳥', '宇宙人の科学者', '笑う仮面の道化']){
  const e=[...D.ELITE_LAYERS.flat(),...Object.values(D.ELITE_C).flat()].find(q=>q.name===name),course=e.course||'forest';await check(course,e.layer,'elite',D.elitePool(course,e.layer).indexOf(e),name,D.isMirrorNative(name)?'mirror':'nevra');
 }
 for(let i=0;i<2;i++){const name=D.BL.mirror[0][i].name;await check('mirror',1,'boss',i,name,'mirror');await check('mirror',1,'boss',i,name,'mirror',true);}
 const fairy=D.ELITE_C.mirror.find(q=>q.id==='mirror_fairy');await check('mirror',fairy.layer,'elite',D.elitePool('mirror',fairy.layer).indexOf(fairy),fairy.name,'mirror');
 console.log('PASS mirrored names and actual chant draw, translation HUD; ten historical boss titles and thirteen actual historical elite HUD/canvas names; 12 actual Overworld HUD and canvas cutins; Nevra casters, ordinary golem and hidden mirror unchanged');
})().catch(e=>{console.error(e);process.exitCode=1;});

// Reproducible real Battle canvas fixtures and 256px crop assets.
// node tools/stage-dex-proofs.js <checkout> <proof-output-dir>
// Requires @napi-rs/canvas; the exported screenXY exists only in this test VM.
const fs=require('fs'),path=require('path'),vm=require('vm'),{createCanvas,Image,DOMMatrix,Path2D,GlobalFonts}=require('@napi-rs/canvas');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);const D=require(root+'/docs/data.js'),C=require(root+'/docs/core.js'),A=root+'/docs/assets';
GlobalFonts.registerFromPath('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','NotoJP');
const noop=()=>{},els=new Map();
function el(canvas=false){const o=canvas?createCanvas(390,844):{};Object.assign(o,{src:'',innerHTML:'',textContent:'',style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop},addEventListener:noop,querySelectorAll:()=>[],querySelector:()=>null,getBoundingClientRect:()=>({width:390,height:844,left:0,top:0})});return o;}
const getElementById=id=>{if(!els.has(id))els.set(id,el(id==='cv'));return els.get(id);};
class LocalImage extends Image {set src(v){super.src=fs.readFileSync(path.join(A,v.replace(/^assets\//,'').split('?')[0]));}}
const math=Object.create(Math);math.random=C.rng(34821);
const context={C,D,Math:math,Image:LocalImage,DOMMatrix,Path2D,document:{body:el(),getElementById,createElement:t=>el(t==='canvas'),querySelector:getElementById,querySelectorAll:()=>[],addEventListener:noop,hidden:false},innerWidth:390,innerHeight:844,devicePixelRatio:1,performance:{now:()=>0},location:{search:'?debug'},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,addEventListener:noop,setTimeout,clearTimeout,console};
context.window=context;vm.createContext(context);vm.runInContext(fs.readFileSync(root+'/docs/battle.js','utf8').replace('window.Battle = {force,','window.Battle = {screenXY:(x,y)=>[X(x),Y(y),T],force,'),context);

const Bt=context.Battle,dt=1/60,advance=n=>{for(let i=0;i<n;i++)Bt.tick(dt)};
const assert=require('node:assert/strict'),seen=new Set();let current=[];
async function init(co,layer=2,hard=false,kind='battle',morph=false,apex=false){
 current=[];const r=C.newRun(co,17,hard);r.layer=layer;r.balls=[C.mk('fire',3)];if(apex)r.ascension=D.ASCENSION.map(q=>q.id);
 await Bt.start({run:r,node:{type:kind,r:3},P:C.derive(r),seed:17,set:{auto:false,soft:true,shake:false},big:0,onSeen:k=>{seen.add(k);if(k.startsWith('sg_'))current.push(k);},onEnd:noop});
 const B=Bt.B;B.state='play';B.manual=true;B.t=8;B.st=8;B.warn=[];B.wave=B.waves.length;B.eb=[];B.hz=[];B.wT=1e9;B.grw=[];B.small=[];B.q=[];B.balls=[];
 if(!morph)B.m=B.m.map((row,y)=>row.map((_,x)=>x===0||y===0||x===row.length-1||y===B.m.length-1?1:0));
 B.p.x=5.5;B.p.y=8.5;B.p.inv=0;B.p.svx=B.p.svy=0;B.p.ldx=1;B.p.ldy=0;B.bot=(b,mv)=>mv([0,0]);B.en=[];
 const e=kind==='boss'?Bt.addEnemy({big:B.waves[0][0],boss:true,img:B.waves[0][0].img},8.5,2.5):Bt.addEnemy('rush',8.5,2.5);
 e.hp=e.max=1e6;e.born=3;e.frz=1e6;e.touch=0;e.cd=1e6;e.spd=0;e.sks=[];e.act=null;
 if(B.morph)B.morph.wait=morph?0:1e9;B.owTerrainAt=1e9;B.owWakeAt=1e9;B.earlyTerrainAt=1e9;B.magmaVentAt=1e9;B.dgGroundAt=1e9;B.smStageNext=1e9;
 assert.equal(current.length,0,'stage discovery before any warning');return B;
}
function capture(id,x,y,rad=2.5,hide=true){
 assert(current.includes(id),'not encountered '+id);assert.equal(current.filter(k=>k===id).length,1,'duplicate discovery '+id);
 const B=Bt.B;if(hide){B.p.x=8.5;B.p.y=14.5;for(const e of B.en){e.x=8.5;e.y=2.5;}B.txt=[];}
 Bt.draw();const cv=getElementById('cv'),[px,py,T]=Bt.screenXY(x,y),size=Math.min(390,Math.round(rad*2*T)),sx=Math.min(cv.width-size,Math.max(0,Math.round(px-size/2))),sy=Math.min(cv.height-size,Math.max(0,Math.round(py-size/2)));
 const tile=createCanvas(256,256);tile.getContext('2d').drawImage(cv,sx,sy,size,size,0,0,256,256);
 fs.writeFileSync(path.join(out,id+'.webp'),tile.toBuffer('image/webp'));fs.writeFileSync(path.join(out,id+'-proof.png'),cv.toBuffer('image/png'));
 console.log(id,px,py,size);
}
(async()=>{
 for(const co of ['desert','glacier']){
  const B=await init(co);B.dgGroundAt=0;advance(1);const q=B.dgGround;assert(q);advance(36);capture(co==='desert'?'sg_desert_current':'sg_glacier_slide',q.x,q.y,1.75);Bt.stop();
 }
 {const B=await init('glacier');B.earlyTerrainAt=0;advance(1);const h=B.hz.find(h=>h.art?.kind==='earlyTerrain');assert(h);advance(30);capture('sg_glacier_fissure',h.x,h.y,2.25);Bt.stop();}
 {const B=await init('volcano');B.magmaVentAt=0;advance(1);const h=B.hz.find(h=>h.art?.kind==='magmaVent');assert(h);advance(30);capture('sg_volcano_vent',h.x,h.y,2.3);Bt.stop();}
 {const B=await init('space');B.smStageNext=0;advance(1);let f=B.smStage;assert(f?.sign===1);assert(!current.includes('sg_space_repel'));advance(35);capture('sg_space_pull',f.x,f.y,2.3);B.p.x=3.5;B.p.y=8.5;B.smStage=null;B.smStageNext=0;advance(1);f=B.smStage;assert(f?.sign===-1);advance(35);capture('sg_space_repel',f.x,f.y,2.3);Bt.stop();}
 {const B=await init('mirror');B.p.x=3.5;B.smStageNext=0;advance(1);const f=B.smStage;assert(f);advance(40);capture('sg_mirror_reflect',(f.x+f.sx)/2,(f.y+f.sy)/2,3.5);Bt.stop();}
 for(const co of ['mirror','overworld']){
  const B=await init(co,3,false,co==='mirror'?'boss':'battle',true);assert(B.morph);advance(1);let q=B.morph.erase[0];
  if(!q){for(let i=0;i<100&&!B.grw.length;i++)advance(1);q=B.grw.find(w=>w.shift);}
  assert(q);advance(17);capture(co==='mirror'?'sg_mirror_morph':'sg_ow_morph',q.x+.5,q.y+.5,1.45);Bt.stop();
 }
 {const B=await init('overworld',3);B.en[0].x=5.5;B.en[0].y=5.5;B.owTerrainAt=0;advance(1);const q=B.rw.find(w=>w.owTerrain);assert(q);advance(11);capture('sg_ow_pulse',q.x,q.y,2.7);Bt.stop();}
 {const B=await init('overworld',2);B.owWakeAt=0;advance(1);const h=B.hz[0];assert(h);advance(35);capture('sg_ow_wake',h.x,h.y,2.2);Bt.stop();}
 {const B=await init('overworld',3);B.owWakeAt=0;advance(1);const h=B.hz.find(h=>h.art?.kind==='owWakeShards');assert(h);assert(!current.includes('sg_ow_echo'));advance(35);capture('sg_ow_shards',h.x,h.y,3.5);B.p.x=5.5;B.p.y=11.5;while(!h.on)advance(1);for(let i=0;i<40&&!B.owWakeEchoN;i++)advance(1);const echo=B.hz.find(h=>h.art?.kind==='owWakeEcho');assert(echo);advance(24);capture('sg_ow_echo',(echo.x+h.x)/2,(echo.y+h.y)/2,3.6);Bt.stop();}
 {const B=await init('overworld',3,true,'boss',false,true);assert(B.apex);B.apexFractureAt=0;advance(1);const h=B.hz.find(h=>h.apex);assert(h);advance(30);const h2=B.hz.filter(v=>v.apex).at(-1);capture('sg_ow_apex',(h.x+h2.x)/2,(h.y+h2.y)/2,3.15);Bt.stop();}
 {const B=await init('desert');B.li=0;B.row=0;B.dgGroundAt=0;advance(60);assert.equal(current.length,0);Bt.stop();}
 {const B=await init('overworld',3,false,'battle',true);B.lab={};advance(60);assert.equal(current.length,0,'lab discovery prohibited');Bt.stop();}
 assert(D.STAGE_GIMMICKS.every(q=>seen.has(q.id)),'all stage encounters proven');console.log('All stage codex icons rendered from actual Battle draws and callbacks');
})().catch(e=>{console.error(e);process.exitCode=1;});

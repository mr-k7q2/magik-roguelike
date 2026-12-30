// Image-backed combat FX, deterministic canvas contract test (no browser/GPU required).
// Run: node tests/combat_art.test.js
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const base = path.join(__dirname,'../docs'), D = require('../docs/data.js');
const calls=[], strokes=[], stack=[];
const canvas = () => ({getContext:()=>ctx,addEventListener(){}, width:320,height:320});
const ctx = new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},drawImage(im,...args){assert(im && im.width>0);assert(args.every(Number.isFinite),'invalid image geometry: '+args);calls.push({im,args,alpha:this.globalAlpha})},stroke(){strokes.push(1)},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return {addColorStop(){}}}}, {get(o,k){return k in o?o[k]:()=>{}}});
const env={console,D,C:{clamp:(x,a,b)=>Math.max(a,Math.min(b,x))},location:{search:''},document:{getElementById:canvas,createElement:canvas,addEventListener(){}},addEventListener(){}};
env.window=env;vm.createContext(env);
let source=fs.readFileSync(path.join(base,'battle.js'),'utf8');
source=source.replace('window.Battle = {','window.testArt={SH,FX,IMG,formDraw,shLine,artCircle,spawnRift,warningPatch,warningRay,ebul,part,rarePose,init(b){B=b}}; window.Battle = {');
vm.runInContext(source,env);
const t=env.testArt;
for(const [name,n]of Object.entries(t.SH)){
 const file=path.join(base,'assets',name+'.webp');assert(fs.existsSync(file),name);
 // Decode VP8X or VP8L or VP8 header (WebP supplied sprites).
 const x=fs.readFileSync(file);let w,h;
 for(let i=12;i+8<x.length;){const tag=x.toString('ascii',i,i+4),size=x.readUInt32LE(i+4),s=i+8;
   if(tag==='VP8X'){w=1+x.readUIntLE(s+4,3);h=1+x.readUIntLE(s+7,3);break;}
   if(tag==='VP8L'){const b=x.readUInt32LE(s+1);w=(b&0x3fff)+1;h=((b>>>14)&0x3fff)+1;break;}
   if(tag==='VP8 '){w=x.readUInt16LE(s+6)&0x3fff;h=x.readUInt16LE(s+8)&0x3fff;break;}
   i=s+size+(size%2);
 }
 assert(w>0&&h>0&&w%n===0,'invalid spritesheet '+name);t.IMG[name]={width:w,height:h,name};
}
const B={t:1,shLog:{},p:{x:5,y:8},co:{id:'forest'},fm:[
 {k:'beam',s:{col:'#8affa0'},mini:false,t:.1,l:.4,pts:[[2,2],[7,2],[7,7]]},
 {k:'aura',s:{col:'#b488ff'},mini:true,t:.1,l:1,x:5,y:8,r:2}
]};
t.init(B);
t.formDraw();assert.equal(strokes.length,0,'player beam/aura must not use primitive strokes with art loaded');
assert(B.shLog.fx_beam_sheet&&B.shLog.laser_light&&B.shLog.laser_reflect&&B.shLog.fx_clay_spark&&B.shLog.fx_aura_sheet);
const before=calls.length;t.shLine('fx_ebeam_sheet',4,null,0,0,20,0,1,.8,.9);
assert.equal(calls.length-before,3,'long beam should use at most three tiles');
for(const k of ['forest','cave','desert','glacier','volcano','space','mirror','overworld']){B.co.id=k;assert(t.ebul({x:2,y:2,r:.16,vx:1,vy:0}));assert(B.shLog['eb_'+k]);}
assert(t.ebul({art:'page',x:2,y:2,r:.16,vx:1,vy:0}));assert(B.shLog.fx_page_sheet);
const warnStroke=strokes.length;t.spawnRift(4,4,-2,1);t.spawnRift(4,4,.7,1);assert(B.shLog.warning_portal&&B.shLog.fx_clay_spark&&!B.shLog.fx_forbid_gate_sheet);
t.warningRay(1,1,5,5,'#b18aff',.25);t.warningPatch(4,4,.8,'#c69aee');assert(B.shLog.warning_ray&&B.shLog.warning_patch&&B.shLog.fx_quake_sheet);assert.equal(strokes.length,warnStroke,'forecast has no vector outlines');
const savedSpark=t.IMG.fx_clay_spark,savedQuake=t.IMG.fx_quake_sheet;delete t.IMG.fx_clay_spark;delete t.IMG.fx_quake_sheet;
t.warningRay(1,1,5,5,'#b18aff',.25);t.warningPatch(4,4,.8,'#c69aee');t.spawnRift(4,4,.5);assert.equal(strokes.length,warnStroke,'missing forecast assets cannot fall back to outlines');t.IMG.fx_clay_spark=savedSpark;t.IMG.fx_quake_sheet=savedQuake;
for(const k of ['pop','ring','bolt'])t.part({k,t:.1,l:.4,x:3,y:4,x2:5,y2:6,col:'#ffcc00',r:1});
for(const k of ['fx_hit_sheet','fx_bolt_sheet','fx_ring_sheet'])assert(B.shLog[k]);
for(const ch of ['maskbook','eyemage']){const e={rare:ch,img:'el_rare_'+ch,slots:[]};for(const p of ['body','cast','big','down']){const k=e.img+'_'+p;assert(fs.existsSync(path.join(base,'assets',k+'.webp')));t.IMG[k]={width:420,height:480};}assert.equal(t.rarePose(e),e.img+'_body');e.slots=[{act:{k:'r_pages'}}];assert.equal(t.rarePose(e),e.img+'_cast');e.open2=2;assert.equal(t.rarePose(e),e.img+'_down');}
assert.equal(stack.length,0,'canvas state balanced');console.log('PASS combat art: spritesheets, beam/aura, eight course bullets, pages, rare poses, spawn FX, hit/ring/bolt.');

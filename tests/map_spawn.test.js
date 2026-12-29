// Run the real battle engine in a headless, mocked DOM/canvas runtime.
// See map_spawn.test.py for the separate interactive browser regression.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const C = require('../docs/core.js'), D = require('../docs/data.js');
const gradient = {addColorStop(){}}, draw = new Proxy({}, {get(t, k) {
  if (k in t) return t[k];
  if (k === 'createPattern') return () => ({setTransform(){}});
  if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => gradient;
  if (k === 'getImageData') return () => ({data: new Uint8ClampedArray(1024)});
  return () => {};
}});
const classes = {add(){},remove(){},toggle(){}};
const element = () => ({style:{setProperty(){}},classList:classes,dataset:{},src:'',getContext:()=>draw,addEventListener(){},querySelectorAll:()=>[],querySelector:()=>null});
const els = {};
const document = {body:element(), createElement:element, getElementById:k=>els[k] || (els[k]=element()), querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},hidden:false};
class Image { constructor(){this.width=512;this.height=512;} set src(_){this.onload?.();} }
class DOMMatrix { translate(){return this;} scale(){return this;} }
const context = {document,Image,DOMMatrix,C,D,location:{search:'?debug'}, innerWidth:390,innerHeight:844,devicePixelRatio:1,performance,console,requestAnimationFrame:()=>0,cancelAnimationFrame(){},addEventListener(){},setTimeout,clearTimeout};
context.window=context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(require.resolve('../docs/battle.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(require.resolve('./map_spawn_cases.js'),'utf8'),context);
(async () => {
  const Bt=context.Battle, run=C.newRun('forest',47);run.layer=3;run.map=C.makeMap(run.seed,3);run.balls=[C.mk('fire',3)];run.phase='map';run.gold=300;run.hp=70;
  await Bt.start({run,node:run.map.at(-1)[0],seed:47,P:C.derive(run),set:{soft:true,auto:false},big:-1,onEnd(){}});
  assert.equal(Bt.B.row,9,'extra shop must not increase boss difficulty');
  context.__g={Battle:Bt,C,D};
  const r=context.mapSpawnCases();
  assert.ok(r.blockedOrigin>0,JSON.stringify(r));
  assert.equal(r.fail.length,0,JSON.stringify(r));
  console.log('OK actual battle engine under mocked canvas (seeded elite/boss waves and wall collisions):',JSON.stringify(r));
})().catch(e => {console.error(e);process.exitCode=1;});

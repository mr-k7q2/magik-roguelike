// Runtime score, true meter changes, PCM timbres and transport. No browser required.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
global.window={};require('../docs/music.js');const M=window.MUS,counts=[];
assert.deepEqual(M.owBpm,[102,142,166]);
M.floor=1;
const sha=require('node:crypto').createHash;
assert.equal(sha('sha256').update(JSON.stringify(M.trace('battle_overworld',96,3))).digest('hex'),'b16941ef83cb9d9187d9b1763b68000737cf46f8410a01af12c9b5ee44f735f5','accepted L1 score stays identical');
assert.equal(sha('sha256').update(fs.readFileSync(path.join(__dirname,'../docs/audio/overworld/overworld_L1.m4a'))).digest('hex'),'4440dbf1d5777ee16b9df07f139d3c38fb34c979b48f1965a1b1526e3ca7c8e8','accepted L1 audio stays identical');
M.floor=2;
assert.equal(sha('sha256').update(JSON.stringify(M.trace('battle_overworld',96,3))).digest('hex'),'a6dbbe50e14dba1c88830449cb1cfa044d68de4f59571cf704fc83862bf423ec','accepted L2 score stays identical');
assert.equal(sha('sha256').update(fs.readFileSync(path.join(__dirname,'../docs/audio/overworld/overworld_L2.m4a'))).digest('hex'),'11ce37c8f57d8e739ec5e4d1ee3fee682ba6ac84c74911ec079fd8acbcc4cede','accepted L2 audio stays identical');
M.floor=3;
const broken=new Set(['owRuin','owShard','owGrit']),original=M.trace('battle_overworld',96,3).filter(q=>!broken.has(q.k));
assert.equal(sha('sha256').update(JSON.stringify(original)).digest('hex'),'c7009655e4daaf883a5a7f681360e4a7f7f7f638b91e7b88c39757b2d779f791','L3 original underlying harmony and rhythm stay identical');
const fractures=M.trace('battle_overworld',48,0).filter(q=>broken.has(q.k));
assert(fractures.length>=130&&new Set(fractures.map(q=>q.k)).size===3);
assert(fractures.filter(q=>M.owSection(q.bar).s==='chorus').length>=80);
assert(fractures.filter(q=>M.owSection(q.bar).s==='break').length<=4);
assert(fractures.some(q=>Math.abs(q.pan)>.9));
assert(fractures.some(q=>Math.abs(q.exactT/(60/166/4)-Math.round(q.exactT/(60/166/4)))>.15),'fractional-step fragments');
for(let f=1;f<=3;f++){
 M.floor=f;M.form=true;
 const e=M.trace('battle_overworld',96,0),first=e.filter(x=>x.bar<48),part=s=>first.filter(x=>M.owSection(x.bar).s===s);
 assert(first.every(q=>q.k.startsWith('ow')&&q.notes.length===1&&q.exactD>0&&Number.isFinite(q.velocity)));
 assert(new Set(first.map(q=>q.meter)).size>=4,'real meter changes');
 for(const q of first)assert.equal(q.meter,M.owMeter[f-1][q.bar%8]);
 const br=part('break'),pressure=br.filter(q=>q.k==='owPressure');
 assert.equal(pressure.length,3);assert(pressure[0].velocity<pressure[1].velocity&&pressure[1].velocity<pressure[2].velocity);
 assert(br.every(q=>!['owMembrane','owImpact','owRoot','owShell','owTendon'].includes(q.k)));
 assert(part('chorus').filter(q=>q.k==='owRoot').length>part('A').filter(q=>q.k==='owRoot').length);
 assert(part('chorus').length/12>part('A').length/8*1.25,'chorus instrumentation is thicker');
 if(f===3)assert(part('chorus').some(q=>q.k==='owTendon'));else assert(!first.some(q=>q.k==='owTendon'));
 const boss=M.trace('boss_overworld',48,0);assert(boss.at(-1).t<first.at(-1).t);assert(boss.length>first.length);
 const hot=M.trace('battle_overworld',48,3);assert(hot.length>first.length);
 assert.equal(hot.filter(q=>M.owSection(q.bar).s==='break').length,br.length,'awakening preserves the break');
 const a=first.filter(q=>q.bar===30&&q.k==='owReed').map(q=>q.notes[0]),b=e.filter(q=>q.bar===78&&q.k==='owReed').map(q=>q.notes[0]);assert.notDeepEqual(a,b,'next cycle varies theme');
 assert(first.every(q=>Math.abs(q.exactT-q.t)<.0002));counts.push(first.length);
}
assert(counts[0]<counts[1]&&counts[1]<counts[2]);assert(M.titles.battle_overworld.length===3);
const names=[...new Set(M.trace('battle_overworld',48,3).map(q=>q.k))];
for(const name of names){const a=M.owPCM(name,62,.8),b=M.owPCM(name,62,.8);assert.deepEqual(a,b);assert(a.every(Number.isFinite));assert(Math.abs(a[0])<1e-6&&Math.abs(a.at(-1))<1e-6);assert(a.some(x=>Math.abs(x)>.02));}
// Headless WebAudio transport with actual custom note buffers, no fake events.
const started=[],timers=new Map();let timerId=0;
const param=()=>({value:0,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}});
const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),Q:param(),threshold:param(),ratio:param(),attack:param(),release:param(),knee:param(),delayTime:param(),pan:param()});
const ac={sampleRate:24000,currentTime:1,state:'running',destination:node(),createBuffer(n,len,sr){const ch=Array.from({length:n},()=>new Float32Array(len));return {length:len,sampleRate:sr,getChannelData:i=>ch[i]};},createGain:node,createDynamicsCompressor:node,createBiquadFilter:node,createConvolver:node,createDelay:node,createStereoPanner:node,createPeriodicWave:()=>({}),createBufferSource(){return {...node(),start(t){started.push([t,this.buffer]);},stop(){}}}};
const ctx=vm.createContext({window:null,console,setInterval:f=>{let id=++timerId;timers.set(id,f);return id;},clearInterval:id=>timers.delete(id),setTimeout:()=>0,SFX:{ctx:()=>ac}});ctx.window=ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/music.js'),'utf8'),ctx);const G=ctx.MUS;G.floor=1;G.form=true;G.play('battle_overworld');assert(G.playing());assert(started.length>=2);assert(started.every(([,b])=>b.sampleRate===24000));const old=[...timers.keys()][0];G.heat(300);assert.equal(G.level(),3);G.play('battle_overworld');assert.equal([...timers.keys()][0],old);ac.currentTime+=2;timers.get(old)();assert(started.length>2);G.floor=2;G.play('battle_overworld');assert.notEqual([...timers.keys()][0],old);G.stop();assert(!G.playing());
const dir=path.join(__dirname,'../docs/audio/overworld');
if(fs.existsSync(path.join(dir,'preview-metadata.json'))){const p=JSON.parse(fs.readFileSync(path.join(dir,'preview-metadata.json'),'utf8'));assert.equal(p.length,3);for(const q of p){assert(q.truePeak< -1.5&&q.contrastDb>4);const file=path.join(dir,'overworld_L'+q.layer+'.m4a');assert(fs.statSync(file).size>100000);const info=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',file],{encoding:'utf8'}));assert(Math.abs(+info.format.duration-q.loopSeconds)<.08);assert.equal(+info.streams[0].channels,2);}}
console.log('OK overworld three floor scores, boss, 4–5 meters, break/chorus variation, awakening, deterministic PCM and real transport hooks');

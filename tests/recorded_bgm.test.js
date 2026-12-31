'use strict';
// Exact recorded transport, route matrix, fallback, clock, memory, pause, and cancellation.
// Audio buffers here are test-only PCM metadata. Native codec/sample-grid test is separate.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const E=fs.readFileSync(require.resolve('../docs/recorded_bgm.js'),'utf8');
const M=fs.readFileSync(require.resolve('../docs/music.js'),'utf8');
const COURSES=['forest','cave','desert','glacier','volcano','space','mirror','overworld'];
const CATALOG=Object.fromEntries(COURSES.flatMap(co=>[
 ...Array.from({length:co==='overworld'?4:3},(_,i)=>['battle_'+co+'@'+(i+1),{src:'audio/musa/'+co+'-'+(i+1)+'.mp3',name:co+' '+(i+1),bpm:120,gain:.55,loopStartFrame:0,loopEndFrame:48000,sourceRate:48000,duration:1,channels:2}]),
 ['elite_'+co,{src:'audio/musa/'+co+'-elite.mp3',name:co+' elite',bpm:144,gain:.8,loopStartFrame:0,loopEndFrame:48000,sourceRate:48000,duration:1,channels:2}]
]));
const assertPlain=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
const wait=async()=>{for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r));};
const pcm=(n=48000,sr=48000,ch=2)=>({length:n,sampleRate:sr,numberOfChannels:ch,duration:n/sr,getChannelData:()=>new Float32Array(12)});
function setup({deviceMemory=8,realSynth=false}={}){
 const params=()=>({value:0,events:[],setValueAtTime(v,t){this.value=v;this.events.push(['set',v,t]);},linearRampToValueAtTime(v,t){this.value=v;this.events.push(['ramp',v,t]);},exponentialRampToValueAtTime(v,t){this.value=v;},setTargetAtTime(v,t){this.value=v;this.events.push(['target',v,t]);},cancelScheduledValues(){}});
 const node=()=>({connect(other){this.to=other;},disconnect(){this.disconnected=true;},gain:params(),frequency:params(),Q:params(),threshold:params(),ratio:params(),attack:params(),release:params(),knee:params(),delayTime:params(),pan:params(),detune:params(),playbackRate:params()});
 let pendingDecode=[],decoded=[],starts=[],sources=[],medias=[],gains=[],fetches=[],timers=new Map(),intervals=new Map(),listen={},docListen={},tid=0;
 let decodeAsync=false,buffer=pcm(),status=200,size=32,fetchGate=null;
 const ac={sampleRate:48000,currentTime:1,state:'running',destination:node(),createGain(){const g=node();gains.push(g);return g;},createBuffer(n,len,sr){const ch=Array.from({length:n},()=>new Float32Array(len));return{length:len,sampleRate:sr,numberOfChannels:n,duration:len/sr,getChannelData:i=>ch[i]};},
  createDynamicsCompressor:node,createWaveShaper:node,createBiquadFilter:node,createConvolver:node,createDelay:node,createStereoPanner:node,createPeriodicWave(){return {};},createOscillator(){return {...node(),start(){},stop(){},setPeriodicWave(){}};},
  createBufferSource(){const s={...node(),start(t,o=0){starts.push({source:this,t,o,end:this.loopEnd,start:this.loopStart,loop:this.loop});},stop(){this.stopped=true;}};sources.push(s);return s;},createMediaElementSource(el){return {...node(),media:el};},
  decodeAudioData(){decoded.push(buffer);if(decodeAsync)return new Promise((ok,no)=>pendingDecode.push({ok,no,buffer}));return Promise.resolve(buffer);},
  resume(){this.state='running';return Promise.resolve();}};
 const doc={hidden:false,addEventListener:(k,v)=>docListen[k]=v,createElement(){const el={paused:true,readyState:3,currentTime:0,play(){this.paused=false;this.onplaying?.();return Promise.resolve();},pause(){this.paused=true;},removeAttribute(){},load(){}};medias.push(el);return el;}};
 const ctx={window:null,console,AbortController,document:doc,navigator:{deviceMemory},ArrayBuffer,Uint8Array,fetch:(url,o)=>{fetches.push({url,o});const response={ok:status===200,status,headers:{get:()=>size},arrayBuffer:async()=>new ArrayBuffer(32)};return fetchGate?fetchGate.then(()=>response):Promise.resolve(response);},SFX:{ctx:()=>ac},
 setTimeout:f=>{const id=++tid;timers.set(id,f);return id;},clearTimeout:id=>timers.delete(id),setInterval:f=>{const id=++tid;intervals.set(id,f);return id;},clearInterval:id=>intervals.delete(id),addEventListener:(k,f)=>listen[k]=f};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(E,ctx);if(realSynth)vm.runInContext(M,ctx);
 return {ctx,ac,doc,listen,docListen,fetches,gains,starts,sources,medias,timers,intervals,decoded,pendingDecode,get R(){return ctx.RECORDEDBGM;},get M(){return ctx.MUS;},setBuffer:v=>buffer=v,setDecodeAsync:v=>decodeAsync=v,setFetchGate:v=>fetchGate=v,setStatus:v=>status=v,setSize:v=>size=v};
}
(async()=>{
 const a=setup(),r=a.R;
 assert.equal(r.enabled,false);assert.equal(r.keys().length,33,'release catalog is present but nothing fetches on boot');assert.equal(a.fetches.length,0);
 assert.equal(r.configure({...CATALOG,invalid:CATALOG.elite_cave,'battle_forest@9':CATALOG.elite_cave}),33);
 assert.equal(r.keys().length,33);
 assertPlain(r.route('forest',2,'elite'),{id:'elite',floor:2,fallback:'elite',recorded:false});
 assertPlain(r.route('overworld',4,'boss'),{id:'boss_overworld',floor:3,fallback:'boss_overworld',recorded:false});
 assert.equal(r.play('battle_forest',2),false);assert.equal(a.fetches.length,0);
 r.enabled=true;for(const co of COURSES){
   for(let floor=1;floor<=(co==='overworld'?4:3);floor++){
     assertPlain(r.route(co,floor,'battle'),{id:'battle_'+co,floor,fallback:'battle_'+co,recorded:true});
   }
   assertPlain(r.route(co,3,'elite'),{id:'elite_'+co,floor:3,fallback:co==='overworld'?'battle_overworld':'elite',recorded:true});
   if(co!=='overworld')assertPlain(r.route(co,3,'boss'),{id:'boss_'+co,floor:3,fallback:'boss_'+co,recorded:false});
 }
 assertPlain(r.route('overworld',4,'boss'),{id:'battle_overworld',floor:4,fallback:'boss_overworld',recorded:true});
 assert.equal(r.route('forest',2,'shop').recorded,false);assert.equal(r.route('forest',2,'rift').recorded,false);
 // guard region not equal to full container: exact decoded frame range, pause phase.
 const guarded={...CATALOG['battle_forest@1'],loopStartFrame:4096,loopEndFrame:52096,duration:56192/48000};
 r.configure({'battle_forest@1':guarded});a.setBuffer(pcm(56192));let ready=0,failed=0;
 assert(r.play('battle_forest',1,{onReady:()=>ready++,onFail:()=>failed++}));await wait();
 assert.equal(r.active,'battle_forest@1');assert.equal(r.pending,null);assert.equal(r.mode,'buffer');
 assert.equal(ready,1);assert.equal(failed,0);assert.equal(a.fetches.length,1);
 const first=a.starts.at(-1);assert.equal(first.start,4096/48000);assert.equal(first.end,52096/48000);assert.equal(first.o,first.start);assert(first.loop);
 assert(r.play('battle_forest',1));await wait();assert.equal(a.starts.length,1);
 a.ac.currentTime=first.t+2.375;assert(Math.abs(r.clock().pos-(first.start+.375)/.125)<1e-9);
 r.pause();assert.equal(r.clock(),null);assert(first.source.stopped);a.ac.currentTime+=10;r.resume();
 assert(Math.abs(a.starts.at(-1).o-(first.start+.375))<1e-9);assert.equal(ready,1,'resume must not register twice');
 r.setVol(1);assert(a.gains.some(g=>Math.abs(g.gain.value-.55)<1e-9));
 // hidden while active: sample clock not counted when context suspended.
 a.doc.hidden=true;a.docListen.visibilitychange();a.ac.state='suspended';assert.equal(r.clock(),null);
 a.doc.hidden=false;a.docListen.visibilitychange();await wait();assert.equal(a.ac.state,'running');
 r.stop(true);assert.equal(r.memory,0);assert.equal(r.active,null);

 // A pending buffer cannot become active while the context has no user gesture.
 const g=setup(),gr=g.R;g.ac.state='suspended';let gestureReady=0;
 gr.configure(CATALOG);gr.enabled=true;g.ac.resume=()=>Promise.reject(Error('gesture required'));
 gr.play('battle_forest',1,{onReady:()=>gestureReady++});await wait();assert.equal(gr.pending,'battle_forest@1');assert.equal(gr.active,null);assert.equal(gestureReady,0);
 g.ac.resume=()=>{g.ac.state='running';return Promise.resolve();};g.listen.pointerup();await wait();
 assert.equal(gr.active,'battle_forest@1');assert.equal(gestureReady,1);gr.stop(true);

 // Truncated/invalid catalog, bounded bytes and safe stream fallback.
 const b=setup(),q=b.R;const full=CATALOG['battle_forest@1'];
 assert.equal(q.configure({'battle_forest@1':{...full,src:'https://bad.invalid/a.mp3'},'battle_cave@1':{...full,loopEndFrame:-1},'battle_space@1':{...full,bpm:0},'elite_forest':{...full,sourceRate:0},'elite_space':{...full,revision:'../evil'}}),0);
 q.configure({'battle_forest@1':full,'battle_forest@2':guarded});q.enabled=true;b.setBuffer(pcm(47872));
 let streamReady=0,bad=0;
 q.play('battle_forest',1,{onReady:()=>streamReady++,onFail:()=>bad++});await wait();
 assert.equal(q.mode,'media','truncated whole-file only may fall back to media');assert.equal(streamReady,1);
 q.pause();assert(b.medias.at(-1).paused);q.resume();assert(!b.medias.at(-1).paused);
 b.doc.hidden=true;b.docListen.visibilitychange();assert(b.medias.at(-1).paused);b.doc.hidden=false;b.docListen.visibilitychange();assert(!b.medias.at(-1).paused);
 q.play('battle_forest',2,{onFail:()=>bad++});await wait();assert.equal(q.pending,null);assert.equal(q.active,null);assert.equal(bad,1,'guarded interior must not simulate with stream');
 b.setSize(q.limits.encoded+1);q.play('battle_forest',2,{onFail:()=>bad++});await wait();assert.equal(bad,2,'encoded size is capped');
 q.stop(true);assert.equal(q.memory,0);
 const low=setup({deviceMemory:2});assert.equal(low.R.limits.pcmTrack,32*1024*1024);assert.equal(low.R.limits.pcmTotal,48*1024*1024);
 const tooLong={...full,loopEndFrame:48000*200,duration:200};low.R.configure({'battle_forest@1':tooLong});low.R.enabled=true;low.R.play('battle_forest',1);await wait();assert.equal(low.R.mode,'media');assert.equal(low.fetches.length,0,'oversized decoded track should not even fetch for PCM');low.R.stop(true);
 // Serialized decode and stale pending cannot revive on next scene.
 const f=setup(),fr=f.R;let allowFetch;f.setFetchGate(new Promise(ok=>allowFetch=ok));
 fr.configure(CATALOG);fr.enabled=true;let cancelled=0;
 fr.play('battle_cave',1,{onReady:()=>cancelled++});await wait();assert.equal(f.fetches.length,1);fr.stop(true);
 assert(f.fetches[0].o.signal.aborted);allowFetch();await wait();assert.equal(f.decoded.length,0);assert.equal(cancelled,0);
 const d=setup(),x=d.R;d.setDecodeAsync(true);x.configure(CATALOG);x.enabled=true;let stale=0,fresh=0;
 x.play('battle_cave',1,{onReady:()=>stale++});await wait();assert(x.decoding&&d.pendingDecode.length===1);
 x.play('battle_cave',2,{onReady:()=>fresh++});await wait();assert.equal(d.pendingDecode.length,1);assert.equal(d.fetches.length,1);
 d.pendingDecode.shift().ok(pcm());await wait();assert.equal(stale,0);assert.equal(d.pendingDecode.length,1);assert.equal(d.fetches.length,2);
 d.pendingDecode.shift().ok(pcm());await wait();assert.equal(fresh,1);assert.equal(x.active,'battle_cave@2');
 x.play('battle_cave',3,{onReady:()=>stale++});await wait();x.stop(true);d.pendingDecode.shift().ok(pcm());await wait();assert.equal(stale,0);assert.equal(x.memory,0);assert.equal(x.active,null);
 const budget=setup(),br=budget.R,large={...full,duration:143,loopEndFrame:143*48000};
 br.configure({'battle_cave@1':large,'battle_cave@2':large,'battle_cave@3':large});br.enabled=true;budget.setBuffer(pcm(143*48000));
 br.play('battle_cave',1);await wait();assert.equal(br.memory,143*48000*2*4);
 for(const f of [2,3]){br.play('battle_cave',f);await wait();assert.equal(br.active,'battle_cave@'+f);assert.equal(br.memory,143*48000*2*4,'old fade is disposed before total PCM exceeds 96 MiB');}
 br.stop(true);assert.equal(br.memory,0);
 // MUSA transport integration preserves existing MUS clock, floor and legacy fallback.
 const m=setup({realSynth:true}),mu=m.M,rr=m.R;const heard=[];
 mu.heard=(id,floor)=>heard.push([id,floor]);mu.form=true;rr.configure(CATALOG);mu.playBattle('forest',2,'elite');
 assert.equal(mu.cur,'elite');assert.equal(m.fetches.length,0);assert.equal(mu.floor,2);
 mu.setRecorded(true);assert.equal(mu.titles.battle_overworld.length,4);assert(mu.songs.includes('elite_forest'));
 assert.equal(mu.titles.battle_forest[0],'木漏れ日の悪戯');assert.match(mu.names.elite_forest,/七つの根/);
 // Map → fight uses the same key, so neither queued decode nor active sample clock restarts.
 mu.playBattle('forest',1,'battle');assert.equal(mu.transport.phase,'loading');
 mu.playBattle('forest',1,'battle');await wait();assert.equal(mu.transport.phase,'recorded');
 const nFetch=m.fetches.length,nStart=m.starts.length,pos=mu.pos();m.ac.currentTime+=2;
 mu.playBattle('forest',1,'battle');await wait();assert.equal(m.fetches.length,nFetch);assert.equal(m.starts.length,nStart);assert(mu.pos()>pos);

 mu.playBattle('forest',2,'elite');await wait();assert.equal(mu.cur,'elite_forest');assert.equal(rr.active,'elite_forest');assert.equal(mu.floor,2);assert.equal(m.intervals.size,0,'no parallel synth after ready');
 assert.equal(mu.step(),60/144/4);assert(heard.some(x=>x[0]==='elite_forest'));
 mu.playBattle('overworld',4,'boss');await wait();assert.equal(mu.cur,'battle_overworld');assert.equal(mu.floor,4);assert.equal(rr.active,'battle_overworld@4');assert(heard.some(x=>x[0]==='battle_overworld'&&x[1]===4));
 mu.pause();assert.equal(mu.pos(),null);mu.resume();assert.notEqual(mu.pos(),null);
 mu.setRecorded(false);assert.equal(rr.active,null);assert.equal(mu.cur,'boss_overworld');assert.equal(mu.titles.battle_overworld.length,3);assert(!mu.songs.includes('elite_forest'));
 mu.setRecorded(true);m.setDecodeAsync(true);mu.playBattle('forest',3,'battle');await wait();
 assert.equal(rr.pending,'battle_forest@3');mu.play('title');m.pendingDecode.shift().ok(pcm());await wait();assert.equal(mu.cur,'title');assert.equal(rr.active,null);
 mu.playBattle('mirror',2,'battle');await wait();mu.on=false;m.pendingDecode.shift().ok(pcm());await wait();assert(!mu.playing());assert.equal(rr.active,null);assert.equal(mu.cur,null);
 mu.on=true;mu.playBattle('mirror',2,'battle');await wait();m.pendingDecode.shift().ok(pcm());await wait();assert.equal(rr.active,'battle_mirror@2');
 mu.stop();assert.equal(rr.active,null);assert.equal(mu.cur,null);
 console.log('PASS recorded 33 routes, sample-grid loop/pause/gesture/clock, valid stream-only fallback, encoded/low-memory budget, serialized stale decode cancellation, MUS synth/DEV fallback lifecycle, layered hearing & OW4, mute/title stop.');
})().catch(e=>{console.error(e);process.exitCode=1;});

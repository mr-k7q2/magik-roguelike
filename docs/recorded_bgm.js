'use strict';
// Approved, explicitly registered MUSA masters only. No audio at boot or in default mode.
(() => {
 const COURSES=['forest','cave','desert','glacier','volcano','space','mirror','overworld'];
 const CATALOG={}; // e.g. 'battle_forest@1':{src:'audio/musa/forest-1.ogg',name:'...',bpm:120,gain:.55,loopStartFrame:0,loopEndFrame:4410000,sourceRate:44100,duration:100,channels:2}
 const entries=new Map(), validKey=k=>COURSES.some(c=>k==='elite_'+c||Array.from({length:c==='overworld'?4:3},(_,i)=>'battle_'+c+'@'+(i+1)).includes(k));
 const MB=1024*1024,LOW=typeof navigator!=='undefined'&&navigator.deviceMemory>0&&navigator.deviceMemory<=2;
 const LIMITS=Object.freeze({pcmTrack:(LOW?32:60)*MB,pcmTotal:(LOW?48:96)*MB,encoded:20*MB,decodeMs:10000,streamMs:3500,outputGain:.55});
 const validTime=x=>Number.isFinite(x)&&x>=0;
 function normalize(k,v){
  if(!validKey(k)||!v||typeof v.name!=='string'||!v.name.trim()||!/^audio\/musa\/[\w.-]+\.(mp3|ogg|m4a)$/.test(v.src)||!Number.isFinite(v.bpm)||v.bpm<=0||v.bpm>400||!Number.isFinite(v.gain)||v.gain<=0||v.gain>1)return null;
  const frames=['loopStartFrame','loopEndFrame','sourceRate'].some(q=>Object.hasOwn(v,q));
  let start=v.loopStart??0,end=v.loopEnd??null;
  if(frames){
   if(!Number.isInteger(v.loopStartFrame??0)||!Number.isInteger(v.loopEndFrame)||!Number.isInteger(v.sourceRate)||v.sourceRate<8000||v.sourceRate>192000||Object.hasOwn(v,'loopStart')||Object.hasOwn(v,'loopEnd'))return null;
   start=(v.loopStartFrame??0)/v.sourceRate;end=v.loopEndFrame/v.sourceRate;
  }
  const duration=v.duration??end,channels=v.channels??2;
  if(!validTime(start)||(end!==null&&(!validTime(end)||end<=start))||(duration!==null&&(!validTime(duration)||duration<=0||end!==null&&duration+1e-6<end))||![1,2].includes(channels))return null;
  // Streaming is only a full-file best effort, never emulate an internal region with JS seeks.
  const fullFile=start===0&&(end===null||duration!==null&&Math.abs(end-duration)<=1/192000);
  return Object.freeze({src:v.src,name:v.name,bpm:v.bpm,gain:v.gain,start,end,duration,channels,fullFile});
 }
 let enabled=false,active=null,pending=null,fading=null,generation=0,volume=.6,decodeTail=Promise.resolve(),decodeInFlight=false,hidden=typeof document!=='undefined'&&!!document.hidden;
 const clamp=v=>Math.max(0,Math.min(1,+v||0)), target=s=>volume*Math.min(s.entry.gain,LIMITS.outputGain);
 const live=s=>!!s&&!s.closed&&s.token===generation;
 function disconnectSource(s){if(!s?.src)return;const n=s.src;s.src=null;try{n.onended=null;if(s.mode==='buffer')n.stop();n.disconnect();}catch(_){}}
 function dispose(s){if(!s||s.closed)return;s.closed=true;clearTimeout(s.timeout);clearTimeout(s.fadeTimer);s.abort?.abort();s.abort=null;
  if(s.el){s.el.onerror=s.el.onplaying=s.el.onwaiting=s.el.onstalled=null;try{s.el.pause();s.el.removeAttribute('src');s.el.load();}catch(_){}s.el=null;}
  disconnectSource(s);try{s.g?.disconnect();}catch(_){}s.g=null;s.buffer=null;
 }
 function fade(s,sec=.25){if(!s||s.closed)return;if(fading&&fading!==s)dispose(fading);fading=s;
  const now=s.a.currentTime;try{s.g.gain.cancelScheduledValues(now);s.g.gain.setValueAtTime(s.g.gain.value,now);s.g.gain.linearRampToValueAtTime(0,now+sec);}catch(_){}
  s.fadeTimer=setTimeout(()=>{dispose(s);if(fading===s)fading=null;},sec*1000+30);
 }
 function stop(immediate=false){generation++;dispose(pending);pending=null;if(immediate){dispose(active);dispose(fading);active=fading=null;}else{fade(active);active=null;}}
 function configure(catalog){stop(true);entries.clear();for(const [k,v] of Object.entries(catalog||{})){const n=normalize(k,v);if(n)entries.set(k,n);}return entries.size;}
 function route(course,layer,node){
   const l=Math.max(1,Math.min(course==='overworld'?4:3,Math.floor(+layer||1)));
   const legacy=node==='elite'&&course!=='overworld'?'elite':(node==='boss'?'boss_':'battle_')+course;
   if(!enabled)return {id:legacy,floor:Math.min(3,l),fallback:legacy,recorded:false};
   const key=node==='elite'?'elite_'+course:(node==='boss'&&!(course==='overworld'&&l===4)?null:'battle_'+course+'@'+l);
   const allowed=node==='battle'||node==='elite'||node==='boss'||node==='fight';
   if(key&&allowed&&entries.has(key))return {id:key.split('@')[0],floor:l,fallback:legacy,recorded:true};
   return {id:legacy,floor:Math.min(3,l),fallback:legacy,recorded:false};
 }
 const keyFor=(id,floor)=>id?.startsWith('battle_')?id+'@'+floor:id;
 const resolve=(id,floor)=>enabled?entries.get(keyFor(id,floor)):null;
 const pcmBytes=b=>b?b.length*b.numberOfChannels*4:0;
 const memory=()=>pcmBytes(active?.buffer)+pcmBytes(fading?.buffer)+pcmBytes(pending?.buffer);
 function fail(s){if(!live(s))return;generation++;if(pending===s)pending=null;if(active===s)active=null;dispose(s);s.onFail?.();}
 function timer(s,ms,fn){clearTimeout(s.timeout);if(hidden||s.paused)return;s.timeout=setTimeout(()=>{if(live(s)&&!hidden&&!s.paused)fn(s);},ms);}
 function audioRunning(s){return s.a.state==='running'&&!hidden;}
 function gainNode(s){if(!s.g){s.g=s.a.createGain();s.g.gain.value=0;s.g.connect(s.a.destination);}return s.g;}
 function ramp(s,seconds=.25){const t=s.a.currentTime,g=gainNode(s).gain;g.cancelScheduledValues(t);g.setValueAtTime(0,t);g.linearRampToValueAtTime(target(s),t+seconds);}
 function markReady(s){if(!live(s)||!audioRunning(s)||s.paused)return;clearTimeout(s.timeout);if(s.started)return;s.started=true;pending=null;active=s;ramp(s);s.onReady?.();}
 function offsetAt(s){
  if(s.mode==='media')return s.el?.currentTime||0;
  if(s.paused||!Number.isFinite(s.startedAt))return s.offset??s.loopStart;
  const d=s.loopEnd-s.loopStart;
  return s.loopStart+((Math.max(0,s.a.currentTime-s.startedAt)+(s.offset-s.loopStart))%d+d)%d;
 }
 // Exact loop points are rounded once on the *decoded* sample grid, including native resampling.
 function bounds(s,b){
  const sr=b.sampleRate;
  if(!Number.isFinite(sr)||sr<=0||!Number.isInteger(b.length)||b.length<2||!Number.isInteger(b.numberOfChannels)||b.numberOfChannels<1||b.numberOfChannels>2||pcmBytes(b)>LIMITS.pcmTrack)throw Error('decoded audio budget');
  if(s.entry.duration!==null&&Math.abs(b.duration-s.entry.duration)>.12)throw Error('decoder duration differs from master');
  const first=Math.round(s.entry.start*sr),last=s.entry.end===null?b.length:Math.round(s.entry.end*sr);
  if(first<0||last> b.length+1||last<=first||first>=b.length)throw Error('loop points outside decoded PCM');
  const end=Math.min(last,b.length);return {loopStart:first/sr,loopEnd:end/sr};
 }
 function bufferStart(s,offset=s.loopStart){
  if(!live(s)||!s.buffer||!audioRunning(s)||s.paused)return false;
  const n=s.a.createBufferSource();n.buffer=s.buffer;n.loop=true;n.loopStart=s.loopStart;n.loopEnd=s.loopEnd;n.connect(gainNode(s));
  s.mode='buffer';s.src=n;s.offset=offset;s.paused=false;s.startedAt=s.a.currentTime+.015;n.onended=()=>{if(live(s)&&s.src===n&&!s.paused)fail(s);};
  try{n.start(s.startedAt,offset);}catch(e){disconnectSource(s);throw e;}
  // A source loop is scheduled by WebAudio on the sample clock, never a JS end event.
  if(s.started){ramp(s,.045);}else markReady(s);return true;
 }
 async function readCapped(response,s){
  if(!response.ok)throw Error('audio HTTP '+response.status);
  const size=Number(response.headers?.get?.('Content-Length')||0);if(size>LIMITS.encoded)throw Error('encoded audio budget');
  if(!response.body?.getReader){const b=await response.arrayBuffer();if(b.byteLength>LIMITS.encoded)throw Error('encoded audio budget');return b;}
  const rd=response.body.getReader(),parts=[];let total=0;
  try{for(;;){const {done,value}=await rd.read();if(done)break;if(!live(s)||s.mode!=='decode')throw Error('stale audio');total+=value.byteLength;if(total>LIMITS.encoded)throw Error('encoded audio budget');parts.push(value);}
    const a=new Uint8Array(total);let at=0;for(const p of parts){a.set(p,at);at+=p.byteLength;}return a.buffer;
  }finally{try{await rd.cancel();}catch(_){}}
 }
 function startDecode(s){
  s.mode='decode';timer(s,LIMITS.decodeMs,toStream);
  // Decode is not abortable in WebAudio. Serialize it to keep one in-flight decode
  // even during rapid area changes; stale completion never becomes a third retained buffer.
  const job=async()=>{
   if(!live(s)||s.mode!=='decode')return;
   const expected=Math.ceil(s.entry.duration*s.a.sampleRate*s.entry.channels*4);
   if(expected>LIMITS.pcmTrack){toStream(s);return;}
   if(fading&&memory()+expected>LIMITS.pcmTotal){dispose(fading);fading=null;}
   if(memory()+expected>LIMITS.pcmTotal){toStream(s);return;}
   try{
    s.abort=typeof AbortController==='function'?new AbortController():null;
    const r=await fetch(s.entry.src,{...(s.abort?{signal:s.abort.signal}:{}),credentials:'same-origin'}),bytes=await readCapped(r,s);
    if(!live(s)||s.mode!=='decode')return;
    decodeInFlight=true;let b;try{b=await s.a.decodeAudioData(bytes);}finally{decodeInFlight=false;}
    if(!live(s)||s.mode!=='decode')return;
    const points=bounds(s,b);if(memory()+pcmBytes(b)>LIMITS.pcmTotal){if(fading){dispose(fading);fading=null;}if(memory()+pcmBytes(b)>LIMITS.pcmTotal)throw Error('total PCM budget');}
    s.buffer=b;Object.assign(s,points);s.abort=null;s.mode='buffer';s.offset=s.loopStart;
    if(s.paused)return;if(audioRunning(s))bufferStart(s);else{timer(s,LIMITS.streamMs,fail);wake(s);}
   }catch(_){if(live(s)&&s.mode==='decode')toStream(s);else if(live(s)&&s.mode==='buffer')fail(s);}
  };
  // Both rejection paths settle; the queue cannot deadlock on decode refusal.
  decodeTail=decodeTail.then(job,job).catch(()=>{if(live(s))fail(s);});
 }
 function streamPlay(s){
  if(!live(s)||hidden||s.paused)return;
  try{Promise.resolve(s.el.play()).catch(()=>{if(live(s)&&!hidden&&!s.paused)fail(s);});}catch(_){fail(s);}
 }
 function toStream(s){
  if(!live(s))return;clearTimeout(s.timeout);s.abort?.abort();s.abort=null;s.buffer=null;
  if(!s.entry.fullFile||typeof s.a.createMediaElementSource!=='function'||typeof document==='undefined'){fail(s);return;}
  try{
   s.mode='media';const el=document.createElement('audio');s.el=el;el.preload='auto';el.loop=true;el.playsInline=true;el.src=s.entry.src;
   s.src=s.a.createMediaElementSource(el);s.src.connect(gainNode(s));
   timer(s,LIMITS.streamMs,fail);
   el.onerror=()=>fail(s);
   el.onplaying=()=>{if(!live(s)){dispose(s);return;}if(s.paused||hidden)return;if(audioRunning(s)){clearTimeout(s.timeout);if(s.started)ramp(s,.045);else markReady(s);}else wake(s);};
   el.onwaiting=el.onstalled=()=>{if(s.started&&!s.paused&&!hidden)timer(s,LIMITS.streamMs,fail);};
   if(!s.paused){streamPlay(s);wake(s);}
  }catch(_){fail(s);}
 }
 function wake(s){
  if(!live(s)||hidden)return;
  const go=()=>{if(!live(s)||!audioRunning(s)||s.paused)return;try{if(s.mode==='buffer'&&!s.src)bufferStart(s,s.offset);else if(s.mode==='media'&&s.el&&!s.el.paused&&s.el.readyState>=2){clearTimeout(s.timeout);if(!s.started)markReady(s);}}catch(_){fail(s);}};
  if(audioRunning(s)){go();return;}
  try{Promise.resolve(s.a.resume?.()).then(go).catch(()=>{});}catch(_){}
 }
 function play(id,floor,{onReady,onFail}={}){
   const key=keyFor(id,floor),entry=resolve(id,floor);if(!entry)return false;
   if(active?.key===key||pending?.key===key)return true;
   if(fading){dispose(fading);fading=null;}if(pending){dispose(pending);pending=null;}if(active){fade(active);active=null;}
   const a=window.SFX?.ctx?.();if(!a||typeof a.createGain!=='function')return false;
   const s={key,id,floor,entry,a,token:++generation,onReady,onFail,closed:false,started:false,paused:false};pending=s;
   // Explicit master duration is required to budget a full decoded file safely.
   if(entry.duration!==null&&typeof fetch==='function'&&typeof a.decodeAudioData==='function'&&typeof a.createBufferSource==='function'&&Number.isFinite(a.sampleRate)){startDecode(s);}
   else toStream(s);
   return true;
 }
 function pause(){const s=active||pending;if(!s||s.paused)return;s.paused=true;clearTimeout(s.timeout);
  if(s.mode==='buffer'&&s.src){s.paused=false;s.offset=offsetAt(s);s.paused=true;disconnectSource(s);}
  else if(s.mode==='media')try{s.el.pause();}catch(_){}
 }
 function resume(){const s=active||pending;if(!s||hidden)return;
  if(!s.paused){wake(s);return;}s.paused=false;
  if(s.mode==='buffer'&&s.buffer){if(!s.started)timer(s,LIMITS.streamMs,fail);wake(s);}
  else if(s.mode==='media'){if(s.g)s.g.gain.value=0;timer(s,LIMITS.streamMs,fail);streamPlay(s);wake(s);}
  else if(s.mode==='decode')timer(s,LIMITS.decodeMs,toStream);
 }
 function setVol(v){volume=clamp(v);if(active&&!active.paused){const {a,g}=active;g.gain.cancelScheduledValues(a.currentTime);g.gain.setTargetAtTime(target(active),a.currentTime,.05);}}
 function clock(){if(!active||!audioRunning(active)||active.paused||active.mode==='media'&&(active.el.paused||active.el.readyState<2))return null;const step=60/active.entry.bpm/4;return {pos:offsetAt(active)/step,step};}
 // The shared SFX context freezes the sample clock while hidden. Media elements do
 // not, so explicitly pause them. Don't clear user-initiated pause on visibility.

 if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',()=>{
  hidden=!!document.hidden;const s=active||pending;
  if(hidden){if(s?.mode==='media'&&!s.paused){s.visibilityPaused=true;pause();}if(pending)clearTimeout(pending.timeout);if(fading){dispose(fading);fading=null;}}
  else if(s){if(s.visibilityPaused){s.visibilityPaused=false;resume();}else if(!s.paused){if(s===pending){if(s.mode==='decode')timer(s,LIMITS.decodeMs,toStream);else timer(s,LIMITS.streamMs,fail);}if(s.mode==='media'&&s.el?.paused)streamPlay(s);wake(s);}}
 });
 if(typeof addEventListener==='function')for(const k of ['pointerdown','pointerup','touchend','click','keydown'])addEventListener(k,()=>{const s=active||pending;if(s&&!s.paused)wake(s);},true);
 configure(CATALOG);
 window.RECORDEDBGM={configure,route,resolve,play,stop,pause,resume,setVol,clock,keyFor,keys:()=>[...entries.keys()],entry:key=>entries.get(key),limits:LIMITS,get memory(){return memory();},get decoding(){return decodeInFlight;},get mode(){return active?.mode||pending?.mode||null;},get enabled(){return enabled;},set enabled(v){enabled=!!v;if(!enabled)stop(true);},get active(){return active?.key||null;},get pending(){return pending?.key||null;}};
})();

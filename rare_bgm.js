'use strict';
// Little Hexes rare encounter original BGM player (for the existing SFX AudioContext).
// Keep ordinary MUS scheduling untouched. Call prime() around floor entry, then
// start() at the encounter reveal. On leaving or defeating the rare enemy,
// stop({resumeId:ordinarySong}). The next normal scene may call MUS.play itself.
(() => {
 const INFO = {'rare_masked': {name:'仮面は頁をめくる',loopStart:16*60/124,end:81.29031746031745,bpm:124,seamMs:12},'rare_orbit': {name:'四天の視線',loopStart:20*60/144,end:83.33333333333333,bpm:144,seamMs:12},'rare_wanderer': {name:'禁呪の行軍',loopStart:0,end:176*60/148,bpm:148,seamMs:12},"rare_storykeeper": {"name":"木彫りの語り部","loopStart":13.714291666666666,"end":96.0,"bpm":140,"sourceRate":48000,"seamMs":12,"revision":"da0b89f3599c","gain":0.891},
  "rare_towerknight": {"name":"塔に喰われた剣士","loopStart":7.007291666666666,"end":84.08760416666667,"bpm":137,"sourceRate":48000,"seamMs":12,"revision":"cb1fb926d7cf","gain":0.617},
  "rare_exile": {"name":"首なしの亡命者","loopStart":7.111104166666666,"end":85.33333333333333,"bpm":135,"sourceRate":48000,"seamMs":12,"revision":"6c1361c73dd3","phases":[{"asset":"rare_exile_life2","loopStart":0.0,"end":56.756770833333334,"bpm":148,"sourceRate":48000,"seamMs":12,"revision":"13c9a5277f64"},{"asset":"rare_exile_life3","loopStart":0.0,"end":53.84616666666667,"bpm":156,"sourceRate":48000,"seamMs":12,"revision":"00f6c2654040"}],"gain":0.846},
  "rare_nighthunter": {"name":"永夜の狩人","loopStart":7.361979166666667,"end":116.31902083333334,"bpm":163,"sourceRate":48000,"seamMs":12,"revision":"2ee0c3219b26","phases":[{"asset":"rare_nighthunter_life2","loopStart":0.0,"end":57.83133333333333,"bpm":166,"sourceRate":48000,"seamMs":12,"revision":"42cc0c634ab0"},{"asset":"rare_nighthunter_life3","loopStart":0.0,"end":55.81395833333333,"bpm":172,"sourceRate":48000,"seamMs":12,"revision":"ca1f512b96bd"},{"asset":"rare_nighthunter_life4","loopStart":0.0,"end":53.333333333333336,"bpm":180,"sourceRate":48000,"seamMs":12,"revision":"d300b0dfb960"}],"gain":0.794,"asset":"rare_nighthunter_v38"}};
 const PATH='audio/rare/';
 const MIXK=.68; // ふつうの曲（エリート曲 約-24.5dB）と同じくらいの大きさに（専用曲は約3dB大きかった。2026-12-28 実測）
 let current=null, generation=0, volume=.6, encoded=new Map(), decoded=null, decoding=null;
 const valid=id=>Object.prototype.hasOwnProperty.call(INFO,id);
 // A phase is a separately rendered body-only arrangement at its own tempo;
 // the public ID stays the boss's canonical track. The initial intro is never
 // replayed on an actual phase change.
 function phaseMeta(id,phase=0){
   if(!valid(id))return null;
   const index=Math.max(0,Math.trunc(+phase||0));
   if(index===0)return {index,asset:INFO[id].asset||id,meta:INFO[id]};
   const meta=INFO[id].phases?.[index-1];
   return meta&&typeof meta.asset==='string'&&meta.bpm>0&&meta.end>0?{index,asset:meta.asset,meta}:null;
 }
 const ctx=()=>window.SFX?.ctx?.();
 const normalEnabled=()=>window.MUS?.on !== false;
 const exts=()=>document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"')?['ogg','m4a']:['m4a','ogg'];
 async function bytes(id,ext){
   const key=id+'.'+ext,revision=INFO[id]?.revision||Object.values(INFO).find(q=>q.asset===id)?.revision||Object.values(INFO).flatMap(q=>q.phases||[]).find(q=>q.asset===id)?.revision;
   if(!encoded.has(key)) encoded.set(key, fetch(PATH+key+(revision?'?v='+revision:'')).then(r=> {if(!r.ok)throw Error('BGM '+r.status);return r.arrayBuffer();}).catch(e=>{encoded.delete(key);throw e;}));
   return encoded.get(key);
 }
 async function decode(id){
   if(decoded?.id===id)return decoded.buffer;
   if(decoding?.id===id)return decoding.p;
   const a=ctx();if(!a)throw Error('AudioContext unavailable');
   const obj={id,p:null};obj.p=(async()=>{let error;for(const ext of exts())try{
     const b=await a.decodeAudioData((await bytes(id,ext)).slice(0));
     if(decoding===obj)decoded={id,buffer:b};return b;
   }catch(e){error=e;} throw error;})().finally(()=>{if(decoding===obj)decoding=null;});decoding=obj;return obj.p;
 }
 function fadeOut(old,sec=.25){if(!old)return;const a=old.src.context;const t=a.currentTime;
   old.g.gain.cancelScheduledValues(t);old.g.gain.setValueAtTime(old.g.gain.value,t);old.g.gain.linearRampToValueAtTime(0,t+sec);
   try{old.src.stop(t+sec+.02);}catch(_){}old.src.onended=()=>{old.src.disconnect();old.g.disconnect();};
 }
 async function prime(id,{decodeNow=false,phase=0}={}){const q=phaseMeta(id,phase);if(!q)return false;try{if(decodeNow)await decode(q.asset);else await bytes(q.asset,exts()[0]);return true;}catch(e){console.warn('RAREBGM prime',e);return false;}}
 // One-time intro and recurring region rounded to the actual decoded sample grid.
 function loopPoints(info,b){const sr=b.sampleRate,first=Math.max(0,Math.min(Math.round((info.loopStart||0)*sr),b.length-2)),last=Math.max(first+1,Math.min(b.length,Math.round(info.end*sr)));
   const n=Math.min(Math.round((info.seamMs||0)*sr/1000),first||Infinity,Math.floor((last-first)/8));
   if(n>=2)for(let ch=0;ch<b.numberOfChannels;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++){const w=.5-.5*Math.cos(Math.PI*i/(n-1));d[last-n+i]=d[last-n+i]*(1-w)+(first?d[first-n+i]:d[0])*w;}}
   return {start:first/sr,end:last/sr};
 }
 async function start(id,{fade=.2,phase=0}={}){
   if(!valid(id)||!normalEnabled())return false;
   const q=phaseMeta(id,phase)||phaseMeta(id,0);
   if(current?.id===id&&current.phase===q.index)return true;
   const token=++generation;
   try{const a=ctx();if(!a)return false;const buffer=await decode(q.asset);if(token!==generation||!normalEnabled())return false;
     const old=current,sameBoss=old?.id===id;const src=a.createBufferSource(),g=a.createGain();src.buffer=buffer;src.loop=true;
     const points=loopPoints(q.meta,buffer);src.loopStart=points.start;src.loopEnd=points.end;src.connect(g);g.connect(window.SFX?.mixDestination?.(a)||a.destination);
     const t=a.currentTime+.01;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume*MIXK*(q.meta.gain??1),t+fade);
     // Continue the old phase until the new body has decoded. New phases are
     // native tempo renders, not pitch-shifting playbackRate tricks.
     if(!sameBoss){window.MUS?.stop?.();window.ADAPT?.stop?.();}
     src.start(t);fadeOut(old,fade);
     current={id,phase:q.index,meta:q.meta,src,g,started:t};
     if(!sameBoss&&window.RAREBGM&&RAREBGM.heard)RAREBGM.heard(id);
     // Preload the next phase bytes without evicting the current decoded buffer.
     if(phaseMeta(id,q.index+1))prime(id,{phase:q.index+1});
     return true;
   }catch(e){console.warn('RAREBGM play',e);return false;}
 }
 function stop({resumeId=null,fade=.3}={}){generation++;fadeOut(current,fade);current=null;decoded=null;decoding=null;if(resumeId&&normalEnabled())window.MUS?.play?.(resumeId);}
 function setVol(v){volume=Math.max(0,Math.min(1,+v||0));if(current){const a=current.src.context;const t=a.currentTime;current.g.gain.cancelScheduledValues(t);current.g.gain.setTargetAtTime(volume*MIXK*(current.meta.gain??1),t,.035);}}
 /* 曲の時計（16分音符の数）。心音などを拍に合わせる */ const clock=()=>{if(!current)return null;const a=current.src.context,step=60/current.meta.bpm/4;const t=a.currentTime-current.started,start=current.src.loopStart||0,end=current.src.loopEnd||current.meta.end,span=end-start;const pos=t<end?t:start+(t-end)%span;return t>=0?{pos:pos/step,step}:null};
 window.RAREBGM={start,stop,prime,setVol,clock,info:INFO,get current(){return current?.id||null;},get phase(){return current?.phase??null;}};
})();

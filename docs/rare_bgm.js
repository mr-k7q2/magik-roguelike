'use strict';
// Little Hexes rare encounter original BGM player (for the existing SFX AudioContext).
// Keep ordinary MUS scheduling untouched. Call prime() around floor entry, then
// start() at the encounter reveal. On leaving or defeating the rare enemy,
// stop({resumeId:ordinarySong}). The next normal scene may call MUS.play itself.
(() => {
 const INFO = {'rare_masked': {name:'仮面は頁をめくる',end:81.29031746031745,bpm:124},'rare_orbit': {name:'四天の視線',end:83.33333333333333,bpm:144},'rare_wanderer': {name:'禁呪の行軍',end:77.83784580498866,bpm:148},'rare_exile': {name:'灰の放浪者',end:87.27271875,bpm:132},'rare_towerknight': {name:'塔の剣と呪い',end:85.71428125,bpm:112},'rare_nighthunter': {name:'夜を喰らう狩人',end:75.78946875,bpm:152},'rare_storykeeper': {name:'炉辺の語り部',end:80,bpm:108}};
 const PATH='audio/rare/';
 const MIXK=.68; // ふつうの曲（エリート曲 約-24.5dB）と同じくらいの大きさに（専用曲は約3dB大きかった。2026-12-28 実測）
 let current=null, generation=0, volume=.6, encoded=new Map(), decoded=null, decoding=null;
 const valid=id=>Object.prototype.hasOwnProperty.call(INFO,id);
 const ctx=()=>window.SFX?.ctx?.();
 const normalEnabled=()=>window.MUS?.on !== false;
 const exts=()=>document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"')?['ogg','m4a']:['m4a','ogg'];
 async function bytes(id,ext){
   const key=id+'.'+ext;
   if(!encoded.has(key)) encoded.set(key, fetch(PATH+key).then(r=> {if(!r.ok)throw Error('BGM '+r.status);return r.arrayBuffer();}).catch(e=>{encoded.delete(key);throw e;}));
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
 async function prime(id,{decodeNow=false}={}){if(!valid(id))return false;try{if(decodeNow)await decode(id);else await bytes(id,exts()[0]);return true;}catch(e){console.warn('RAREBGM prime',e);return false;}}
 async function start(id,{fade=.2}={}){
   if(!valid(id)||!normalEnabled())return false;if(current?.id===id)return true;
   const token=++generation;
   try{const a=ctx();if(!a)return false;const buffer=await decode(id);if(token!==generation||!normalEnabled())return false;
     const old=current;const src=a.createBufferSource(),g=a.createGain();src.buffer=buffer;src.loop=true;
     src.loopStart=Math.max(0,Math.min(INFO[id].loopStart||0,buffer.duration-.01));src.loopEnd=Math.min(INFO[id].end,buffer.duration);if(src.loopEnd<=src.loopStart)src.loopStart=0;src.connect(g);g.connect(window.SFX?.mixDestination?.(a)||a.destination);
     const t=a.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume*MIXK,t+fade);
     // Start only once decoding succeeds, then stop ordinary music. Protect against stale async loads.
     window.MUS?.stop?.();window.ADAPT?.stop?.();src.start(t+.01);fadeOut(old,fade);
     current={id,src,g,started:t+.01};if(window.RAREBGM&&RAREBGM.heard)RAREBGM.heard(id);return true;
   }catch(e){console.warn('RAREBGM play',e);return false;}
 }
 function stop({resumeId=null,fade=.3}={}){generation++;fadeOut(current,fade);current=null;decoded=null;if(resumeId&&normalEnabled())window.MUS?.play?.(resumeId);}
 function setVol(v){volume=Math.max(0,Math.min(1,+v||0));if(current){const a=current.src.context;const t=a.currentTime;current.g.gain.cancelScheduledValues(t);current.g.gain.setTargetAtTime(volume*MIXK,t,.035);}}
 /* 曲の時計（16分音符の数）。心音などを拍に合わせる */ const clock=()=>{if(!current)return null;const a=current.src.context,step=60/INFO[current.id].bpm/4;const t=a.currentTime-current.started,start=current.src.loopStart||0,end=current.src.loopEnd||INFO[current.id].end,span=end-start;const pos=t<end?t:start+(t-end)%span;return t>=0?{pos:pos/step,step}:null};
 window.RAREBGM={start,stop,prime,setVol,clock,info:INFO,get current(){return current?.id||null;}};
})();

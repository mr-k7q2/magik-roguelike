// Dedicated rare loops: exact registrations, both encodings, actual WebAudio lifecycle mock.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const base=path.join(__dirname,'../docs'),root=path.join(base,'audio/rare');
let audio={currentTime:100, destination:{}}, starts=[],stops=[], normalStops=0, stopped=0, fetched=[];
function gain(){return {gain:{value:1,setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},cancelScheduledValues(){}},connect(){},disconnect(){}};}
audio.createGain=gain;audio.createBufferSource=()=>({context:audio,connect(){},disconnect(){},start(t){starts.push(this);this.at=t;},stop(){stops.push(this);}});
audio.decodeAudioData=async data=>({duration:JSON.parse(new TextDecoder().decode(data)).duration});
const info={};
const ctx=vm.createContext({console,SFX:{ctx:()=>audio},MUS:{on:true,stop:()=>normalStops++,play(){}},ADAPT:{stop:()=>stopped++},document:{createElement:()=>({canPlayType:()=>true})},fetch:async url=>{fetched.push(url);const x=url.split('/').pop();const name=x.split('.')[0];return {ok:true,arrayBuffer:async()=>new TextEncoder().encode(JSON.stringify({duration:info[name]?.end||90})).buffer};}});
ctx.window=ctx;vm.runInContext(fs.readFileSync(path.join(base,'rare_bgm.js'),'utf8'),ctx);Object.assign(info,ctx.RAREBGM.info);
(async()=>{
 const titles=['rare_exile','rare_towerknight','rare_nighthunter','rare_storykeeper'];
 for(const id of titles){
  assert(info[id]);for(const ext of ['ogg','m4a']){
    const file=path.join(root,id+'.'+ext);assert(fs.statSync(file).size>100000);
    const data=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'}));
    assert.equal(+data.streams[0].channels,2);assert.equal(+data.streams[0].sample_rate,32000);
    assert(Math.abs(+data.format.duration-info[id].end)<.08,id+' exact duration');
  }
  assert(await ctx.RAREBGM.prime(id));assert(await ctx.RAREBGM.start(id));assert.equal(ctx.RAREBGM.current,id);
  const src=starts.at(-1);assert.equal(src.loop,true);assert.equal(src.loopStart,0);assert.equal(src.loopEnd,info[id].end);
  audio.currentTime=src.at+info[id].end+.2;assert(Math.abs(ctx.RAREBGM.clock().pos-.2/ctx.RAREBGM.clock().step)<1e-5);
  assert(await ctx.RAREBGM.start(id));assert.equal(starts.at(-1),src,'same track not restarted');
  ctx.RAREBGM.stop();assert.equal(ctx.RAREBGM.current,null);
 }
 assert.equal(normalStops,4);assert.equal(stopped,4);assert.equal(starts.length,4);assert.equal(stops.length,4);
 // A new score's solemn introduction plays once, then only the battle
 // region loops. The existing tracks remain unchanged.
 const id='rare_exile';ctx.RAREBGM.info[id].loopStart=3;assert(await ctx.RAREBGM.start(id));
 const first=starts.at(-1);assert.equal(first.loopStart,3);assert.equal(first.loopEnd,info[id].end);
 audio.currentTime=first.at+1.5;assert(Math.abs(ctx.RAREBGM.clock().pos-1.5/ctx.RAREBGM.clock().step)<1e-5);
 audio.currentTime=first.at+info[id].end+.25;assert(Math.abs(ctx.RAREBGM.clock().pos-3.25/ctx.RAREBGM.clock().step)<1e-5);ctx.RAREBGM.stop();
 console.log('OK four dedicated rare boss registrations, OGG/AAC stereo duration, loop transport, priming and stop');
})().catch(e=>{console.error(e);process.exitCode=1});

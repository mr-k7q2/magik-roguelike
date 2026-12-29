// Same original musical event scheduler and PCM voices used by MUS; renders one
// representative, circular 48-bar cycle for each floor. Offline preview omits
// browser-specific output EQ/compressor (.78 post-graph gain approximated).
// A constant reference gain=1.45 is measured, then the listening preview is
// normalized as a single gain. Runtime gain offsets are included in metadata.
const fs=require('node:fs'),path=require('node:path');
const cp=require('node:child_process'),os=require('node:os');
global.window={};require('../docs/music.js');const M=window.MUS,SR=M.owSampleRate;
const OUT=process.argv[2]||'docs/audio/overworld';fs.mkdirSync(OUT,{recursive:true});const floors=process.argv[3]?process.argv[3].split(',').map(Number):[1,2,3];
function wav(file,l,r){const b=Buffer.alloc(44+l.length*4);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(l.length*4,40);for(let i=0;i<l.length;i++){b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,l[i]))*32767),44+i*4);b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,r[i]))*32767),46+i*4);}fs.writeFileSync(file,b);}
const db=v=>20*Math.log10(Math.max(v,1e-10));
const run=(args)=>cp.execFileSync('ffmpeg',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']});
const measure=file=>{const q=cp.spawnSync('ffmpeg',['-hide_banner','-i',file,'-af','loudnorm=print_format=json','-f','null','-'],{encoding:'utf8'});if(q.status!==0)throw Error(q.stderr);return JSON.parse(q.stderr.match(/\{\s*"input_i"[\s\S]*?\}/)[0]);};
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ow-music-'));
try{
 const metaPath=path.join(OUT,'preview-metadata.json');const stats=fs.existsSync(metaPath)?JSON.parse(fs.readFileSync(metaPath,'utf8')).filter(q=>!floors.includes(q.layer)):[];
 for(const f of floors){
   M.floor=f;M.form=true;const ev=M.trace('battle_overworld',48,0),bpm=M.owBpm[f-1],meter=M.owMeter[f-1],step=60/bpm/4;
   const bars=Array.from({length:49},(_,i)=>Array.from({length:i},(_,j)=>meter[j%meter.length]).reduce((a,b)=>a+b,0)*step),N=Math.round(bars[48]*SR),L=new Float32Array(N),R=new Float32Array(N);
   for(const e of ev){const x=M.owPCM(e.k,e.notes[0],Math.round(e.exactD*SR)/SR),pan=Math.round(Math.max(-1,Math.min(1,e.pan))*4)/4,pos=Math.round(e.exactT*SR),v=e.velocity*.70*.32*1.45*.78,gl=Math.sqrt((1-pan)/2)*v,gr=Math.sqrt((1+pan)/2)*v;for(let j=0;j<x.length;j++){const q=(pos+j)%N;L[q]+=x[j]*gl;R[q]+=x[j]*gr;}}
   // Already circular; avoid one-sample discontinuity due to the PCM export.
   const len=Math.round(.012*SR);for(const x of [L,R]){const a=x[N-1],b=x[0],mid=(a+b)/2;for(let j=0;j<len;j++){x[N-len+j]+=(mid-a)*j/(len-1);x[j]+=(mid-b)*(1-j/(len-1));}}
   const rms=(a,b)=>{let q=0,n=0;for(let i=Math.round(bars[a]*SR);i<Math.round(bars[b]*SR);i++){q+=L[i]**2+R[i]**2;n+=2;}return db(Math.sqrt(q/n));};
   const peak=Math.max(L.reduce((a,v)=>Math.max(a,Math.abs(v)),0),R.reduce((a,v)=>Math.max(a,Math.abs(v)),0));
   const file=path.join(tmp,'l'+f+'.wav');wav(file,L,R);const raw=measure(file);
   // Preview listening volume aligned to the existing dedicated BGM files. Does
   // not artificially flatten breaks; a single gain for the complete track.
   const gain=Math.min(-18.7-Number(raw.input_i),-2.4-Number(raw.input_tp));
   const dest=path.join(OUT,'overworld_L'+f+'.m4a');run(['-y','-v','error','-i',file,'-af','volume='+gain+'dB','-ar','32000','-c:a','aac','-b:a','128k','-movflags','+faststart',dest]);
   const after=measure(dest),r={layer:f,bpm,loopSeconds:N/SR,events:ev.length,rawPeakDb:db(peak),rawLufs:+raw.input_i,runtimeGain:M.owGain[f-1],runtimeGainOffsetDb:20*Math.log10(M.owGain[f-1]/1.45),previewGainDb:gain,lufs:+after.input_i,truePeak:+after.input_tp,breakDb:rms(20,26),chorusDb:rms(26,38),contrastDb:rms(26,38)-rms(20,26)};
   stats.push(r);console.log(JSON.stringify(r));if(r.truePeak>=-1.5||r.contrastDb<4)throw Error('preview level/contrast failed');
 }
 fs.writeFileSync(path.join(OUT,'preview-metadata.json'),JSON.stringify(stats.sort((a,b)=>a.layer-b.layer),null,2)+'\n');
}finally{fs.rmSync(tmp,{recursive:true,force:true});}

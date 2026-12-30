'use strict';
// Exact approved deployment bytes and normalized catalog. No network or decoder needed.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const docs=path.resolve(__dirname,'../docs'), manifest=JSON.parse(fs.readFileSync(path.join(docs,'audio/musa/release-manifest.json'),'utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
let fetches=0;const ctx={window:null,navigator:{deviceMemory:8},fetch(){fetches++;throw Error('unexpected preload');}};ctx.window=ctx;
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(docs,'recorded_bgm.js'),'utf8'),ctx);
const r=ctx.RECORDEDBGM;
assert.equal(manifest.tracks.length,33);assert.equal(r.keys().length,33);assert.equal(manifest.approvedPackSha256,'8bb1cc516ac59335991106a831ba1ce66da5783c8c79482dee59412be2859f77');
assert.equal(manifest.sourceManifestSha256,'b9eda0fba0e40a594c25d186a7fe2a2118d92be35551654abb92f21a043d9fee');
assert.equal(manifest.edgeProofSha256,'e1892f734aa2d0deb3e1153f20c1b4d937136a772393b8fd5e5e1a5baf2cc979');
const seen=new Set(), sizes=[];
for(const t of manifest.tracks){
 const e=t.entry,n=r.entry(t.key);assert(n,t.key);assert(!seen.has(t.key));seen.add(t.key);
 assert.match(e.src,/^audio\/musa\/[a-z0-9.-]+\.mp3$/i);assert.equal(e.revision,t.encodedSha256.slice(0,12));assert.equal(n.src,e.src+'?v='+e.revision);
 const data=fs.readFileSync(path.join(docs,e.src));assert.equal(data.length,t.encodedBytes);assert.equal(sha(data),t.encodedSha256);
 assert(e.loopStartFrame===0&&Number.isInteger(e.loopEndFrame)&&e.sourceRate===48000&&e.channels===2&&e.gain<=.55&&t.decodedClips===0&&t.offlineBoundaryMax===0);
 assert.equal(n.start,0);assert.equal(n.end,e.loopEndFrame/e.sourceRate);assert.equal(t.decodedFrames-e.loopEndFrame,t.decodedTrailingFrames);
 assert.equal(n.fullFile,t.decodedTrailingFrames===0);assert(t.runtimePeak<.40);
 assert(data.length<r.limits.encoded);sizes.push(e.duration*48000*2*4);assert(sizes.at(-1)<r.limits.pcmTrack);
}
assert(sizes.sort((a,b)=>b-a)[0]+sizes[1]<r.limits.pcmTotal);
assert.equal(fetches,0);
r.enabled=true;
for(const co of ['forest','cave','desert','glacier','volcano','space','mirror','overworld']){
 for(let i=1;i<=(co==='overworld'?4:3);i++){assert.equal(r.route(co,i,'battle').recorded,true);assert(r.resolve('battle_'+co,i));}
 assert.equal(r.route(co,1,'elite').recorded,true);assert(r.resolve('elite_'+co,1));
 if(co!=='overworld')assert.equal(r.route(co,3,'boss').recorded,false);
}
assert.equal(r.route('overworld',4,'boss').id,'battle_overworld');assert.equal(r.route('overworld',4,'boss').floor,4);
assert(!r.resolve('title',1));assert(!r.resolve('clear',1));assert(!r.resolve('rare_exile',1));
const ui=fs.readFileSync(path.join(docs,'ui.js'),'utf8');assert.match(ui,/MUS\.setRecorded\?\.\(!DEV\|\|dev\.recorded!==false\)/);
assert.match(ui,/recorded: true/);
assert(!fs.existsSync(path.join(docs,'sw.js')));assert.equal(fetches,0);
console.log('PASS all 33 D-final masters exact SHA/bytes/route/loop frames/content rev; default UI enable, zero boot fetch, preserved boss/title/clear/rare tracks, 60/96MiB limits.');

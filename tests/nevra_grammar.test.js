'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),D=require('../docs/data');
const ctx={window:{},document:{fonts:{load:()=>Promise.resolve([])}}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require.resolve('../docs/chant.js'),'utf8'),ctx);
const {NEVRA,NEVRA_GRAMMAR:G,LEXICON:L,T}=ctx.window.CHANT;
assert.equal(Object.keys(NEVRA.MAP).length,32);
assert.equal(Object.keys(NEVRA.PHONEMES).length,31);
assert.equal(NEVRA.VOWELS.length,9);
assert.equal(Object.keys(NEVRA.PHONEMES).filter(p=>!NEVRA.VOWELS.includes(p)).length,22);
assert.equal(new Set(Object.values(NEVRA.PHONEMES)).size,31);
assert.equal(NEVRA.phonemic('esh ren ka'),'eʃ ɾen ka');
assert.equal(NEVRA.phonemic('khai veir vael suul'),'xai̯ vei̯ɾ va.el suːl');
assert.equal(NEVRA.phonemic('ɬæŋ ŋær'),'ɬæŋ ŋæɾ');
const words=s=>s.split(/[- ]/).filter(Boolean);
const phonemes=s=>s.replace(/[- ]/g,'').match(/sh|th|kh|ch|[a-zæøəɯŋɬ]/g)||[];
function check(s){
 for(const w of words(s))assert(L[w],`missing lexical item: ${w} in ${s}`);
 const x=NEVRA.enc(s).replace(/ /g,'');
 assert(Array.from(x).every(c=>c.charCodeAt(0)>=0xe100&&c.charCodeAt(0)<=0xe11f),s);
 assert(phonemes(s).every(k=>NEVRA.PHONEMES[k]),s);
}
for(const [name,q] of Object.entries(T))for(const part of ['sp','g'])if(Array.isArray(q[part]))check(q[part][0]);
for(const q of Object.values(D.CHAR_SPELLS))check(q.text);
for(const [name,[r]] of Object.entries(D.NEVRA_TRUE_NAMES))check(r);
for(const x of G.examples){check(x.text);assert(x.meaning&&x.gloss&&x.register);}
assert(G.examples.some(q=>q.text==='mi fena-en-ta məl-il'));
assert(G.examples.some(q=>q.text==='ti mi-ri sær-ta dar-ir'));
assert(G.examples.some(q=>q.text==='sa thal-ki ɬen-tu-il'));
assert(G.examples.some(q=>q.text==='mira ne vor ka'));
assert(G.examples.some(q=>q.text==='mi ne vor ka'));
assert.equal(G.pronouns.length,7);
assert.equal(G.particles.length,13);
for(const q of G.particles)assert(L[q.form.replace(/^-/,'')]);
assert(G.origin.includes('交易')&&G.writing.includes('補助点')&&G.register.includes('日常語'));
console.log('PASS independent 31 phonemes, grammar + dictionary, all legacy ritual/name text, and 15 generated examples');

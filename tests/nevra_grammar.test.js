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
const celestial={'黒い星':'esh bøsh','化石の星座':'tæŋ na dren','黒いほうき星':'ɬæru bøsh','星座の獣':'gɯr na tæŋ','十二星座の獣':'gɯr na tæŋ pæz'};
const reverse=Object.fromEntries(Object.entries(NEVRA.MAP).map(([k,v])=>[String.fromCharCode(0xe100+v),k]));
for(const [n,r] of Object.entries(celestial)){const q=D.nameScript(n);assert.equal(q.kind,'common');assert.equal(q.system,'nevra');assert.equal(q.reading,r);assert.equal(q.meaning,n);assert.equal(q.glyph,NEVRA.enc(r));assert.equal([...q.glyph].map(c=>c===' '?' ':reverse[c]).join(''),r);assert(NEVRA.read(r).length);check(r);}
for(const w of ['bøsh','tæŋ','yɯl','səvər','ɬæru','dren','gɯr','pæz'])assert(L[w],w);
console.log('PASS independent 31 phonemes, grammar + dictionary, all legacy ritual/name text, and',G.examples.length,'examples; 5 common celestial names glyph roundtrip');
// Transparent names are lexical common descriptions, not new lore or battle-exclusive titles.
const added=['小さな衛星','小惑星','ほうき星呼び','星の羊飼い','またたく核','軌道の王','星くずのクジラ','地底の盲目竜','氷の竜','火の鳥','鏡みがき','ガラス文字の見習い','月うさぎ','星雲クラゲ','星雲なめくじ','燃えさしの女王','目玉の果実','仮面の鹿','骨翅の蛾','黒水晶のかたまり','深淵の目','塩の像','沈んだ王の影','日だまりの精','氷の棺','オーロラ魚','雪のひとだま','なだれの化身','溶岩の心臓','硫黄のかたまり','火のひとだま','けむり鳥','鎖つきの獣','星くずクラゲ','響きの雲霊','形なき深淵'];
const mirror=new Set(['鏡みがき','ガラス文字の見習い']),allNames=new Set(D.COURSES.flatMap(c=>[c.shot.name,c.rush.name,...D.EXTRA[c.id].map(q=>q.name),...D.ELITE_C[c.id].map(q=>q.name),...D.BL[c.id].flat().map(q=>q.name)]).concat(D.ELITE_LAYERS.flat().map(q=>q.name)));
for(const n of added){assert(allNames.has(n),n);const [r,m,k]=D.NEVRA_TRUE_NAMES[n],q=D.nameScript(n);assert.equal(k,'common');assert.equal(q.kind,'common');assert.equal(q.meaning,m);check(r);if(mirror.has(n)){assert.equal(q.system,'mirror');assert.equal(q.source,r);assert.equal(q.glyph,D.mirrorRead(r).glyph);}else{assert.equal(q.system,'nevra');assert.equal(q.glyph,NEVRA.enc(r));assert.equal([...q.glyph].map(c=>c===' '?' ':reverse[c]).join(''),r);}}
assert.equal(new Set(added.map(n=>D.NEVRA_TRUE_NAMES[n][0])).size,added.length);
console.log('PASS 36 additional natural names, exact lexical tokens, 34 regular + 2 mirror readings, common-kind display');

// Native scripts are consistent in gameplay and encyclopedia, including common lexical names.
// Preserve the original translation behavior only for reversed mirror names.
for(const n of [...Object.keys(D.NEVRA_TRUE_NAMES),...Object.keys(D.OUTER_NAMES)]){
 const q=D.nameScript(n);assert.deepEqual(D.gameNameScript(n,false),q,n);
 const tr=D.gameNameScript(n,true);if(q.system==='mirror')assert.deepEqual(tr,{glyph:n,system:null});else assert.deepEqual(tr,q,n);
}
for(const n of ['星の杖の魔女','天文台の博士','？？？','サソリ'])assert.deepEqual(D.gameNameScript(n,false),{glyph:n,system:null});
console.log('PASS all preexisting native names plus 41 common additions use consistent battle script, translation and unchanged ordinary Japanese names');

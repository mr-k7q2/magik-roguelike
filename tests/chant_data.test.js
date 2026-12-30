// 詠唱のデータ: ボスは全員 必殺技とギミックの詠唱、エリートは全員 ギミックの詠唱を持つ。ネヴラ語は辞書の語だけ。字形はフォントの範囲（U+E100〜E119）だけ
const fs = require('fs'), D = require('../docs/data.js');
global.window = {D}; global.document = {fonts: {load: () => Promise.resolve([])}};
(0, eval)(fs.readFileSync(__dirname + '/../docs/chant.js', 'utf8')); const {chantOf, T, NEVRA} = window.CHANT;
let ok = 0; const bad = []; const t = (c, m) => { if (c) ok++; else bad.push(m); };
const W = new Set('nash thal umer khai zar esh ish neth lun mor ves mira ora velin vel drun rakh suul orva vor mel sha khel ren leth hara veir vael neri shel zura meni thur mi ti en ka na du ne il ir'.split(' '));
for (const [c, ls] of Object.entries(D.BL)) for (const L of ls) for (const b of L) { t(T[b.name] && T[b.name].sp && T[b.name].g, 'ボスの台本がない: ' + b.name); t(chantOf(b.name, 'sp', c, b.gim), 'ボスの必殺技の詠唱: ' + b.name); }
for(const b of D.BOSS_RARE){t(T[b.name]?.sp&&T[b.name]?.g,'稀少ボスの台本 '+b.name);t(chantOf(b.name,'sp','forest',b.gim),'稀少ボスの詠唱 '+b.name);}
for (const e of [...D.ELITE_LAYERS.flat(), ...Object.values(D.ELITE_C).flat()]) t(T[e.name] && T[e.name].g, 'エリートの台本がない: ' + e.name);
const sps = new Set(); for (const [nm, v] of Object.entries(T)) for (const k of ['sp', 'g']) { const c = v[k]; if (!c) continue; if (Array.isArray(c)) { for (const w of c[0].split(' ')) t(W.has(w.replace(/-en$/, '')), `辞書にない語 ${w}（${nm}）`); const g = NEVRA.enc(c[0]); t([...g.replace(/ /g, '')].every(ch => ch.charCodeAt(0) >= 0xE100 && ch.charCodeAt(0) <= 0xE119), '字形の範囲 ' + nm); t(c[1] && c[1].length, '意味がない ' + nm); } else t(c.length <= 20, `セリフが長い（20字まで）: ${nm}`); if (k === 'sp') { const key = JSON.stringify(c); t(!sps.has(key), '必殺技の詠唱がかぶっている: ' + nm); sps.add(key); } }
t(NEVRA.read('zar orva ka') === 'ザル・オルヴァ・カ', '読み: ' + NEVRA.read('zar orva ka'));
t(NEVRA.read('nash vel ka') === 'ナシュ・ヴェル・カ', '読み: ' + NEVRA.read('nash vel ka'));
t(NEVRA.enc('zar orva ka') === '\uE114\uE100\uE10F \uE103\uE10F\uE112\uE100 \uE10A\uE100', 'ネヴラの字形');
// 戦闘中の雑魚スキルは文字なし
const bt = fs.readFileSync(__dirname + '/../docs/battle.js', 'utf8'); t(!/chant\(e, SKILLS/.test(bt), '雑魚のスキルで詠唱しない'); t(!bt.includes("v: '怒った！'"), '「怒った！」の説明文は出さない');
// Six added phonemes use independent codes; old text and the three canonical names are untouched.
const assert=require('node:assert/strict');
assert.equal(Object.keys(NEVRA.MAP).length,32);
assert.equal(NEVRA.VOWELS.length,9);assert.equal(NEVRA.enc('æøəɯŋɬ'),'\uE11A\uE11B\uE11C\uE11D\uE11E\uE11F');
for(const k of ['æ','ø','ə','ɯ','ŋ','ɬ']){assert(NEVRA.SOUNDS[k]);assert(NEVRA.read(k).includes(k));}
const names=Object.entries(D.NEVRA_TRUE_NAMES),newNames=names.filter(([name,[r]])=>/[æøəɯŋɬ]/.test(r));assert.equal(names.length,104);assert.equal(newNames.length,91);assert.equal(new Set(names.map(([n,[r]])=>r)).size,names.length);
for(const [name,[r]] of names){assert(r.split(' ').every(k=>window.CHANT.LEXICON[k]),name+' uses dictionary');assert.equal(D.nameScript(name).glyph,D.isMirrorNative(name)?D.mirrorRead(r).glyph:NEVRA.enc(r));}
assert.equal(D.CHAR_SPELLS.hoshi.text,'esh ren ka');assert.equal(D.CHAR_SPELLS.luna.text,'ish mel ka');assert.equal(D.CHAR_SPELLS.curse.text,'neth vor ka');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('OK ' + ok);

// Mirrored loan names/rituals: original source data retained, only captured residents use reflected forms.
assert.equal(D.mirrorRead('næv na neth').reading,'θen an væn');
assert.equal(D.mirrorRead('khai thur').reading,'ɾuθ i̯ax');
for(const [name,script] of Object.entries(window.CHANT.MIRROR_CHANTS))for(const [kind,[source,meaning]] of Object.entries(script)){
 const c=window.CHANT.chantOf(name,kind,'mirror');assert.equal(c.system,'mirror');assert.equal(c.m,meaning);assert.equal(c.n,D.mirrorRead(source).reading);assert.equal(c.g,D.mirrorRead(source).glyph);
 for(const token of source.split(' '))for(const part of token.split('-'))assert(window.CHANT.LEXICON[part],part);
}
for(const name of ['ガラスの蝶','動く大鏡','よろい手鏡','影の本体','？？？'])assert(!window.CHANT.chantOf(name,'g','mirror')?.system);
assert(!D.isMirrorNative('イシュメル'));assert(D.nameScript('古い森の悪魔').system==='nevra');
console.log('OK mirrored phonemes, distinct glyphs, captured-resident chants, other language gates');

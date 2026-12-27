// 図鑑の「絵はまだ」: 本当に絵がない（tmp の印がある）項目だけに出る。印のない項目は、絵の実ファイルがある。薬は10色の薬びんを共用、合成の壺は ic_pot（わざと共用）
const fs = require('fs'); global.window = {}; const D = require('../docs/data.js');
const A = new Set(fs.readdirSync(__dirname + '/../docs/assets').map(f => f.replace(/\.[a-z0-9]+$/, '')));
const ui = fs.readFileSync(__dirname + '/../docs/ui.js', 'utf8'); let ok = 0; const bad = []; const t = (c, m) => c ? ok++ : bad.push(m);
t(!/[^?]\s*（専用の絵はまだ）<\/small>`/.test(ui.replace(/\$\{[a-z]\.tmp \? '（専用の絵はまだ）' : ''\}/g, '')), '「専用の絵はまだ」は印つきだけ');
t(!/'}（絵はまだ）<\/small>`/.test(ui), 'アイテムの「絵はまだ」は印つきだけ');
for (const c of D.COURSES) { for (const k of ['shot', 'rush']) t(A.has(`en_${c.id}_${k}`), '敵 ' + c[k].name); for (const q of D.EXTRA[c.id] || []) t(q.tmp || A.has(D.exImg(c.id, q)), '敵 ' + q.name); }
for (const e of [...D.ELITES.map(e => ({...e, img: 'el_' + e.id})), ...Object.values(D.ELITE_C).flat()]) t(e.tmp || A.has(e.img), 'エリート ' + e.name);
for (const l of Object.values(D.BL)) for (const L of l) for (const b of L) t(A.has(b.img), 'ボス ' + b.name);
D.EVOS.forEach((e, i) => t(e.tmp || A.has('evo_' + i), '進化 ' + e.name));
for (const a of Object.values(D.ARTS)) t(a.tmp || A.has(a.img), 'アーティファクト ' + a.name);
for (const c of Object.values(D.CURSES)) t(c.tmp || A.has(c.img), 'カース ' + c.name);
for (const [k, q] of Object.entries(D.ITEMS)) { if (q.kind === 'potion') continue; t(q.tmp || A.has(k === 'pot' ? 'ic_pot' : q.img), 'アイテム ' + q.name); }
for (let i = 0; i < D.PCOLS.length; i++) t(A.has('ic_bottle_' + i), '薬びん ' + i); t(A.has('ic_bottle'), '薬びん（まだ色が分からない）');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('OK ' + ok);

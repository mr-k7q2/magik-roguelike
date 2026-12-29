// 図鑑やタイトルに注意書き（「絵はまだ」「音が出ます」）を出さない（春さん 2026-12-27）。印のない項目は、絵の実ファイルがある。薬は10色の薬びんを共用、合成の壺は ic_pot（わざと共用）
const fs = require('fs'); global.window = {}; const D = require('../docs/data.js');
const A = new Set(fs.readdirSync(__dirname + '/../docs/assets').map(f => f.replace(/\.[a-z0-9]+$/, '')));
const ui = fs.readFileSync(__dirname + '/../docs/ui.js', 'utf8'); let ok = 0; const bad = []; const t = (c, m) => c ? ok++ : bad.push(m);
t(!/絵はまだ|音が出ます/.test(ui), '注意書きを出さない');
t(!/<small>[^<]*(ご注意|注意してください|音が出)/.test(ui), '小さな注意書きを出さない');
for (const c of D.COURSES) { for (const k of ['shot', 'rush']) t(A.has(`en_${c.id}_${k}`), '敵 ' + c[k].name); for (const q of D.EXTRA[c.id] || []) t(q.tmp || A.has(D.exImg(c.id, q)), '敵 ' + q.name); }
for (const e of [...D.ELITE_LAYERS.flat(), ...Object.values(D.ELITE_C).flat()]) t(e.tmp || A.has(e.img), 'エリート ' + e.name);
for(const b of D.BOSS_RARE)t(A.has(b.img),'稀少ボス '+b.name);
for (const l of Object.values(D.BL)) for (const L of l) for (const b of L) t(A.has(b.img), 'ボス ' + b.name);
for (const c of D.COURSES) for(const b of D.specialFinalBosses(c.id)){t(A.has(b.img), '限定ボス '+b.name);if(b.arenaImg)t(A.has(b.arenaImg)&&c.id==='overworld'&&b===D.HARD_FINAL_BOSSES.overworld,'白無垢の専用アリーナ');}
for(const b of [...Object.values(D.BL).flat(2),...D.BOSS_RARE,...D.COURSES.flatMap(c=>D.specialFinalBosses(c.id))])if(b.past)t(A.has(b.past.img)&&(b.past.images||[]).every(q=>A.has(q.img)&&q.label)&&typeof b.past.diary==='string'&&b.past.diary.length>0,'ボスの過去姿 '+b.name);
D.EVOS.forEach((e, i) => t(e.tmp || A.has('evo_' + i), '進化 ' + e.name));
for (const a of Object.values(D.ARTS)) t(a.tmp || A.has(a.img), 'アーティファクト ' + a.name);
for (const [k,b] of Object.entries(D.BOMBS)) t(A.has(D.bombImg(k)) && D.bombImg(k)==='bo_'+k,'爆弾 '+b.name);
for (const c of Object.values(D.CURSES)) t(c.tmp || A.has(c.img), 'カース ' + c.name);
for (const [k, q] of Object.entries(D.ITEMS)) { if (q.kind === 'potion') continue; t(q.tmp || A.has(k === 'pot' ? 'ic_pot' : q.img), 'アイテム ' + q.name); }
for (let i = 0; i < D.PCOLS.length; i++) t(A.has('ic_bottle_' + i), '薬びん ' + i); t(A.has('ic_bottle'), '薬びん（まだ色が分からない）');
for(const c of D.COURSES)for(const b of D.specialFinalBosses(c.id))if(b.phase2){
 t(c.id==='overworld'&&D.NORMAL_FINAL_BOSSES.overworld===b,'二形態戦は通常外界の最終ボスのみ');
 t(A.has(b.phase2.img)&&Array.isArray(b.phase2.pats)&&b.phase2.pats.length>0,'二形態の画像・攻撃 '+b.name);
 t(!Object.hasOwn(b.phase2,'hp')||Number.isFinite(b.phase2.hp)&&b.phase2.hp>0,'二形態HP倍率 '+b.name);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('OK ' + ok);

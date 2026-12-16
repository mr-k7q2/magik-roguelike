// node tests/core.test.js — マップ・合成・報酬・実績・素材の決まりを確かめる
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../docs/assets/'), C = require('../docs/core.js'), D = require('../docs/data.js');
let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('NG', m); process.exitCode = 1; } };
const has = f => fs.existsSync(A + f + '.webp');
for (let s = 0; s < 1500; s++){
  const m = C.makeMap(s), all = m.flat(), id = Object.fromEntries(all.map(x => [x.id, x]));
  ok(m.length === 10 && m[9].length === 1 && m[9][0].type === 'boss', 'rows ' + s);
  ok(m[0].length >= 2, '入口が2つ以上 ' + s);
  for (const x of all) { if (x.type !== 'boss') ok(x.next.length > 0 && x.next.every(i => id[i].r === x.r + 1), '次がある ' + s); if (x.r) ok(all.some(p => p.next.includes(x.id)), '親がある ' + s); }
  const t = k => all.filter(x => x.type === k).length; ok(t('shop') >= 1 && t('elite') >= 1 && t('event') >= 1 && t('chest') >= 1 && t('rest') >= 1, '全種類がある ' + s);
  ok(all.some(x => x.next.length > 1), '枝分かれ ' + s);
  for (let r = 0; r < 8; r++) for (const a of m[r]) for (const b of m[r]) if (a.c < b.c) for (const i of a.next) for (const j of b.next) ok(id[i].c <= id[j].c, '道が交差しない ' + s);
}
let f = 0, e = 0;
for (const a of D.ELS) for (const b of D.ELS) if (a !== b){ const run = C.newRun('forest', 1); run.balls = [C.mk(a, 2), C.mk(b, 3)]; const z = C.fuse(run, 0, 1); f++; if (z.e !== null) e++; ok(run.balls.length === 1 && z.lv === 3 && has(C.ballImg(z)) && has(`f_${a}_${b}`), `合成 ${a}+${b}`); const sp = C.spec(z, C.derive(run)); ok(sp.dmg > 10 && Object.values(sp).every(v => typeof v !== 'number' || isFinite(v)), 'spec'); }
ok(f === 90 && e === 14, `合成90通り・進化14通り(8種) ${f} ${e}`);
{ const run = C.newRun('forest', 1); run.balls = [C.mk('fire', 1), C.mk('ice', 2)]; ok(!C.fuse(run, 0, 1), 'Lv1は合成不可'); run.arts.push('scroll'); ok(C.fuse(run, 0, 1), '巻物があれば可'); }
for (let s = 0; s < 4000; s++){ // でたらめに取り続けても壊れない
  const run = C.newRun('cave', s), R = C.rng(s); for (let k = 0; k < 14; k++){ const cs = C.cards(run, R, 3, {min: k % 3 === 0 ? 1 : 0}); ok(cs.length === 3, '3枚'); const keys = cs.map(c => JSON.stringify({...c, r: 0, n: 0})); ok(new Set(keys).size === 3, 'かぶりなし'); for (const c of cs){ const i = C.cardInfo(run, c); ok(i.name && has(i.img), 'カード ' + JSON.stringify(c)); } C.apply(run, C.pick(R, cs)); ok(run.balls.length <= C.SLOTS && run.hp <= C.derive(run).maxHp && run.balls.every(b => b.lv <= C.MAXLV), '上限'); }
}
{ const m = {c: {}}; ok(C.count(m, 'fuse').tier === 1 && C.count(m, 'fuse') === null, '実績の段階'); ok(C.permanent(m, true).crit === .02 && !C.permanent(m, false).crit, '永続強化の入り切り'); }
{ const o = c => C.opened({c}); ok(o({}) === 1, 'はじめは森だけ'); D.COURSES.forEach((_, i) => ok(o(Object.fromEntries(D.COURSES.slice(0, i + 1).map(c => ['w_' + c.id, 1]))) === Math.min(6, i + 2), '順に開く ' + i)); ok(D.COURSES.map(c => c.id).join() === 'forest,cave,desert,glacier,volcano,space', 'コースの順'); }
{ const h = fs.readFileSync(path.join(__dirname, '../docs/index.html'), 'utf8'); ok((h.match(/\?v=[\d.]+/g) || []).length === 6 && h.match(/\?v=[\d.]+/g).every(v => v === '?v=' + D.VERSION), 'index.html の版の番号がそろっている'); }
for (const c of D.COURSES) for (const k of ['floor','wall','brk']) ok(has(c.id + '_' + k), c.id + k);
for (const c of D.COURSES) { ok(has(`en_${c.id}_shot`) && has(`en_${c.id}_rush`) && has(`boss_${c.id}_0`) && has(`boss_${c.id}_1`) && has('card_' + c.id) && has('map_' + c.id), c.id); }
D.ELITES.forEach(x => ok(has('el_' + x.id), x.id)); D.ACH.forEach((_, i) => ok(has('md_' + i), 'md')); D.EVENTS.forEach(x => ok(!x.npc || has(x.npc), x.id));
console.log(process.exitCode ? '失敗あり' : 'OK', n, '項目');

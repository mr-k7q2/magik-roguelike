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
  const run = C.newRun('cave', s), R = C.rng(s); for (let k = 0; k < 14; k++){ const cs = C.cards(run, R, 3, {min: k % 3 === 0 ? 1 : 0}); ok(cs.length === 3, '3枚'); const keys = cs.map(c => JSON.stringify({...c, r: 0, n: 0})); ok(new Set(keys).size === 3, 'かぶりなし'); for (const c of cs){ const i = C.cardInfo(run, c); ok(i.name && has(i.img), 'カード ' + JSON.stringify(c)); } C.apply(run, C.pick(R, cs)); ok(run.balls.length <= C.slots(run) && run.balls.length <= C.MAXSLOTS && run.hp <= C.derive(run).maxHp && run.balls.every(b => b.lv <= C.MAXLV), '上限'); }
}
{ let seen = new Set(), norm = 0; for (let s = 0; s < 3000; s++) for (const hard of [false, true]){ const run = C.newRun('mirror', s, hard), cs = C.cards(run, C.rng(s), 3, {curse: .5}); const cu = cs.filter(c => c.k === 'curse'); if (!hard) norm += cu.length; else cu.forEach(c => seen.add(c.c)); ok(cs.length === 3 && cu.length <= 1, 'カースは1枚まで'); }
  ok(norm === 0, '通常ではカースは出ない'); ok(seen.size === 8 && seen.size === Object.keys(D.CURSES).length, 'カース8種が出る');
  const f = (k, hard = true) => { const run = C.newRun('forest', 1, hard); run.balls = [C.mk('ice', 2), C.mk('fire', 6)]; const a = C.derive(run); run.hp = a.maxHp; C.apply(run, {k: 'curse', c: k, r: 4}); return [a, C.derive(run), run]; };
  for (const k of Object.keys(D.CURSES)){ const [a, b, run] = f(k), i = C.cardInfo(run, {k: 'curse', c: k}); ok(i.good && i.bad && has(i.img) && run.curses.length === 1 && run.hp <= b.maxHp && b.maxHp >= 20, 'カース ' + k); C.apply(run, {k: 'curse', c: k, r: 4}); ok(run.curses.length === 1, '同じカースは重ならない'); }
  let [a, b, q] = f('heart'); ok(b.atk > a.atk + .69 && b.maxHp === a.maxHp - 30, '心'); [a, b] = f('chain'); ok(b.small === a.small + 5 && b.spd < a.spd, '鎖'); [a, b] = f('eye'); ok(b.crit > a.crit + .29 && b.def < 0, '目'); [a, b] = f('crown'); ok(b.thorn === 6 && b.atk > a.atk, '冠');
  [a, b, q] = f('flame'); q.hp = 10; ok(C.heal(q, 20) === 10 && C.spec(q.balls[0], b).burn > 0, '炎'); [a, b, q] = f('star'); ok(q.balls[0].lv === 3 && q.balls[1].lv === 6 && b.ehp === 1.2, '星'); [a, b] = f('blood'); ok(b.leech && b.maxHp === a.maxHp - 20, '血'); [a, b] = f('mirror'); ok(b.bounce === a.bounce + 6 && b.ebul > a.ebul, '鏡');
  const old = C.newRun('forest', 1); delete old.curses; delete old.hard; ok(C.derive(old).maxHp === 70 && C.cards(old, C.rng(1), 3, {curse: 1}).every(c => c.k !== 'curse'), '前の版のセーブも動く'); ok(has('frame_curse'), '枠'); }
for (let s = 0; s < 400; s++) for (const f of [0, 1, 2, 3, 4]){ const cs = C.cards(C.newRun('forest', s), C.rng(s), 3, {force: f}); ok(cs.length === 3 && cs.every(c => c.r === f), '報酬レアリティの指定 ' + f); }
{ const keys = [...new Set([...D.COURSES.flatMap(c => [`en_${c.id}_shot`, `en_${c.id}_rush`, ...D.EXTRA[c.id].map(q => `en_${c.id}_${q.id}`), ...D.BL[c.id].flat().map(b => b.img)]), ...D.ELITES.map(e => 'el_' + e.id)])]; keys.forEach(k => ok(D.NOTE[k], '図鑑の説明 ' + k)); ok(Object.keys(D.NOTE).length === keys.length && keys.length === 92, '図鑑の説明の数 ' + keys.length); for (const c of D.COURSES) ok(D.BL[c.id].length === 3 && D.BL[c.id].every(l => l.length >= 1 && l.every(b => b.name && b.img && b.pats.length)) && D.EXTRA[c.id].filter(q => q.layer === 2).length === 2 && D.EXTRA[c.id].filter(q => q.layer === 3).length === 2, 'ボスと雑魚の表 ' + c.id); }
{ const r = C.newRun('forest', 1); for (const b of D.ELS) C.apply(r, {k: 'ball', b, n: 1, r: 0}); ok(C.SLOTS === 6 && r.balls.length === 6, '玉は6個まで持てる'); for (let s = 0; s < 300; s++) for (const c of C.cards(r, C.rng(s), 3)) ok(c.k !== 'ball' || r.balls.some(q => q.b === c.b), '満杯のときは新しい玉を出さない'); r.balls.pop(); for (let s = 0; s < 300; s++) ok(C.cards(r, C.rng(s), 3).some(c => c.k === 'ball' && !r.balls.some(q => q.b === c.b)), '枠があいていれば新しい玉が必ず出る'); }
{ const m = {c: {}}; ok(C.count(m, 'fuse').tier === 1 && C.count(m, 'fuse') === null, '実績の段階'); ok(C.permanent(m, true).crit === .02 && !C.permanent(m, false).crit, '永続強化の入り切り'); }
{ const o = c => C.opened({c}); ok(o({}) === 1, 'はじめは森だけ'); D.COURSES.forEach((_, i) => ok(o(Object.fromEntries(D.COURSES.slice(0, i + 1).map(c => ['w_' + c.id, 1]))) === Math.min(7, i + 2), '順に開く ' + i)); ok(!C.hardOpen({c: {w_volcano: 3}}) && C.hardOpen({c: {w_space: 1}}), '高難易度は宇宙クリアで開く'); ok(D.COURSES.map(c => c.id).join() === 'forest,cave,desert,glacier,volcano,space,mirror', 'コースの順'); }
{ const h = fs.readFileSync(path.join(__dirname, '../docs/index.html'), 'utf8'); ok((h.match(/\?v=[\d.]+/g) || []).length === 8 && h.match(/\?v=[\d.]+/g).every(v => v === '?v=' + D.VERSION), 'index.html の版の番号がそろっている'); }
for (const c of D.COURSES) for (const k of ['floor','wall','brk']) ok(has(c.id + '_' + k), c.id + k);
for (const c of D.COURSES) { ok(has(`en_${c.id}_shot`) && has(`en_${c.id}_rush`) && D.BL[c.id].flat().every(b => has(b.img)) && D.EXTRA[c.id].every(q => has(`en_${c.id}_${q.id}`)) && has('card_' + c.id) && has('map_' + c.id), c.id); }
D.ELITES.forEach(x => ok(has('el_' + x.id), x.id)); D.ACH.forEach((_, i) => ok(has('md_' + i), 'md')); D.EVENTS.forEach(x => ok(!x.npc || has(x.npc), x.id));
// 玉の重ね合成（v0.5.3）: 4属性まで、同じ属性は重ねない、枠は6から最大10
{ const r = C.newRun('forest', 3); ['fire','ice','thunder','poison','star'].forEach(b => r.balls.push(C.mk(b, 2)));
  ok(!C.canFuse(r, r.balls[0], r.balls[0]), '同じ玉は合成しない');
  let z = C.fuse(r, 0, 1); ok(z && C.els(z).length === 2, '2属性'); z = C.fuse(r, 0, 1); ok(z && C.els(z).length === 3 && z.x.length === 1, '3属性');
  z = C.fuse(r, 0, 1); ok(z && C.els(z).length === 4, '4属性'); ok(!C.canMat(r, z), '4属性より上は重ねない');
  const P = C.derive(r), one = C.spec(C.mk('fire', 2), P).dmg; ok(C.spec(z, P).dmg > one * 4, '4属性の玉は、玉4つより強い');
  const a = C.mk('fire', 2), b = C.mk('fire', 2); ok(!C.canFuse(r, a, b), '同じ属性は重ねない');
  ok(C.slots(r) === 6, '枠は6から'); r.arts.push('pouch', 'bag'); r.room = 9; ok(C.slots(r) === 10, '枠は最大10');
  const e = {b: 'fire', c: 'bomb', x: [], e: 0, lv: 2}; ok(!C.canFuse(r, e, C.mk('star', 2)), '進化した玉は上の進化がないと重ねない'); }
// 曲: メロディが和音の半音上で長くにごらない（緊張がねらいの火山・鏡は0.3秒未満だけ許す）
{ const MC = require('../tools/music_check.js'); for (const id of MC.songs.filter(k => !['clear', 'over'].includes(k))){ const bad = MC.check(id), tense = /volcano|mirror/.test(id); ok(bad.filter(b => !tense || b.d >= .3).length === 0, `曲のにごり ${id} ${bad.length}`); } }
// エリートとボス: 全員がギミックを持ち、ボスは必殺技を持つ。コースのエリートの絵がある
{ const all = Object.values(D.BL).flat(2); ok(all.every(b => D.GIM[b.gim] && b.sp && D.SPECIAL[b.sp.t] && b.sp.name), 'ボスは全員ギミックと必殺技を持つ'); ok(D.ELITES.every(e => D.GIM[e.gim]), '全体のエリートはギミックを持つ');
  const EC = Object.values(D.ELITE_C).flat(); ok(EC.length === 28 && EC.every(e => D.GIM[e.gim] && fs.existsSync(`docs/assets/${e.img}.webp`) && (e.layer === 2 || e.layer === 3)), 'コースのエリート28体にギミックと絵がある'); ok(new Set(EC.map(e => e.id)).size === 28, 'コースのエリートの名前がかぶらない'); }
console.log(process.exitCode ? '失敗あり' : 'OK', n, '項目');

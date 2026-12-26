// node tests/music_form.test.js — 長い形式の曲（試作）: ブレイクにはドラムとベースがない・サビはメロディがある・調が変わるのは区切りの頭だけ・オフなら今のまま
global.window = {}; require('../docs/music.js'); const M = window.MUS; let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.error('NG', m); } };
const DR = /kick|snare|clap|hat|b808|bass|sub/i;
for (const id of ['battle_forest', 'battle_cave', 'battle_desert', 'battle_glacier', 'battle_volcano', 'battle_space', 'battle_mirror']) {
  if (!M.songs.includes(id)) continue;
  M.form = false; const a = JSON.stringify(M.trace(id, 20, 0));
  M.form = true; const ev = M.trace(id, 60, 1); const at = s => ev.filter(e => M.formAt(e.bar).s === s);
  M.form = false; ok(JSON.stringify(M.trace(id, 20, 0)) === a, id + ': オフなら今の曲のまま');
  const br = at('break'); ok(br.length > 0 && br.filter(e => DR.test(e.k) && !(M.formAt(e.bar).last && /snare/.test(e.k))).length === 0, id + ': ブレイクにドラムとベースがない ' + br.filter(e => DR.test(e.k)).map(e => e.k).slice(0, 4));
  const LEAD = e => !DR.test(e.k) && e.notes.length === 1 && !/pad|rhodes|stab|glitch|swell|shaker|bird/.test(e.k);
  ok(at('chorus').filter(LEAD).length > at('A').filter(LEAD).length, id + ': サビは A よりメロディの音が多い');
  ok(at('break').filter(LEAD).length < at('A').filter(LEAD).length / 2, id + ': ブレイクのメロディは切れはしだけ');
}
// 3層: 層ごとに速さと編成が変わる。1層目は薄く、3層目はいちばん厚い。全21曲が最後まで鳴らせる
const O = M.ORCH();
for (const id of Object.keys(O)) {
  M.form = true; const evs = [1, 2, 3].map(f => { M.floor = f; return M.trace(id, 58, 0); });
  const dur = evs.map(ev => ev[ev.length - 1].t); ok(dur[0] > dur[1] && dur[1] > dur[2], id + ': 層が深いほど速い ' + dur.map(x => x.toFixed(1)));
  const cnt = evs.map(ev => ev.length); ok(cnt[0] < cnt[2], id + ': 3層目は1層目より音が多い ' + cnt);
  const has = (ev, k) => ev.some(e => e.k === k); const o3 = O[id][2]; if (o3.riff) ok(has(evs[2], o3.riff) && !has(evs[0], o3.riff), id + ': 歪んだリフは3層目だけ');
  for (const [f, ev] of evs.entries()) { const br = ev.filter(e => M.formAt(e.bar).s === 'break'); ok(!br.some(e => /kick|hat|bass|b808|sub|dist|taiko/i.test(e.k) && !(M.formAt(e.bar).last && /snare|taiko/.test(e.k))), id + ' ' + (f + 1) + '層: ブレイクにドラム・ベース・リフがない'); }
  // 対旋律が和音とにごらない（長い音だけ）
  const pcs = ch => new Set([ch.r % 12, ...ch.v.map(n => ((n % 12) + 12) % 12)]); let mud = 0, all = 0;
  for (const e of evs[1]) if (['wind', 'pizz'].includes(e.k) && e.ch && e.notes.length === 1 && e.d >= .2) { all++; const F = M.formAt(e.bar), C = pcs(F.tr ? {r: e.ch.r + F.tr, v: e.ch.v.map(x => x + F.tr)} : e.ch), p = ((e.notes[0] % 12) + 12) % 12; if (!C.has(p) && [...C].some(q => (q + 1) % 12 === p)) mud++; }
  ok(mud <= Math.max(1, all * .05), id + ': 対旋律のにごり ' + mud + '/' + all);
}
M.form = false; M.floor = 1;
for (let b = 0; b < 120; b++) { const f = M.formAt(b), g = M.formAt(b - 1); if (b && f.tr !== g.tr) ok(f.bi === 0, '調が変わるのは区切りの頭だけ ' + b); }
console.log(bad ? '失敗あり' : 'OK', n, '項目'); process.exitCode = bad ? 1 : 0;

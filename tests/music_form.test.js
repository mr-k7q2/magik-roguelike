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
for (let b = 0; b < 120; b++) { const f = M.formAt(b), g = M.formAt(b - 1); if (b && f.tr !== g.tr) ok(f.bi === 0, '調が変わるのは区切りの頭だけ ' + b); }
console.log(bad ? '失敗あり' : 'OK', n, '項目'); process.exitCode = bad ? 1 : 0;

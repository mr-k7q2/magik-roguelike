// 曲の音符を書き出して、メロディが和音とぶつかっていないか調べる。 node tools/music_check.js [曲名]
// ぶつかり = 和音の音の半音上にあたる音（♭9のにごり）を、長めに鳴らしているところ。わざと入れた半音の緊張（ボスの和音など）はメロディ以外なので数えない
global.window = {}; require('../docs/music.js'); const M = window.MUS;
const LEADS = new Set(['lead', 'witch', 'bell', 'vox', 'flute', 'pitchy', 'sitar', 'whistle', 'chipLead']);
const pcs = ch => new Set([ch.r % 12, ...ch.v.map(n => n % 12)]);
const NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
function check(id){ const ev = M.trace(id, 32, 3), bad = [], mel = ev.filter(e => LEADS.has(e.k) && e.ch && e.notes.length === 1 && e.d > 0);
  for (const e of mel){ const p = ((e.notes[0] % 12) + 12) % 12, C = pcs(e.ch); if (C.has(p)) continue; if ([...C].some(q => (q + 1) % 12 === p) && e.d >= .2) bad.push({b8: e.b8, p, k: e.k, d: e.d}); }
  return bad; }
if (require.main !== module) { module.exports = {check, songs: M.songs}; return; }
let total = 0;
for (const id of M.songs.filter(k => !['clear', 'over'].includes(k) && (!process.argv[2] || k === process.argv[2]))){
  const ev = M.trace(id, 32, 3), bad = [], mel = ev.filter(e => LEADS.has(e.k) && e.ch && e.notes.length === 1 && e.d > 0);
  for (const e of mel){ const p = ((e.notes[0] % 12) + 12) % 12, C = pcs(e.ch); if (C.has(p)) continue; if ([...C].some(q => (q + 1) % 12 === p) && e.d >= .2) bad.push(`${e.b8 + 1}小節目 ${NAME[p]}（${e.k}, ${e.d}秒）`); }
  const uniq = [...new Set(bad)]; total += uniq.length;
  console.log(`${M.names[id]}: メロディ${mel.length}音のうち、ぶつかり ${uniq.length}${uniq.length ? ' … ' + uniq.slice(0, 6).join(' / ') : ''}`);
}
console.log('合計', total); process.exitCode = 0;

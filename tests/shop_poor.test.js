// 回帰テスト: ショップで買えない品物（お金が足りない・アイテムがいっぱい）は暗くなる。売り切れはそのまま
const fs=require('fs'); const ui=fs.readFileSync(__dirname+'/../docs/ui.js','utf8'), css=fs.readFileSync(__dirname+'/../docs/style.css','utf8');
let ok=0; const t=(c,m)=>{ if(!c){console.error('NG '+m);process.exit(1);} ok++; };
t(/poor = !sold && \(run\.gold < pr\(c\) \|\| full\(c\)\)/.test(ui),'買えない判定');
t(/\$\{poor \? ' poor' : ''\}/.test(ui),'poor の印');
t(/\.good\.poor\{filter:brightness\(\.5\)/.test(css),'暗くする見た目');
console.log('OK '+ok);

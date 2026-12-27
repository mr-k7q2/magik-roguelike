// node tests/title_ground.test.js — タイトルの配置（鏡の門・3組6人）: 鏡が画面の内側でロゴの段にかからない・組の足が画面の内側・3組の弧が鏡の中心で終わる・宝石と向こうの人影はもう無い
global.window={}; require('../docs/ritual.js');
const R=window.RIT, ok=(c,m)=>{if(!c)throw Error(m)};
ok(R.GROUPS.length===3 && R.GROUPS.reduce((s,q)=>s+q.members.length,0)===6, '3組で6人');
ok(JSON.stringify(R.GROUPS.map(q=>q.members.length))==='[1,2,3]', '主人公ひとり・2人・3人');
ok(R.GROUPS.find(q=>q.id==='trio').members.includes('kinoko'), 'キノコは3人の組の中（置いていかれない）');
ok(R.GROUPS.map(q=>q.lag).every((v,i,a)=>!i||v>a[i-1]) && R.GROUPS[0].id==='blue' && R.GROUPS[2].id==='trio', '飛ぶ順: 主人公→2人→3人');
ok(R.GROUPS.every(q=>q.lag>=480&&q.lag<=750), '飛び立ちは0.48〜0.75秒');
for(const [w,h] of [[390,844],[360,640],[1280,720],[844,390]]){
  const g=R.geometry(w,h); ok(!('gems' in g) && !('slots' in g), 'もう宝石も6人ずつの位置もない');
  ok(g.gate[0]+g.gw/2<=w+1 && g.gate[1]-g.gh/2>=-1 && g.gate[0]-g.gw/2>0, `鏡が画面の内側 ${w}x${h}`);
  ok(g.rx>0&&g.ry>0&&g.c[0]>g.gate[0]-g.gw/2&&g.c[0]<g.gate[0]+g.gw/2, '鏡面の中心は鏡の中');
  for(const [id,[x,y,s,u]] of Object.entries(g.groups)){ ok(x>0&&x<1&&y>0&&y<1&&s>0&&(u==='w'||u==='h'), 'group '+id);
    const i=R.GROUPS.findIndex(q=>q.id===id), from={x:x*w,y:y*h}, to={x:g.c[0],y:g.c[1]}, a=R.flightPoint(from,to,0,i,w), b=R.flightPoint(from,to,1,i,w);
    ok(Math.abs(a.x-from.x)<1e-6&&Math.abs(a.y-from.y)<1e-6&&Math.abs(b.x-to.x)<1e-6&&Math.abs(b.y-to.y)<1e-6&&b.opacity===0&&b.scale<.1, 'flight '+id); }
  console.log('OK 鏡と3組', w, h);
}
const src=require('fs').readFileSync(__dirname+'/../docs/ritual.js','utf8'); ok(!/GEMS|gems/.test(src), '宝石の描画は消した'); console.log('OK 宝石なし');
const ui=require('fs').readFileSync(__dirname+'/../docs/ui.js','utf8'); ok(!/cotherworld|OTHER_WORLD|crest/.test(ui), '向こうの人影と休む姿の絵は消した'); console.log('OK 人影なし');

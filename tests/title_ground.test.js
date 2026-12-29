// node tests/title_ground.test.js — タイトルの配置（鏡の門・3組6人）: 鏡が画面の内側でロゴの段にかからない・組の足が画面の内側・3組の弧が鏡の中心で終わる・宝石と向こうの人影はもう無い
global.window={}; require('../docs/ritual.js');
const R=window.RIT, ok=(c,m)=>{if(!c)throw Error(m)};
ok(R.GROUPS.length===3 && R.GROUPS.reduce((s,q)=>s+q.members.length,0)===6, '3組で6人');
ok(JSON.stringify(R.GROUPS.map(q=>q.members.length))==='[1,2,3]', '主人公ひとり・2人・3人');
ok(R.GROUPS.find(q=>q.id==='trio').members.includes('kinoko'), 'キノコは3人の組の中（置いていかれない）');
ok(R.GROUPS.slice().sort((a,b)=>a.lag-b.lag).map(q=>q.id).join(',')==='pair,trio,blue','飛ぶ順: 2人→3人→主人公');
ok(R.GROUPS[0].lag>=R.GROUPS[0].poses.find(([,n])=>n==='hero_title_mount_broom')[0] && R.GROUPS[0].lag+R.GROUPS[0].dur<1950,'主人公は箒を掴んで乗ってから飛ぶ');
for(const [w,h] of [[390,844],[360,640],[1280,720],[844,390]]){
  const g=R.geometry(w,h); ok(!('gems' in g) && !('slots' in g), 'もう宝石も6人ずつの位置もない');
  ok(g.gate[0]+g.gw/2<=w+1 && g.gate[1]-g.gh/2>=-1 && g.gate[0]-g.gw/2>0, `鏡が画面の内側 ${w}x${h}`);
  ok(g.rx>0&&g.ry>0&&g.c[0]>g.gate[0]-g.gw/2&&g.c[0]<g.gate[0]+g.gw/2, '鏡面の中心は鏡の中');
  for(const [id,[x,y,k]] of Object.entries(g.groups)){ ok(x>0&&x<1&&y>0&&y<1&&k>0, 'group '+id);
    const i=R.GROUPS.findIndex(q=>q.id===id), from={x:x*w,y:y*h}, to={x:g.c[0],y:g.c[1]}, end=g.mr/g.depth(y), a=R.flightPoint(from,to,0,i,w,end), b=R.flightPoint(from,to,1,i,w,end), m=R.flightPoint(from,to,.7,i,w,end);
    ok(m.scale<1&&m.scale>end*.9, '遠近どおりに縮む '+id);
    ok(Math.abs(a.x-from.x)<1e-6&&Math.abs(a.y-from.y)<1e-6&&Math.abs(b.x-to.x)<1e-6&&Math.abs(b.y-to.y)<1e-6&&b.opacity===0&&b.scale<.1, 'flight '+id); }
  ok(g.groups.blue[2]>g.groups.trio[2] && g.groups.pair[2]<g.groups.trio[2], '手前ほど大きく、上の段ほど小さい'); ok(g.groups.pair[1]<g.groups.trio[1], '上の段は奥');
  console.log('OK 鏡と3組・遠近', w, h);
}
const src=require('fs').readFileSync(__dirname+'/../docs/ritual.js','utf8'); ok(!/GEMS|gems/.test(src), '宝石の描画は消した'); ok(R.MIRROR==='c_mirror_sacred', '神聖な鏡の絵'); console.log('OK 宝石なし');
const ui=require('fs').readFileSync(__dirname+'/../docs/ui.js','utf8'); ok(!/cotherworld|OTHER_WORLD|crest|c_blue_/.test(ui.replace(/grand-crest/g,'')+src), '向こうの人影・休む姿・使わない主人公の絵は出ない'); ok(R.GROUPS[0].wait==='hero_ground'&&R.GROUPS[0].leap==='hero_title_c_title_dive', '主人公は元の姿'); console.log('OK 人影なし');

// Short landscape menu begins to the right of the pair's visible silhouette.
R.setFloor(.40,.735);
const short=R.geometry(844,390);ok(short.groups.pair[1]===R.ART.wide.groups.pair[1],'pair stays on the ruined-city terrace when menu is beside it');
R.setFloor(.4,.68);ok(R.geometry(844,390).groups.pair[1]===.4,'protect against genuinely overlapping menu');
R.setFloor(.70,.02);const small=R.geometry(360,640);ok(small.groups.blue[1]<=.70&&small.groups.trio[1]<=.70,'portrait menu still excludes feet');
R.setFloor(1,0);
console.log('OK portrait menu protection and landscape terrace anchor');

// New destroyed-city portrait image: the walkable flat landing is centered
// in the road, not above the rubble against the right wall.
for (const [w,h] of [[390,742],[390,844],[360,640],[320,568]]) {
  R.setFloor(.735,.035);
  const a=R.geometry(w,h),p=a.groups.pair;
  ok(p[0]===.54&&Math.abs(p[1]/a.groundFit-.539)<1e-9,'portrait pair grounded on road '+w+'x'+h);
  for(const id of ['blue','trio','pair']) {
    const [x,y]=a.groups[id], [ax,ay]=R.ART.tall.groups[id];
    ok(x===ax&&Math.abs(y/a.groundFit-ay)<1e-9,'sprite stays on its painted terrace '+id);
    ok(y<=.735+1e-9,'all feet above menu '+id);
  }
  ok(a.groups.blue[1]>a.groups.trio[1],'front groups retain distinct grounding heights');
}
R.setFloor(1,0);
console.log('OK portrait ruined-city road and foreground depth');

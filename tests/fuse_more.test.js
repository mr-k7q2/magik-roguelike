// node tests/fuse_more.test.js — 合成をふやした決まり（12/27 春さん「両方」）: 新しい形も「色」に使える・進化した玉に基本の玉の色を足せる・できないときは本当の理由
const C=require('../docs/core.js'),D=require('../docs/data.js'),ok=(c,m)=>{if(!c)throw Error(m);console.log('OK',m)};
const run={arts:[],curses:[],char:''},P={atk:1,bspd:1,crit:0,bounce:1},b=(k,lv=3)=>({b:k,c:null,e:null,lv}),E=i=>({b:D.EVOS[i].els[0],c:D.EVOS[i].els[1],e:i,lv:3});
const FO=Object.keys(D.BALLS).filter(k=>D.BALLS[k].fo);
ok(FO.length===9&&FO.every(k=>D.BALLS[k].cdesc), '新しい形9つすべてに「色」の効き目がある');
for(const k of FO){const x=b(k==='wind'?'fire':'fire'),z=C.fused(x,b(k));ok(C.canFuse(run,x,b(k)), `炎玉＋${D.BALLS[k].name} が合成できる`);
  const s0=C.spec(b('fire'),P),s=C.spec(z,P);ok(['wind','pool','chain','boltColor','grav','tornC','home','orbSat','orbEgg','virusColor','ice','freeze'].some(f=>f==='pool'?!!s.pool&&!s0.pool:(s[f]||0)>(s0[f]||0)), `${D.BALLS[k].name}を色にすると効き目が足される`);
  ok(C.ballDesc(z).includes(D.BALLS[k].cdesc), `${D.BALLS[k].name}の色の説明が出る`);}
{const s=C.spec(b('wave'),P);ok(s.form==='wave'&&!s.wind, '波が1つ目（形）のときは形だけで、色の効き目は足さない');}
{const z=C.fused(b('wave'),b('tornado'));ok(C.canFuse(run,b('wave'),b('tornado'))&&C.ballName(z)==='竜巻の波'&&C.spec(z,P).form==='wave'&&C.spec(z,P).tornC>0, '波＋竜巻 → 竜巻の波（波の形で、当たると小さな竜巻が起きる）');}
const ev=D.EVOS.findIndex(e=>e.els.length===2&&!e.els.includes('wind')),x=E(ev),z=C.fused(x,b('wind'));
ok(C.canFuse(run,x,b('wind'))&&z.e===ev&&z.add.join()==='wind'&&C.ballName(z)==='風の'+D.EVOS[ev].name, '進化した玉＋風玉 → 風の'+D.EVOS[ev].name);
ok(C.spec(z,P).wind>0&&C.spec(z,P).evo===ev&&C.dexKey(z)===C.dexKey(x)&&C.ballDots(z).length===1, '進化の力はそのまま、風の効き目と点が足される・図鑑は同じ進化');
ok(C.canFuse(run,b('wind'),x)&&C.els(C.fused(b('wind'),x))[0]==='wind', '進化した玉も色の素材にできる');
ok(!C.canFuse(run,x,b(D.EVOS[ev].els[0]))&&C.whyNot(run,x,b(D.EVOS[ev].els[0])).includes('同一属性'), '同じ属性は足せない');
{let y=z;for(const k of ['moon','star','poison'].filter(k=>!C.els(y).includes(k))){if(C.fusionCount(y)>=C.MAXEL)break;if(!C.canFuse(run,y,b(k)))break;y=C.fused(y,b(k));}ok(C.fusionCount(y)===C.MAXEL&&!C.canFuse(run,y,b('rainbow')), `属性は${C.MAXEL}つまで（${C.ballName(y)}）`);}
{const r={...run,balls:[{...x},b('wind')]};const q=C.fuse(r,0,1);ok(q&&r.balls.length===1&&q.add[0]==='wind', 'fuse で実際に1つの玉になる');}
const B=[];D.ELS.forEach(k=>B.push(b(k)));D.EVOS.forEach((e,i)=>{if(e.els.length===2)B.push(E(i))});let n=0;for(const p of B)for(const q of B)if(p!==q&&C.canFuse(run,p,q))n++;
ok(n>1200, `合成できる組が増えた（${n}組。前は728組）`);
{const s=C.spec(C.fused(b('laser'),b('aura')),P),m=C.spec({b:D.EVOS[0].els[0],c:D.EVOS[0].els[1],e:0,lv:3},P);ok(s.pool===true&&m.pool===true, 'オーラの色も月の進化も同じ光の輪（12/27 春さん: 強いのは魅力なので元の強さ）');}
// 進化同士の極みも素材。固定4枠の中で、各進化を色1つとして扱う。
{const u=C.fused(E(0),E(2));ok(C.fusionCount(u)===2&&C.canFuse(run,u,b('wind')), '極み玉にも色を追加できる');
 let y=C.fused(u,b('wind'));y=C.fused(y,b('moon'));ok(C.fusionCount(y)===4&&!C.canFuse(run,y,b('ice')),'極み玉も形1＋色3の上限を守る');}

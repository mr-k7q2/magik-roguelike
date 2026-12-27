# python3 tests/stall.test.py [案,…] — 攻撃のせいで戦闘が終わらなくならないか（サーバーを 8765 で立ててから）
# 各コースの2層・3層で、新しい雑魚を全種類6体ずつ出し、自動プレイヤー（無敵）で倒しきれるかを見る
# 失敗: 300秒たっても終わらない／40秒のあいだ敵のHPが少しも減らない（どこかに引っかかっている）
import json, sys
from playwright.sync_api import sync_playwright
tunes = sys.argv[1].split(',') if len(sys.argv) > 1 else ['', 'C']
COS = ['forest', 'cave', 'desert', 'glacier', 'volcano', 'space', 'mirror']
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    for tu in tunes:
        g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.goto('http://localhost:8765/?debug' + ('&tune=' + tu if tu else '')); g.wait_for_timeout(800)
        g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js'); g.evaluate("()=>{window.requestAnimationFrame=()=>0;SFX.on=false;MUS.on=false;}")
        for co in COS:
            for L in [2, 3]:
                g.evaluate("""([co,L])=>{const {UI,C}=__g,r=C.newRun(co,7);r.phase='map';r.layer=L;r.balls=['fire','ice','thunder','bomb'].map(k=>C.mk(k,L===3?6:4)); /* その層まで来たときくらいの強さ */r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}""", [co, L])
                g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=30000)
                r = g.evaluate("""([co,L])=>{const Bt=__g.Battle,B=Bt.B,D=__g.D;B.god=true;B.manual=true;B.bot=window.__bot;
                  const ids=(D.EXTRA[co]||[]).filter(q=>q.layer<=L&&q.role&&D.ROLES[q.role]).map(q=>q.id), groups=[];for(let i=0;i<ids.length;i+=6)groups.push(ids.slice(i,i+6));
                  for(const e of B.en)e.dead=true;B.waves=groups.map(g=>g.map(id=>'x:'+id));B.wave=0;B.total=ids.length;let last=-1,lastT=0,stuck=null; /* ゲームの波として出す */
                  let k=0;for(;k<60*300;k++){Bt.tick(1/60);if(Bt.B!==B||B.done)break;const al=B.en.filter(e=>!e.dead);
                    const hp=Math.round(al.reduce((s,e)=>s+e.hp,0));if(hp!==last){last=hp;lastT=B.t;} if(B.t-lastT>40){stuck=al.map(e=>({id:e.nr||e.id,x:+e.x.toFixed(1),y:+e.y.toFixed(1),under:!!e.under}));break;}}
                  const out={kills:B.kills,n:ids.length,t:Math.round(B.t),done:!!B.done||B.state!=='play',wave:B.wave+'/'+B.waves.length,left:B.en.filter(e=>!e.dead).length+B.warn.length,stuck};Bt.stop();return out;}""", [co, L])
                ok = not r['stuck'] and r['done'] and r['left'] == 0
                print(('OK ' if ok else 'NG ') + (tu or '案なし'), co, L, r)
                if not ok: bad.append([tu or '案なし', co, L, r])
        if err: bad.append(['ページのエラー', tu, err[:2]])
        g.close()
    b.close()
print('失敗', len(bad), bad)

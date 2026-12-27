# python3 tests/fuse_battle.test.py — ふやした合成の玉（新しい形を色にした玉・色を足した進化の玉）で、実際に戦ってもエラーが出ず、効き目が敵に出る（サーバーを 8765 で）
from playwright.sync_api import sync_playwright
bad = []
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
SETS = [('竜巻の波・雷撃の竜巻・オーラの衛星', "[{b:'wave',c:'tornado',e:null,lv:4},{b:'tornado',c:'bolt',e:null,lv:3},{b:'sat',c:'aura',e:null,lv:3}]"),
        ('衝撃波の炎玉・鎖の氷玉・波の月玉', "[{b:'fire',c:'quake',e:null,lv:3},{b:'ice',c:'chain',e:null,lv:3},{b:'moon',c:'wave',e:null,lv:3}]"),
        ('風の爆炎玉・竜巻の進化した玉', "[{b:'fire',c:'bomb',x:[],e:5,add:['wind'],lv:3},{b:D0,c:D1,x:[],e:0,add:['tornado'],lv:3}]")]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    for nm, bl in SETS:
        g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e))); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(700)
        g.evaluate("""(bl)=>{const {UI,C,D}=__g,D0=D.EVOS[0].els[0],D1=D.EVOS[0].els[1];const r=C.newRun('forest',5);r.phase='map';r.layer=1;r.balls=eval(bl);r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""", bl)
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}")
        r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;const hp0=B.en.reduce((s,e)=>s+e.hp,0);let n=0,slow=0,pulled=0;
          for(let i=0;i<60*25&&B.state==='play';i++){B.eb=[];Bt.tick(1/60);if(i%30===0){const b=B.balls.find(b=>b.slot&&!b.ret);if(!b&&Bt.shoot)try{Bt.shoot()}catch(e){}}for(const e of B.en){if((e.slow||0)>0||(e.ice||0)>0||(e.frz||0)>0)slow++;}}
          return {state:B.state,dmg:Math.round(hp0-B.en.reduce((s,e)=>s+Math.max(0,e.hp),0)),names:B.balls.filter(b=>b.slot).length,specs:(UI.run.balls||[]).map(x=>{const s=__g.C.spec(x,{atk:1,bspd:1,crit:0,bounce:1});return [__g.C.ballName(x),s.form,!!(s.wind||s.grav||s.tornC||s.pool||s.chain||s.home||s.ice||s.freeze)]})}}""")
        ok(not err, f'{nm}: エラーなし {err[:1]}')
        ok(all(x[2] for x in r['specs']), f'{nm}: 色の効き目が入っている {r["specs"]}')
        ok(r['dmg'] > 0 or r['state'] != 'play', f'{nm}: 敵にダメージが入る（{r["dmg"]}・{r["state"]}）')
        g.close()
    # 光の輪は同時に4枚まで（オーラの色＋レーザー・分かれる玉）
    g = b.new_page(viewport={'width': 390, 'height': 844}); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(700)
    g.evaluate("()=>{const {UI,C}=__g;const r=C.newRun('forest',5);r.phase='map';r.layer=2;r.balls=[{b:'laser',c:'aura',e:null,lv:4},{b:'split',c:'aura',e:null,lv:4}];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}")
    hz = g.evaluate("()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.manual=true;B.bot=window.__bot||null;let m=0;for(let i=0;i<60*25&&Bt.B===B;i++){Bt.tick(1/60);m=Math.max(m,B.hz.filter(h=>h.mine&&h.pool).length)}return m}")
    ok(hz <= 24 and hz >= 5, f'光の輪は強さを残し（5枚以上）、安全のため24枚まで（最大 {hz}）'); g.close()
    # セーブ: 色を足した進化の玉が、つづきからでも同じ
    g = b.new_page(viewport={'width': 390, 'height': 844}); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(700)
    g.evaluate("()=>{const r=__g.C.newRun('forest',3);r.phase='map';r.balls=[{b:'fire',c:'bomb',x:[],e:5,add:['wind'],lv:3},{b:'wave',c:'tornado',e:null,lv:2}];localStorage.setItem('mahoudama.run',JSON.stringify(r));localStorage.setItem('mahoudama.meta',JSON.stringify({c:{},tut:true}))}")
    g.reload(); g.wait_for_timeout(1200); g.click('#go'); g.wait_for_timeout(2800)
    nm = g.evaluate("__g.UI.run.balls.map(x=>__g.C.ballName(x))"); ok(nm == ['風の爆炎玉', '竜巻の波'], f'セーブして つづきからでも同じ玉 {nm}'); g.close()
    b.close()
print('失敗', len(bad), bad)

# python3 tests/cancel.test.py — 自分の玉で敵の弾を相殺できる（1回の投げで3個まで・仮）。層が深いほど敵の攻撃の回数が増える（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    def go(L):
        g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
        g.evaluate("""(L)=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=L;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""", L)
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(100)
    go(1)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.eb=[];for(let i=0;i<40&&!B.balls.some(b=>b.slot&&!b.ret);i++)Bt.tick(1/60);const b=B.balls.find(b=>b.slot&&!b.ret);if(!b)return {none:1};
      for(let i=0;i<5;i++)B.eb.push({x:b.x+b.vx/60,y:b.y+b.vy/60,vx:0,vy:0,t:0,r:.13,dmg:9,l:8});Bt.tick(1/60);const left=B.eb.length,k=B.cxK||0;Bt.stop();return {left,k};}""")
    print('相殺', r)
    if r.get('none') or r['k'] != 3 or r['left'] != 2: bad.append('玉で弾が3個消えない')
    cnt = {}
    for L in (1, 3):
        go(L)
        cnt[L] = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;for(let i=0;i<600&&!B.en.some(e=>!e.dead);i++)Bt.tick(1/60);const e=B.en.find(e=>!e.dead);if(!e)return -1;B.en.forEach(q=>{if(q!==e)q.dead=true});e.hp=e.max=1e9;e.cd=5;e.born=9;for(let i=0;i<60;i++)Bt.tick(1/60);const c=e.cd;Bt.stop();return 5-c;}""")
    print('1秒で減る攻撃の待ち', cnt)
    if cnt[1] <= 0 or not (cnt[3] > cnt[1] * 1.2): bad.append('3層目で攻撃の回数が増えていない')
    go(1)
    m = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.eb=[];const p=B.p;let on=true;B.bot=(B,f)=>f(on?[1,0]:[0,0]);const x0=p.x;Bt.tick(1/60);const a1=p.x-x0;for(let i=0;i<30;i++)Bt.tick(1/60);const x1=p.x;on=false;Bt.tick(1/60);const coast=p.x-x1;for(let i=0;i<30;i++)Bt.tick(1/60);const x2=p.x;Bt.tick(1/60);const still=Math.abs(p.x-x2);Bt.stop();return {a1,coast,still,full:(x1-x0)/31};}""")
    print('なめらかさ', m)
    if not (0 < m['a1'] < m['full'] * .5): bad.append('動き出しがなめらかでない')
    if not (m['coast'] > 0): bad.append('止まるときに急に止まる')
    if m['still'] > 1e-6: bad.append('止まったあとも動く')
    if err: bad.append(err[:1])
    b.close()
print('失敗', len(bad), bad)

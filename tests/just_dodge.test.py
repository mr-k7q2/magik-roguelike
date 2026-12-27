# python3 tests/just_dodge.test.py — 転がって敵の弾を直前でかわすと、玉が全方向にドバっと出る（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=1;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(100)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;for(const e of B.en)e.dead=true;B.eb=[];const b0=B.balls.length;
      Bt.roll(1,0);B.eb.push({x:B.p.x+.4,y:B.p.y,vx:0,vy:0,t:0,r:.15,dmg:9});Bt.tick(1/60);const n1=B.balls.filter(b=>b.small&&!b.dead).length,j1=B.justN||0;
      for(let i=0;i<20;i++)Bt.tick(1/60);B.eb.push({x:B.p.x+.4,y:B.p.y,vx:0,vy:0,t:0,r:.15,dmg:9});Bt.tick(1/60);const j2=B.justN||0;
      for(let i=0;i<60;i++)Bt.tick(1/60);B.eb=[];B.eb.push({x:B.p.x+5,y:B.p.y,vx:0,vy:0,t:0,r:.15,dmg:9});Bt.roll(1,0);for(let i=0;i<20;i++)Bt.tick(1/60);const j3=B.justN||0;Bt.stop();return {n1,j1,j2,j3};}""")
    print(r)
    if r['j1'] != 1 or r['n1'] < 10: bad.append('直前でかわしても玉が出ない')
    if r['j2'] != 1: bad.append('1回転がるうちに2回出た')
    if r['j3'] != 1: bad.append('遠い弾でも出た')
    if err: bad.append(err[:1])
    b.close()
print('失敗', len(bad), bad)

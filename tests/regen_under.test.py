# python3 tests/regen_under.test.py — 地面にもぐっている敵は「再生」で回復しない（もぐったまま回復し続けて、倒せなくなっていた）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844})
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('mirror',7);r.phase='map';r.layer=3;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(100)
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;B.manual=true;for(let i=0;i<600&&!B.en.some(e=>!e.dead&&!e.boss);i++)Bt.tick(1/60);const e=B.en.find(e=>!e.dead&&!e.boss);e.sks=['regen'];e.skP=e.skP||1.5;e.under=true;e.hp=e.max*.5;e.lhS=-99;e.lastHit=-99;const h0=e.hp;for(let i=0;i<60;i++){e.under=true;Bt.tick(1/60);} const h1=e.hp;e.under=false;for(let i=0;i<60;i++)Bt.tick(1/60);const h2=e.hp;Bt.stop();return {h0,h1,h2};}""")
    print(r)
    if r['h1'] > r['h0'] + 1e-6: bad.append('もぐったまま回復した')
    if not (r['h2'] > r['h1']): bad.append('地上に出ても回復しない（再生そのものが動いていない）')
    b.close()
print('失敗', len(bad), bad)

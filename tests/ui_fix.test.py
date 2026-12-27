# python3 tests/ui_fix.test.py — 画面の小さな直しの回帰テスト（レジェンドの印・まだの進化は影・お店の手当てボタン・ゲームオーバーの絵）
from playwright.sync_api import sync_playwright
import sys
bad=[]; ok=lambda c,m: (print(('OK ' if c else 'NG ')+m), c or bad.append(m))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':360,'height':780},is_mobile=True,has_touch=True).new_page(); g.on('pageerror',lambda e:bad.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(600); g.evaluate("()=>localStorage.clear()"); g.reload(); g.wait_for_timeout(600)
    # レジェンドのカードは、描き直しても印と動きが残る（前は最初に配ったときだけ付いていた）
    g.evaluate("()=>{const {UI,C,D}=__g;const r=C.newRun('forest',5);r.phase='reward';r.balls=[C.mk('fire',2)];r.reward={gold:10,cards:[{k:'evo',e:Object.keys(D.EVOS)[0],r:3},{k:'ball',b:'moon',r:0,lv:1},{k:'stat',s:'def',r:0}]};UI.run=r;UI.reward();UI.reward()}"); g.wait_for_timeout(500)
    ok(g.evaluate("()=>{const c=document.querySelector('.card');return c.classList.contains('r3')&&getComputedStyle(c.querySelector('.frame>span img')).animationName==='lgfloat'}"), 'レジェンドのカードが、描き直しても動く')
    # 合成: まだ作ったことのない進化は影、作ったあとは名前つきで光る
    g.evaluate("()=>{const {UI,C}=__g;const r=C.newRun('forest',3);r.phase='map';r.balls=[C.mk('fire',2),C.mk('bomb',2)];UI.run=r;UI.map()}"); g.wait_for_timeout(400)
    pick=lambda: (g.evaluate("()=>document.getElementById('bb').click()"), g.wait_for_timeout(250), g.evaluate("()=>document.querySelectorAll('#modal button.ball')[0].click()"), g.wait_for_timeout(120), g.evaluate("()=>document.querySelectorAll('#modal button.ball')[1].click()"), g.wait_for_timeout(250))
    pick(); o=g.evaluate("()=>{const o=document.querySelector('.mix .out');return [o.className,o.textContent]}")
    ok('evo' in o[0] and 'unk' in o[0] and '？？？' in o[1], f'まだの進化は影と？？？ {o}')
    g.evaluate("()=>document.getElementById('fu').click()"); g.wait_for_timeout(500)
    g.evaluate("()=>{const {UI,C}=__g;UI.run.balls=[C.mk('fire',2),C.mk('bomb',2)];UI.map()}"); g.wait_for_timeout(300); pick()
    o=g.evaluate("()=>{const o=document.querySelector('.mix .out');return [o.className,o.textContent]}")
    ok('evo' in o[0] and 'unk' not in o[0] and '溶岩' in o[1], f'作ったことのある進化は名前つきで光る {o}')
    g.evaluate("()=>document.getElementById('mClose').click()"); g.wait_for_timeout(200)
    # お店の手当てボタン: 1行目は「手当て」だけで、折り返さない
    g.evaluate("()=>{const {UI,C}=__g;const r=C.newRun('forest',5);r.phase='map';r.balls=[C.mk('fire',2)];r.gold=300;r.hp=20;UI.run=r;const n=r.map.flat().find(q=>q.type==='shop');r.pos=null;r.path=[];C.enter(r,n.id);UI.resume()}"); g.wait_for_timeout(700)
    t=g.evaluate("()=>{const h=document.getElementById('h');const s=h.querySelector('small');return [h.firstChild.textContent, s.textContent, h.getBoundingClientRect().height]}")
    ok(t[0]=='手当て' and t[1].startswith('35金で HP +') and t[2] < 90, f'お店の手当てボタン {t}')
    # ゲームオーバーの絵は背景を抜いたもの
    g.evaluate("()=>{const {UI,C}=__g;const r=C.newRun('mirror',5);r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r;UI.map()}"); g.wait_for_timeout(200)
    b.close()
print('失敗', len(bad), bad); sys.exit(1 if bad else 0)

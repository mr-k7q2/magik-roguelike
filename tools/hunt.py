import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader'])
    # 1 図鑑の絵がすべて読めるか（開発者モードで全部開く）
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); g=c.new_page(); err=[]; g.on('pageerror', lambda e: err.append(str(e))); bad404=[]
    g.on('response', lambda r: bad404.append(r.url) if r.status>=400 else None)
    g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1500)
    g.evaluate("()=>{document.querySelector('#zu').click()}"); g.wait_for_timeout(600)
    n=g.locator('.tabs button').count(); broken=[]
    for i in range(n):
        g.evaluate("i=>document.querySelectorAll('.tabs button')[i].click()", i); g.wait_for_timeout(900)
        g.evaluate("()=>window.scrollTo(0,99999)"); g.wait_for_timeout(500)
        r=g.evaluate("()=>[...document.querySelectorAll('#screen img')].filter(im=>im.complete&&im.naturalWidth===0).map(im=>im.getAttribute('src'))"); broken+=r
    print('図鑑のタブ', n, '欠けた絵', sorted(set(broken))[:10], '404', sorted(set(bad404))[:10])
    # 2 前の版（v0.6）のセーブを読む
    old={"v":1,"hard":False,"curses":[],"course":"cave","seed":5,"pos":None,"path":[],"phase":"start","layer":1,"past":0,"node":None,"reward":None,"st":{},"hp":70,"gold":30,"balls":[{"b":"fire","c":"bomb","x":[],"e":0,"lv":2}],"stats":{"atk":0,"hp":0,"spd":0,"bspd":0,"crit":0,"small":0,"bounce":0,"def":0,"regen":0,"bomb":0},"arts":["pouch"]}
    g.evaluate("o=>{const {C}=__g;o.map=C.makeMap(o.seed);localStorage.setItem('mahoudama.run',JSON.stringify(o));}", old); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(1500)
    g.evaluate("()=>{const b=document.querySelector('#go');b&&b.click()}"); g.wait_for_timeout(800)
    t=g.locator('#screen').inner_text()[:60].replace('\n',' '); print('前のセーブ', t)
    g.evaluate("()=>{const r=__g.UI.run;if(!r)return;const n=r.map[0][0];__g.UI.enter(n.id)}"); g.wait_for_timeout(2500); print('前のセーブで戦闘', g.evaluate("()=>!!(__g.Battle.B&&__g.Battle.B.ready)"))
    g.evaluate("()=>__g.Battle.stop()")
    print('err', err[:3]); c.close()
    # 3 パソコンの広い画面
    for w,h in [(1280,800),(844,390)]:
        c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page(); e2=[]; g.on('pageerror', lambda e: e2.append(str(e))); g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1200)
        g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('space',7);r.phase='map';r.balls=[C.mk('ice',2)];r.items=[{p:'heal'}];UI.run=r;const n=r.map.flat().find(n=>n.type==='boss');const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}"""); g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=30000); g.wait_for_timeout(2500)
        o=g.evaluate("()=>{const vis=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};return {hs:document.documentElement.scrollWidth>innerWidth, bomb:vis('#btnBomb'), items:vis('#items'), cv:vis('#cv')}}")
        print('広さ',w,h,o,e2[:2]); g.screenshot(path=f'/home/claude/prev/w{w}.jpg',quality=60,type='jpeg'); c.close()
    # 4 消耗品の窓と一時停止
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True); g=c.new_page(); g.goto('http://localhost:8765/?dev=1&debug'); g.wait_for_timeout(1200)
    g.evaluate("""()=>{const {UI,C}=__g,r=C.newRun('forest',7);r.phase='map';r.balls=[C.mk('ice',2)];r.items=[{p:'heal'}];UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];UI.enter(n.id)}"""); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000)
    g.evaluate("()=>__g.Battle.itemPop(0)"); g.wait_for_timeout(200); g.evaluate("()=>document.getElementById('btnPause').click()"); g.wait_for_timeout(300)
    s1=g.evaluate("()=>({pop:!document.getElementById('itemPop').hidden, modal:!document.getElementById('modal').hidden, paused:__g.Battle.paused})")
    g.evaluate("()=>{const b=document.querySelector('#itemPop [data-a=no]'); b&&b.click()}"); g.wait_for_timeout(200)
    s2=g.evaluate("()=>({pop:!document.getElementById('itemPop').hidden, modal:!document.getElementById('modal').hidden, paused:__g.Battle.paused})")
    print('窓と一時停止', s1, s2); b.close()

# python3 tests/adapt.test.py — 試作の層の音楽: 4つの層が同じ時刻から鳴り、戦いの様子で小節の頭に切り替わる。切りかえは行ったり来たりしない。オフなら今の曲のまま（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800)
    r = g.evaluate("""async()=>{const A=window.ADAPT;if(!A)return {none:1};A.on=true;await A.start('forest');const ok=A.ready;const t0=A.started;
      const ph0=A.phase();const sw0=A.switches||0;
      // 敵がいる→ボス、を素早く行き来させても、4秒あけないと切り替わらない
      for(let i=0;i<20;i++)A.feed({en:5,combo:0,boss:false,hp:1});await new Promise(r=>setTimeout(r,1200));A.feed({en:5,combo:0,boss:false,hp:1});const sw1=A.switches||0,m1=A.mode;
      A.feed({en:5,combo:0,boss:true,hp:1});A.feed({en:5,combo:0,boss:true,hp:1});const sw2=A.switches||0;
      const ph=A.phase();A.stop();const off=!A.ready;return {ok,t0,sw0,sw1,m1,sw2,ph,off};}""")
    print(r)
    if r.get('none') or not r['ok']: bad.append(['読みこめない', r])
    else:
        if r['m1'] != 'battle' or r['sw1'] - r['sw0'] != 1: bad.append(['敵がいると戦いの層にならない', r])
        if r['sw2'] != r['sw1']: bad.append(['すぐまた切り替わった（行ったり来たり）', r])
        if not r['ph'] or r['ph']['beat'] < 0: bad.append(['拍が取れない', r])
        if not r['off']: bad.append(['止まらない', r])
    # オフのときは、森の戦闘でも今の曲
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800)
    r2 = g.evaluate("""()=>{const {UI,C}=__g;ADAPT.on=false;const r=C.newRun('forest',5);r.phase='map';r.layer=1;r.balls=[C.mk('fire',1)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id);return 1}""")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000)
    r3 = g.evaluate("()=>[ADAPT.ready, MUS.cur]"); print('off', r3)
    if r3[0]: bad.append(['オフなのに試作の音楽が鳴った'])
    if err: bad.append(err[:2])
    b.close()
print('失敗', len(bad), bad)

# 止まったあと、なめらかに止まるまで（0.2秒）は数えない。 python3 tests/move_anim.test.py — 自分で動く4人は、動いているときだけ6コマの絵が回り、止まると止まる。絵が全部読みこめる（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(800); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
    for ch in ['yuki', 'hoshi', 'neko', 'curse', 'goggle']:
        g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(600); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
        g.evaluate("""(ch)=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=1;r.char=ch;r.balls=[C.mk('fire',1)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""", ch)
        g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(50)
        r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B,I=Bt.IMG;B.god=true;B.manual=true;const n=(B.mv.run||0);const ok=Array.from({length:n},(_,i)=>!!I[B.hk+'_run'+i]).every(Boolean);
          B.bot=(B,f)=>f([1,0]);const a0=B.anT||0;for(let i=0;i<30;i++)Bt.tick(1/60);const a1=B.anT||0,f1=B.p.face;B.bot=(B,f)=>f([0,0]);for(let i=0;i<12;i++)Bt.tick(1/60);const a15=B.anT||0;for(let i=0;i<30;i++)Bt.tick(1/60);const a2=B.anT||0;B.bot=(B,f)=>f([-1,0]);for(let i=0;i<10;i++)Bt.tick(1/60);const f2=B.p.face;Bt.stop();return {n,ok,moved:a1-a0,still:a2-a15,f1,f2};}""")
        print(ch, r)
        if r['n']:
            if not r['ok']: bad.append([ch, '移動の絵が読めない'])
            if not (r['moved'] > 2 and r['still'] == 0): bad.append([ch, '動いているときだけコマが進む、になっていない', r])
        if r['f1'] == r['f2']: bad.append([ch, '左右で向きが変わらない', r])
    if err: bad.append(err[:2])
    b.close()
print('失敗', len(bad), bad)

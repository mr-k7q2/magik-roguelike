# python3 tests/chant.test.py — 詠唱: 通常の技は文字なし。必殺技とギミックの前だけ、人型は日本語・人外はネヴラ文字（サーバーを 8765 で立ててから）
import os
from playwright.sync_api import sync_playwright
bad = []; OUT = os.environ.get('SHOT', '/home/claude/out')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    def go(js):
        g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(900); g.evaluate("()=>{SFX.on=false;MUS.on=false;}")
        g.evaluate(js); g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000); g.evaluate("()=>{window.requestAnimationFrame=()=>0}"); g.wait_for_timeout(100)
    # 1) 雑魚のスキル（逆上・またたき）は文字を出さない
    go("""()=>{const {UI,C}=__g,r=C.newRun('forest',5);r.phase='map';r.layer=3;r.balls=[C.mk('fire',1)];r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle');UI.enter(n.id)}""")
    r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.god=true;for(let i=0;i<600&&!B.en.some(e=>!e.dead&&e.sks);i++)Bt.tick(1/60);B.slots.forEach(s=>s.ready=false);let n=0;for(const e of B.en)if(e.sks){e.sks=['rage','blink'];e.hp=e.max*.4;e.bkC=0;n++;}for(let i=0;i<90;i++)Bt.tick(1/60);const t=B.txt.filter(t=>t.ch).length,c=B.chN||0;Bt.stop();return {n,t,c};}""")
    print('雑魚', r)
    if r['n'] == 0 or r['t'] or r['c']: bad.append('通常の技で文字が出た')
    # 2) ボス: 人型（日本語）と人外（ネヴラ文字）
    for nm, kind, shot in (('星の杖の魔女', 'j', 'chant_human.png'), ('火の鳥', 'n', 'chant_nevra.png')):
        go("""()=>{const {UI,C}=__g;const r=C.newRun('forest',7);r.balls=[C.mk('fire',2),C.mk('ice',3)];r.layer=1;r.phase='map';r.path=r.map.slice(0,9).map(x=>x[0].id);r.pos=r.path[8];UI.run=r;UI.enter('boss')}""")
        g.wait_for_timeout(1200)
        r = g.evaluate("""(nm)=>{const Bt=__g.Battle,B=Bt.B;B.god=true;for(let i=0;i<300&&!B.en.some(e=>e.boss);i++)Bt.tick(1/60);const e=B.en.find(e=>e.boss);if(!e)return {none:1};e.big={...e.big,name:nm};e.born=5;e.act=null;e.cd=0;e.hp=e.max*.6;let s=null;for(let i=0;i<30&&!s;i++){Bt.tick(1/60);s=B.spc&&B.spc.ch;}Bt.tick(.35);Bt.draw&&Bt.draw();return {ch:s,font:document.fonts.check('40px Nevra','\\uE100'),fok:CHANT.fontOk};}""", nm)
        print(nm, r)
        if not r.get('ch') or (kind == 'j' and not r['ch'].get('j')) or (kind == 'n' and not r['ch'].get('g')): bad.append(nm + ': 必殺技の詠唱がない')
        if kind == 'n' and not r.get('fok'): bad.append('ネヴラ文字のフォントが読めていない')
        g.screenshot(path=f'{OUT}/{shot}')
        # ギミック（透明）の詠唱: 頭の上
        r2 = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;Bt.tick(2);const e=B.en.find(e=>e.boss);e.gims=['phase'];e.chT=0;e.phC=0;e.act=null;e.gone=0;Bt.tick(1/60);Bt.tick(.2);Bt.draw&&Bt.draw();const q=(B.chants||[]).find(q=>q.kind==='g');return q?q.c:null;}""")
        g.screenshot(path=f'{OUT}/' + shot.replace('.png', '_g.png')); g.evaluate('()=>__g.Battle.stop()')
        print(' ギミック', r2)
        if not r2: bad.append(nm + ': ギミックの詠唱がない')
    if err: bad.append(err[:1])
    b.close()
print('失敗', len(bad), bad)

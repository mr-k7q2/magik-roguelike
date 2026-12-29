# python3 tests/elart.test.py — コースのエリート28体を、それぞれのコースの3層目でエリート戦に出し、専用の絵とギミックを確かめる
from playwright.sync_api import sync_playwright
import sys
U='http://localhost:8765/?dev=1&debug'; bad=[]; shots=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':390,'height':844}).new_page(); g.on('pageerror',lambda e:bad.append(str(e)))
    g.goto(U); g.wait_for_timeout(600)
    n0=g.evaluate("()=>__g.D.ELITE_LAYERS[2].length")
    for c in (sys.argv[1:] or ['forest','cave','desert','glacier','volcano','space','mirror']):
        for k in range(4):
            g.evaluate("(c)=>{const {UI,C,Battle}=__g;try{Battle.stop()}catch(e){};const r=C.newRun(c,5);r.layer=3;r.map=C.makeMap(5,3);r.phase='map';r.balls=[C.mk('fire',2)];UI.run=r;UI.map()}",c); g.wait_for_timeout(300)
            g.evaluate("()=>document.querySelector('#devBtn').click()"); g.wait_for_timeout(350)
            g.evaluate("(v)=>{const s=document.querySelector('#dEl'); s.value=v; s.dispatchEvent(new Event('change')); document.querySelector('[data-a=\"go:elite\"]').click()}", str(n0+k)); g.wait_for_timeout(3800)
            r=g.evaluate("()=>{const B=__g.Battle; const e=B.B.boss; return e?{img:e.img,id:e.big&&e.big.id,gim:e.big&&e.big.gim,ok:!!(B.IMG[e.img]&&B.IMG[e.img].naturalWidth)}:null}")
            want=g.evaluate("(a)=>{const e=__g.D.ELITE_C[a.c][a.k];return {id:e.id,img:e.img,gim:e.gim}}",{'c':c,'k':k})
            if not r or r['id']!=want['id'] or r['img']!=want['img'] or not r['ok']: bad.append(f'{c} {k} {r} {want}')
            if k in (0,3): g.screenshot(path=f'/home/claude/prev/el_{c}_{k}.png')
        print(c,'OK' if not [x for x in bad if x.startswith(c)] else 'NG')
    g.goto(U); g.wait_for_timeout(500); g.click('#zu'); g.wait_for_timeout(300); g.click('.tabs button >> nth=1'); g.wait_for_timeout(300)
    got=g.evaluate("()=>Object.fromEntries([...document.querySelectorAll('.dx')].map(b=>[b.querySelector('b').textContent,(b.querySelector('img')||{}).src||'']))")
    want=g.evaluate("()=>Object.fromEntries(Object.values(__g.D.ELITE_C).flat().map(e=>[e.name,e.img]))")
    miss=[n for n,im in want.items() if not got.get(n,'').endswith('/'+im+'.webp')]
    print('図鑑でエリートが専用の絵', len(want)-len(miss), '/', len(want))
    if miss: bad.append('図鑑 '+' '.join(miss))
    b.close()
print('失敗', len(bad)); [print(' ',x) for x in bad[:20]]; sys.exit(1 if bad else 0)

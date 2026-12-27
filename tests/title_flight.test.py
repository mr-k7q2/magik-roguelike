# python3 tests/title_flight.test.py — タイトルの飛び込み（実際のゲーム画面）: 6人が画面の内側・全員が専用の絵で門へ・門に入るごとの音とその順番・最後の音・二重タップ・取り消し後の復元・つづきから・確認から・動きを減らす設定・セーブはそのまま（サーバーを 8765 で立ててから）
import json
from playwright.sync_api import sync_playwright
bad = []
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
HOOK = """()=>{window.__se=[];if(!SFX.__w){const p=SFX.play.bind(SFX);SFX.play=(k,o)=>{__se.push([k,performance.now(),o&&o.n]);return p(k,o)};SFX.__w=1;}
  window.__fly=[];const tick=()=>{if(!document.querySelector('#cast'))return;__fly.push([performance.now(),[...document.querySelectorAll('#cast span')].map(e=>{const r=e.getBoundingClientRect(),im=e.querySelector('img');return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),+getComputedStyle(e).opacity,im.src.includes('_title_dive')]})]);requestAnimationFrame(tick)};requestAnimationFrame(tick)}"""
SAFE = """(()=>{const W=innerWidth,H=innerHeight,m=document.getElementById('nw').getBoundingClientRect();return [...document.querySelectorAll('#cast span')].map(e=>{const r=e.getBoundingClientRect();return {ch:e.dataset.ch,in:r.left>=-2&&r.right<=W+2&&r.top>=-2&&r.bottom<=H+2,onBtn:!(r.right<m.left||r.left>m.right||r.bottom<m.top||r.top>m.bottom),h:Math.round(r.height)}})})()"""
COVER = """(()=>{const f=document.querySelector('.cfront');if(!f)return [['',0]];const q=f.getBoundingClientRect(),c=document.createElement('canvas'),x=c.getContext('2d');c.width=f.naturalWidth;c.height=f.naturalHeight;x.drawImage(f,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
  return [...document.querySelectorAll('#cast span')].map(e=>{const r=e.getBoundingClientRect();let n=0,h=0;for(let i=1;i<=6;i++)for(let j=1;j<=8;j++){const px=r.left+r.width*i/7,py=r.top+r.height*j/9;n++;const u=(px-q.left)/q.width*c.width,v=(py-q.top)/q.height*c.height;if(u>=0&&v>=0&&u<c.width&&v<c.height&&d[(Math.floor(v)*c.width+Math.floor(u))*4+3]>128)h++;}return [e.dataset.ch,Math.round(100*h/n)]})})()"""
OVL = """(()=>{const els=[...document.querySelectorAll('#cast span:not(.rest-hidden)'),...document.querySelectorAll('.crest')];const R=els.map(e=>{const r=e.getBoundingClientRect();return [e.dataset.ch??e.className.replace('crest ',''),r.left,r.top,r.right,r.bottom,+getComputedStyle(e).zIndex||0]});const out=[];
 for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j],w=Math.min(a[3],b[3])-Math.max(a[1],b[1]),h=Math.min(a[4],b[4])-Math.max(a[2],b[2]);if(w>0&&h>0){const ar=Math.min((a[3]-a[1])*(a[4]-a[2]),(b[3]-b[1])*(b[4]-b[2]));out.push([a[0]||'hero',b[0]||'hero',Math.round(100*w*h/ar)])}}
 const m=[...document.querySelectorAll('.title .menu .btn')].map(b=>b.getBoundingClientRect());const onBtn=R.filter(a=>m.some(q=>!(a[3]<q.left||a[1]>q.right||a[4]<q.top||a[2]>q.bottom))).map(a=>a[0]||'hero');
 return {ov:out.filter(x=>x[2]>12),onBtn}})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader'])
    for nm, vw, vh, mob in (('縦', 390, 844, True), ('横', 1280, 720, False), ('小さい縦', 360, 640, True), ('横スマホ', 844, 390, True)):
        c = b.new_context(viewport={'width': vw, 'height': vh}, has_touch=mob, is_mobile=mob); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(2200)
        s = g.evaluate(SAFE); ok(all(x['in'] for x in s), f'{nm}: 6人とも画面の内側 {[x["ch"] for x in s if not x["in"]]}')
        ok(not any(x['onBtn'] for x in s), f'{nm}: 「はじめる」に重なる子がいない {[x["ch"] for x in s if x["onBtn"]]}')
        ok(min(x['h'] for x in s) >= 40, f'{nm}: いちばん奥の子も小さすぎない（{min(x["h"] for x in s)}px）')
        hid = g.evaluate(COVER); ok(max(h for _, h in hid) <= 25, f'{nm}: 手前の岩で隠れるのは足もとだけ（25%まで） {[x for x in hid if x[1] > 0]}')
        o = g.evaluate(OVL); ok(not [x for x in o['ov'] if x[2] > 25], f'{nm}: 人どうし・休む姿どうしが大きく重ならない（25%まで） {o["ov"]}')
        g.screenshot(path=f'/home/claude/out/flight_{nm}_0.png')
        g.evaluate(HOOK); t0 = g.evaluate('performance.now()')
        (g.tap if mob else g.click)('#nw'); g.wait_for_timeout(90); g.evaluate("()=>document.getElementById('nw').click()")  # 二重タップ
        g.wait_for_timeout(560); g.screenshot(path=f'/home/claude/out/flight_{nm}_1.png'); g.wait_for_timeout(450); g.screenshot(path=f'/home/claude/out/flight_{nm}_2.png')
        g.wait_for_function("!document.getElementById('modal').hidden || !document.querySelector('.title')", timeout=4000); dt = g.evaluate('performance.now()') - t0
        se = g.evaluate('__se'); fly = g.evaluate('__fly'); rel = [(k, round(t - t0), n) for k, t, n in se]
        ok(sum(1 for x in rel if x[0] == 'gateLift') == 1, f'{nm}: 二重タップでも始まりの音は1回')
        steps = [x for x in rel if x[0] == 'gateStep']; fin = [x for x in rel if x[0] == 'gateFinal']
        ok(len(steps) == 6 and sorted(x[2] for x in steps) == list(range(6)), f'{nm}: 門に入るごとの音が6人分 {[(x[2], x[1]) for x in steps]}')
        ok(len(fin) == 1 and steps and fin[0][1] > max(x[1] for x in steps), f'{nm}: 最後の音は最後の子のあと {fin}')
        ok(1700 < dt < 2700, f'{nm}: 次の画面まで {dt:.0f}ms')
        sw = [any(f[1][i][3] for f in fly) for i in range(6)]; ok(all(sw), f'{nm}: 6人とも飛び込み専用の絵に変わる {sw}')
        gone = fly[-1][1] if fly else []; ok(all(x[2] < .05 for x in gone), f'{nm}: 6人とも門の中に消える')
        # 門に入った音の時刻に、その子が門のそばにいる
        A = g.evaluate("(()=>{const r=document.querySelector('#rfx').getBoundingClientRect(),A=RIT.geometry(r.width,r.height);return [...A.c,A.r]})()")
        near = []
        for k, t, n in se:
            if k != 'gateStep': continue
            f = min(fly, key=lambda f: abs(f[0] - t)); x, y = f[1][n][0], f[1][n][1]; near.append(round(((x - A[0]) ** 2 + (y - A[1]) ** 2) ** .5 / A[2], 2))
        ok(near and max(near) < 1.0, f'{nm}: 音が鳴るときその子は門の中（門の半径に対する距離 {near}）')
        # 取り消し: 次の画面が開かなかったとき（窓を閉じて戻ったなど）、飛び込みのあとタイトルが元どおりになる
        g.evaluate("()=>__g.UI.title()"); g.wait_for_timeout(900); g.evaluate("()=>RIT.enter(()=>{})"); g.wait_for_timeout(1950 + 400 + 1300)
        r = g.evaluate("(()=>{const sp=[...document.querySelectorAll('#cast span')];return {title:!!document.querySelector('.title'),diving:document.querySelector('#cast').classList.contains('diving'),src:sp.every(e=>!e.querySelector('img').src.includes('_title_dive')),vis:sp.every(e=>e.classList.contains('rest-hidden')?+getComputedStyle(e).opacity<.1:+getComputedStyle(e).opacity>.9)&&[...document.querySelectorAll('.crest')].every(e=>+getComputedStyle(e).opacity>.9),menu:+getComputedStyle(document.querySelector('.title .menu')).opacity,go:RIT.state.go}})()")
        ok(r['title'] and not r['diving'] and r['src'] and r['vis'] and r['menu'] > .9 and not r['go'], f'{nm}: 取り消したらタイトルが元どおり {r}')
        s2 = g.evaluate(SAFE); ok(all(x['in'] for x in s2), f'{nm}: 戻ったあとも6人が元の位置')
        g.screenshot(path=f'/home/claude/out/flight_{nm}_3.png')
        ok(not err, f'{nm}: エラーなし {err[:1]}'); c.close()
    # つづきから・確認から・セーブはそのまま
    c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(500)
    g.evaluate("()=>{const r=__g.C.newRun('forest',3);r.phase='map';localStorage.setItem('mahoudama.run',JSON.stringify(r));localStorage.setItem('mahoudama.meta',JSON.stringify({c:{},tut:true}))}"); g.reload(); g.wait_for_timeout(1500)
    sv = g.evaluate("localStorage.getItem('mahoudama.run')"); g.evaluate(HOOK); g.click('#go'); g.wait_for_selector('.title', state='detached', timeout=4000)
    ok(g.locator('.nd').count() > 0, 'つづきから: 飛び込んでから地図へ'); ok(g.evaluate("localStorage.getItem('mahoudama.run')") == sv, 'つづきから: セーブはそのまま')
    ok(sum(1 for x in g.evaluate('__se') if x[0] == 'gateStep') == 6, 'つづきから: 6人とも飛び込む')
    g.evaluate("()=>__g.UI.title()"); g.wait_for_timeout(800); g.click('#nw'); g.wait_for_timeout(300); ok(g.evaluate("!!document.querySelector('.title')&&!document.getElementById('modal').hidden"), '確認: まだ飛び込まない')
    g.evaluate(HOOK); g.click('#yes'); g.wait_for_selector('.title', state='detached', timeout=4000); ok(sum(1 for x in g.evaluate('__se') if x[0] == 'gateStep') == 6, '確認ではじめる: 飛び込んでからコースへ')
    c.close()
    # 動きを減らす
    c = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); g = c.new_page(); g.goto('http://localhost:8765/'); g.wait_for_timeout(1200); g.evaluate(HOOK); t0 = g.evaluate('performance.now()'); g.click('#nw')
    g.wait_for_function("!document.getElementById('modal').hidden || !document.querySelector('.title')", timeout=4000); dt = g.evaluate('performance.now()') - t0; se = g.evaluate('__se')
    ok(dt < 700, f'動きを減らす: 短い（{dt:.0f}ms）'); ok(not any(x[0] == 'gateStep' for x in se) and g.evaluate("[...document.querySelectorAll('#cast span')].every(e=>!e.style.transform)"), '動きを減らす: 飛ばない')
    c.close(); b.close()
print('失敗', len(bad), bad)

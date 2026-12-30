# python3 tests/title_flight.test.py — タイトルの飛び込み（ネヴラ界の空の裂け目・3組6人、実際のゲーム画面）: 組が画面の内側・足が段の上・ボタンに重ならない・組どうしが大きく重ならない・
#   2人と3人の組が立ち上がる（頭の大きさはそのまま）・3組がひとかたまりで裂け目へ・組ごとの音とその順番・最後の音・二重タップ・取り消し後の復元・つづきから・確認から・動きを減らす・セーブはそのまま・
#   音が止められているときは「タップしてはじめる」（サーバーを 8765 で立ててから）
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, tempfile
BASE = os.environ.get("TITLE_TEST_URL", "http://localhost:8765").rstrip("/")
OUT = Path(os.environ.get("TITLE_TEST_OUT", tempfile.mkdtemp(prefix="little-hexes-title-")))
OUT.mkdir(parents=True, exist_ok=True)
CHROME = os.environ.get("CHROME_BIN") or ("/usr/bin/google-chrome" if Path("/usr/bin/google-chrome").is_file() else None)
bad = []
FACE = {}
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
AP = ['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required']
HOOK = """()=>{window.__se=[];if(!SFX.__w){const p=SFX.play.bind(SFX);SFX.play=(k,o)=>{__se.push([k,performance.now(),o&&o.n]);return p(k,o)};SFX.__w=1;}
  window.__fly=[];const tick=()=>{if(!document.querySelector('#cast'))return;__fly.push([performance.now(),[...document.querySelectorAll('#cast span')].map(e=>{const r=e.getBoundingClientRect(),im=e.querySelector('img'),s=e.dataset.pose;return [Math.round(r.left+r.width/2),Math.round(r.top+r.height/2),+getComputedStyle(e).opacity,s,e.offsetHeight/RIT.GROUPS.find(q=>q.id===e.dataset.g).size[1],parseFloat(e.style.left)||0,parseFloat(e.style.top)||0]})]);requestAnimationFrame(tick)};requestAnimationFrame(tick)}"""
# New art has transparent horizontal padding to accommodate the broom. Test the
# visible opaque silhouette, not the larger transparent sprite rectangle.
SAFE = """(()=>{const W=innerWidth,H=innerHeight,G=RIT.geometry(W,H),bs=[...document.querySelectorAll('.title .menu .btn')].map(b=>b.getBoundingClientRect()),lg=document.querySelector('.logo').getBoundingClientRect(),hit=(r,q)=>!(r.right<=q.left||r.left>=q.right||r.bottom<=q.top||r.top>=q.bottom);
  return [...document.querySelectorAll('#cast span')].map(e=>{const r=e.getBoundingClientRect(),[x,y]=G.groups[e.dataset.g],src=e.classList.contains('windy')?e.querySelector('canvas.wind'):e.querySelector('img'),c=document.createElement('canvas');c.width=Math.round(r.width);c.height=Math.round(r.height);const cx=c.getContext('2d');cx.drawImage(src,0,0,c.width,c.height);const d=cx.getImageData(0,0,c.width,c.height).data;let l=c.width,rr=0,t=c.height,bb=0;for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++)if(d[(j*c.width+i)*4+3]>128){l=Math.min(l,i);rr=Math.max(rr,i);t=Math.min(t,j);bb=Math.max(bb,j)}const v={left:r.left+l,right:r.left+rr,top:r.top+t,bottom:r.top+bb};
  return {g:e.dataset.g,n:+e.dataset.n,in:v.left>=-2&&v.right<=W+2&&v.top>=-2&&v.bottom<=H+2,onBtn:bs.some(q=>hit(v,q)),onLogo:hit(v,lg),h:Math.round(r.height),foot:Math.round(Math.abs(r.bottom-y*H)),cx:Math.round(Math.abs((r.left+r.right)/2-x*W))}})})()"""
OVL = """(()=>{const sp=[...document.querySelectorAll('#cast span')],M=sp.map(e=>{const im=e.tagName==='IMG'?e:e.classList.contains('windy')?e.querySelector('canvas.wind'):e.querySelector('img'),r=im.getBoundingClientRect(),c=document.createElement('canvas');c.width=Math.max(1,Math.round(r.width/3));c.height=Math.max(1,Math.round(r.height/3));const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);return {g:e.dataset.g||'鏡',r,d:x.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height}});
 const A=(m,px,py)=>{const u=Math.floor((px-m.r.left)/3),v=Math.floor((py-m.r.top)/3);return u>=0&&v>=0&&u<m.w&&v<m.h&&m.d[(v*m.w+u)*4+3]>128};const out=[];
 for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){const a=M[i],b=M[j];let both=0,na=0,nb=0;for(let py=Math.min(a.r.top,b.r.top);py<Math.max(a.r.bottom,b.r.bottom);py+=3)for(let px=Math.min(a.r.left,b.r.left);px<Math.max(a.r.right,b.r.right);px+=3){const p=A(a,px,py),q=A(b,px,py);na+=p;nb+=q;both+=p&&q;}out.push([a.g,b.g,Math.round(1000*both/Math.max(1,Math.min(na,nb)))/10])}return out})()"""
WIND = """async()=>{const all=[...document.querySelectorAll('#cast span')];const seen=all.map(()=>new Set()); for(let i=0;i<48;i++){all.forEach((e,j)=>{const c=e.querySelector('canvas.wind');if(e.classList.contains('windy')&&c&&c.dataset.frame!==undefined)seen[j].add(c.dataset.frame)});await new Promise(r=>setTimeout(r,30));}return seen.map(s=>s.size)}"""
GATE = """(()=>{const m=document.querySelector('.rbg img'),r=m.getBoundingClientRect(),lg=document.querySelector('.logo').getBoundingClientRect(),bs=[...document.querySelectorAll('.title .menu .btn')].map(b=>b.getBoundingClientRect()),cv=document.querySelector('#rfx'),g=RIT.geometry(cv.offsetWidth,cv.offsetHeight),x=g.c[0]+r.left,y=g.c[1]+r.top,hit=q=>x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom;
 return {src:m.currentSrc.includes('ground_bg_nevra_'+(innerWidth<=innerHeight?'tall':'wide')),in:x>=r.left&&y>=r.top&&x<=r.right&&y<=r.bottom,logo:!hit(lg),btn:bs.every(q=>!hit(q)),glow:getComputedStyle(document.querySelector('.clight')).display,other:!document.querySelector('.cgate,.cotherworld,.crest'),front:getComputedStyle(document.querySelector('.cfront')).display}})()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=AP)
    for nm, vw, vh, mob in (('縦', 390, 844, True), ('横', 1280, 720, False), ('小さい縦', 360, 640, True), ('横スマホ', 844, 390, True)):
        c = b.new_context(viewport={'width': vw, 'height': vh}, has_touch=mob, is_mobile=mob); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        g.goto(BASE+'/?debug'); g.wait_for_timeout(2200)
        s = g.evaluate(SAFE)
        ok([x['g'] for x in s] == ['blue', 'pair', 'trio'] and sum(x['n'] for x in s) == 6, f'{nm}: 3組・6人 {[(x["g"], x["n"]) for x in s]}')
        ok(all(x['in'] for x in s), f'{nm}: 3組とも画面の内側 {[x["g"] for x in s if not x["in"]]}')
        ok(all(x['foot'] <= 2 and x['cx'] <= 2 for x in s), f'{nm}: 足（絵の下のまん中）が段の決めた場所 {[(x["g"], x["foot"], x["cx"]) for x in s]}')
        ok(not any(x['onBtn'] for x in s), f'{nm}: ボタンに重ならない {[x["g"] for x in s if x["onBtn"]]}')
        ok(not any(x['onLogo'] for x in s), f'{nm}: ロゴに重ならない {[x["g"] for x in s if x["onLogo"]]}')
        ok(min(x['h'] for x in s) >= 50, f'{nm}: いちばん奥の組も小さすぎない（{min(x["h"] for x in s)}px）')
        o = g.evaluate(OVL); ok(not [x for x in o if x[2] > 5], f'{nm}: 組どうし・組と鏡の絵（形）が重ならない（5%まで） {o}')

        # 遠近と顔の大きさ: 同じ段（手前の床）の4人は原画の体格の比のまま、上の段の2人は奥行きの分だけ小さい
        fz = g.evaluate("(()=>{const G=RIT.geometry(innerWidth,innerHeight),o={};for(const q of RIT.GROUPS){const k=G.groups[q.id][2];for(const [m,h] of Object.entries(q.heads))o[m||'hero']=[Math.round(k*h),q.id]}const y=id=>G.groups[id][1],k=id=>G.groups[id][2];return {o,hb:k('blue')/k('trio'),pr:k('pair')/k('trio'),order:y('blue')>y('trio')&&y('trio')>y('pair')}})()")
        ok(fz['order'] and 1.03 < fz['hb'] < 1.25 and .6 < fz['pr'] < .85, f'{nm}: 遠近 主人公（いちばん手前）{fz["hb"]:.2f}倍 ＞ 3人組 1 ＞ 上の段の2人 {fz["pr"]:.2f}倍（顔の幅 px {[(k, v[0]) for k, v in fz["o"].items()]}）')
        FACE[nm] = fz['o']
        # 風の新規素材は各組8コマ。旧マスクによる変形ではない。
        wd = g.evaluate(WIND)
        ok(wd[0] == 3 and all(x == 8 for x in wd[1:]), f'{nm}: 主人公3コマ・他の2組は8コマの風 {wd}')
        ly = g.evaluate("(()=>{const c=document.getElementById('cast'),f=document.getElementById('rfg'),b=document.getElementById('rfx');return {fgAbove:!!(c.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING)&&getComputedStyle(f).zIndex===getComputedStyle(c).zIndex,bgBelow:+getComputedStyle(b).zIndex<+getComputedStyle(c).zIndex,inSpan:[...c.querySelectorAll('canvas.wind')].every(w=>w.parentNode.dataset.g),cloudsBehindMirror:[...document.querySelectorAll('.cband')].every(e=>e.closest('.clay-storm'))&&!document.querySelector('.cgate')}})()")
        ok(all(ly.values()), f'{nm}: 重なりの順（遠い雲→鏡→奥の砂粒→キャラと風→手前の砂塵） {ly}')
        q = g.evaluate(GATE); ok(q['src'] and q['in'] and q['logo'] and q['btn'], f'{nm}: 鏡が画面の内側でロゴ・ボタンにかからない {q}')
        ok(q['other'] and q['glow']=='none', f'{nm}: 向こうの人影なし・鏡の枠をオレンジに光らせない {q["glow"]}')
        g.screenshot(path=f'{OUT}/flight_{nm}_0.png')
        A = g.evaluate("(()=>{const r=document.querySelector('#rfx'),A=RIT.geometry(r.offsetWidth,r.offsetHeight);return [...A.c,A.rx,A.ry]})()")
        g.evaluate(HOOK); t0 = g.evaluate('performance.now()')
        (g.tap if mob else g.click)('#nw'); g.wait_for_timeout(90); g.evaluate("()=>document.getElementById('nw').click()")  # 二重タップ
        g.wait_for_timeout(560); g.screenshot(path=f'{OUT}/flight_{nm}_1.png'); g.wait_for_timeout(450); g.screenshot(path=f'{OUT}/flight_{nm}_2.png')
        g.wait_for_function("!document.getElementById('modal').hidden || !document.querySelector('.title')", timeout=4000); dt = g.evaluate('performance.now()') - t0
        se = g.evaluate('__se'); fly = g.evaluate('__fly'); rel = [(k, round(t - t0), n) for k, t, n in se]
        ok(sum(1 for x in rel if x[0] == 'gateLift') == 1, f'{nm}: 二重タップでも始まりの音は1回')
        steps = [x for x in rel if x[0] == 'gateStep']; fin = [x for x in rel if x[0] == 'gateFinal']
        ok([x[2] for x in steps] == [3, 6, 0], f'{nm}: 裂け目を越える音が組ごと（2人→3人→主人公） {[(x[2], x[1]) for x in steps]}')
        ok(len(fin) == 1 and steps and fin[0][1] > max(x[1] for x in steps), f'{nm}: 最後の音は最後の組のあと {fin}')
        ok(1700 < dt < 2700, f'{nm}: 次の画面まで {dt:.0f}ms')
        # 絵の切りかわり: 待つ → 立ち上がる（0.18秒〜） → 飛ぶ。倍率（＝頭の大きさ）はそのまま
        seq = []
        for i in range(3):
            names = []; ks = []
            for f in fly:
                if not names or names[-1] != f[1][i][3]: names.append(f[1][i][3]); ks.append(f[1][i][4])
            seq.append((names, max(ks) / min(ks) if ks else 9))
        exp = g.evaluate("RIT.GROUPS.map(q=>[q.wait,...q.poses.map(x=>x[1])])")
        ok(all(x[0] == e for x,e in zip(seq,exp)), f'{nm}: 絵が 待つ→振り返りや箒を掴む→飛ぶ {[x[0] for x in seq]}')
        ok(all(x[1] < 1.02 for x in seq), f'{nm}: 絵が替わっても頭の大きさが同じ {[round(x[1], 3) for x in seq]}')
        lift_t = [next((round(f[0] - t0) for f in fly if f[1][i][3].endswith('_rise')), None) for i in (1, 2)]
        ok(all(t is not None and 90 <= t <= 450 for t in lift_t), f'{nm}: 肩を貸したまま立ち上がる {lift_t}')
        gone = fly[-1][1] if fly else []; ok(all(x[2] < .05 for x in gone), f'{nm}: 3組とも裂け目の向こうへ消える')
        # A was captured while the title was present.  # カメラで寄せる前の座標（2026-12-27: 景色とキャラを同じ倍率で寄せるようにした）
        near = []
        for k, t, n in se:
            if k != 'gateStep': continue
            f = min(fly, key=lambda f: abs(f[0] - t)); x, y = f[1][n // 3][5], f[1][n // 3][6]; near.append(round((((x - A[0]) / A[2]) ** 2 + ((y - A[1]) / A[3]) ** 2) ** .5, 2))
        ok(near and max(near) < 1.0, f'{nm}: 音が鳴るときその組は裂け目の開口（中心からの正規化距離 {near}）')
        # 取り消し: 次の画面が開かなかったとき、タイトルが元どおりになる
        g.evaluate("()=>__g.UI.title()"); g.wait_for_timeout(900); g.evaluate("()=>RIT.enter(()=>{})"); g.wait_for_timeout(1950 + 400 + 1300)
        r = g.evaluate("(()=>{const sp=[...document.querySelectorAll('#cast span')];return {title:!!document.querySelector('.title'),diving:document.querySelector('#cast').classList.contains('diving'),src:sp.every(e=>/_wait|hero_ground/.test(e.querySelector('img').src)),wind:sp.every(e=>e.classList.contains('windy')&&e.querySelector('canvas.wind')&&getComputedStyle(e.querySelector('canvas.wind')).display!=='none'),vis:sp.every(e=>+getComputedStyle(e).opacity>.9),menu:+getComputedStyle(document.querySelector('.title .menu')).opacity,go:RIT.state.go}})()")
        ok(r['title'] and not r['diving'] and r['src'] and r['wind'] and r['vis'] and r['menu'] > .9 and not r['go'], f'{nm}: 取り消したらタイトルが元どおり {r}')
        s2 = g.evaluate(SAFE); ok(all(x['in'] and x['foot'] <= 2 for x in s2), f'{nm}: 戻ったあとも3組が元の位置')
        g.screenshot(path=f'{OUT}/flight_{nm}_3.png')
        ok(not err, f'{nm}: エラーなし {err[:1]}'); c.close()
    # つづきから・確認から・セーブはそのまま
    c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.goto(BASE+'/?debug'); g.wait_for_timeout(500)
    g.evaluate("()=>{const r=__g.C.newRun('forest',3);r.phase='map';localStorage.setItem('mahoudama.run',JSON.stringify(r));localStorage.setItem('mahoudama.meta',JSON.stringify({c:{},tut:true}))}"); g.reload(); g.wait_for_timeout(1500)
    sv = g.evaluate("localStorage.getItem('mahoudama.run')"); g.evaluate(HOOK); g.click('#go'); g.wait_for_selector('.title', state='detached', timeout=4000)
    ok(g.locator('.nd').count() > 0, 'つづきから: 飛び込んでから地図へ'); ok(g.evaluate("localStorage.getItem('mahoudama.run')") == sv, 'つづきから: セーブはそのまま')
    ok(sum(1 for x in g.evaluate('__se') if x[0] == 'gateStep') == 3, 'つづきから: 3組とも飛び込む')
    g.evaluate("()=>__g.UI.title()"); g.wait_for_timeout(800); g.click('#nw'); g.wait_for_timeout(300); ok(g.evaluate("!!document.querySelector('.title')&&!document.getElementById('modal').hidden"), '確認: まだ飛び込まない')
    g.evaluate(HOOK); g.click('#yes'); g.wait_for_selector('.title', state='detached', timeout=4000); ok(sum(1 for x in g.evaluate('__se') if x[0] == 'gateStep') == 3, '確認ではじめる: 飛び込んでからコースへ')
    c.close()
    # 動きを減らす
    c = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); g = c.new_page(); g.goto(BASE+'/'); g.wait_for_timeout(1200); g.evaluate(HOOK); t0 = g.evaluate('performance.now()'); g.click('#nw')
    g.wait_for_function("!document.getElementById('modal').hidden || !document.querySelector('.title')", timeout=4000); dt = g.evaluate('performance.now()') - t0; se = g.evaluate('__se')
    ok(dt < 700, f'動きを減らす: 短い（{dt:.0f}ms）')
    g.goto(BASE+'/'); g.wait_for_timeout(900); rm = g.evaluate("({wind:document.querySelectorAll('#cast span.windy').length,band:getComputedStyle(document.querySelector('.cband')).animationName,soft:RIT.state.soft})"); ok(rm['wind'] == 0 and rm['band'] == 'none' and rm['soft'], f'動きを減らす: 雲・風・稲光も止める {rm}'); ok(not any(x[0] == 'gateStep' for x in se) and any(x[0] == 'gateFinal' for x in se), '動きを減らす: 飛ばない・最後の音だけ')
    c.close(); b.close()
    # 音が止められているブラウザ（ふつうのスマホ）: 最初に「タップしてはじめる」、さわると曲と演出がはじまる
    b = p.chromium.launch(executable_path=CHROME, args=['--use-gl=swiftshader'])
    c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e))); g.goto(BASE+'/?debug'); g.wait_for_timeout(800)
    st = g.evaluate("({tap:!!document.getElementById('tap'),ac:SFX.ctx().state,top:document.elementFromPoint(innerWidth/2,document.getElementById('nw').getBoundingClientRect().top+10).id})")
    ok(st['tap'] and st['ac'] != 'running' and st['top'] == 'tap', f'音が止められているとき: 「タップしてはじめる」が前に出る {st}')
    sv = g.evaluate("JSON.stringify(localStorage)"); g.tap('#tap'); g.wait_for_timeout(600)
    st = g.evaluate("({tap:!!document.getElementById('tap'),ac:SFX.ctx().state,mus:MUS.playing(),title:!!document.querySelector('.title'),pos:MUS.pos()})")
    ok(not st['tap'] and st['ac'] == 'running' and st['mus'] and st['title'] and st['pos'] is not None, f'さわったら曲が鳴りはじめ、タイトルのまま {st}')
    ok(g.evaluate("JSON.stringify(localStorage)") == sv, 'タップしてもセーブは変わらない')
    g.evaluate("()=>__g.UI.dex(0)"); g.wait_for_timeout(200); g.evaluate("()=>__g.UI.title()"); g.wait_for_timeout(200); ok(not g.evaluate("!!document.getElementById('tap')"), '2回目のタイトルには出ない')
    ok(not err, f'タップしてはじめる: エラーなし {err[:1]}'); c.close(); b.close()
    # 遠くの稲光: 短く穏やか。画面全体は白く光らない（明るさの上がりは少し）
    import io
    from PIL import Image, ImageStat
    b = p.chromium.launch(executable_path=CHROME, args=AP); g = b.new_page(viewport={'width': 390, 'height': 844}); g.goto(BASE+'/'); g.wait_for_timeout(1800)
    lum = lambda: ImageStat.Stat(Image.open(io.BytesIO(g.screenshot(type='jpeg', quality=70))).convert('L')).mean[0]
    base = lum(); seen = False; peak = base
    for _ in range(500):
        if g.evaluate('RIT.state.bolt'): seen = True; peak = max(peak, lum(), lum())
        if seen and not g.evaluate('RIT.state.bolt'): break
        g.wait_for_timeout(25)
    ok(seen and peak - base < 12, f'稲光: 出る・画面全体は白くならない（明るさ {base:.0f}→{peak:.0f}）'); b.close()
print('顔の幅（px）', FACE)
print('失敗', len(bad), bad)
raise SystemExit(bool(bad))

# python3 tests/rare.test.py — 低確率の強敵3体（2026-12-27 春さん）
# 出現・専用曲・最初の10秒は何もしない（放浪者）・ねらった攻撃で戦闘開始・逃げ門・60秒で去る・特別な報酬・弾と敵の上限・眼のギミック・本の盾・禁呪の眼の手
from playwright.sync_api import sync_playwright
import sys, json
bad = []; ok = lambda c, m: (print(('OK ' if c else 'NG ') + m), c or bad.append(m))
SETUP = """([id,co,L,ty,bl,arts])=>new Promise(res=>{const {UI,C,D}=__g;const r=C.newRun(co,5);r.phase='map';r.layer=L;r.char='';r.balls=bl;r.items=[];r.arts=arts||[];r.hp=99;if(id)r.forceRare=id;UI.run=r;const n=r.map.flat().find(n=>n.type===ty&&(ty!=='battle'||n.r>1));const q=r.map.flat().find(q=>q.next.includes(n.id));if(q){r.pos=q.id;r.path=[q.id];}UI.enter(n.id);
 const w=()=>{const B=__g.Battle.B;if(!(B&&B.state==='play'))return setTimeout(w,30);res(true)};w()})"""
FIN = """(n)=>{const Bt=__g.Battle;window.requestAnimationFrame=()=>0;for(let i=0;i<n&&Bt.B;i++){Bt.tick(1/60);}return !Bt.B}"""
STEP = """(n)=>{const Bt=__g.Battle,B=Bt.B;window.requestAnimationFrame=()=>0;for(let i=0;i<n&&Bt.B===B&&B.state==='play';i++){Bt.tick(1/60);if(i%20===0)Bt.draw();}return B?B.state:'none'}"""
BL = [{'b': 'fire', 'c': None, 'e': None, 'lv': 3}, {'b': 'moon', 'c': None, 'e': None, 'lv': 3}]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    def page():
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.on('pageerror', lambda e: bad.append('page: ' + str(e)[:200])); g.set_default_timeout(120000)
        g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(500); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{}}))"); g.reload(); g.wait_for_timeout(700)
        g.add_script_tag(path='tests/bot.js'); return g
    def wander(g, extra=''):  # 放浪者まで進める（1つ目の波を消す）
        g.evaluate(SETUP, ['wanderer', 'volcano', 3, 'battle', BL, []]); g.evaluate("()=>{const B=__g.Battle.B;B.manual=true;B.bot=window.__bot;B.meter=(d)=>{B.dmgT=(B.dmgT||0)+d;B.hp+=d}}")
        g.evaluate(STEP, 30); g.evaluate("()=>{const B=__g.Battle.B;B.en.forEach(o=>__g.Battle.hurt(o,1e9))}")
        for _ in range(20):
            g.evaluate(STEP, 30)
            if g.evaluate("!!__g.Battle.B.rareE"): break
        return g.evaluate("(()=>{const B=__g.Battle.B,e=B.rareE;return e?{peace:e.peace,app:e.app,t:B.t,img:e.img,hp:e.hp,gate:!!B.gate&&B.gate.open,title:B.title}:null})()")
    # 1) 放浪者: 出る・最初の10秒は何もしない（自動で撃つ玉・追尾する玉・派生でも始まらない）
    g = page(); w = wander(g)
    ok(w and w['peace'] and w['gate'] and w['title'] == '禁呪の放浪者', f'放浪者が現れる・逃げ門が開く {w}')
    g.evaluate("()=>{const B=__g.Battle.B;B.dmgT=0;B.eb0=B.eb.length}")
    log = []
    for k in range(22):
        g.evaluate(STEP, 30); log.append(g.evaluate("(()=>{const B=__g.Battle.B,e=B.rareE;return [Math.round((B.t-e.app)*10)/10,e.peace,B.eb.length,B.en.filter(o=>!o.dead).length,Math.round(e.hp),B.dmgT||0,(e.slots||[]).some(s=>s.act)]})()"))
    calm = [x for x in log if x[0] < 9.8]; after = [x for x in log if x[0] > 10.3]
    ok(all(x[1] and x[2] == 0 and x[3] == 1 and x[5] == 0 and not x[6] for x in calm), f'登場から10秒: 攻撃・召喚・被ダメなし、HPも減らない（自動の玉が当たっても） {calm[-1]}')
    ok(len(set(x[4] for x in calm)) == 1, '最初の10秒は、こちらの自動の玉・派生では削れない')
    ok(after and not after[0][1], f'10秒たつと戦闘が始まる {after[:1]}')
    # 2) 逃げ門・残り時間の表示
    g2 = page(); wander(g2); txt = g2.evaluate("(()=>{const B=__g.Battle.B;return !!B.gate&&B.gate.open})()")
    g2.evaluate("()=>{const B=__g.Battle.B;B.p.x=B.gate.x;B.p.y=B.gate.y}"); st = g2.evaluate(STEP, 200)
    ok(txt and g2.evaluate("__g.Battle.B?__g.Battle.B.rareFled:true") and st in ('win', 'none'), f'逃げ門に入ると離脱できる（{st}）')
    g2.evaluate(FIN, 400); g2.wait_for_timeout(800); rw = g2.evaluate("(()=>{const w=__g.UI.run&&__g.UI.run.reward;return w?{rare:w.rare||null,art:w.art||null}:null})()")
    ok(rw is not None and not rw['rare'] and not rw['art'], f'逃げたときは特別な報酬なし {rw}')
    g2.close()
    # 3) ねらった攻撃で始まる（タップのあと、はね返っていない玉）
    g3 = page(); wander(g3)
    g3.evaluate("()=>{const B=__g.Battle.B,e=B.rareE;B.bot=null;B.manual=false;B.p.x=e.x;B.p.y=e.y>8?e.y-3.2:e.y+3.2;B.aim=Math.atan2(e.y-B.p.y,e.x-B.p.x);B.tapT=B.t+.01;__g.UI.set&&(__g.UI.set.auto=true)}"); g3.evaluate(STEP, 90)
    ok(g3.evaluate("!__g.Battle.B.rareE.peace"), 'ねらって当てると、その場で戦闘が始まる')
    # 4) 戦闘中: 弾は110発まで・敵は6体まで・技を重ねる
    mx = [0, 0]; acts = set(); both = 0
    g3.evaluate("()=>{const e=__g.Battle.B.rareE;e.hp=e.max*.5}")
    for k in range(40):
        g3.evaluate(STEP, 30); o = g3.evaluate("(()=>{const B=__g.Battle.B;if(!B||!B.rareE)return null;const e=B.rareE;return [B.eb.length,B.en.filter(o=>!o.dead).length,(e.slots||[]).map(s=>s.act?s.act.k:'')]})()")
        if not o: break
        mx[0] = max(mx[0], o[0]); mx[1] = max(mx[1], o[1]); acts |= set(x for x in o[2] if x); both += all(o[2])
    ok(mx[0] <= 112 and mx[1] <= 7, f'弾 {mx[0]}発（110まで）・敵 {mx[1]}体（6体＋少し）')
    ok(len(acts) >= 4 and both > 0, f'技を4種以上使い、2つ重ねる {sorted(acts)} 重ね {both}')
    # 5) 禁呪: 安全な場所が2つ・あとでへたりこむ
    g3.evaluate("()=>{const e=__g.Battle.B.rareE;e.hp=e.max*.3;e.fbT=0;e.slots.forEach(s=>{s.act=null;s.cd=0})}")
    fb = None
    for k in range(30):
        g3.evaluate(STEP, 10); fb = fb or g3.evaluate("(()=>{const f=__g.Battle.B&&__g.Battle.B.forbid;return f?{safe:f.safe.length,R:f.R,w:f.w}:null})()")
        if fb: break
    dn = None
    for k in range(30):
        g3.evaluate(STEP, 10); dn = g3.evaluate("(()=>{const e=__g.Battle.B&&__g.Battle.B.rareE;return e?{down:e.downT>__g.Battle.B.t,img:e.img}:null})()")
        if dn and dn['down']: break
    ok(fb and fb['safe'] == 2 and fb['w'] >= 1.5 and dn and dn['down'] and dn['img'] == 'sp_wanderer_down', f'禁呪: 予告{fb and fb["w"]}秒・安全な場所2つ・あとでへたりこむ {fb} {dn}')
    # 6) 倒すと特別な報酬（専用アーティファクト・レジェンド以上の3択・お金）
    g3.evaluate("()=>{const e=__g.Battle.B.rareE;__g.Battle.hurt(e,1e9);__g.Battle.B.en.forEach(o=>__g.Battle.hurt(o,1e9))}"); g3.evaluate(FIN, 400); g3.wait_for_timeout(800)
    rw = g3.evaluate("(()=>{const w=__g.UI.run&&__g.UI.run.reward;return w?{rare:w.rare,art:w.art,arts:(w.arts||[]).map(a=>a.r),gold:w.gold}:null})()")
    ok(rw and rw['rare'] == 'wanderer' and rw['art'] == 'forbid' and len(rw['arts']) == 3 and min(rw['arts']) >= 3, f'倒すと 禁呪の眼の手＋レジェンドの3択 {rw}')
    ok('禁呪の眼の手' in g3.inner_text('#screen'), '報酬の画面に 禁呪の眼の手 が出る')
    g3.close()
    # 7) 60秒たつと去る（特別な報酬なし）
    g4 = page(); wander(g4); g4.evaluate("()=>{const B=__g.Battle.B,e=B.rareE;e.peace=false;e.fT=59.5}"); st = g4.evaluate(STEP, 200)
    ok(g4.evaluate("(()=>{const B=__g.Battle.B;return !B||!B.rareE||B.rareE.left||B.rareE.leaving})()"), f'60秒たつと自分から去る（{st}）')
    g4.close(); g.close()
    # 8) 四つ眼の術師: 眼は壊れて8秒で戻る・眼が3つ以上で効きにくい
    g = page(); g.evaluate(SETUP, ['eyemage', 'cave', 2, 'elite', BL, []]); g.evaluate(STEP, 10)
    e = g.evaluate("(()=>{const B=__g.Battle.B,e=B.rareE,ey=B.en.filter(q=>q.eyeOf===e);const h0=e.hp;__g.Battle.hurt(e,100);const d4=h0-e.hp;ey.slice(0,2).forEach(q=>__g.Battle.hurt(q,1e9));const h1=e.hp;__g.Battle.hurt(e,100);const d2=h1-e.hp;return {n:ey.length,under:ey.filter(q=>q.under).length,d4:Math.round(d4),d2:Math.round(d2)}})()")
    ok(e['n'] == 4 and e['under'] == 2 and e['d4'] < e['d2'], f'眼4つ・壊せる・眼が減ると効きやすい {e}')
    g.evaluate(STEP, 60 * 8 + 30); back = g.evaluate("__g.Battle.B.en.filter(q=>q.eyeOf&&q.under).length")
    ok(back == 0, f'壊した眼は8秒で戻る（壊れたまま {back}）')
    g.close()
    # 9) 仮面の魔導書: 本の盾（正面の玉は半分・技のあとの2秒は1.5倍）・専用曲
    g = page(); g.evaluate(SETUP, ['maskbook', 'forest', 1, 'elite', BL, []]); g.wait_for_timeout(1800)
    ok(g.evaluate("window.RAREBGM&&RAREBGM.current") == 'rare_masked', f'専用曲「仮面は頁をめくる」が流れる（{g.evaluate("window.RAREBGM&&RAREBGM.current")}）')
    s = g.evaluate("(()=>{const B=__g.Battle.B,e=B.rareE;e.face=1;const h=()=>e.hp;let a=h();__g.Battle.hurt(e,100,{b:{vx:-1,vy:0}});const front=a-h();a=h();__g.Battle.hurt(e,100,{b:{vx:1,vy:0}});const back=a-h();e.open2=B.t+2;a=h();__g.Battle.hurt(e,100,{b:{vx:-1,vy:0}});const open=a-h();return [Math.round(front),Math.round(back),Math.round(open)]})()")
    ok(s[0] * 1.8 < s[1] and s[2] > s[1], f'本の盾: 正面 {s[0]}・背中 {s[1]}・すき {s[2]}')
    g.close()
    # 10) 禁呪の眼の手: 8秒ごとに近くの敵3体へ
    g = page(); g.evaluate(SETUP, ['', 'forest', 1, 'battle', [{'b': 'fire', 'c': None, 'e': None, 'lv': 1}], ['forbid']]); g.evaluate("()=>{const B=__g.Battle.B;B.manual=true;B.bot=null;B.fbA=0}"); g.evaluate(STEP, 70)
    h0 = g.evaluate("__g.Battle.B.en.reduce((a,e)=>a+e.hp,0)"); g.evaluate(STEP, 60 * 8 + 10); h1 = g.evaluate("__g.Battle.B?__g.Battle.B.en.reduce((a,e)=>a+e.hp,0):0")
    ok(h1 < h0, f'禁呪の眼の手で敵のHPが減る {round(h0)}→{round(h1)}')
    g.close(); b.close()
print('失敗', len(bad), bad[:6]); sys.exit(1 if bad else 0)

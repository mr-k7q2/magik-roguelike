# python3 tests/fx_sheet.test.py — 範囲エフェクトの絵（7種のシート）: 寸法とコマ数、実戦で 発生→モーション→消散 のコマが全部描かれる、判定の面と線は別に残る、強いビルドでも描く重さと効果音が安全（サーバーを 8765 で）
from playwright.sync_api import sync_playwright
bad = []
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
N = {'fx_aura_sheet': 8, 'fx_wave_sheet': 10, 'fx_tornado_sheet': 15, 'fx_quake_sheet': 9, 'fx_boom_sheet': 10, 'fx_warn_sheet': 10, 'fx_pool_sheet': 6}
FIGHT = """([bl,co,L,ty,secs,ch,off])=>new Promise(res=>{const {UI,C,D}=__g;const r=C.newRun(co,5);r.phase='map';r.layer=L;r.char=ch||'';r.bomb=(D.CHARS.find(c=>c.id===ch)||{}).bomb;r.balls=bl;r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type===ty&&(ty!=='battle'||n.r>0))||r.map.flat().find(n=>n.type===ty);const q=r.map.flat().find(q=>q.next.includes(n.id));if(q){r.pos=q.id;r.path=[q.id];}UI.enter(n.id);
 const w=()=>{const Bt=__g.Battle,B=Bt.B;if(!(B&&B.state==='play'))return setTimeout(w,30);window.requestAnimationFrame=()=>0;if(off)for(const k of Object.keys(Bt.IMG))if(k.endsWith('_sheet'))delete Bt.IMG[k];B.god=true;B.manual=true;B.bot=window.__bot;B.shLog={};let dmax=0,dsum=0,dn=0,se=[],n0=SFX.n,ds=[];
  try{for(let i=0;i<60*secs&&Bt.B===B;i++){Bt.tick(1/60);const a=performance.now();Bt.draw();const d=performance.now()-a;dmax=Math.max(dmax,d);dsum+=d;dn++;ds.push(d);se.push(SFX.n-n0);n0=SFX.n;}}catch(e){res({log:{},dmax:999,davg:999,se12:0,seSec:0,rings:0,err:String(e).slice(0,160)});return}
  let w12=0;for(let i=0;i<se.length;i++){let s=0;for(let j=i;j<Math.min(se.length,i+7);j++)s+=se[j];w12=Math.max(w12,s)}
  ds.sort((a,b)=>a-b);const p99=ds[Math.floor(ds.length*.99)]||0;const o={p99:Math.round(p99),log:Object.fromEntries(Object.entries(B.shLog||{}).map(([k,v])=>[k,[...v].sort((a,b)=>a-b)])),dmax:Math.round(dmax),davg:Math.round(dsum/Math.max(1,dn)*10)/10,se12:w12,seSec:Math.round(se.reduce((a,b)=>a+b,0)/Math.max(1,secs)),rings:B.hz.filter(h=>h.pool).length};if(Bt.B===B)Bt.stop();res(o)};w()})"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    err = []
    def fight(*a):
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.on('pageerror', lambda e: err.append(str(e))); g.set_default_timeout(120000); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(600)
        g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{}}))"); g.reload(); g.wait_for_timeout(700); g.add_script_tag(path='tests/bot.js'); g.wait_for_timeout(300)
        o = g.evaluate(FIGHT, list(a)); g.close(); return o
    g = b.new_page(); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(500)
    dims = g.evaluate("(N)=>Promise.all(Object.keys(N).map(n=>new Promise(r=>{const i=new Image();i.onload=()=>r([n,i.width,i.height]);i.onerror=()=>r([n,0,0]);i.src='assets/'+n+'.webp'})))", N); g.close()
    ok(all(w > 0 and w % N[n] == 0 for n, w, h in dims), f'7種のシートがあり、横一列でコマ数どおり {[(n, w // N[n], h) for n, w, h in dims]}')
    need = {'fx_aura_sheet': set(range(8)), 'fx_wave_sheet': set(range(10)), 'fx_tornado_sheet': {0, 3, 10, 11, 14}, 'fx_quake_sheet': set(range(6)) | {8}, 'fx_boom_sheet': {0, 4, 9}, 'fx_warn_sheet': set(range(6)) | {6, 9}, 'fx_pool_sheet': set(range(6))}
    cases = [('オーラ', [{'b': 'aura', 'c': None, 'e': None, 'lv': 4}], 'cave', 1, 'battle', 12, '', ['fx_aura_sheet']),
             ('波', [{'b': 'wave', 'c': None, 'e': None, 'lv': 4}], 'cave', 1, 'battle', 12, '', ['fx_wave_sheet']),
             ('竜巻', [{'b': 'tornado', 'c': None, 'e': None, 'lv': 4}], 'cave', 1, 'battle', 14, '', ['fx_tornado_sheet']),
             ('衝撃波', [{'b': 'quake', 'c': None, 'e': None, 'lv': 4}], 'cave', 1, 'battle', 12, '', ['fx_quake_sheet']),
             ('爆発', [{'b': 'bomb', 'c': None, 'e': None, 'lv': 4}], 'cave', 1, 'battle', 12, '', ['fx_boom_sheet']),
             ('敵の予告', [{'b': 'fire', 'c': None, 'e': None, 'lv': 2}], 'volcano', 3, 'boss', 30, '', ['fx_warn_sheet']),
             ('光の輪の床', [{'b': 'laser', 'c': 'aura', 'e': None, 'lv': 4}, {'b': 'split', 'c': 'aura', 'e': None, 'lv': 4}], 'forest', 2, 'boss', 16, '', ['fx_pool_sheet'])]
    for nm, bl, co, L, ty, secs, ch, names in cases:
        o = fight(bl, co, L, ty, secs, ch, False)
        for n in names:
            got = set(o["log"].get(n, [])); ok(not o.get('err'), f'{nm}: 描画のエラーなし {o.get("err", "")}'); ok(need[n] <= got, f'{nm}: 発生→モーション→消散のコマ {sorted(got)}（必要 {sorted(need[n])}）')
    # 強いビルド: 描く重さと効果音
    for nm, bl, ch in [('A オーラ24輪', [{'b': 'laser', 'c': 'aura', 'e': None, 'lv': 4}, {'b': 'split', 'c': 'aura', 'e': None, 'lv': 4}], ''),
                       ('B 小竜巻たくさん', [{'b': 'fire', 'c': 'tornado', 'e': None, 'lv': 4}, {'b': 'wave', 'c': 'tornado', 'e': None, 'lv': 4}], ''),
                       ('C 爆発の連鎖', [{'b': 'fire', 'c': 'bomb', 'x': [], 'e': 5, 'lv': 4}, {'b': 'split', 'c': 'bomb', 'e': None, 'lv': 4}], 'goggle')]:
        o = fight(bl, 'forest', 2, 'boss', 14, ch, False); z = fight(bl, 'forest', 2, 'boss', 14, ch, True)
        ok(o['p99'] <= z['p99'] + 20 and o['davg'] <= z['davg'] + 4 and o['davg'] < 16, f'{nm}: 絵なしとくらべた描く重さ 平均 {z["davg"]}→{o["davg"]}ms・99% {z["p99"]}→{o["p99"]}ms（ソフト描画での値）')
        ok(o['p99'] < 999 and o['davg'] < 16, f'{nm}: 描く重さ 平均{o["davg"]}ms・99%が{o["p99"]}ms以内・最大{o["dmax"]}ms（最大は絵の読みこみ直後の1回。ソフト描画での値）（使ったシート {sorted(o["log"])}）')
        ok(o['se12'] <= 16, f'{nm}: 効果音は0.12秒に{o["se12"]}こまで（1秒 平均{o["seSec"]}こ）')
    # 回帰: 少し遅れて出る輪（始まる前）を描いても、絵が止まらない（12/27 火山のボスで、半径がマイナスになって描画が止まった）
    g = b.new_page(viewport={'width': 390, 'height': 844}); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(600)
    g.evaluate("()=>{const {UI,C}=__g;const r=C.newRun('forest',5);r.phase='map';r.layer=1;r.balls=[C.mk('fire',2)];r.items=[];r.hp=99;UI.run=r;UI.enter(r.map.flat().find(n=>n.type==='battle').id)}")
    g.wait_for_function("__g.Battle.B&&__g.Battle.B.state==='play'", timeout=30000)
    r = g.evaluate("()=>{const Bt=__g.Battle,B=Bt.B;window.requestAnimationFrame=()=>0;for(let j=0;j<6;j++)B.fx.push({k:'ring',x:5,y:8,t:-j*.07,l:.45,col:'#fff',r:1.4+j*.8});try{for(let i=0;i<30;i++){Bt.tick(1/60);Bt.draw();}return 'ok'}catch(e){return String(e)}}")
    ok(r == 'ok', f'遅れて出る輪でも描画が止まらない（{r[:80]}）'); g.close()
    ok(not err, f'エラーなし {err[:2]}')
    b.close()
print('失敗', len(bad), bad)

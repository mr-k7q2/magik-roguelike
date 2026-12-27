# python3 tests/derive.test.py — 破片・分かれた玉・虫が、親の色（効き目）と形を小さく受け継ぐ（12/27 春さん）。竜巻の色は当たると小さな竜巻が起きて引きよせる。暴走しない（サーバーを 8765 で）
from playwright.sync_api import sync_playwright
bad = []
def ok(c, m): print('OK' if c else 'NG', m); bad.append(m) if not c else None
FIGHT = """([bl,ch,secs])=>new Promise(res=>{const {UI,C}=__g;const r=C.newRun('forest',5);r.phase='map';r.layer=2;r.char=ch;r.balls=bl;r.items=[];r.hp=99;UI.run=r;const n=r.map.flat().find(n=>n.type==='battle'&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));if(q){r.pos=q.id;r.path=[q.id];}UI.enter(n.id);
 const w=()=>{const Bt=__g.Battle,B=Bt.B;if(!(B&&B.state==='play'))return setTimeout(w,30);window.requestAnimationFrame=()=>0;B.god=true;B.manual=true;B.bot=window.__bot;const o={kids:[],minis:{},tor:0,pulled:0,maxBalls:0,maxFm:0,maxDv:0,tick:0};const pos=new Map();
  for(let i=0;i<60*secs&&Bt.B===B;i++){const a=performance.now();Bt.tick(1/60);o.tick=Math.max(o.tick,performance.now()-a);o.maxBalls=Math.max(o.maxBalls,B.balls.length);o.maxFm=Math.max(o.maxFm,(B.fm||[]).length);
   for(const b of B.balls)if(b.dv){o.maxDv=Math.max(o.maxDv,b.dv);if(o.kids.length<400)o.kids.push({img:b.s.img,col:b.s.col,burn:b.s.burn,chain:b.s.chain,poison:b.s.poison,freeze:b.s.freeze,boom:b.s.boom,tornC:b.s.tornC,bugCol:b.s.bugCol,mini:!!b.s.mini,dv:b.dv})}
   for(const f of (B.fm||[]))if(f.mini){o.minis[f.k]=(o.minis[f.k]||0)+1;o.maxDv=Math.max(o.maxDv,f.dv);if(f.k==='tornado'){o.tor++;for(const e of B.en){if(e.dead||e.big)continue;const d=Math.hypot(e.x-f.x,e.y-f.y);const p=pos.get(e);if(p!==undefined&&d<p-.002&&d<(f.tr||1.5))o.pulled++;pos.set(e,d)}}}}
  o.minis.bolt=(o.minis.bolt||0)+(B.miniBolt||0);if(Bt.B===B)Bt.stop();res(o)};w()})"""
CASES = [
  ('双子＋炎', "[{b:'split',c:'fire',e:null,lv:4}]", '', lambda o: o['kids'] and all(k['burn'] > 0 for k in o['kids']) and all(k['img'] != 'b_moon' for k in o['kids'])),
  ('双子＋雷', "[{b:'split',c:'thunder',e:null,lv:4}]", '', lambda o: o['kids'] and all(k['chain'] >= 1 for k in o['kids'])),
  ('双晶＋毒（進化に色を足した玉）', "[{b:'ice',c:'split',x:[],e:1,add:['poison'],lv:4}]", '', lambda o: o['kids'] and all(k['poison'] > 0 and k['freeze'] > 0 for k in o['kids'])),
  ('ルナ（月の小玉あり）でも、破片は月の小玉にならない', "[{b:'split',c:'fire',e:null,lv:4}]", 'luna', lambda o: o['kids'] and all(k['img'] != 'b_moon' and k['burn'] > 0 for k in o['kids'] if k['dv'])),
  ('虫＋炎（虫は虫の見た目で炎を受け継ぐ）', "[{b:'bug',c:'fire',e:null,lv:4}]", '', lambda o: any(k['img'] == 'b_bug' and k['burn'] > 0 and k['bugCol'] for k in o['kids'])),
  ('爆弾＋双子（破片も爆発）', "[{b:'bomb',c:'split',e:null,lv:4}]", '', lambda o: o['kids'] and all(k['boom'] > 0 for k in o['kids'])),
  ('竜巻の色（当たると小さな竜巻・本当に引きよせる）', "[{b:'fire',c:'tornado',e:null,lv:4}]", '', lambda o: o['minis'].get('tornado', 0) > 0 and o['pulled'] > 0),
]
FORMS = ['laser', 'wave', 'blade', 'tornado', 'aura', 'sat', 'quake', 'chain', 'bolt']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader'])
    err = []
    def page():
        g = b.new_page(viewport={'width': 390, 'height': 844}); g.on('pageerror', lambda e: err.append(str(e))); g.set_default_timeout(90000); g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(600)
        g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{}}))"); g.reload(); g.wait_for_timeout(700); g.add_script_tag(path='tests/bot.js'); g.evaluate("()=>{SFX.on=false;MUS.on=false;}"); return g
    def fight(bl, ch, secs):
        g = page(); o = g.evaluate(FIGHT, [bl, ch, secs]); g.close(); return o
    for nm, bl, ch, chk in CASES:
        o = fight(eval(bl.replace('null', 'None').replace('b:', "'b':").replace('c:', "'c':").replace('e:', "'e':").replace('lv:', "'lv':").replace('x:', "'x':").replace('add:', "'add':")), ch, 20)
        ok(chk(o), f'{nm}（派生 {len(o["kids"])}・ミニチュア {o["minis"]}・引きよせ {o["pulled"]}）')
        ok(o['maxDv'] <= 3 and o['maxBalls'] <= 101 and o['tick'] < 200, f'{nm}: 暴走しない（代 {o["maxDv"]}・玉 {o["maxBalls"]}・形 {o["maxFm"]}・重いコマ {o["tick"]:.0f}ms）')
    # 形のある玉の破片は、その形のミニチュアになる
    seen = {}
    for fm in FORMS:
        o = fight([{'b': fm, 'c': 'split', 'e': None, 'lv': 4}], '', 15); seen[fm] = o['minis']
    k = {'laser': 'beam', 'blade': 'spin'}
    ok(all(seen[f].get(k.get(f, f), 0) > 0 for f in FORMS), f'形の玉の破片は、その形のミニチュア（{ {f: seen[f] for f in FORMS} }）')
    # 全部の色: 破片の作り（miniS）が色の効き目を残す
    g = page(); cols = g.evaluate("""()=>{const {C,D}=__g,P={atk:1,bspd:1,crit:0,bounce:1},out={};for(const k of D.ELS){if(k==='split')continue;const z=C.fused({b:'split',c:null,e:null,lv:3},{b:k,c:null,e:null,lv:3});const s=C.spec(z,P),m=__g.Battle.miniS(s);const keys=['burn','ice','freeze','chain','pierce','boom','poison','crit','grow','home','vamp','accel','laser','bug','rang','blade','grav','wind','mirror','seed','pool','tornC'];
      const lost=keys.filter(q=>s[q]&&!m[q]&&!['rang','laser'].includes(q));out[k]={lost,col:m.col===s.col,img:m.img===s.img}}return out}""")
    ok(all(not v['lost'] and v['col'] and v['img'] for v in cols.values()), f'全部の色で、破片が色の効き目・色・絵を受け継ぐ（失ったもの {[(k, v) for k, v in cols.items() if v["lost"] or not v["col"]]}）')
    ok(not err, f'エラーなし {err[:2]}')
    b.close()
print('失敗', len(bad), bad)

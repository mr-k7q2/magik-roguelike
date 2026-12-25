# ボス戦・エリート戦の手ざわりの測定: 何秒かかるか、1秒に何回当たるか、いちばん長いコンボ、いちばん長い「当たらない時間」
import json, sys
from playwright.sync_api import sync_playwright
tag = sys.argv[1]; out = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--disable-background-networking'])
    g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
    g.goto('http://localhost:8765/?debug'); g.wait_for_timeout(1200); g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js')
    for co in ['forest', 'cave', 'desert', 'glacier', 'volcano', 'space', 'mirror']:
        for kind in ['elite']:
            for lay in [1, 2, 3]:
                g.evaluate("""([c,t,lay])=>{const {UI,C}=__g,r=C.newRun(c,lay*31+7);r.phase='map';r.layer=lay;r.balls=[C.mk('fire',2+lay),C.mk('ice',2+lay),C.mk('thunder',1+lay),C.mk('moon',1+lay)];r.stats.atk=.25*lay;r.stats.hp=20*lay;const n=r.map.flat().find(n=>n.type===t&&n.r>0);const q=r.map.flat().find(q=>q.next.includes(n.id));r.pos=q.id;r.path=[q.id];r.hp=C.derive(r).maxHp;UI.run=r;UI.enter(n.id)}""", [co, kind, lay])
                g.wait_for_function("__g.Battle.B&&__g.Battle.B.ready", timeout=30000)
                r = g.evaluate("""()=>{const Bt=__g.Battle,B=Bt.B;B.manual=true;B.bot=window.__bot;B.god=true;let gap=0,last=0,k=0,h0=0;
                  while(Bt.B===B&&!B.done&&k++<60*180){ Bt.tick(1/60); if((B.hitN||0)>h0){h0=B.hitN; gap=Math.max(gap,B.t-last); last=B.t;} }
                  return {t:+B.t.toFixed(1),hits:B.hitN||0,hps:+((B.hitN||0)/B.t).toFixed(2),cb:B.cbMax,gap:+gap.toFixed(1),brk:B.brkN||0,pil:B.pilN||0,done:!!B.done}}""")
                r.update(co=co, kind=kind, lay=lay); out.append(r); print(json.dumps(r), flush=True)
                g.evaluate("()=>{__g.Battle.stop()}")
    print('err', err[:2])
json.dump(out, open(f'/home/claude/work/boss_{tag}.json', 'w'))

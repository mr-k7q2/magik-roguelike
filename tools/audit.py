# 勝率・難易度の監査。python3 -I tools/audit.py 出力.jsonl コース,… シード数 玉,… 方針,… [何番目/何分割]
# 環境変数 TUNE=A などで開発用の調整案、CURSE=eye+lamp で最初からカースを持たせる。同じシード・玉・方針なら同じ結果になる（戦闘の乱数を固定している）。サーバーを 8765 で立ててから
import json, sys, os
from playwright.sync_api import sync_playwright
out, cos, n, balls, pols = sys.argv[1], sys.argv[2].split(','), int(sys.argv[3]), sys.argv[4].split(','), sys.argv[5].split(',')
part, parts = (map(int, sys.argv[6].split('/')) if len(sys.argv) > 6 else (0, 1))
jobs = [(co, s, bl, po) for co in cos for s in range(n) for bl in balls for po in pols][part::parts]
R = '/home/claude/magik-roguelike/'
with sync_playwright() as p, open(out, 'a') as f:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--disable-background-networking'])
    for co, s, bl, po in jobs:
        g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        TU = os.environ.get('TUNE', ''); CU = os.environ.get('CURSE', ''); HE = os.environ.get('HEAL', ''); SK = int(os.environ.get('SKILL', '1')); SP = os.environ.get('SKILLP', ''); SC = os.environ.get('SKILLC', ''); OF = os.environ.get('SKOFF', '')
        g.goto('http://localhost:8765/?debug' + ('&tune=' + TU if TU else '') + ('&heal=' + HE if HE else '')); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_forest:1,w_cave:1,w_desert:1,w_glacier:1,w_volcano:1,w_space:1,w_mirror:1}}))"); g.reload()
        g.add_script_tag(path=R + 'tests/bot.js'); g.add_script_tag(path=R + 'tools/audit.js')
        seed = 1000 + s * 37
        r = g.evaluate("([c,s,b,p,cu])=>__auditRun(c,{seed:s,ball:b,pol:p,curses:cu?cu.split('+'):null,sk})".replace('sk})','sk:'+str(SK)+(',skP:'+SP if SP else '')+(',skC:'+SC if SC else '')+(",off:'"+OF+"'" if OF else '')+'})'), [co, seed, bl, po, CU])
        r.update(co=co, seed=seed, ball=bl, pol=po, tune=TU, curse=CU, heal=HE, sk=SK, skP=SP, skC=SC, off=OF, err=err[:2]); f.write(json.dumps(r, ensure_ascii=False) + '\n'); f.flush()
        print(co, seed, bl, po, '勝ち' if r['win'] else '負け L%s' % (r['log'][-1]['L'] if r['log'] else '?'), flush=True); g.close()

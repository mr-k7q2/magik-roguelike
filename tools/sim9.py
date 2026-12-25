# アーティファクト自体の強さ: はじめから6個持たせて遊ぶ。new=第2弾から6個、old=前からある10個から6個
import json, sys, random
from playwright.sync_api import sync_playwright
NEW = "first backw neck ribbon tree ticket egg clock spike iron bombbag powder fang orb moon2 spring tseed drum tmap purse mshield shard pot whet hmark gear scythe bells journal".split()
OLD = "boots heart shield key book glass coin charm potion scroll".split()
courses = sys.argv[1].split(','); seeds = int(sys.argv[2])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--disable-background-networking'])
    for co in courses:
        for cond in ['new6', 'old6', 'none']:
            for s in range(seeds):
                rr = random.Random(s * 7 + len(co)); arts = rr.sample(NEW, 6) if cond == 'new6' else rr.sample(OLD, 6) if cond == 'old6' else []
                g = b.new_page(viewport={'width': 390, 'height': 844}); err = []; g.on('pageerror', lambda e: err.append(str(e)))
                g.goto('http://localhost:8765/?debug'); g.evaluate("localStorage.setItem('mahoudama.meta',JSON.stringify({tut:true,c:{w_forest:1,w_cave:1,w_desert:1,w_glacier:1,w_volcano:1,w_space:1}}))"); g.reload()
                g.add_script_tag(path='/home/claude/magik-roguelike/tests/bot.js')
                r = g.evaluate("([c,s,a])=>__playRun(c,{seed:s+101,ball:['fire','ice','thunder','moon','bomb','wind','seed','rang'][s%8],arts:a}).then(r=>({win:r.win,n:r.log.length,last:r.log.length?(r.log[r.log.length-1].name||r.log[r.log.length-1].ty):null}))", [co, s, arts])
                print(json.dumps({'co': co, 'cond': cond, 's': s, 'arts': arts, **r, 'err': err[:1]}, ensure_ascii=False), flush=True); g.close()

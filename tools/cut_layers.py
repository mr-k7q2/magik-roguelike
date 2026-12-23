"""2・3層の敵とボスのシートを切り抜く。 python3 -I cut_layers.py <森シート> <6コースシート> <モデル.onnx> <出力>"""
import sys, cv2, numpy as np, onnxruntime as ort
FOREST, ALL, MODEL, OUT = sys.argv[1:5]
so = ort.SessionOptions(); so.intra_op_num_threads = 2; S = ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider'])
def isnet(img):
    h, w = img.shape[:2]; m = max(h, w); c = np.zeros((m, m, 3), np.uint8); c[:] = np.median(img[:4].reshape(-1, 3), 0)
    oy, ox = (m-h)//2, (m-w)//2; c[oy:oy+h, ox:ox+w] = img
    x = cv2.resize(c, (1024, 1024), interpolation=cv2.INTER_CUBIC)[..., ::-1].astype(np.float32)/255 - .5
    y = S.run(None, {S.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; y = (y-y.min())/(y.max()-y.min()+1e-6)
    return cv2.resize(y, (m, m))[oy:oy+h, ox:ox+w]
GC = set()
PALE = {'boss_mirror_1_0', 'boss_mirror_1_1', 'boss_mirror_2_0', 'boss_mirror_2_1', 'en_mirror_fairy', 'en_mirror_hand', 'en_mirror_shadow', 'en_mirror_clown', 'boss_glacier_1_1', 'boss_glacier_2_1', 'en_glacier_fairy'}
def coldiff(img): # 背景（ふちの色）からの色の差。白っぽい絵は形の推定だけだと欠けるので、これも使う
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32); e = np.concatenate([lab[:3].reshape(-1, 3), lab[-3:].reshape(-1, 3), lab[:, :3].reshape(-1, 3), lab[:, -3:].reshape(-1, 3)]); bg = np.median(e, 0)
    d = lab - bg; return np.clip((np.hypot(d[..., 1], d[..., 2]) * 1.6 + np.abs(np.minimum(d[..., 0], 0)) * .35 + np.maximum(d[..., 0], 0) * .9 - 9) / 10, 0, 1)
def cut(img, name, side, label=.74):
    h, w = img.shape[:2]; a = isnet(img)
    if name in GC: # 背景とまぎれやすい絵: 形の推定を手がかりに、色で境目を決め直す
        big = cv2.resize(img, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC); ab = cv2.resize(a, (big.shape[1], big.shape[0])); gm = np.full(ab.shape, cv2.GC_PR_BGD, np.uint8)
        gm[ab > .25] = cv2.GC_PR_FGD; gm[ab > .7] = cv2.GC_FGD; gm[:6] = gm[-4:] = gm[:, :6] = gm[:, -6:] = cv2.GC_BGD; bm, fm = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
        cv2.grabCut(big, gm, None, bm, fm, 6, cv2.GC_INIT_WITH_MASK); g = ((gm == cv2.GC_FGD) | (gm == cv2.GC_PR_FGD)).astype(np.float32)
        a = cv2.resize(cv2.GaussianBlur(g, (0, 0), 1.5), (w, h), interpolation=cv2.INTER_AREA)
    m = (a > .5).astype(np.uint8)
    n, lab, st, cen = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    if n > 1:
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        for i in range(1, n):  # 名札（下の方の横長の塊）は捨てる。本体と、本体の近くの大きめの塊だけ残す
            x, y, ww, hh, ar = st[i]; low = y > h*label
            if i == big or (ar > st[big, 4]*.04 and not low): keep[lab == i] = 1
    a = a * cv2.dilate(keep, np.ones((5, 5), np.uint8)).astype(np.float32); a = np.clip((a-.25)/.5, 0, 1)
    r = img.astype(np.float32); wt = (a > .93).astype(np.float32)
    for s in (1.5, 4.0):  # 縁の色は内側から借りる
        num = cv2.GaussianBlur(r*wt[..., None], (0, 0), s); den = cv2.GaussianBlur(wt, (0, 0), s)[..., None]
        e = (a > 0) & (a <= .93) & (den[..., 0] > .02); r[e] = (num/(den+1e-5))[e]; wt = np.maximum(wt, e.astype(np.float32))
    o = np.dstack([np.clip(r, 0, 255), a*255]).astype(np.uint8); ys, xs = np.nonzero(o[..., 3] > 12); o = o[ys.min():ys.max()+1, xs.min():xs.max()+1]
    k = side/max(o.shape[:2])
    if k < 1: o = cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    elif k > 1: # 小さい絵は2段階で大きくして、少しくっきりさせる
        o = cv2.resize(o, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4); bl = cv2.GaussianBlur(o[..., :3], (0, 0), 1.2); o[..., :3] = cv2.addWeighted(o[..., :3], 1.35, bl, -.35, 0)
    cv2.imwrite(f'{OUT}/{name}.png', o); return o.shape
F = cv2.imread(FOREST)
fx = [('en_forest_boar', 0), ('en_forest_flower', 1), ('en_forest_imp', 2), ('en_forest_treant', 3)]
for nm, i in fx: print(nm, cut(F[0:348, i*384:(i+1)*384], nm, 320, 1))
for nm, i in [('boss_forest_2_0', 0), ('boss_forest_3_0', 1), ('boss_forest_3_1', 2)]: print(nm, cut(F[432:876, i*512:(i+1)*512], nm, 480, 1))
A = cv2.imread(ALL)
P = {('cave', 0, 0): ['en_cave_bats', 'en_cave_slime', 'en_cave_mimic', 'en_cave_lizard', 'boss_cave_1_1', 'boss_cave_2_0', 'boss_cave_2_1', 'boss_cave_3_1'],
     ('desert', 1, 0): ['en_desert_scorpion', 'en_desert_cactus', 'en_desert_mummy', 'en_desert_worm', 'boss_desert_1_0', 'boss_desert_1_1', 'boss_desert_2_1', 'boss_desert_3_1'],
     ('glacier', 0, 1): ['en_glacier_wolf', 'en_glacier_fairy', 'en_glacier_yeti', 'en_glacier_golem', 'boss_glacier_1_1', 'boss_glacier_2_1', 'boss_glacier_3_0', 'boss_glacier_3_1'],
     ('volcano', 1, 1): ['en_volcano_salamander', 'en_volcano_slime', 'en_volcano_imp', 'en_volcano_hound', 'boss_volcano_1_1', 'boss_volcano_2_0', 'boss_volcano_2_1', 'boss_volcano_3_1'],
     ('space', 0, 2): ['en_space_jelly', 'en_space_golem', 'en_space_alien', 'en_space_beast', 'boss_space_1_1', 'boss_space_2_0', 'boss_space_2_1', 'boss_space_3_1'],
     ('mirror', 1, 2): ['en_mirror_fairy', 'en_mirror_hand', 'en_mirror_shadow', 'en_mirror_clown', 'boss_mirror_1_0', 'boss_mirror_1_1', 'boss_mirror_2_0', 'boss_mirror_2_1']}
# 区画ごとの名札より上の高さ（コースの区画で少しずつ違う）と、となりにはみ出す絵の横はば
RY = {0: ((2, 140), (182, 302)), 1: ((2, 126), (160, 292)), 2: ((2, 118), (158, 281))}
GC = {'en_mirror_fairy', 'boss_mirror_1_1', 'boss_mirror_2_1', 'boss_space_3_1', 'en_mirror_hand'}
XO = {'en_cave_bats': (36, 246), 'en_cave_slime': (240, 384), 'boss_cave_2_1': (386, 548), 'boss_cave_3_1': (550, 768), 'boss_volcano_2_0': (194, 410), 'boss_volcano_2_1': (412, 576), 'boss_mirror_1_0': (4, 230), 'boss_mirror_1_1': (234, 384)}
for (co, cx, cy), names in P.items():
    for j, nm in enumerate(names):
        r, c = divmod(j, 4); x0, x1 = XO.get(nm, (c*192+2, c*192+190)); y0 = int(cy*1024/3); a0, a1 = RY[cy][r]
        cell = A[y0+a0:y0+a1, cx*768+x0:cx*768+x1]; print(nm, cut(cell, nm, 480 if nm.startswith('boss') else 320, 1))

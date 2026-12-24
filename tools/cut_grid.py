"""ます目に並んだシートを切り抜く。 python3 -I tools/cut_grid.py <シート> <モデル.onnx> <出力> <列の数> <行の上下 例 0:385,495:855> <名前…（左上から横に）>
名前が boss_ で始まる絵は縦横480、ほかは320にそろえる。
名前のうしろに @左-右 で横の範囲（はみ出す絵用）、!c で色の差で切り抜く（背景とまぎれる半透明の絵用）、!t で上の8割だけ色の差を足す（足もとの影を拾わないように）、!g でそれを目安に境目を色で決め直す（GrabCut）。!tg のように重ねられる。例 en_cave_slime@420-790!c"""
import sys, cv2, numpy as np, onnxruntime as ort
SHEET, MODEL, OUT, NC, ROWS = sys.argv[1:6]; NAMES = sys.argv[6:]
so = ort.SessionOptions(); so.intra_op_num_threads = 2; S = ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider'])
GC = set()
def isnet(img):
    h, w = img.shape[:2]; m = max(h, w); c = np.zeros((m, m, 3), np.uint8); c[:] = np.median(img[:4].reshape(-1, 3), 0)
    oy, ox = (m-h)//2, (m-w)//2; c[oy:oy+h, ox:ox+w] = img
    x = cv2.resize(c, (1024, 1024), interpolation=cv2.INTER_CUBIC)[..., ::-1].astype(np.float32)/255 - .5
    y = S.run(None, {S.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; y = (y-y.min())/(y.max()-y.min()+1e-6)
    return cv2.resize(y, (m, m))[oy:oy+h, ox:ox+w]
def coldiff(img): # 背景（ふちの色）からの色の差。白っぽい絵は形の推定だけだと欠けるので、これも使う
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32); e = np.concatenate([lab[:3].reshape(-1, 3), lab[-3:].reshape(-1, 3), lab[:, :3].reshape(-1, 3), lab[:, -3:].reshape(-1, 3)]); bg = np.median(e, 0)
    d = lab - bg; return np.clip((np.hypot(d[..., 1], d[..., 2]) * 1.6 + np.abs(np.minimum(d[..., 0], 0)) * .35 + np.maximum(d[..., 0], 0) * .9 - 9) / 10, 0, 1)
COL = set(); TOP = set()
def cut(img, name, side, label=.74):
    h, w = img.shape[:2]; a = isnet(img)
    if name in COL: a = np.maximum(a, cv2.GaussianBlur(coldiff(img), (0, 0), 1.2)) # 色の差も足す
    if name in TOP: cd = cv2.GaussianBlur(coldiff(img), (0, 0), 1.2); cd[int(h * .8):] = 0; a = np.maximum(a, cd)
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
F = cv2.imread(SHEET); h, w = F.shape[:2]; nc = int(NC); cw = w // nc
rows = [tuple(int(v) for v in r.split(':')) for r in ROWS.split(',')]
for k, spec in enumerate(NAMES):
    nm, rng = spec.split('!')[0].split('@') + [None] if '@' not in spec.split('!')[0] else spec.split('!')[0].split('@')
    fl = spec.split('!')[1] if '!' in spec else ''
    if 'c' in fl: COL.add(nm)
    if 't' in fl: TOP.add(nm)
    if 'g' in fl: GC.add(nm)
    y0, y1 = rows[k // nc]; x0, x1 = (int(v) for v in rng.split('-')) if rng else ((k % nc) * cw, (k % nc + 1) * cw)
    print(nm, cut(F[y0:y1, x0:x1], nm, 480 if nm.startswith('boss') else 320, 1))

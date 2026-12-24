"""2体ならびのシート（左右に1体ずつ、下に名札）を切り抜く。 python3 -I tools/cut_pair.py <シート> <モデル.onnx> <出力> <左の名前> <右の名前>"""
import sys, cv2, numpy as np, onnxruntime as ort
SHEET, MODEL, OUT, L, R = sys.argv[1:6]
so = ort.SessionOptions(); so.intra_op_num_threads = 2; S = ort.InferenceSession(MODEL, so, providers=['CPUExecutionProvider'])
GC = set()
def isnet(img):
    h, w = img.shape[:2]; m = max(h, w); c = np.zeros((m, m, 3), np.uint8); c[:] = np.median(img[:4].reshape(-1, 3), 0)
    oy, ox = (m-h)//2, (m-w)//2; c[oy:oy+h, ox:ox+w] = img
    x = cv2.resize(c, (1024, 1024), interpolation=cv2.INTER_CUBIC)[..., ::-1].astype(np.float32)/255 - .5
    y = S.run(None, {S.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]; y = (y-y.min())/(y.max()-y.min()+1e-6)
    return cv2.resize(y, (m, m))[oy:oy+h, ox:ox+w]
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
F = cv2.imread(SHEET); h, w = F.shape[:2]
for nm, x in ((L, 0), (R, w // 2)): print(nm, cut(F[0:int(h * .80), x:x + w // 2], nm, 480, 1))

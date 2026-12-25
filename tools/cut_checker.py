# 市松模様（透明のつもりの白とグレー）が絵に焼きこまれたシートを切り抜く。
# 白とグレーが近くに両方ある所＝模様、と見て、ふちからつながる模様だけを背景にする
import sys, cv2, numpy as np
from PIL import Image
src, out, ncol, rows = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; names = sys.argv[5:]
F = cv2.imread(src); h, w = F.shape[:2]; cw = w // ncol; rows = [tuple(int(v) for v in r.split(':')) for r in rows.split(',')]
for k, nm in enumerate(names):
    y0, y1 = rows[k // ncol]; x0, x1 = (k % ncol) * cw, (k % ncol + 1) * cw; c = F[y0:y1, x0:x1]
    f = c.astype(int); neu = (f.max(2) - f.min(2)) < 14; L = f.mean(2)
    Wm = (neu & (L > 236)).astype(np.uint8); Gm = (neu & (L > 150) & (L < 205)).astype(np.uint8)
    K = np.ones((25, 25), np.uint8); chk = (Wm | Gm) & cv2.dilate(Wm, K) & cv2.dilate(Gm, K)
    chk = cv2.morphologyEx(chk, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(chk, 4); bg = np.zeros_like(chk)
    edge = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    jx = np.zeros(L.shape, bool); jx[:, 1:] = np.abs(np.diff(L, axis=1)) > 40; jy = np.zeros(L.shape, bool); jy[1:] = np.abs(np.diff(L, axis=0)) > 40; jump = (jx | jy) & neu
    for i in range(1, n):  # ふちにつながる模様と、中に閉じこめられた本物の模様（輪の内側など。ふちがくっきりした白黒の並び）
        if i in edge: bg[lab == i] = 1
        elif st[i, 4] > 120 and jump[lab == i].mean() > .04: bg[lab == i] = 1
    fg = 1 - bg; n, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8); big = 1 + int(np.argmax(st[1:, 4])); keep = np.zeros_like(fg)
    for i in range(1, n):
        x, y, ww, hh, ar = st[i]; side_ = x <= 1 or x + ww >= fg.shape[1] - 1  # となりの絵のはみ出しは捨てる
        if i == big or (ar > st[big, 4] * .01 and not (side_ and ar < st[big, 4] * .3)): keep[lab == i] = 1
    keep = cv2.morphologyEx(keep, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); a = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1.1)
    o = np.dstack([c[..., ::-1], (a * 255).astype(np.uint8)]); ys, xs = np.nonzero(o[..., 3] > 12); o = o[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    side = 480 if nm.startswith('boss') else 320; s = side / max(o.shape[:2]); o = cv2.resize(o, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4)
    Image.fromarray(o).save(f'{out}/{nm}.png'); print(nm, o.shape)

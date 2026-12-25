# 本当の透明を持つシートを、透明の塊ごとに切り出す。名札（下の横長の塊）は捨てる
import sys, cv2, numpy as np
from PIL import Image
src, out, ncol, rows = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]; names = sys.argv[5:]
F = np.array(Image.open(src).convert('RGBA')); h, w = F.shape[:2]; cw = w // ncol
rows = [tuple(int(v) for v in r.split(':')) for r in rows.split(',')]
for k, nm in enumerate(names):
    y0, y1 = rows[k // ncol]; x0, x1 = (k % ncol) * cw, (k % ncol + 1) * cw; c = F[y0:y1, x0:x1].copy()
    a = c[..., 3]; m = (a > 40).astype(np.uint8); n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    big = 1 + int(np.argmax(st[1:, 4])); keep = np.zeros_like(m)
    for i in range(1, n):
        if i == big or st[i, 4] > st[big, 4] * .004: keep[lab == i] = 1
    c[..., 3] = (a * cv2.dilate(keep, np.ones((5, 5), np.uint8))).astype(np.uint8)
    ys, xs = np.nonzero(c[..., 3] > 12); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    side = 480 if nm.startswith('boss') else 320; s = side / max(c.shape[:2])
    c = cv2.resize(c, None, fx=s, fy=s, interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LANCZOS4)
    Image.fromarray(c).save(f'{out}/{nm}.png'); print(nm, c.shape)

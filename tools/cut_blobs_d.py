# 透明のあるシートを、段ごとに大きな塊を左から順に切り出す（ます目にそろっていない並びでも使える）
import sys, cv2, numpy as np
from PIL import Image
src, out, rows = sys.argv[1], sys.argv[2], sys.argv[3]; names = sys.argv[4:]
F = np.array(Image.open(src).convert('RGBA')); rows = [tuple(int(v) for v in r.split(':')) for r in rows.split(',')]; k = 0
for y0, y1 in rows:
    a = (F[y0:y1, :, 3] > 40).astype(np.uint8); m = cv2.dilate(a, np.ones((int(__import__("os").environ.get("DIL","15")),)*2, np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    big = sorted([i for i in range(1, n) if st[i, 4] > 8000], key=lambda i: st[i, 0])
    for i in big:
        x, y, w, h, _ = st[i]; c = F[y0 + y:y0 + y + h, x:x + w].copy(); c[..., 3] = c[..., 3] * (lab[y:y + h, x:x + w] == i)
        ys, xs = np.nonzero(c[..., 3] > 12); c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; im = Image.fromarray(c); im.thumbnail((320, 320))
        im.save(f'{out}/{names[k]}.png'); print(names[k], im.size); k += 1

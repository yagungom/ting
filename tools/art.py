"""GPT 그림(PNG) → 게임용 webp. 시트는 흰 배경을 투명하게 지우고, 배경 그림은 그대로 줄임.
쓰는 법: python3 tools/art.py  (Pillow·numpy·scipy 필요)
"""
import glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def cut(path):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(np.int16)
    lo, hi = rgb.min(2), rgb.max(2)
    lab, _ = nd.label((lo > 238) & (hi - lo < 10))
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    # 가장자리 2px: 흰색이 섞인 만큼만 투명하게 하고 흰색을 빼 줌 (흰 테두리가 안 남게)
    band = nd.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.where(bg, 0.0, 1.0)
    core = nd.minimum_filter(lo, 7)
    a = np.clip((253 - lo) / np.maximum(253 - core, 1), 0, 1)
    alpha[band] = a[band]
    out = rgb.astype(np.float32)
    k = band & (alpha > 0.02)
    out[k] = np.clip((out[k] - 253 * (1 - alpha[k][:, None])) / alpha[k][:, None], 0, 255)
    out = np.dstack([out, alpha * 255]).round().astype(np.uint8)
    # 옆 칸으로 조금 넘어간 그림은 덩어리째 제 칸 가운데로 옮김 (게임은 칸을 똑같이 잘라 쓰므로)
    h, w = lo.shape
    lab, n = nd.label(alpha > 0.02)
    ch, cw = h // 2, w // 3
    owner = np.zeros(n + 1, int)
    for i, (y, x) in enumerate(nd.center_of_mass(alpha > 0.02, lab, range(1, n + 1)), 1):
        owner[i] = int(y // ch) * 3 + int(x // cw) + 1
    cells = owner[lab]
    sheet = np.zeros_like(out)
    for c in range(6):
        m = cells == c + 1
        ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
        y0, y1, x0, x1 = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
        assert y1 - y0 <= ch and x1 - x0 <= cw, f'{path} {c + 1}번 칸 그림이 칸보다 큼'
        dy, dx = (c // 3) * ch + (ch - (y1 - y0)) // 2, (c % 3) * cw + (cw - (x1 - x0)) // 2
        sheet[dy:dy + y1 - y0, dx:dx + x1 - x0] = np.where(m[y0:y1, x0:x1, None], out[y0:y1, x0:x1], 0)
    return Image.fromarray(sheet, 'RGBA')

for p in sorted(glob.glob('assets/*/*.png')):
    kind = p.split('/')[1]
    if kind == 'icon': continue
    im = Image.open(p).convert('RGB') if kind in ('space', 'land') else cut(p)
    q = p[:-3] + 'webp'
    im.save(q, quality=86, method=6)
    print(q, im.size)

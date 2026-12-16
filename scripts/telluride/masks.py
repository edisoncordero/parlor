# Segment the studio photos (flat gray background) into car silhouettes.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
SRC = sys.argv[1]; OUT = sys.argv[2]
VIEWS = {'left': 'IMG_9148', 'right': 'IMG_9152', 'front': 'IMG_9146', 'rear': 'IMG_9150'}
info = {}
for k, n in VIEWS.items():
    a = np.asarray(Image.open(f'{SRC}/{n}.jpg').convert('RGB')).astype(int)
    bg = np.median(a[:20].reshape(-1, 3), 0)
    d = np.abs(a - bg).max(2)
    m = d > 6
    m = ndi.binary_opening(m, iterations=2)
    lab, nl = ndi.label(m); sizes = ndi.sum(m, lab, range(1, nl + 1))
    m = lab == (1 + int(np.argmax(sizes)))
    m = ndi.binary_fill_holes(ndi.binary_closing(m, iterations=3))
    ys, xs = np.nonzero(m)
    info[k] = dict(file=n, bg=bg.tolist(), bbox=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())])
    Image.fromarray((m * 255).astype(np.uint8)).save(f'{OUT}/mask_{k}.png')
    # row profile: width of mask per row (for finding ground / shadow)
    w = m.sum(1); info[k]['rows'] = [int(v) for v in w]
json.dump(info, open(f'{OUT}/masks.json', 'w'))
for k, v in info.items(): print(k, v['bbox'])

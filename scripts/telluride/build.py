"""Build the 3D walkaround Telluride from the studio photos.

The body is the intersection of the car's own silhouettes (side profile,
front/rear cross-sections and a rounded plan), meshed with marching cubes.
The hood and liftgate are split off as separate parts so they can open.
The studio photos are cleaned (background in-painted) and exported with a
calibration so the viewer can project them back onto the mesh.

usage: python3 build.py <dir with IMG_*.jpg> <out dir>
"""
import sys, json, os
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as ndi
from skimage import measure
import trimesh

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# ---------------------------------------------------------------- calibration
# Side photo IMG_9148 (front of the car on the right = car's right side, +z).
L = 5.07                       # overall length (m)
PX0, PX1 = 125.0, 1160.0       # rear / front extremes in px
S = L / (PX1 - PX0)            # metres per px in the side photos
CX = (PX0 + PX1) / 2           # px of x = 0
GY = 472.0                     # ground line px
W = 1.99                       # body width without mirrors (m)
H = (GY - 100) * S             # roof height (m) ≈ 1.82

def sx(px): return (px - CX) * S
def sy(py): return (GY - py) * S

# Side profile (px, IMG_9148). Roof / hood come from the photo's mask; the
# lower body, arches and bumpers are traced by hand (the tyres and drop
# shadow are too close to the backdrop colour to segment).

REAR_WC, FRONT_WC, WC_Y = 350.0, 990.0, 395.0
ARCH_R, TYRE_R = 95.0, 80.0

def side_polygon():
    top = []
    m = SIDE_MASK
    for px in range(190, 1121, 5):
        col = m[:, px - 2:px + 3].any(1)
        ys = np.nonzero(col[60:300])[0]
        top.append((px, 60 + ys[0] if len(ys) else 120))
    tops = np.array(top, float)
    tops[:, 1] = ndi.median_filter(tops[:, 1], 5)
    pts = [(150, 196), (160, 160), (172, 136)] + [tuple(p) for p in tops] + [(1130, 252), (1142, 266), (1150, 320), (1157, 360), (1160, 398), (1150, 410), (1085, 412)]
    # front arch (front to back)
    for a in np.linspace(0, np.pi, 28):
        pts.append((FRONT_WC + ARCH_R * np.cos(a), WC_Y - ARCH_R * np.sin(a) + 10))
    pts += [(880, 412), (455, 412)]
    for a in np.linspace(0, np.pi, 28):
        pts.append((REAR_WC + ARCH_R * np.cos(a), WC_Y - ARCH_R * np.sin(a) + 10))
    pts += [(250, 405), (150, 402), (130, 380), (128, 330), (131, 260), (138, 225)]
    return np.array(pts)

# Cross-sections: (height m, half-width m) from the front and rear photos.
def section(rows, gy, top, half0, glass_fix):
    out = []
    for py, hp in rows:
        h = (gy - py) / (gy - top) * H
        hw = hp / half0 * W / 2
        if h > 1.12: hw = min(W / 2, hw / glass_fix)   # far-away roof looks narrow
        out.append((h, hw))
    return np.array(sorted(out))

FRONT_ROWS = [(470, 236), (400, 240), (330, 244), (260, 242), (225, 238), (212, 228), (200, 196), (160, 183), (130, 171), (116, 160), (110, 142)]
REAR_ROWS = [(470, 228), (400, 232), (330, 234), (250, 232), (215, 226), (200, 212), (150, 204), (100, 194), (88, 178)]

def main():
    global SIDE_MASK
    SIDE_MASK = np.asarray(Image.open(f'{WORK}/mask_left.png')) > 0
    poly = side_polygon()
    front = section(FRONT_ROWS, 470, 110, 240, 0.9)
    rear = section(REAR_ROWS, 470, 88, 232, 0.92)

    # ------------------------------------------------------------ voxels
    R = 0.011
    xs = np.arange(-L / 2 - 0.05, L / 2 + 0.05, R)
    ys = np.arange(-0.04, H + 0.06, R)
    zs = np.arange(-W / 2 - 0.05, W / 2 + 0.05, R)
    # side silhouette raster (x, y)
    from skimage.draw import polygon as rpoly
    side = np.zeros((len(xs), len(ys)), bool)
    rr, cc = rpoly((sx(poly[:, 0]) - xs[0]) / R, (sy(poly[:, 1]) - ys[0]) / R, side.shape)
    side[rr, cc] = True
    # half-width per (x, y): blend front and rear sections along the car
    fw = np.interp(ys, front[:, 0], front[:, 1])
    rw = np.interp(ys, rear[:, 0], rear[:, 1])
    t = np.clip((xs + L / 2) / L, 0, 1)                  # 0 rear → 1 front
    t = t * t * (3 - 2 * t)
    t = np.clip((t - 0.25) / 0.5, 0, 1)
    half = rw[None, :] * (1 - t[:, None]) + fw[None, :] * t[:, None]
    # plan rounding: rounded corners at both ends
    def corner(x, rad, end):
        d = np.clip(rad - (end - np.abs(x)), 0, None)
        return rad - np.sqrt(np.clip(rad ** 2 - d ** 2, 0, None))
    xf = xs.copy()
    inset = np.where(xf > 0, corner(xf, 0.34, L / 2), corner(xf, 0.24, L / 2))
    half = np.clip(half - inset[:, None], 0, None)
    occ = side[:, :, None] & (np.abs(zs)[None, None, :] <= half[:, :, None])
    print('voxels', occ.shape, occ.sum())
    f = ndi.gaussian_filter(occ.astype(np.float32), 2.0)
    verts, faces, normals, _ = measure.marching_cubes(f, 0.5, spacing=(R, R, R))
    verts += np.array([xs[0], ys[0], zs[0]])
    mesh = trimesh.Trimesh(verts, faces, process=True)
    trimesh.smoothing.filter_taubin(mesh, iterations=40)
    print('mc faces', len(mesh.faces))
    import fast_simplification
    v2, f2 = fast_simplification.simplify(mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32), target_reduction=0.86)
    mesh = trimesh.Trimesh(v2, f2, process=True)
    print('simplified faces', len(mesh.faces), 'bounds', np.round(mesh.bounds, 3).tolist(), 'volume', round(float(mesh.volume), 3))
    if mesh.volume < 0: mesh.invert()

    # ------------------------------------------------------------ opening panels
    # The hood and liftgate are cut out in the shader (pixel-clean shut lines),
    # so we only export the regions, hinges and bounds here.
    v = mesh.vertices
    x_cowl, x_hood = sx(885), sx(1121)
    m = SIDE_MASK
    tpx = np.arange(160, 1150)
    tpy = ndi.median_filter(np.array([60 + np.argmax(m[60:300, x - 2:x + 3].any(1)) for x in tpx], float), 9)
    top_y = lambda x: np.interp(x, sx(tpx), sy(tpy))
    hx = np.linspace(x_cowl, x_hood, 12)
    hood_cut = np.polyfit(hx, top_y(hx) - 0.07, 2)          # y_cut(x) = a x^2 + b x + c
    hood_z = W / 2 - 0.08
    x_back = sx(PX0) + 0.30
    gate_y = [sy(352), sy(130)]
    gate_z = W / 2 - 0.13
    inh = (v[:, 0] > x_cowl) & (v[:, 0] < x_hood) & (np.abs(v[:, 2]) < hood_z) & (v[:, 1] > np.polyval(hood_cut, v[:, 0]))
    ing = (v[:, 0] < x_back) & (v[:, 1] > gate_y[0]) & (v[:, 1] < gate_y[1]) & (np.abs(v[:, 2]) < gate_z)
    hb = np.array([v[inh].min(0), v[inh].max(0)]); gb = np.array([v[ing].min(0), v[ing].max(0)])
    print('hood verts', inh.sum(), 'gate verts', ing.sum())
    top_gate = v[ing][np.argmax(v[ing][:, 1])]
    rig = {
        'hood': {'x': [x_cowl, x_hood], 'z': hood_z, 'cut': hood_cut.tolist()},
        'gate': {'x': x_back, 'y': gate_y, 'z': gate_z},
        'hoodHinge': [x_cowl + 0.02, float(top_y(x_cowl)) - 0.02, 0],
        'gateHinge': [float(top_gate[0]) + 0.10, float(top_gate[1]) + 0.04, 0],
        'hoodBounds': hb.tolist(), 'gateBounds': gb.tolist(),
    }
    # compact mesh: positions in millimetres (int16), indices (uint16 when they fit)
    import base64
    assert len(v) < 65536, len(v)
    pos = np.round(v * 1000).astype('<i2'); idx = mesh.faces.astype('<u2')
    json.dump({'unit': 0.001, 'count': int(len(v)), 'pos': base64.b64encode(pos.tobytes()).decode(), 'idx': base64.b64encode(idx.tobytes()).decode()},
              open(f'{OUT}/telluride-mesh.json', 'w'), separators=(',', ':'))
    if os.path.exists(f'{OUT}/telluride.glb'): os.remove(f'{OUT}/telluride.glb')
    return rig

# ---------------------------------------------------------------- textures
def clean(name, bbox, bgtol=6, size=None, poly=None):
    """Crop a studio photo and in-paint the flat backdrop with car colours."""
    im = np.asarray(Image.open(f'{SRC}/{name}.jpg').convert('RGB')).astype(np.float32)
    bg = np.median(im[:20].reshape(-1, 3), 0)
    m = np.abs(im - bg).max(2) > bgtol
    m = ndi.binary_opening(m, iterations=1)
    lab, nl = ndi.label(m); sizes = ndi.sum(m, lab, range(1, nl + 1))
    m = ndi.binary_fill_holes(lab == 1 + int(np.argmax(sizes)))
    if poly is not None:   # the traced outline is trusted as car
        from skimage.draw import polygon as rpoly
        rr, cc = rpoly(poly[:, 1], poly[:, 0], m.shape)
        inner = np.zeros_like(m); inner[rr, cc] = True
        m = m | ndi.binary_erosion(inner, iterations=3)
    x0, y0, x1, y1 = bbox
    im, m = im[y0:y1, x0:x1], m[y0:y1, x0:x1].astype(np.float32)
    out = im.copy(); known = m.copy()
    for sig in (2, 4, 8, 16, 32, 64):
        num = ndi.gaussian_filter(im * known[..., None], (sig, sig, 0))
        den = ndi.gaussian_filter(known, sig)[..., None]
        fill = num / np.maximum(den, 1e-4)
        holes = (known < 0.5)[..., None] & (den > 0.02)
        out = np.where(holes, fill, out); im = out
        known = np.maximum(known, (den[..., 0] > 0.02).astype(np.float32))
    dist = ndi.distance_transform_edt(m < 0.5)
    k = np.clip((dist - 2) / 10, 0, 1)[..., None]
    out = out * (1 - k) + np.array([10, 10, 14], np.float32) * k
    img = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
    if size: img = img.resize(size, Image.LANCZOS)
    return img

def photo(name, box, size, out, q=84):
    im = ImageOps.exif_transpose(Image.open(f'{SRC}/{name}.jpg')).convert('RGB')
    w, h = im.size
    im = im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))
    im.thumbnail(size, Image.LANCZOS)
    im.save(f'{OUT}/{out}', quality=q, optimize=True, progressive=True)

if __name__ == '__main__':
    WORK = sys.argv[3]
    rig = main()
    # projection textures, each with a linear map world→uv
    views = {}
    def save(key, name, bbox, umap, vmap, poly=None):
        img = clean(name, bbox, poly=poly)
        img.save(f'{OUT}/{key}.jpg', quality=88, optimize=True, progressive=True)
        x0, y0, x1, y1 = bbox
        # u = (px - x0)/(x1-x0); px = a*coord + b → u = (a*coord + b - x0)/(x1-x0)
        a, b = umap; c, d = vmap
        views[key] = {'u': [a / (x1 - x0), (b - x0) / (x1 - x0)], 'v': [c / (y1 - y0), (d - y0) / (y1 - y0)]}
    # side right (+z): px = CX + x/S ; py = GY - y/S   (v measured from top)
    sp = side_polygon()
    save('side_r', 'IMG_9148', (100, 80, 1190, 480), (1 / S, CX), (-1 / S, GY), sp)
    save('side_l', 'IMG_9152', (90, 80, 1180, 480), (-1 / S, 640.0), (-1 / S, GY), np.c_[640 + CX - sp[:, 0], sp[:, 1]])
    # front: px = 640 - z * 240/(W/2); py = 470 - y*360/H
    save('front', 'IMG_9146', (380, 90, 900, 480), (-240 / (W / 2), 640.0), (-360 / H, 470.0))
    save('rear', 'IMG_9150', (385, 70, 900, 480), (232 / (W / 2), 642.0), (-382 / H, 470.0))
    # wheel faces cropped from the side photos (circle around the hub)
    for key, name, cx in (('wheel_r', 'IMG_9148', FRONT_WC), ('wheel_l', 'IMG_9152', 290.0)):
        im = Image.open(f'{SRC}/{name}.jpg').convert('RGB')
        r = TYRE_R + 2
        im.crop((int(cx - r), int(WC_Y - r), int(cx + r), int(WC_Y + r))).resize((256, 256), Image.LANCZOS).save(f'{OUT}/{key}.jpg', quality=88)
    # real photos of this unit
    photo('IMG_9155', (0.0, 0.33, 1.0, 0.78), (1400, 1000), 'engine.jpg')
    photo('IMG_9164', (0.0, 0.25, 1.0, 1.0), (1400, 1100), 'cargo.jpg')
    photo('IMG_9154', (0, 0.1, 1, 0.85), (1100, 1100), 'p-hood.jpg')
    photo('IMG_9163', (0, 0.12, 1, 0.92), (1100, 1100), 'p-liftgate.jpg')
    photo('IMG_9156', (0, 0.05, 1, 0.95), (1100, 1100), 'p-door.jpg')
    photo('IMG_9157', (0, 0.1, 1, 0.9), (1100, 1100), 'p-doorpanel.jpg')
    photo('IMG_9158', (0, 0.0, 1, 0.85), (1100, 1100), 'p-cockpit.jpg')
    photo('IMG_9159', (0, 0.0, 1, 0.85), (1100, 1100), 'p-console.jpg')
    photo('IMG_9160', (0, 0.05, 1, 0.95), (1100, 1100), 'p-cabin.jpg')
    photo('IMG_9161', (0, 0.05, 1, 0.95), (1100, 1100), 'p-row3.jpg')
    photo('IMG_9162', (0, 0.05, 1, 0.95), (1100, 1100), 'p-row2.jpg')
    photo('IMG_9147', (0.05, 0.05, 0.98, 0.95), (1200, 700), 'p-front34.jpg')
    rig.update({'L': L, 'W': W, 'H': H, 'S': S, 'views': views,
                'wheels': {'r': TYRE_R * S, 'y': (GY - WC_Y) * S, 'xf': sx(FRONT_WC), 'xr': sx(REAR_WC)},
                'mirror': [sx(815), sy(205)]})
    json.dump(rig, open(f'{OUT}/rig.json', 'w'), indent=1)
    print(json.dumps({k: rig[k] for k in ('hoodHinge', 'gateHinge', 'wheels', 'H')}, indent=1))

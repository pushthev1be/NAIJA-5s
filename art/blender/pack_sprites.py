"""Raw Blender passes -> indexed sprite atlases in public/sprites/retro/.
Lossless WebP. Atlas pixels hold data, not colour: R = part index * 12, G = shade band * 80 (0 dark, 1 mid, 2 light).
Each animation is one strip trimmed to the space it uses; the JSON lists [x, y, frames, w, h, feet x, feet y].
Sheets are numbered build * 14 + hair. Every sheet of a set shares one layout. style-<name> sets (one star's way of running, numbered by hair) share styles.json.
  python art/blender/pack_sprites.py [small hero card coach styles style-dart entry kid face] [--only walk,chop]   # --only: fresh renders of these, the rest from the current atlas"""
import sys, os, json, glob
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('SPRITE_OUT') or os.path.join(HERE, '..', '..', 'public', 'sprites', 'retro')
os.makedirs(OUT, exist_ok=True)
OUTLINE = 17
from keeper import SIDEWAYS, FEET
from styles import BUILD
WIDE, NARROW = ('dive', 'divelow', 'getup', 'gkrise', 'gather', 'lunge', 'gkthrow', 'gkpunt', 'slide', 'flip', 'knees', 'scissors', 'trip', 'rise', 'buckle', 'wrongfoot', 'palm', 'smother', 'hurdle', 'blast', 'blastL', 'curl', 'curlL', 'trivela', 'trivelaL', 'placed', 'placedL', 'poke', 'pokeL', 'knuckle', 'knuckleL', 'dip', 'dipL', 'skim', 'skimL', 'stride', 'strideL', 'skip', 'skipL', 'loop', 'loopL', 'snap', 'snapL', 'kick', 'kickL', 'chop', 'chopL', 'pluck', 'heelflick', 'takespin', 'takeout'), .6
CELL = {'small': (104, 88, 66), 'hero': (200, 176, 142), 'card': (88, 88, 120), 'coach': (88, 88, 120), 'entry': (200, 176, 142), 'kid': (112, 112, 100), 'face': (288, 232, 806)}    # w, h, feet; keep in step with footballer.py
L = (40, 145, 250)
LUT = np.digitize(np.arange(256), [92, 197]).astype(np.uint8)          # channel value -> nearest of the three levels
WEIGHT = np.ones(17); WEIGHT[9] = 2.4; WEIGHT[4] = 1.5; WEIGHT[10] = 1.3     # keep eyes, trim, number readable
def save(a, path): Image.fromarray(a[..., :3]).save(path, lossless=True, quality=100, method=6)      # empty = 0, 0, 0
def load(path):
    a = np.array(Image.open(path).convert('RGB')); return np.dstack([a, np.where(a[..., 0] > 0, 255, 0).astype(np.uint8)])
# The people round the pitch only ever do these. On their own small sheets, the menus need nothing else.
CROWD = dict(sheets=[14, 15, 16, 17, 20, 21, 0, 31], anims='idle_front idle_back idle_side cheer_front cheer_side clap_front photo_front drum_front sad_front sad_side point_side'.split())
def crowd():
    small = json.load(open(f'{OUT}/small.json'))['anims']; meta, y = {}, 0; W = max(small[a][2] * small[a][3] for a in CROWD['anims'])
    for a in CROWD['anims']: m = small[a]; meta[a] = [0, y, *m[2:]]; y += m[4]
    for s in CROWD['sheets']:
        src = load(f'{OUT}/small-{s}.webp'); out = np.zeros((y, W, 4), np.uint8)
        for a, (_, ty, n, w, h, *_) in meta.items(): sx, sy = small[a][:2]; out[ty:ty + h, :n * w] = src[sy:sy + h, sx:sx + n * w]
        save(out, f'{OUT}/crowd-{s}.webp')
    json.dump(dict(anims=meta), open(f'{OUT}/crowd.json', 'w'), separators=(',', ':')); print('crowd', len(CROWD['sheets']), 'sheets', W, 'x', y)
def frames(job):
    path, w, h, SS, LO, HI = job                                       # one strip of n cells
    a = np.array(Image.open(path).convert('RGBA')); s = np.array(Image.open(path.replace('_id.', '_sh.')).convert('L')).astype(np.float32)
    n = a.shape[1] // (w * SS); w *= n
    q = LUT[a[..., :3]]; part = q[..., 0] + 3 * q[..., 1] + 9 * q[..., 2]; part[part > 16] = 0
    part[a[..., 3] < 128] = 0
    b = part.reshape(h, SS, w, SS).swapaxes(1, 2).reshape(h, w, -1); sb = s.reshape(h, SS, w, SS).swapaxes(1, 2).reshape(h, w, -1)
    cnt = np.stack([(b == i).sum(-1) for i in range(17)], -1)
    solid = cnt[..., 1:].sum(-1) >= SS * SS * .44
    score = cnt * WEIGHT; score[..., 0] = 0
    win = np.where(solid, score.argmax(-1), 0)
    m = b == win[..., None]; lum = (sb * m).sum(-1) / np.maximum(1, m.sum(-1))
    band = np.where(lum < LO, 0, np.where(lum < HI, 1, 2))
    cut = win.reshape(h, n, w // n); edge = cut[:, :, [0, -1]].any() or cut[0].any()
    if edge and '/card/' not in path and '/coach/' not in path and '/face/' not in path: print('touches its cell edge:', path)
    p = np.pad(win, 1); near = (p[:-2, 1:-1] > 0) | (p[2:, 1:-1] > 0) | (p[1:-1, :-2] > 0) | (p[1:-1, 2:] > 0)
    win = np.where((win == 0) & near, OUTLINE, win)
    out = np.zeros((h, w, 4), np.uint8); out[..., 0] = win * 12; out[..., 1] = band * 80; out[..., 3] = (win > 0) * 255
    return out
def pack(name, only=None):
    style, name0 = name.startswith('style-'), name; name = 'small' if style else name; w, h, foot = CELL[name]; root = f"{os.environ.get('RAW_DIR') or HERE + '/raw'}/{name0}"; sheets = sorted(map(int, os.listdir(root)))
    old = json.load(open(f'{OUT}/{name}.json'))['anims'] if only and not style else {}
    smp = np.concatenate([(lambda s: s[..., 0][s[..., 1] > 128])(np.array(Image.open(f).convert('LA'))) for f in glob.glob(f'{root}/{sheets[0]}/' + ('idle_*_sh.png' if name in ('small', 'hero', 'card', 'coach') else '*front_sh.png'))])
    lo, hi = np.percentile(smp, [30, 80]); anims = sorted(os.path.basename(f)[:-7] for f in glob.glob(f'{root}/{sheets[0]}/*_id.png'))
    if only: anims = [a for a in anims if a.split('_')[0] in only]; have = [load(f'{OUT}/{name}-{s}.webp') for s in sheets]
    ss = 4 if name == 'small' else 3; width = lambda a: w if a.split('_')[0] in WIDE or foot > h or name == 'kid' else int(w * NARROW / 2) * 2
    done = iter(pool.map(frames, [(f'{root}/{s}/{a}_id.png', width(a), h, ss, lo, hi) for a in anims for s in sheets], 8)); meta, strips = {}, {}
    for a in anims:
        cw = width(a); cells = [(lambda f: f.reshape(h, -1, cw, 4).swapaxes(0, 1))(next(done)) for _ in sheets]
        used = np.any([c[..., 3].any(0) for c in cells], 0); ys, xs = np.where(used.any(1))[0], np.where(used.any(0))[0]
        x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
        strips[a] = [np.concatenate(list(c[:, y0:y1, x0:x1]), 1) for c in cells]
        meta[a] = [0, 0, len(cells[0]), int(x1 - x0), int(y1 - y0), int(cw // 2 - x0), int((FEET[a.split('_')[1]] if name == 'small' and a.split('_')[0] in SIDEWAYS else foot) - y0)]
    gone = {f'{a}_side' for a in SIDEWAYS} if name == 'small' else set()      # no longer drawn
    for a in set(old) - set(meta) - gone: x, y, n, fw, fh, *_ = meta[a] = old[a]; strips[a] = [o[y:y + fh, x:x + n * fw].copy() for o in have]; meta[a] = [0, 0, *old[a][2:]]
    anims = list(meta)
    W = max(max(m[2] * m[3] for m in meta.values()), 1024 if len(anims) > 1 else 0); x = y = row = 0
    for a in sorted(anims, key=lambda a: -meta[a][4]):             # shelves, tallest first
        m = meta[a]; sw = m[2] * m[3]
        if x + sw > W: x, y, row = 0, y + row, 0
        m[0], m[1] = x, y; x += sw; row = max(row, m[4])
    for i, s in enumerate(sheets):
        sheet = np.zeros((y + row, W, 4), np.uint8)
        for a, (sx, sy, n, fw, fh, *_) in meta.items(): sheet[sy:sy + fh, sx:sx + n * fw] = strips[a][i]
        sheets[i] = (sheet, f'{OUT}/{name0}-{s}.webp')
    pool.starmap(save, sheets, 1); sheets = [None] * len(sheets)
    if style:
        base = json.load(open(f'{OUT}/small.json'))['anims']; assert all(base[a][2] == m[2] for a, m in meta.items()), 'a style must keep the frame counts of the ordinary gaits'
        f = f'{OUT}/styles.json'; have = json.load(open(f)) if os.path.exists(f) else {}; json.dump(have | {name0[6:]: meta}, open(f, 'w'), separators=(',', ':'))
    else: json.dump(dict(anims=meta), open(f'{OUT}/{name}.json', 'w'), separators=(',', ':'))
    if name0 == 'small': crowd()
    print(name0, len(sheets), 'sheets', W, 'x', y + row, sum(m[2] for m in meta.values()), 'frames')

if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(6) as pool:
        args = sys.argv[1:]; only = args.pop(args.index('--only') + 1).split(',') if '--only' in args else None
        for name in [a for a in args if a != '--only'] or ['small', 'hero', 'card', 'coach', 'styles', 'entry', 'kid', 'face']:
            for n in ['style-' + k for k in BUILD] if name == 'styles' else [name]: pack(n, only)

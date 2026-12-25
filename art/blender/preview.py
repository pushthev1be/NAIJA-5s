"""Painted contact sheet of some animations: python preview.py small 8,0,16 idle_side,run_side out.png [scale] [every]
Sheets are numbered build * 14 + hair. SPRITE_OUT overrides the atlas folder."""
import sys, json, os, numpy as np
from PIL import Image
D = os.environ.get('SPRITE_OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'sprites', 'retro')
n, sheets, names, out = sys.argv[1:5]; sc = int(sys.argv[5]) if len(sys.argv) > 5 else 2; step = int(sys.argv[6]) if len(sys.argv) > 6 else 1
C = ['', '#8a5530', '#1c120e', '#16a34a', '#f4f4f0', '#ffffff', '#16a34a', '#20222e', '#8a5530', '#0c0a10', '#ffffff', '#8a5530', '#8a5530', '#2a2e3c' if n == 'small' else '#f4f4f0', '#f2c033', '#8a5530', '#1c120e', '#10131c']
pal = np.array([[int(c[i:i + 2], 16) if c else 0 for i in (1, 3, 5)] for c in C]); meta = json.load(open(f'{D}/{n}.json'))['anims']; rows = []
for s in sheets.split(','):
    a = np.array(Image.open(f'{D}/{n}-{s}.webp').convert('RGB')); f = np.array([.68, 1, 1.22])[a[..., 1] // 80]
    rgb = np.clip(pal[a[..., 0] // 12] * f[..., None], 0, 255); rgb[a[..., 0] == 0] = (58, 140, 60)
    for k in names.split(','):
        x, y, c, w, h, *_ = meta[k]; rows.append(np.concatenate([rgb[y:y + h, x + i * w:x + i * w + w] for i in range(0, c, step)], 1))
W = max(r.shape[1] for r in rows); im = np.concatenate([np.pad(r, ((3, 3), (0, W - r.shape[1]), (0, 0)), constant_values=60) for r in rows])
im = Image.fromarray(im.astype(np.uint8)); im.resize((im.width * sc, im.height * sc), 0).save(out)

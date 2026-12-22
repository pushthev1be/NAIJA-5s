// ═══════════════════════════════════════════════════════════════════════════
//  NAIJA 5S — RETRO PIXEL ART LAYER
//  Player sprites are rendered from one Blender rig (art/blender). The atlas PNGs
//  hold part numbers and shade bands, not colours, so any kit is painted on here.
//  Everything draws at 1 unit = 1 art pixel; index.html scales the result up.
// ═══════════════════════════════════════════════════════════════════════════
import { PITCH } from './game.config.js';

const { x: PX, y: PY, w: PW, h: PH, midX: MX, midY: MY, goalHeight: GH, goalDepth: GD } = PITCH;
export const INK = '#10131c';
// The drawn world is much bigger than the 800x480 pitch area: phones scroll past the goals to keep play clear of the thumbs.
export const WORLD = { x0: -304, y0: -100, x1: PX + PW + 332, y1: PY + PH + 102 };
const TX0 = -26, TX1 = PX + PW + 54, TY1 = PY + PH + 44, SEEN0 = -72, SEEN1 = PX + PW + 100;   // turf edges; how far the desktop camera looks
const along = x => Math.round(PX + (x - 28) * PW / 744);   // spreads touchline people over the pitch length

const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const lum = h => { const [r, g, b] = rgb(h); return (r * 3 + g * 6 + b) / 2550; };
export const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h ^ h >>> 9) >>> 0; };
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ── ATLASES ───────────────────────────────────────────────────────────────────
const atlas = {};
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + src)); i.src = src; });
export async function loadArt() {
  await Promise.all(['small', 'hero', 'card', 'coach'].map(async n => {
    const meta = await (await fetch(`./sprites/retro/${n}.json`)).json();
    meta.sheets = await Promise.all(Array.from({ length: { card: HEADS, coach: STAFF }[n] ?? HEADS * 3 }, async (_, h) => {
      const img = await loadImage(`./sprites/retro/${n}-${h}.png`);
      const g = mkCanvas(img.width, img.height).getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0); return g;
    }));
    atlas[n] = meta;
  }));
  try { await Promise.race([document.fonts.load(`8px 'Press Start 2P'`), new Promise(r => setTimeout(r, 3000))]); } catch { /* falls back to monospace */ }
}

// ── LOOKS: who wears what ─────────────────────────────────────────────────────
const SKIN = [.66, .78, .88, .96, 1.04, 1.16];
const HAIR = ['#17110f', '#17110f', '#221611', '#17110f', '#2c1a10', '#17110f', '#3a2012', '#17110f', '#c9952f', '#17110f', '#8a3a1c', '#17110f'];
const HEADS = 8, STAFF = 7;       // player hairstyles and coach characters in the atlases
const scale = (h, f) => '#' + rgb(h).map(v => Math.min(255, Math.round(v * f)).toString(16).padStart(2, '0')).join('');
const make = (hair, parts, build = 1) => ({ hair, parts, build, key: hair + '/' + build + parts.join('') });
// Part order matches PARTS in art/blender/footballer.py; the last entry is the outline.
function look(hair, o) {
  const legs = o.legs ?? o.skin;
  return make(hair, [o.skin, o.hairCol, o.shirt, o.trim, o.shorts, o.sock, o.boot ?? '#20232f', o.hand ?? o.skin, '#0c0a10', o.number ?? o.trim, legs, o.arm ?? o.skin, '#2b3040', o.glass ?? '#f2c033', o.beard ?? o.skin, o.band ?? o.hairCol, INK], o.build);   // no beard = skin, no band = hair
}
// Height odds by position, in tenths: compact, standard (the rest are tall). Keepers and centre-backs are the big ones.
const FRAME = { gk: [0, 2], cb: [0, 4], st: [2, 6], lb: [4, 9], rb: [4, 9], lw: [6, 9], rw: [6, 9], cm: [3, 8], lcm: [4, 9], rcm: [4, 9] };
/** Height in cm and body build (0 compact, 1 standard, 2 tall). The same player always gets the same body. */
export function physique(p) {
  const h = hash('body' + String(p.name).toUpperCase()), [a, b] = FRAME[p.natural ?? p.role] ?? [3, 8], k = h % 10, build = k < a ? 0 : k < b ? 1 : 2;
  return { build, cm: [167, 176, 187][build] + (h >>> 5) % 9 };
}
const lookCache = new Map();
export function playerLook(p, col) {
  const id = [p.name, p.team, p.face ?? p.role, p.natural, col.shirt, col.gkShirt, col.shorts, col.skin].join();
  if (!lookCache.has(id)) {
    const h = hash(String(p.name).toUpperCase() + (p.face ?? p.role)), gk = p.role === 'gk', shirt = gk ? col.gkShirt ?? col.shirt : col.shirt;
    const trim = Math.abs(lum(col.shorts) - lum(shirt)) > .22 ? col.shorts : lum(shirt) > .5 ? '#1c1917' : '#f4f1e4';
    const hairCol = HAIR[(h >>> 6) % 12], black = '#17110f';
    lookCache.set(id, look(h % HEADS, { build: physique(p).build, skin: scale(col.skin, SKIN[(h >>> 3) % 6]), hairCol, beard: (h >>> 12) % 5 < 2 ? black : null, band: [null, null, trim, '#f4f1e4', shirt, black][(h >>> 15) % 6], shirt, trim, shorts: gk ? '#20232f' : col.shorts, sock: shirt,
      hand: gk ? col.gloves ?? '#ffffff' : null, arm: gk ? shirt : null, boot: ['#20232f', '#20232f', '#e8e8e8', '#ff5a36'][(h >>> 9) % 4] }));
  }
  return lookCache.get(id);
}
export const wearsSuit = who => who === 1 || who === 2 || who === 4;
/** One of seven staff characters; the same name always gets the same colours. */
export function coachLook(name, who, col) {
  const h = hash(name), suited = wearsSuit(who), jacket = suited ? ['#33406b', '#4a4a55', '#5b3a30'][h % 3] : [col.shirt, '#20232f', '#d9592b'][h % 3];
  const hairCol = who === 6 || who === 2 ? ['#b9b6ae', '#8b8b90'][(h >>> 4) % 2] : '#17110f', beard = who === 1 && (h >>> 6) & 1 ? null : who === 6 ? '#d8d2c4' : hairCol;
  return look(who, { skin: scale(col.skin, SKIN[(h >>> 3) % 6]), hairCol, beard, band: [col.shirt, '#b3262e', '#1d4ed8', col.shirt, '#b3262e', ['#14625a', '#6d3a8c', '#1d3f8a'][h % 3], null][who], shirt: jacket, trim: '#f4f1e4', shorts: '#232838', sock: scale(jacket, .72), legs: '#232838', arm: jacket, number: '#f4f1e4', glass: '#20232f' });
}
const suit = (shirt, i) => look(0, { skin: ['#7a4a28', '#8f5a34'][i], hairCol: i ? '#8b8b90' : '#17110f', shirt, trim: '#f4f1e4', shorts: '#232838', sock: '#232838', legs: '#232838', arm: shirt });

// Recoloured strip of one animation, painted once per look.
const strips = new Map();
function strip(set, lk, anim) {
  const key = set + anim + lk.key; let s = strips.get(key);
  if (s) return s;
  if (strips.size > 1500) strips.clear();
  const A = atlas[set], [sx, sy, n, w, h, ox, oy] = A.anims[anim], src = A.sheets[set === 'small' || set === 'hero' ? lk.build * HEADS + lk.hair : lk.hair];
  s = mkCanvas(w * n, h); const g = s.getContext('2d');
  const pal = lk.parts.map((c, i) => { const [r, gr, b] = rgb(set !== 'small' && i === 12 ? '#f4f4f0' : c);   // hero slot 12 = eye whites
    return i === lk.parts.length - 1 ? [[r, gr, b], [r, gr, b], [r, gr, b]]
    : [[r * .68, gr * .68, b * .76 + 6], [r, gr, b], [r * 1.16 + 10, gr * 1.16 + 10, b * 1.12 + 8]]; });
  const d = src.getImageData(sx, sy, w * n, h), q = d.data;
  for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const c = pal[Math.round(q[k] / 12) - 1][Math.round(q[k + 1] / 80)]; q[k] = c[0]; q[k + 1] = c[1]; q[k + 2] = c[2]; }
  g.putImageData(d, 0, 0);
  strips.set(key, s); return Object.assign(s, { n, w, h, ox, oy });
}
export const frameCount = (set, anim) => atlas[set].anims[anim][2];
/** Draw one frame with its feet at (x, y). */
export function sprite(g, set, lk, anim, frame, x, y, flip = false, alpha = 1, lean = 0) {
  const s = strip(set, lk, anim), f = ((Math.floor(frame) % s.n) + s.n) % s.n;
  x = Math.round(x); y = Math.round(y);
  g.globalAlpha = alpha;
  if (lean) {                                                    // tip the body: each band up from the feet slides one pixel further
    const n = Math.abs(lean) + 1, band = Math.ceil(s.oy / n), dir = Math.sign(lean);
    g.save(); g.translate(x, y - s.oy); if (flip) g.scale(-1, 1);
    for (let i = 0; i < n; i++) { const top = i * band, h = i === n - 1 ? s.h - top : band; if (h > 0) g.drawImage(s, f * s.w, top, s.w, h, -s.ox + (n - 1 - i) * dir * (flip ? -1 : 1), top, s.w, h); }
    g.restore();
  } else if (flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(s, f * s.w, 0, s.w, s.h, -s.ox, y - s.oy, s.w, s.h); g.restore(); }
  else g.drawImage(s, f * s.w, 0, s.w, s.h, x - s.ox, y - s.oy, s.w, s.h);
  g.globalAlpha = 1;
}

// ── PIXEL PRIMITIVES ──────────────────────────────────────────────────────────
export function ellipse(g, x, y, rx, ry, col) {
  g.fillStyle = col; x = Math.round(x); y = Math.round(y);
  for (let j = -Math.floor(ry); j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + .5)) ** 2))); if (w) g.fillRect(x - w, y + j, w * 2, 1); }
}
export function ring(g, x, y, r, col, thick = 1) {
  g.fillStyle = col; const n = Math.max(8, Math.ceil(r * 6.3)); let last = '';
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r), k = px + ',' + py; if (k !== last) g.fillRect(px, py, thick, thick); last = k; }
}
function line(g, x0, y0, x1, y1, w = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w);
}
const words = new Map();
/** Hard-edged pixel text. (x, y) is the top of the letters. */
export function text(g, str, x, y, col = '#fff', { align = 'center', out = INK, size = 1 } = {}) {
  str = String(str).replace(/[—–•·]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7E]/g, '').trim();
  if (!str) return 0;
  const key = str + col + out; let c = words.get(key);
  if (!c) {
    if (words.size > 500) words.clear();
    const w = str.length * 8 + 2; c = mkCanvas(w, 11);
    const a = c.getContext('2d'), B = 8;           // draw the font 8x too big and sample each block's centre
    const big = mkCanvas(w * B, 11 * B).getContext('2d', { willReadFrequently: true });
    big.font = `${8 * B}px 'Press Start 2P',monospace`; big.fillStyle = '#fff'; big.fillText(str, B, 9 * B);
    const src = big.getImageData(0, 0, w * B, 11 * B).data, d = a.createImageData(w, 11), q = d.data, on = new Uint8Array(w * 11), f = rgb(col), o = out && rgb(out);
    for (let i = 0; i < on.length; i++) on[i] = src[(((i / w | 0) * B + 4) * w * B + (i % w) * B + 4) * 4 + 3] > 127 ? 1 : 0;
    for (let i = 0; i < on.length; i++) {
      const X = i % w, near = !on[i] && o && (X && on[i - 1] || X < w - 1 && on[i + 1] || on[i - w] || on[i + w] || X && on[i - w - 1]), s = on[i] ? f : near ? o : null;
      q[i * 4 + 3] = s ? 255 : 0; if (s) { q[i * 4] = s[0]; q[i * 4 + 1] = s[1]; q[i * 4 + 2] = s[2]; }
    }
    a.putImageData(d, 0, 0); words.set(key, c);
  }
  const w = c.width * size, X = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(X), Math.round(y) - size, w, c.height * size);
  return w;
}
export function star(g, x, y, col = '#fde047') {
  const S = ['..#..', '#####', '.###.', '#...#']; x = Math.round(x) - 2; y = Math.round(y);
  g.fillStyle = INK; g.fillRect(x - 1, y, 7, 5); g.fillStyle = col;
  S.forEach((r, j) => [...r].forEach((c, i) => c === '#' && g.fillRect(x + i, y + j, 1, 1)));
}

// ── BALL ──────────────────────────────────────────────────────────────────────
const BALLS = [['.www.', 'wwkww', 'wkkkw', 'wwkww', '.sss.'], ['.wkw.', 'wwwww', 'kwwwk', 'wwwww', '.sks.'], ['.wwk.', 'kwwww', 'wwkww', 'wwwwk', '.kss.'], ['.kww.', 'wwwwk', 'wwkww', 'kwwww', '.ssk.']];
const BC = { w: '#ffffff', k: '#252a3a', s: '#c3cbdc' };
export function drawBall(g, x, y, z, spin, fire) {
  x = Math.round(x); y = Math.round(y); const by = Math.round(y - z);
  ellipse(g, x, y + 1, z > 14 ? 2 : 3, 1, 'rgba(0,0,0,.35)');
  ellipse(g, x, by - 2, 4, 3, INK); g.fillRect(x - 3, by - 5, 6, 7);
  BALLS[((Math.floor(spin * 1.3) % 4) + 4) % 4].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = fire ? { w: '#ffe27a', k: '#e8481f', s: '#ff9a2e' }[c] : BC[c]; g.fillRect(x - 3 + i + (i > 2 ? 1 : 0), by - 4 + j, i === 2 ? 2 : 1, 1); } }));
}

// ── PITCH + STADIUM SHELL (static, painted once) ──────────────────────────────
export function buildPitch() {
  const c = mkCanvas(WORLD.x1 - WORLD.x0, WORLD.y1 - WORLD.y0), g = c.getContext('2d'), r = rnd(77);
  g.translate(-WORLD.x0, -WORLD.y0);
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  box(WORLD.x0, WORLD.y0, c.width, c.height, '#161b2b');
  // top stand: roof, back wall, then one concrete step per row of fans
  box(WORLD.x0, WORLD.y0, c.width, 9, '#39435e'); box(WORLD.x0, WORLD.y0 + 9, c.width, 3, '#f2c033'); box(WORLD.x0, WORLD.y0 + 12, c.width, 8, '#0f1320');
  for (let x = WORLD.x0 + 20; x < WORLD.x1; x += 96) box(x, WORLD.y0 + 3, 40, 3, '#fff6c9');
  for (let y = WORLD.y0 + 20; y < 6; y += 14) { box(WORLD.x0, y, c.width, 14, '#2a3147'); box(WORLD.x0, y, c.width, 1, '#3d4763'); }
  // turf, apron included
  const gx0 = TX0, gx1 = TX1, gy0 = 16, gy1 = TY1, band = PW / 14;
  for (let y = gy0; y < gy1; y++) for (let x = gx0; x < gx1; x += 2) {
    const inside = x >= PX - 14 && x < PX + PW + 14 && y >= PY - 12 && y < PY + PH + 12, stripe = Math.floor((x - PX) / band) & 1, n = r();
    g.fillStyle = !inside ? (n < .12 ? '#2b6d2a' : n > .93 ? '#3a8635' : '#317a2f') : stripe ? (n < .1 ? '#37892f' : n > .92 ? '#4ea43f' : '#419638') : (n < .1 ? '#409636' : n > .92 ? '#59b248' : '#4ba440');
    g.fillRect(x, y, n < .5 ? 2 : 1, 1); if (n >= .5) { g.fillStyle = inside ? (stripe ? '#419638' : '#4ba440') : '#317a2f'; g.fillRect(x + 1, y, 1, 1); }
  }
  // markings, two pixels wide
  const L = '#eef7e6'; g.fillStyle = L;
  const rect = (x, y, w, h) => { box(x, y, w, 2, L); box(x, y + h - 2, w, 2, L); box(x, y, 2, h, L); box(x + w - 2, y, 2, h, L); };
  rect(PX, PY, PW, PH); box(MX - 1, PY, 2, PH, L); ring(g, MX - 1, MY - 1, PITCH.centreCircleR, L, 2); box(MX - 2, MY - 2, 4, 4, L);
  const bw = PITCH.penaltyBoxW, bh = PITCH.penaltyBoxH;
  rect(PX, MY - bh / 2, bw, bh); rect(PX + PW - bw, MY - bh / 2, bw, bh); rect(PX, MY - 70, 54, 140); rect(PX + PW - 54, MY - 70, 54, 140);
  for (const s of [1, -1]) {
    const x0 = s > 0 ? PX : PX + PW, spot = x0 + s * 98; box(spot - 1, MY - 1, 3, 3, L);
    for (let a = -.95; a <= .95; a += .02) { const x = spot + s * Math.cos(a) * 58; if ((x - x0) * s > bw) box(Math.round(x), Math.round(MY + Math.sin(a) * 58), 2, 2, L); }
    for (const [cy, t] of [[PY, 1], [PY + PH, -1]]) {
      for (let a = 0; a < 1.57; a += .08) box(Math.round(x0 + s * Math.cos(a) * 9), Math.round(cy + t * Math.sin(a) * 9), 1, 1, L);
      box(x0 - (s > 0 ? 0 : 1), cy - 17, 1, 17, '#f4f1e4'); box(s > 0 ? x0 + 1 : x0 - 8, cy - 17, 7, 5, '#f2c033');
    }
  }
  // side stands
  for (const [x0, w] of [[WORLD.x0, TX0 - WORLD.x0], [TX1, WORLD.x1 - TX1]]) { box(x0, 14, w, c.height, '#2a3147'); for (let x = x0; x < x0 + w; x += 11) box(x, 14, 1, c.height, '#3d4763'); }
  const fh = TY1 - 16; box(TX0, 16, 4, fh, '#e9e4d2'); box(TX1 - 4, 16, 4, fh, '#e9e4d2'); box(TX0 + 4, 16, 1, fh, '#1a4d1e'); box(TX1 - 5, 16, 1, fh, '#1a4d1e');
  // technical area and dugouts
  for (let x = MX - 180; x < MX + 180; x += 10) box(x, PY + PH + 12, 6, 1, L);
  for (const s of [-1, 1]) {
    const x = MX + s * 62 - 52; box(x, TY1 - 8, 104, 14, INK); box(x + 1, TY1 - 7, 102, 6, '#7fb4d6'); box(x + 1, TY1 - 7, 102, 2, '#c4e4f5'); box(x + 1, TY1 - 1, 102, 6, '#39435e');
    for (let k = 20; k < 104; k += 20) box(x + k, TY1 - 7, 1, 12, INK);
  }
  box(WORLD.x0, TY1, MX - 114 - WORLD.x0, 9, '#1c2234'); box(MX + 114, TY1, WORLD.x1 - MX - 114, 9, '#1c2234');
  box(WORLD.x0, TY1, MX - 114 - WORLD.x0, 2, '#4a5573'); box(MX + 114, TY1, WORLD.x1 - MX - 114, 2, '#4a5573');
  box(WORLD.x0, TY1 + 9, c.width, 60, '#232a3e');
  return c;
}

// ── ADVERTISING BOARDS ────────────────────────────────────────────────────────
const ADS = [['NAIJA 5S', '#0a8f4c', '#fff'], ['JOLLOF HOT!', '#e2492f', '#fff'], ['SUPER LEAGUE', '#f2c033', '#1c1917'], ['SUYA SPOT', '#7b2fb8', '#fff'], ['OKADA XPRESS', '#1f5fd0', '#fff'], ['EJE O!', '#f4f1e4', '#0a8f4c'], ['PUFF PUFF', '#e98b1b', '#fff'], ['ZOBO COLD', '#a11d4d', '#fff'], ['NO STOP!', '#1c2234', '#f2c033']];
export function drawBoards(g, t, goalCol) {
  const n = 9, x0 = TX0 + 4, w = Math.floor((TX1 - TX0 - 8) / n);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * w, flash = Math.floor(t / 7 + i) & 1, [msg, bg, fg] = goalCol ? ['GOAL!', flash ? goalCol : '#f4f1e4', flash ? '#ffffff' : INK] : ADS[(Math.floor(t / 500) + i) % ADS.length];
    g.fillStyle = INK; g.fillRect(x, 6, w, 15); g.fillStyle = bg; g.fillRect(x + 1, 7, w - 2, 13); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 1, 18, w - 2, 2);
    text(g, msg, x + w / 2, 9, fg, { out: null });
  }
}

// ── CROWD ─────────────────────────────────────────────────────────────────────
let fans = [], extras = [], far = [], farArt = null;
const CASUAL = ['#f4f1e4', '#f2c033', '#2f6fdb', '#e2492f', '#8b3fc4', '#20232f', '#ef8fb0', '#35b6a6'];
export function buildCrowd(home, away) {
  const r = rnd(4242), pick = a => a[Math.floor(r() * a.length)];
  const wardrobe = kit => Array.from({ length: 14 }, (_, i) => { const own = i < 9, shirt = own ? kit.shirt : CASUAL[i % 8], skin = pick(['#6b4024', '#7f4d2b', '#94603a', '#5a3620']);
    return look([0, 3, 2, 0, 1, 7, 4, 6][i % 8], { build: [1, 0, 2, 1, 0][i % 5], beard: i % 3 ? null : '#17110f', skin, hairCol: HAIR[i % 12], shirt, trim: own ? '#f4f1e4' : shirt, shorts: '#2b3040', sock: '#2b3040', legs: '#2b3040' }); });
  const looks = { home: wardrobe(home), away: wardrobe(away) }; fans = [];
  const add = (x, y, team, kind, dir = 1) => fans.push({ x: x + Math.round(r() * 3 - 1), y, team, kind, dir, look: pick(looks[r() < .9 ? team : team === 'home' ? 'away' : 'home']), ph: r() * 6.28, seed: r(), flag: kind === 'top' && r() < .035 });
  for (let y = WORLD.y0 + 50; y <= 8; y += 14) for (let x = WORLD.x0 + 4 + (y / 14 & 1) * 6; x < WORLD.x1; x += 13) add(x, y, x < MX ? 'home' : 'away', 'top');
  for (let y = 34; y < TY1 + 10; y += 15) for (let k = 0; k * 14 < WORLD.x1 - TX1 - 14; k++) { add(TX0 - 9 - k * 14, y + k % 3 * 5, 'home', 'side', 1); add(TX1 + 9 + k * 14, y + k % 3 * 5, 'away', 'side', -1); }
  for (let row = 0; row < 3; row++) for (let x = WORLD.x0 + 4 + row * 5; x < WORLD.x1; x += 13) add(x, TY1 + 38 + row * 12, x < MX ? 'home' : 'away', 'low');
  fans.sort((a, b) => a.y - b.y);
  // rows further back only show behind the phone controls: painted once, dimmed
  far = fans.filter(f => f.x < SEEN0 || f.x > SEEN1); fans = fans.filter(f => f.x >= SEEN0 && f.x <= SEEN1); farArt = null;
  // touchline life: photographers, stewards and the supporters' club drummers
  const bib = look(0, { skin: '#6b4024', hairCol: HAIR[0], shirt: '#d8f238', trim: '#f4f1e4', shorts: '#20232f', sock: '#20232f', legs: '#20232f' });
  const cam = look(2, { skin: '#7f4d2b', hairCol: HAIR[0], shirt: '#56607a', trim: '#f4f1e4', shorts: '#2b3040', sock: '#2b3040', legs: '#2b3040' });
  extras = [];
  for (const x of [40, 236, 560, 752]) extras.push([along(x), 'idle_front', bib, 40]);
  for (const x of [84, 104, 318, 486, 690, 712]) extras.push([along(x), 'photo_front', cam, 26]);
  for (const x of [150, 168, 186]) extras.push([along(x), 'drum_front', looks.home[(x / 18 | 0) % 9], 9]);
  for (const x of [614, 632, 650]) extras.push([along(x), 'drum_front', looks.away[(x / 18 | 0) % 9], 9]);
}
/** mood(team) returns 0..1 excitement; sadTeam hangs its heads. view culls to what the camera sees. */
export function drawCrowd(g, t, mood, sadTeam, view) {
  const W = WORLD.x1 - SEEN1, H = WORLD.y1 - WORLD.y0;
  if (!farArt) farArt = [WORLD.x0, SEEN1].map(x0 => {
    const c = mkCanvas(W, H), a = c.getContext('2d'); a.translate(-x0, -WORLD.y0);
    for (const f of far) if (f.x > x0 - 12 && f.x < x0 + W + 12) sprite(a, 'small', f.look, f.kind === 'low' ? 'idle_back' : f.kind === 'side' ? 'idle_side' : 'idle_front', 0, f.x, f.y, f.dir < 0);
    a.fillStyle = 'rgba(12,15,28,.5)'; a.fillRect(x0, WORLD.y0, W, H);
    return c;
  });
  if (view.x0 < SEEN0) g.drawImage(farArt[0], WORLD.x0, WORLD.y0);
  if (view.x1 > SEEN1) g.drawImage(farArt[1], SEEN1, WORLD.y0);
  for (const f of fans) {
    if (f.x < view.x0 - 20 || f.x > view.x1 + 20 || f.y < view.y0 - 4 || f.y > view.y1 + 44) continue;
    const m = mood(f.team), up = m > f.seed * .8, beat = t * .16 + f.ph;
    let a = f.kind === 'low' ? 'idle_back' : f.kind === 'side' ? 'idle_side' : 'idle_front', k = Math.sin(t * .03 + f.ph) > .4 ? 1 : 0, dy = 0;
    if (f.kind === 'low') dy = up ? -Math.round(Math.abs(Math.sin(beat)) * 5) : 0;
    else if (f.team === sadTeam && f.seed < .7) a = f.kind === 'side' ? 'sad_side' : 'sad_front';
    else if (up) { a = f.kind === 'side' ? 'cheer_side' : 'cheer_front'; k = beat % 8; }
    else if (f.kind === 'top' && f.seed > .86) { a = 'clap_front'; k = Math.floor(t / 10 + f.ph) & 1; }
    sprite(g, 'small', f.look, a, k, f.x, f.y + dy, f.dir < 0);
    if (f.flag) { const w = Math.round(Math.sin(t * .09 + f.ph) * 2), X = Math.round(f.x) + 7, Y = f.y - 46; g.fillStyle = '#d9d2bd'; g.fillRect(X, Y, 1, 24); ['#0a8f4c', '#f4f1e4', '#0a8f4c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(X + 1 + i * 5, Y + (i === 1 ? w : i === 2 ? -w : 0), 5, 9); }); }
  }
}
export function drawExtras(g, t) { extras.forEach(([x, a, lk, rate], i) => { shadow(g, x, 40, 6); sprite(g, 'small', lk, a, t / rate + i, x, 40); }); }
const MGR = { calm: ['idle_front', 16], celebrate: ['cheer_front', 5], disappointed: ['sad_front', 14], point: ['point_side', 14], clap: ['clap_front', 9] };
export function drawManager(g, x, y, shirt, i, pose, t) { const [a, rate] = MGR[pose] ?? MGR.calm; shadow(g, x, y, 6); sprite(g, 'small', suit(shirt, i), a, t / rate, x, y, i === 1); }
export function shadow(g, x, y, r = 7) { ellipse(g, x, y, r, 2, 'rgba(8,28,10,.38)'); }

// ── GOALS ─────────────────────────────────────────────────────────────────────
const POST = 44;   // a real crossbar is about 1.3 player heights up
/** side -1 = left goal, 1 = right. bulge(y) pushes the net back; hot tints the frame when a shot is close. */
export function drawGoal(g, side, bulge = () => 0, hot = false) {
  const x0 = side < 0 ? PX : PX + PW - 2, top = MY - GH / 2, bot = MY + GH / 2, P = (d, y, z) => [x0 + side * d, y - z];
  const prof = y => { const b = bulge(y); return [[0, POST], [7, POST - 2], [12 + b, POST * .5], [GD + 2 + b * .6, 0]]; };   // crossbar, roof, back, ground
  g.fillStyle = 'rgba(8,28,10,.28)'; g.fillRect(side < 0 ? PX - GD - 2 : PX + PW, top, GD + 2, GH);
  g.fillStyle = 'rgba(240,246,255,.5)';
  for (let y = top; y <= bot; y += 4) { const p = prof(y); for (let i = 0; i < 3; i++) line(g, ...P(p[i][0], y, p[i][1]), ...P(p[i + 1][0], y, p[i + 1][1])); }
  for (let k = 0; k <= 9; k++) { const u = k / 3, i = Math.min(2, Math.floor(u)), f = u - i; let last = null;
    for (let y = top; y <= bot; y += 4) { const p = prof(y), q = P(p[i][0] + (p[i + 1][0] - p[i][0]) * f, y, p[i][1] + (p[i + 1][1] - p[i][1]) * f); if (last) line(g, ...last, ...q); last = q; } }
  for (const y of [top, bot]) for (let z = 4; z < POST; z += 4) line(g, ...P(0, y, z), ...P(GD * (1 - z / POST) + 7 * z / POST, y, z));
  const bar = (a, b, w, c) => { g.fillStyle = c; line(g, ...a, ...b, w); }, white = hot ? '#ffd84e' : '#ffffff';
  bar(P(0, top, 0), P(0, top, POST), 3, INK); bar(P(0, top, POST), P(0, bot, POST), 3, INK); bar(P(0, bot, 0), P(0, bot, POST), 3, INK);
  bar(P(0, top, 0), P(0, top, POST), 2, white); bar(P(0, top, POST), P(0, bot, POST), 2, white); bar(P(0, bot, 0), P(0, bot, POST), 2, white);
}

// ── CUTSCENES ─────────────────────────────────────────────────────────────────
/** Full-screen scenes stop play; the others are a strip with a small picture. */
export const FULL_SCENES = new Set(['walkIn', 'goal', 'halfTime', 'fullTime']);
function backdrop(g, W, H, t, looks, mood, pan = 0) {
  const turf = H - 66; g.fillStyle = '#141828'; g.fillRect(0, 0, W, H);
  for (let y = 26, r = 0; y < turf - 4; y += 13, r++) for (let x = -20 - (pan * .4 % 15) + (r & 1) * 7, i = 0; x < W + 20; x += 15, i++) {
    const h = hash(r * 97 + (i + Math.floor(pan * .4 / 15)) * 13), up = mood > (h % 100) / 110, lk = looks[h % looks.length];
    sprite(g, 'small', lk, up ? 'cheer_front' : 'idle_front', up ? t * .16 + h % 8 : (t / 30 + h % 4) & 1, x, y + 14);
  }
  g.fillStyle = 'rgba(12,16,34,.34)'; g.fillRect(0, 0, W, turf);
  for (const x of [W * .16, W * .84]) for (let j = 0; j < 2; j++) for (let i = -2; i < 3; i++) { g.fillStyle = INK; g.fillRect(Math.round(x + i * 9) - 1, 5 + j * 8, 9, 8); g.fillStyle = '#fff6c9'; g.fillRect(Math.round(x + i * 9), 6 + j * 8, 7, 6); }
  for (let i = -1; i < W / 120 + 2; i++) { const x = Math.round(i * 120 - pan % 120), [m, bg, fg] = ADS[((i + Math.floor(pan / 120)) % ADS.length + ADS.length) % ADS.length]; g.fillStyle = INK; g.fillRect(x, turf - 6, 120, 20); g.fillStyle = bg; g.fillRect(x + 1, turf - 5, 118, 18); text(g, m, x + 60, turf, fg, { out: null }); }
  for (let y = turf + 14; y < H; y += 10) { g.fillStyle = (y - turf) / 10 & 1 ? '#4ba440' : '#419638'; g.fillRect(0, y, W, 10); }
}
function caption(g, W, y, title, sub, col) {
  g.fillStyle = 'rgba(8,10,20,.86)'; g.fillRect(0, y, W, 38); g.fillStyle = col; g.fillRect(0, y, W, 2); g.fillRect(0, y + 36, W, 2);
  text(g, title, W / 2, y + 6, col, { size: 2 }); text(g, sub, W / 2, y + 25, '#f4f1e4');
}
const hero = (g, lk, a, k, x, y, flip) => { ellipse(g, x, y, 20, 3, 'rgba(8,28,10,.4)'); sprite(g, 'hero', lk, a, k, x, y, flip); };
/** c: {kind, age, duration, title, sub, home[], away[], star, team, variant} where home/away/star are looks. */
export function drawScene(g, W, H, c) {
  const { kind, age: t, home, away } = c, f = H - 18, crowd = [...new Set(fans.slice(0, 60).map(f => f.look))], fansOf = team => fans.filter(f => f.team === team).slice(0, 24).map(f => f.look);
  const won = c.team === 'away' ? away : home, lost = c.team === 'away' ? home : away, gold = '#ffd84e';
  if (kind === 'walkIn') {
    backdrop(g, W, H, t, [...fansOf('home'), ...fansOf('away')], .55);
    const go = Math.min(1, t / 66), arrived = go >= 1;
    for (let i = 3; i >= 0; i--) for (const [s, team] of [[-1, home], [1, away]]) { const x = W / 2 + s * (34 + i * 42 + (1 - go) * W * .55); hero(g, team[i % team.length], arrived ? 'idle_side' : 'walk_side', arrived ? t / 11 + i * 2 : t / 4 + i * 3, x, f - 4 + (i & 1) * 8, s > 0); }
  } else if (kind === 'goal') {
    const run = Math.min(t, 34), pan = run * 3.2 + 400; backdrop(g, W, H, t, fansOf(c.team ?? 'home'), 1, pan);
    const cel = ['flip_side', 'knees_side', 'cheer_front'][c.variant % 3], ct = t - 34;
    for (let i = 0; i < 2; i++) { const late = Math.max(0, 1 - Math.max(0, t - 30 - i * 10) / 26), x = W / 2 - 52 - i * 40 - late * W * .5; hero(g, won[(i + 1) % won.length], late > 0 ? 'sprint_side' : 'cheer_side', late > 0 ? t / 2.4 + i * 4 : t / 5 + i * 3, x, f - 6 + i * 9); }
    if (ct < 0) hero(g, c.star, 'sprint_side', t / 2.4, W / 2 - 30 + run, f);
    else if (cel === 'flip_side') hero(g, c.star, ct < 40 ? 'flip_side' : 'cheer_front', ct < 40 ? ct / 4 : ct / 5, W / 2 + 4, f);
    else if (cel === 'knees_side') hero(g, c.star, 'knees_side', Math.min(5, ct / 4), W / 2 + 4 + Math.min(34, ct * 1.6), f);
    else hero(g, c.star, 'cheer_front', ct / 5, W / 2 + 4, f);
    for (let i = 0; i < 70; i++) { const h = hash(i * 7919); g.fillStyle = [c.colour, gold, '#ffffff', '#0a8f4c'][i & 3]; g.fillRect(Math.round((h % W) + Math.sin(t * .1 + i) * 5), (h % 977 + t * (1 + (i % 5) * .3)) % (H + 20) - 10 | 0, 2, (t + i * 3 >> 3) & 1 ? 2 : 1); }
  } else if (kind === 'halfTime') {
    backdrop(g, W, H, t, crowd, .12);
    for (let i = 0; i < 6; i++) hero(g, (i & 1 ? away : home)[(i >> 1) + 1], 'walk_side', t / 4.5 + i * 4, W * .9 - i * 44 - t * .8, f - 4 + (i % 3) * 5, true);
  } else {
    backdrop(g, W, H, t, c.team ? fansOf(c.team) : crowd, c.team ? 1 : .15);
    if (c.team) { for (const i of [3, 1, 2, 0]) hero(g, won[i % won.length], i === 3 ? 'clap_front' : 'cheer_front', i === 3 ? t / 8 : t / 5 + i * 3, W / 2 + [-20, -66, 28, 74][i], f - (i & 1 ? 8 : 0)); hero(g, lost[1], 'sad_side', t / 14, W - 26, f - 2); hero(g, lost[2], 'sad_front', t / 14, 24, f - 2); }
    else for (const i of [0, 1, 2, 3]) hero(g, (i & 1 ? away : home)[i], i & 1 ? 'idle_front' : 'clap_front', t / 10 + i, W / 2 - 72 + i * 48, f);
  }
  caption(g, W, 26, c.title, c.sub, kind === 'goal' ? gold : '#6effc1');
  const wipe = Math.max(0, 1 - t / 9, 1 - (c.duration - t) / 9); if (wipe > 0) { g.fillStyle = INK; for (let y = 0; y < H; y += 16) g.fillRect((y / 16 & 1) ? 0 : Math.ceil(W * (1 - wipe)), y, Math.ceil(W * wipe), 16); }
}
const STRIP = { save: ['dive_side', 5, '#72e4ff'], nearMiss: ['sad_front', 12, '#ffd84e'], duel: ['slide_side', 5, '#6effc1'], goal: ['cheer_front', 5, '#ffd84e'] };
/** Bottom strip used while the ball is still live. */
export function drawStrip(g, W, H, c) {
  const [a, rate, col] = STRIP[c.kind] ?? STRIP.nearMiss, k = Math.min(1, c.age / 7, (c.duration - c.age) / 7), y = Math.round(H - 40 * k), n = a.startsWith('dive') ? Math.min(3, c.age / rate) : c.age / rate;
  g.fillStyle = 'rgba(8,10,20,.82)'; g.fillRect(0, y, W, 40); g.fillStyle = col; g.fillRect(0, y, W, 2);
  if (c.star) { const x = Math.round(W / 2 - 136), lying = a.startsWith('dive'); g.fillStyle = INK; g.fillRect(x - 1, y - 18, 94, 54); g.fillStyle = '#4ba440'; g.fillRect(x, y - 17, 92, 52); g.fillStyle = '#419638'; g.fillRect(x, y + 11, 92, 24);
    g.save(); g.beginPath(); g.rect(x, y - 17, 92, 52); g.clip(); sprite(g, 'hero', c.star, a, a === 'slide_side' ? Math.min(3, n) : n, x + (lying ? 42 : a.startsWith('slide') ? 38 : 46), y + (lying ? 28 : a.startsWith('slide') ? 31 : 62)); g.restore(); }
  const cx = c.star ? W / 2 + 52 : W / 2; text(g, c.title, cx, y + 8, col, { size: c.title.length > 11 ? 1 : 2 }); text(g, c.sub, cx, y + 27, '#f4f1e4');
}

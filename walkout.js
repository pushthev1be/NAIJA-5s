// ═══════════════════════════════════════════════════════════════════════════
//  THE WALK OUT, before every match: waiting in the tunnel, the stare, into the light, the whole ground,
//  alongside them as they cross the grass, and the anthem. Shot order and body language come from real broadcasts.
//  Poses: art/blender/entrance.py (sets entry, kid, face). Everything draws at 1 unit = 1 art pixel.
// ═══════════════════════════════════════════════════════════════════════════
import { sprite, ellipse, text, hash, drawBall, INK, has, below, bigStand, lights, flashes, backdrop, caption, hero, heroAt, REF, recolour, rgb, mkCanvas, smooth } from './retro.js';
import { STYLES } from './signatures.js';

const LENGTHS = [175, 140, 115, 165, 195, 170];                    // ticks per shot
export const SHOTS = LENGTHS.reduce((a, n) => [...a, a.at(-1) + n], [0]);
export const WALK_IN = SHOTS.at(-1);
/** When the noise hits: they come into the light. */
export const ROAR = SHOTS[3];
const STEP = 3.6, PACE = 1.07;                                     // ticks per walk frame, and the ground one tick covers at that rhythm
const GOLD = '#ffd84e', KIDS = [0, 1, 7, 8, 13];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a, h) => a[h % a.length];

// ── WHO DOES WHAT ─────────────────────────────────────────────────────────────
// A habit belongs to the man: the same player does the same thing before every match. Famous runners have a walk to go with it.
const HABIT = { stroller: 'swagger', colossus: 'swagger', waltz: 'salute', maestro: 'turf', bull: 'focused', beast: 'applaud', power: 'skyward', spring: 'overline', dart: 'cross', raider: 'overline' };
const ONCE = { turf: 3.1, overline: 2.7, cross: 3.2 };             // done one time, ticks per frame; the others are ways of walking
function habits(men) {
  for (const m of men) if (!m.walk) {
    const h = hash('walk' + m.name);
    m.walk = HABIT[m.style] ?? pick(['walk', 'focused', 'swagger', 'walk', 'applaud', 'cross', 'focused', 'salute', 'turf', 'walk', 'overline'], h);
    m.wait = m.captain ? pick(['armband', 'hips'], h) : pick(['hips', 'breathe', 'loosen', 'bounce', 'cross', 'breathe', 'loosen'], h >>> 5);
    m.beat = h % 40;
  }
  return men;
}
const RATE = { hips: 9, breathe: 9, loosen: 6, bounce: 3.2, cross: 5, armband: 8 };
/** An entry pose, or the nearest ordinary one while his sheet is still on its way. */
function pose(g, lk, anim, k, x, y, s = 1, flip = false) {
  const view = anim.slice(anim.indexOf('_')), ready = has('entry', lk) && !anim.startsWith('walk') && !anim.startsWith('idle');
  const [set, a] = ready ? ['entry', anim] : ['hero', anim.startsWith('idle') ? anim : view === '_front' ? 'idle_front' : 'walk' + view];
  if (s === 1) sprite(g, set, lk, a, k, x, y, flip); else heroAt(g, lk, a, k, x, y, s, flip, set);
}
const kidLook = (lk, i) => { const hair = pick(KIDS, hash('kid' + i + lk.key)); return recolour(lk, p => p, 'k' + hair, { hair, build: 0, style: null, parts: lk.parts.map((c, j) => j === 0 || j === 10 || j === 11 || j === 7 || j === 14 ? pick(['#7a4a28', '#5d3820', '#8f5a34', '#6b4226'], i) : j === 1 ? '#17110f' : c) }); };
function kid(g, lk, i, anim, k, x, y, s = 1) { const q = kidLook(lk, i); if (!has('kid', q)) return; if (s === 1) { ellipse(g, x, y, 11, 2, 'rgba(8,28,10,.38)'); sprite(g, 'kid', q, anim, k, x, y); } else heroAt(g, q, anim, k, x, y, s, false, 'kid'); }

// ── LIGHT, SMOKE, AURA ────────────────────────────────────────────────────────
const puffs = new Map();
/** One soft cloud in a colour, painted once in hard steps so it stays pixel art. */
function puff(col, r) {
  const key = col + r; if (puffs.has(key)) return puffs.get(key);
  const c = mkCanvas(r * 2, r * 2), g = c.getContext('2d'), [R, G, B] = rgb(col);
  for (let y = 0; y < r * 2; y += 2) for (let x = 0; x < r * 2; x += 2) { const d = 1 - Math.hypot(x - r, y - r) / r + ((x ^ y) & 2 ? .05 : -.05); if (d > .06) { g.fillStyle = `rgba(${R},${G},${B},${[.05, .10, .17, .26][Math.min(3, d * 4.4 | 0)]})`; g.fillRect(x, y, 2, 2); } }
  puffs.set(key, c); return c;
}
function smoke(g, x, y, col, t, n = 7, r = 26, rise = 46) {
  for (let i = 0; i < n; i++) { const a = ((t / 90 + i / n) % 1), h = hash(i * 71 + (x | 0)); g.globalAlpha = Math.min(1, a * 5) * (1 - a); g.drawImage(puff(col, r), Math.round(x - r + Math.sin(t / 40 + i * 2) * 7 + (h % 13 - 6) * (1 + a * 2) + a * 14), Math.round(y - r - a * rise)); }
  g.globalAlpha = 1;
}
/** What a big player gives off: a glow that breathes, and embers going up. */
function aura(g, x, y, w, h, col, t, n = 14) {
  g.save(); g.globalCompositeOperation = 'lighter'; const r = Math.round(w * .9 + Math.sin(t / 11) * 2);
  g.globalAlpha = .9; g.drawImage(puff(col, 32), Math.round(x - r), Math.round(y - h - 8), r * 2, h + 16); g.globalAlpha = 1;
  for (let i = 0; i < n; i++) { const k = hash(i * 193 + (w | 0)), a = (t * (.010 + k % 7 * .002) + (k >>> 4) % 100 / 100) % 1; g.fillStyle = a < .5 ? '#fff3c4' : col; const s = a < .35 ? 2 : 1; g.fillRect(Math.round(x + ((k >>> 9) % 100 / 50 - 1) * w * (.75 + a * .3) + Math.sin(t / 9 + i) * 2), Math.round(y - a * h * 1.15), s, s); }
  g.restore();
}
const poly = (g, col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
const bright = c => { const [r, g, b] = rgb(c); const k = 235 / Math.max(r, g, b, 60); return '#' + [r, g, b].map(v => Math.min(255, Math.round(v * k + 14)).toString(16).padStart(2, '0')).join(''); };

// ── 1. THE TUNNEL ─────────────────────────────────────────────────────────────
function tunnel(g, W, H, t, len, s) {
  const mid = Math.round(W / 2), push = t / len, hy = Math.round(H * .36), ow = Math.round(38 + push * 5), top = hy - 26, bot = hy + 34, flick = t > 58 && t < 74 && (t >> 1) % 3 === 0;
  g.fillStyle = '#0a0d17'; g.fillRect(0, 0, W, H);
  poly(g, '#171d31', [0, -60], [mid - ow, top], [mid - ow, bot], [0, H + 80]); poly(g, '#141a2c', [W, -60], [mid + ow, top], [mid + ow, bot], [W, H + 80]); poly(g, '#1d2233', [0, H + 80], [mid - ow, bot], [mid + ow, bot], [W, H + 80]);
  const X = (d, k) => mid + d * (ow + (W * .62 - ow) * k), Y0 = k => top + (-60 - top) * k, Y1 = k => bot + (H + 70 - bot) * k;
  for (const [d, col, name] of [[-1, s.hc, s.names[0]], [1, s.ac, s.names[1]]]) {
    poly(g, col, [X(d, .02), Y0(.02) + 34], [X(d, 1), Y0(1) + 128], [X(d, 1), Y0(1) + 150], [X(d, .02), Y0(.02) + 38]);           // a band in each side's colour down the wall
    for (const k of [.10, .26, .52]) { const x = X(d, k), y = Y0(k), h = Y1(k) - y; poly(g, 'rgba(5,7,14,.55)', [x, y], [x + d * 7 * (k + .3), y - 5], [x + d * 7 * (k + .3), y + h], [x, y + h]); }
    for (let i = 0; i < 3; i++) { const k = .14 + i * .14, x = Math.round(X(d, k)), y = Math.round(Y0(k) + (Y1(k) - Y0(k)) * .23); g.fillStyle = '#6b5a2e'; g.fillRect(x - 10, y - 2, 20, 21); g.fillStyle = '#c9cedd'; g.fillRect(x - 9, y - 1, 18, 19); g.fillStyle = col; g.fillRect(x - 5, y + 2, 10, 14); g.fillRect(x - 8, y + 2, 16, 4); g.fillRect(x - 8, y + 5, 3, 3); g.fillRect(x + 5, y + 5, 3, 3); g.fillStyle = '#c9cedd'; g.fillRect(x - 2, y + 2, 4, 1); g.fillStyle = '#f4f1e4'; g.fillRect(x - 2, y + 7, 1, 5); g.fillRect(x + 1, y + 7, 1, 5); }   // framed shirts
  }
  // the dressing-room end: doors, a clock, a steward
  g.fillStyle = '#0d1120'; g.fillRect(mid - ow, top, ow * 2, bot - top); g.fillStyle = '#2b3350'; g.fillRect(mid - 15, top + 14, 30, bot - top - 14); g.fillStyle = '#141a2c'; g.fillRect(mid - 13, top + 16, 12, bot - top - 16); g.fillRect(mid + 1, top + 16, 12, bot - top - 16); g.fillStyle = '#cfe3ff'; g.fillRect(mid - 10, top + 21, 6, 8); g.fillRect(mid + 4, top + 21, 6, 8);
  g.fillStyle = INK; g.fillRect(mid - 19, top + 1, 38, 11); text(g, '19:5' + (t > 120 ? 9 : 8), mid + 1, top + 3, '#ff4b3a', { out: null });
  for (let i = 0; i < 6; i++) { const k = 1 / (1 + (5.2 - i) * .8), y = Math.round(Y0(k) + 12 * k), w = Math.round(30 * k + 5), on = !(flick && i > 3); g.fillStyle = INK; g.fillRect(mid - w - 1, y - 1, w * 2 + 2, Math.round(5 * k) + 3); g.fillStyle = on ? '#fff6d8' : '#4a4d5c'; g.fillRect(mid - w, y, w * 2, Math.max(1, Math.round(5 * k))); }
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) poly(g, `rgba(255,240,205,${flick ? .008 : .03})`, [mid - 24 - i * 8, 0], [mid + 24 + i * 8, 0], [mid + 130 + i * 40, H], [mid - 130 - i * 40, H]); g.restore();
  smoke(g, mid - 60, H - 30, '#aab4d0', t, 5, 32, 60); smoke(g, mid + 70, H - 36, '#aab4d0', t + 40, 5, 32, 60);
  // two lines coming towards us, far men first; the referee waits between them with the ball
  const rows = [[.5, 34], [.62, 44], [.8, 58], [1.1, 82], [2, 136]], base = k => bot + (H + 88 - bot) * ((k - .3) / 1.7) ** .66;
  rows.forEach(([k, gap], r) => {
    const i = rows.length - 1 - r, y = base(k);
    if (r === 2) { const rx = mid + Math.sin(t / 50) * 2, ry = base(.95); ellipse(g, rx, ry + 1, 15, 3, 'rgba(0,0,0,.4)'); pose(g, REF(), 'behind_front', t / 12, rx, ry); drawBall(g, rx + 1, ry + 3, 2, t / 60); }
    for (const [d, men, team] of [[-1, s.home, 0], [1, s.away, 1]]) {
      const m = men[i], x = mid + d * gap * (1 + push * .05), lk = recolour(m.look, .52 + k * .36, 'd' + k); ellipse(g, x, y + 1, 17 * k, 3 * k, 'rgba(0,0,0,.4)');
      if (r === 2 || r === 1) kid(g, lk, i + team * 5, 'kidstand_front', t / 8 + i * 5, x - d * 20 * k, y + 3, k);
      pose(g, lk, m.wait + '_front', (t + m.beat * 3) / RATE[m.wait], x, y + (r === 4 ? push * 5 : 0), k, d > 0 && m.wait !== 'cross');
    }
  });
  // a cameraman backs across in front of the lens
  const cx = W + 60 - (t - 40) * 4.6; if (t > 40 && cx > -90) {
    const dark = recolour(REF(), () => '#070a13', 'dark'); heroAt(g, dark, 'walk_side', t / STEP, cx, H + 62, 2, true); g.fillStyle = '#070a13'; g.fillRect(cx - 44, H - 130, 50, 22); g.fillRect(cx - 56, H - 126, 14, 14); g.fillRect(cx - 30, H - 138, 26, 10); g.fillRect(cx - 18, H - 110, 8, 14);
    g.fillStyle = (t >> 3) & 1 ? '#ff3b30' : '#5a1512'; g.fillRect(cx - 6, H - 135, 3, 3); g.fillStyle = '#6f8fd6'; g.fillRect(cx - 57, H - 124, 2, 9);
  }
}

// ── 2. THE STARE ──────────────────────────────────────────────────────────────
// The best man on each side. Chin on his chest, up it comes, the eyes open, and neither looks away.
function stare(g, W, H, t, len, s) {
  const mid = Math.round(W / 2), both = smooth((t - 62) / 16), hit = t < 50 ? 0 : t < 60 ? 1 - (t - 50) / 10 : t > 112 && t < 120 ? 1 - (t - 112) / 8 : 0, shake = hit ? Math.round((hash(t | 0) % 5 - 2) * hit) : 0;
  const side = (d, m, col, t0) => {
    const u = clamp((t - t0) / 50, 0, 1), age = t - t0, glow = bright(col), lit = smooth((age - 38) / 14), cut = d < 0 ? mid + Math.round((1 - both) * (W * .62)) : mid + Math.round((1 - both) * (W * .62));
    g.save(); g.beginPath(); if (d < 0) { g.moveTo(0, 0); g.lineTo(cut + 20, 0); g.lineTo(cut - 20, H); g.lineTo(0, H); } else { g.moveTo(W, 0); g.lineTo(cut + 20, 0); g.lineTo(cut - 20, H); g.lineTo(W, H); } g.clip();
    const [R, G, B] = rgb(col); for (let y = 0; y < H; y += 6) { const f = .10 + .30 * (y / H) * (.35 + lit * .65); g.fillStyle = `rgb(${R * f + 7 | 0},${G * f + 8 | 0},${B * f + 16 | 0})`; g.fillRect(0, y, W, 6); }
    const x = d < 0 ? Math.round(lerp(W * .46, W * .245, both)) : Math.round(W * .755 + (1 - both) * 60), y = H + 6 + Math.round(Math.sin(t / 24 + d) * 1.5);
    for (let i = 0; i < 16; i++) { const h = hash(i * 37 + d), yy = h % H, v = 2.4 + h % 5 * .8, w = 24 + h % 50, xx = ((h >>> 6) % (W * 2) + t * v) % (W + 120) - 60; g.fillStyle = `rgba(${R * .6 + 100 | 0},${G * .6 + 100 | 0},${B * .6 + 100 | 0},${.05 + lit * .11})`; g.fillRect(d < 0 ? xx : W - xx, yy, w, 1 + h % 2); }
    if (lit > 0) { g.globalAlpha = lit; aura(g, x, H + 14, 92, 215, glow, t, 26); g.globalAlpha = 1; }
    if (has('face', { hair: m.look.hair })) {
      const lk = faceLook(m.look), blink = age > 92 && age < 100, f = blink ? 8 : Math.min(15, u * 15), foot = y + below('face', 'stare_dfront');
      if (lit > 0) { const rim = recolour(lk, () => glow, 'rim' + glow); g.globalAlpha = lit * (.6 + .3 * Math.sin(t / 8)); for (const [a, b] of [[-2, -1], [2, -1], [0, -2]]) sprite(g, 'face', rim, 'stare_dfront', f, x + a + shake, foot + b, d > 0); g.globalAlpha = 1; }
      sprite(g, 'face', lk, 'stare_dfront', f, x + shake, foot, d > 0);
      if (lit < 1) { g.fillStyle = `rgba(5,7,14,${.55 * (1 - lit)})`; g.fillRect(0, 0, W, H); }
    } else pose(g, m.look, 'hips_front', t / 9, x, H + 60, 2, d > 0);
    // breath in the cold
    if (age > 60 && age < 96) { g.globalAlpha = 1 - (age - 60) / 36; g.drawImage(puff('#dfe8ff', 18), Math.round(x - d * (48 + (age - 60) * .7) - 18), Math.round(H - 96 - (age - 60) * .3)); g.globalAlpha = 1; }
    if (age > 54) { const k = smooth((age - 54) / 12), px = d < 0 ? 12 : W - 12, al = { align: d < 0 ? 'left' : 'right' }; g.globalAlpha = k; g.fillStyle = 'rgba(6,8,16,.72)'; g.fillRect(d < 0 ? 0 : W - 150 * k, H - 46, 150 * k, 26); g.fillStyle = glow; g.fillRect(d < 0 ? 0 : W - 150 * k, H - 46, 150 * k, 2); text(g, m.name, px, H - 41, '#ffffff', al); text(g, STYLES[m.style]?.name ?? (m.captain ? 'CAPTAIN' : s.names[d < 0 ? 0 : 1]), px, H - 30, GOLD, al); g.globalAlpha = 1; }
    g.restore();
  };
  side(-1, s.stars[0], s.hc, 0); if (both > 0) { side(1, s.stars[1], s.ac, 62); const c = mid + Math.round((1 - both) * W * .62); poly(g, '#fffbe6', [c + 19, 0], [c + 22, 0], [c - 18, H], [c - 21, H]); }
  if (hit > .5) { g.fillStyle = `rgba(255,255,255,${(hit - .5) * .9})`; g.fillRect(0, 0, W, H); }
}
const lerp = (a, b, u) => a + (b - a) * u;
const faceLook = lk => recolour(lk, 1, 'face', { hair: lk.hair, build: 0, style: null, parts: (() => {
  const p = [...lk.parts], [r, g, b] = rgb(p[0]), mix = (f, a, c, d) => '#' + [r * f + a, g * f + c, b * f + d].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  p[6] = '#15161d'; p[7] = mix(.72, 52, 18, 20); p[9] = '#ffffff'; p[10] = mix(.52, 0, 0, 0); p[13] = '#5a3216'; if (p[1] === p[0]) p[1] = '#17110f'; return p; })() });

// ── 3. INTO THE LIGHT ─────────────────────────────────────────────────────────
function light(g, W, H, t, len, s) {
  const mid = Math.round(W / 2), u = t / len, e = u * u, ow = Math.round(34 + u * 30 + e * W * .34), oh = Math.round(30 + u * 20 + e * H * .34), hy = Math.round(H * .40), L = mid - ow, R0 = mid + ow, top = hy - oh, bot = hy + Math.round(oh * .72);
  g.fillStyle = '#0b0e18'; g.fillRect(0, 0, W, H);
  poly(g, '#1a2034', [0, -40], [L, top], [L, bot], [0, H + 60]); poly(g, '#161b2d', [W, -40], [R0, top], [R0, bot], [W, H + 60]); poly(g, '#23293c', [0, H + 60], [L, bot], [R0, bot], [W, H + 60]);
  for (let i = 0; i < 9; i++) {                                      // lamps, ribs and floor joints slide past
    const z = ((i - t / 26) % 9 + 9) % 9, k = 1 / (1 + z * .62), X = v => mid + (v < 0 ? -1 : 1) * (ow + (W * .62 - ow) * k), y0 = top + (-46 - top) * k, y1 = bot + (H + 50 - bot) * k, a = Math.min(1, k * 1.6), yb = Math.round(y0 + (y1 - y0) * .55);
    g.fillStyle = `rgba(6,8,16,${.75 * a})`; for (const d of [-1, 1]) g.fillRect(Math.round(X(d)), Math.round(y0), Math.max(1, Math.round(5 * k)) * -d, Math.round(y1 - y0));
    g.fillStyle = `rgba(6,8,16,${.5 * a})`; g.fillRect(Math.round(X(-1)), Math.round(y1), Math.round(X(1) - X(-1)), Math.max(1, Math.round(3 * k)));
    g.fillStyle = `rgba(255,240,190,${.9 * a})`; const lw = Math.round(34 * k + 3); g.fillRect(mid - lw, Math.round(y0 + 10 * k), lw * 2, Math.max(1, Math.round(4 * k)));
    g.fillStyle = s.hc; g.fillRect(Math.round(X(-1) + 6 * k), yb, Math.round(16 * k), Math.round(5 * k) + 1); g.fillStyle = s.ac; g.fillRect(Math.round(X(1) - 22 * k), yb, Math.round(16 * k), Math.round(5 * k) + 1);
  }
  g.save(); g.beginPath(); g.rect(L, top, ow * 2, bot - top); g.clip(); const b = bigStand(W, s.hc, s.ac), z = .42 + u * .4; g.drawImage(b, 0, 90, b.width, 330, mid - b.width * z / 2, bot - 330 * z + 20, b.width * z, 330 * z); flashes(g, W, top, bot, t, 40);
  smoke(g, L + ow * .4, bot - 6, bright(s.hc), t, 6, 26, 50); smoke(g, R0 - ow * .4, bot - 6, bright(s.ac), t + 30, 6, 26, 50); g.fillStyle = `rgba(255,250,225,${.42 - u * .3})`; g.fillRect(L, top, ow * 2, bot - top); g.restore();
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) poly(g, 'rgba(255,240,200,.05)', [L - i * 9, bot], [R0 + i * 9, bot], [mid + ow * (1.7 + i * .35), H], [mid - ow * (1.7 + i * .35), H]);
  for (let i = 0; i < 26; i++) { const h = hash(i * 53), a = (t / 160 + (h % 100) / 100) % 1; g.fillStyle = 'rgba(255,246,214,.45)'; g.fillRect(Math.round(mid + ((h >>> 7) % 200 - 100) / 100 * W * .45 + Math.sin(t / 30 + i) * 6), Math.round(H * (1 - a)), 1, 1); } g.restore();     // dust in the beam
  for (let i = 4; i >= 0; i--) {                                     // two lines, far to near, dark against the glare, each with a child by the hand
    const k = 1.45 / (1 + i * .42), y = bot + (H + 34 - bot) * Math.min(1.1, k * .82), gap = 24 + 38 * k;
    for (const [d, men] of [[-1, s.home], [1, s.away]]) {
      const x = mid + d * gap, m = men[(4 - i) % men.length], lk = recolour(m.look, .34 + i * .07 + u * .22, 'b' + i + (u * 8 | 0)), a = m.walk === 'applaud' && i < 3 ? 'applaud' : m.walk === 'swagger' || m.captain ? 'swagger' : 'walk';
      ellipse(g, x, y + 1, 17 * k, 3 * k, 'rgba(0,0,0,.45)'); if (a !== 'applaud') kid(g, lk, i + (d > 0 ? 5 : 0), 'kidwalk_back', t / STEP + i * 3, x - d * 27 * k, y + 2, k);
      pose(g, lk, a + '_back', t / STEP + i * 5 + (d > 0 ? 8 : 0), x, y, k);
    }
  }
}

// ── 4. THE WHOLE GROUND ───────────────────────────────────────────────────────
let tifo = null;
/** The home end's banner: their colours, their name, their best man with his arms to the sky. */
function banner(s) {
  const lk = s.stars[0].look, key = s.names[0] + lk.key + has('entry', lk); if (tifo?.key === key) return tifo;
  const w = 168, h = 118, c = mkCanvas(w, h), g = c.getContext('2d'), [R, G, B] = rgb(s.hc); c.key = key;
  for (let y = 0; y < h; y += 2) { const f = .45 + .5 * y / h; g.fillStyle = `rgb(${R * f | 0},${G * f | 0},${B * f | 0})`; g.fillRect(0, y, w, 2); }
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; if (i & 1) poly(g, 'rgba(255,244,205,.20)', [w / 2, 62], [w / 2 + Math.cos(a) * 160, 62 + Math.sin(a) * 160], [w / 2 + Math.cos(a + .35) * 160, 62 + Math.sin(a + .35) * 160]); }
  sprite(g, has('entry', lk) ? 'entry' : 'hero', lk, has('entry', lk) ? 'cross_front' : 'cheer_front', has('entry', lk) ? 21 : 3, w / 2, 108);
  text(g, s.names[0].slice(0, 9), w / 2, 98, '#ffffff', { size: s.names[0].length < 9 ? 2 : 1 }); g.fillStyle = '#f4f1e4'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2);
  return tifo = c;
}
function ground(g, W, H, t, len, s) {
  const b = bigStand(W, s.hc, s.ac), y = Math.round(smooth((t - 18) / (len - 62)) * (b.height - H)), sx = Math.round(20 + Math.sin(t / 60) * 8), mid = Math.round(W / 2);
  for (let x = 0; x < W; x += 12) { const up = Math.max(0, Math.sin(t / 5 + (x < mid ? 0 : 2.4) + x * .02)) > .75 ? 1 : 0; g.drawImage(b, x + sx, 100, 12, 230, x, 100 - y - up, 12, 230); }   // both ends bounce
  g.drawImage(b, sx, 0, W, 100, 0, -y, W, 100); g.drawImage(b, sx, 326, W, b.height - 326, 0, 326 - y, W, b.height - 326);
  // the tifo drops over the middle tier, line by line, and ripples
  const T = banner(s), down = smooth((t - 6) / 46), bx = mid - Math.round(W * .20) - T.width / 2 - 14; for (let i = 0; i < T.height * down; i += 3) g.drawImage(T, 0, i, T.width, 3, Math.round(bx + Math.sin(t / 9 + i * .09) * 2), 168 + i - y, T.width, 3);
  const words = s.names[1], ax = mid + Math.round(W * .25); if (down > .5) { const w = words.length * 16 + 22, k = smooth((t - 30) / 20); g.fillStyle = INK; g.fillRect(ax - w / 2 * k - 1, 205 - y, w * k + 2, 30); g.fillStyle = s.ac; g.fillRect(ax - w / 2 * k, 206 - y, w * k, 28); if (k > .9) text(g, words, ax, 212 - y, '#f4f1e4', { size: 2 }); }
  for (const [x, yy, col, o] of [[.07, 250, s.hc, 0], [.30, 318, s.hc, 40], [.45, 180, s.hc, 75], [.62, 318, s.ac, 20], [.80, 262, s.ac, 60], [.95, 312, s.ac, 90]]) {       // flares
    const c = bright(col), X = W * x, Y = yy - y; smoke(g, X, Y, c, t + o, 8, 30, 64); g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(puff(c, 24), X - 24, Y - 24); g.restore(); g.fillStyle = '#fff'; g.fillRect(X - 1 + (t >> 1) % 2, Y - 2, 3, 4);
  }
  flashes(g, W, 104 - y, 330 - y, t, 90); lights(g, W, H, t, 84 - y);
  // the big flag on the grass, carried by its corners
  const fy = 398 - y, fw = 78, fh = 13; for (const [d, col, trim] of [[-1, s.hc, s.home[0].look.parts[3]], [1, s.ac, s.away[0].look.parts[3]]]) for (let i = 0; i < fw; i += 2) { const X = mid + d * 142 - fw / 2 + i, w = Math.round(Math.sin(t / 8 + i * .16) * 1.6), stripe = Math.abs(i - fw / 2) < 11; g.fillStyle = INK; g.fillRect(X, fy + w - 1, 2, fh + 2); g.fillStyle = stripe ? trim : col; g.fillRect(X, fy + w, 2, fh); if (i % 12 === 0) { g.fillStyle = '#e8b52e'; g.fillRect(X, fy + w + fh, 3, 4); g.fillStyle = '#4a2c18'; g.fillRect(X, fy + w + fh - 2, 2, 2); } }
  for (let i = 10; i >= 0; i--) { const go = (t - 8 - i * 11) * .62, py = 338 + Math.max(0, go) - y; if (go > 0) for (const [d, men] of [[-1, s.home], [1, s.away]]) { const x = mid + 20 - sx + d * (8 + Math.min(18, go * .35)); g.save(); g.translate(Math.round(x), Math.round(py)); g.scale(.5, .5); ellipse(g, 0, 0, 7, 2, 'rgba(8,28,10,.5)'); sprite(g, 'small', i ? men[(i - 1) % men.length].look : REF(), 'walk_front', t / 4 + i * 3, 0, 0); g.restore(); } }
  for (let i = 0; i < 90; i++) { const h = hash(i * 7919), a = t - 20 - h % 40; if (a > 0) { g.fillStyle = [s.hc, '#f4f1e4', s.ac, GOLD][i & 3]; g.fillRect(Math.round(h % W + Math.sin(t * .07 + i) * 7), Math.round(((h >>> 8) % H + a * (.7 + i % 5 * .22)) % (H + 10)) - 5, 2, (t + i * 3 >> 3) & 1 ? 2 : 1); } }
}

// ── 5. ALONGSIDE THEM ─────────────────────────────────────────────────────────
function alongside(g, W, H, t, s, fansOf) {
  const pan = t * PACE + 260; backdrop(g, W, H, t, [...fansOf('home'), ...fansOf('away')], .85, pan);
  for (let i = 0; i < 3; i++) { const x = ((i * 190 - pan * .4) % 570 + 570) % 570 - 60; smoke(g, x, H - 74, bright(i & 1 ? s.ac : s.hc), t + i * 30, 6, 30, 70); }
  flashes(g, W, 26, H - 80, t, 34); lights(g, W, H, t, 0);
  for (let i = 0; i < 7; i++) { const x = ((i * 88 - pan * .92) % 616 + 616) % 616 - 40, up = hash(i * 7 + (t / 26 | 0)) % 4 === 0; sprite(g, 'crowd', recolour(fansOf('home')[i % 5] ?? REF(), .5, 'ph', { hair: 1, build: 1, style: null }), 'photo_front', up ? 1 : 0, x, H - 56); if (up && (t | 0) % 26 < 3) { g.fillStyle = '#fff'; g.fillRect(x - 3, H - 80, 7, 5); g.fillRect(x - 1, H - 83, 3, 11); } }   // photographers along the line
  const row = (men, y, off, d) => {
    for (let i = 6; i >= -1; i--) {
      const m = men[i], far = d > 0; let x = W * .74 - i * 72 + off + Math.sin(t / 90) * 6 + t * .16;
      if (i < 0) { hero(g, REF(), 'walk_side', t / STEP + off, x, y); if (!far) drawBall(g, x + 13, y, 41 + Math.round(Math.abs(Math.sin(t / 29 * Math.PI))), 0); continue; }
      const start = 18 + i * 17 + m.beat * .5, k = ONCE[m.walk] ? (t - start) / ONCE[m.walk] : 0, n = ONCE[m.walk] ? 24 - (m.walk === 'overline' ? 8 : 0) : 0, live = k > 0 && k < n;
      if (ONCE[m.walk] && k > 0) x -= m.walk === 'turf' ? smooth(k / 20) * 20 : m.walk === 'cross' ? 0 : -smooth(k / n) * 8;
      const a = ONCE[m.walk] ? live && m.walk !== 'cross' ? m.walk : 'walk' : m.walk, big = m === s.stars[far ? 1 : 0];
      if (big) aura(g, x, y + 2, 24, 104, bright(far ? s.ac : s.hc), t, 16);
      if (i % 2 === 0 && !live && a !== 'applaud') kid(g, m.look, i + (far ? 5 : 0), 'kidwalk_side', t / STEP * 1.15 + i * 4, x - 27, y + (far ? -4 : 3));
      ellipse(g, x, y, 20, 3, 'rgba(8,28,10,.4)');
      if (live && m.walk === 'cross') { const legs = t / STEP + i * 5; walkCross(g, m.look, k, legs, x, y); } else pose(g, m.look, a + '_side', live ? Math.min(n - 1, k) : t / (a === 'swagger' ? STEP * 1.12 : STEP) + i * 5 + off, x, y);
      if (live && m.walk === 'turf' && k > 9 && k < 14) for (let q = 0; q < 4; q++) { g.fillStyle = '#7bd66a'; g.fillRect(Math.round(x + 18 + q * 3 + (k - 9) * q), Math.round(y - 4 - (k - 9) * (3 + q)), 1, 2); }   // grass between his fingers
      if (big) { text(g, m.name, x, y - 113, GOLD); }
    }
  };
  row(s.away, H - 40, 26, 1); row(s.home, H - 14, 0, -1);
}
/** He crosses himself without breaking step: the arms and chest of one pose on the legs of his walk. */
function walkCross(g, lk, k, legs, x, y) {
  const cut = 50, half = (top, fn) => { g.save(); g.beginPath(); g.rect(x - 70, top ? y - 130 : y - cut, 140, top ? 130 - cut : cut + 12); g.clip(); fn(); g.restore(); };
  if (!has('entry', lk)) return sprite(g, 'hero', lk, 'walk_side', legs, x, y);
  half(false, () => sprite(g, 'hero', lk, 'walk_side', legs, x, y)); half(true, () => sprite(g, 'entry', lk, 'cross_side', Math.min(23, k), x, y));
}

// ── 6. THE ANTHEM ─────────────────────────────────────────────────────────────
function anthem(g, W, H, t, len, s) {
  const b = bigStand(W, s.hc, s.ac), mid = Math.round(W / 2), gap = 34, line = [...[...s.home].reverse(), null, ...s.away], from = (line.length - 1) * gap / 2, go = smooth(t / (len - 14)), camX = -from * .78 + go * from * 1.56;
  g.drawImage(b, -20 - Math.round(camX * .05), -(b.height - H)); flashes(g, W, 0, H - 90, t, 30);
  smoke(g, W * .2 - camX * .1, H - 74, bright(s.hc), t, 7, 32, 80); smoke(g, W * .82 - camX * .1, H - 74, bright(s.ac), t + 30, 7, 32, 80);
  for (let y = H - 54; y < H; y += 9) { g.fillStyle = (y - H + 54) / 9 & 1 ? '#4ba440' : '#419638'; g.fillRect(0, y, W, 9); }
  g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, H - 9, W, 2);
  const X = i => mid + i * gap - from - camX, seen = i => X(i) > -50 && X(i) < W + 50, mate = i => line[i] && line[i].look && !line[i].gk;
  line.forEach((m, i) => { if (m && seen(i) && s.stars.includes(m)) aura(g, X(i), H - 8, 26, 106, bright(i < s.home.length ? s.hc : s.ac), t, 16); });
  line.forEach((m, i) => {                                           // home: arms round each other. Away: hand on heart, or hands behind his back
    if (!seen(i)) return; const x = X(i), y = H - 14; ellipse(g, x, y, 20, 3, 'rgba(8,28,10,.4)');
    if (!m) { pose(g, REF(), 'behind_front', t / 14, x, y); return; }
    const mine = i < s.home.length, a = mine ? m.gk ? 'behind' : 'linked' : m.gk || m.beat % 3 === 0 ? 'behind' : 'heart'; pose(g, m.look, a + '_front', t / 13 + (mine ? 0 : m.beat), x, y);
  });
  line.forEach((m, i) => { if (m && i % 2 && seen(i)) kid(g, m.look, i, 'kidstand_front', t / 9 + i * 5, X(i) + 2, H - 4); });
  lights(g, W, H, t, 0); drawBall(g, X(s.home.length), H - 3, 0, 0);
  const near = line.findIndex((m, i) => m && s.stars.includes(m) && Math.abs(X(i) - mid) < 60); if (near >= 0) text(g, line[near].name, X(near), H - 121, GOLD);
}

/** Are the men you see first drawn yet? The scene holds on black for a moment if not. */
export const walkReady = men => [men.home, men.away].every(t => t.slice(0, 5).every(m => has('entry', m.look)));

/** The whole thing. c.men: {home, away} = [{name, look, star, style, captain, gk}]; best men and captains are marked by index.html. */
export function walkIn(g, W, H, c, fansOf) {
  const age = c.age, n = Math.max(0, SHOTS.findLastIndex(s => age >= s)), k = Math.min(LENGTHS.length - 1, n), t = age - SHOTS[k], len = LENGTHS[k];
  const home = habits(c.men.home), away = habits(c.men.away), best = m => m.find(p => p.star) ?? m.find(p => p.captain) ?? m[0];
  const s = { home, away, hc: home[0].look.parts[2], ac: away[0].look.parts[2], names: c.names, stars: [best(home), best(away)] };
  [() => tunnel(g, W, H, t, len, s), () => stare(g, W, H, t, len, s), () => light(g, W, H, t, len, s), () => ground(g, W, H, t, len, s), () => alongside(g, W, H, t, s, fansOf), () => anthem(g, W, H, t, len, s)][k]();
  const last = k === LENGTHS.length - 1, bar = last ? 0 : 10;
  if (last && t > 52) { g.save(); g.globalAlpha = Math.min(1, (t - 52) / 12); caption(g, W, 16, c.title, c.sub, '#6effc1'); g.restore(); }
  else if (k === 3 && t > 40) { g.globalAlpha = Math.min(1, (t - 40) / 14); text(g, c.sub, W / 2, 14, '#f4f1e4'); g.globalAlpha = 1; }
  g.fillStyle = INK; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);                                 // widescreen bars
  if (age > 40) text(g, 'SHOOT: SKIP', W - 6, H - (bar ? 9 : 12), '#b9bccb', { align: 'right' });
  const cut = Math.max(0, 1 - t / 8, last ? 1 - (len - t) / 10 : k === 0 ? 1 - t / 20 : 0); if (cut > 0) { g.fillStyle = k === 3 && t < 8 ? `rgba(255,250,230,${cut})` : `rgba(10,12,20,${cut})`; g.fillRect(0, 0, W, H); }   // out of the tunnel into white light
}

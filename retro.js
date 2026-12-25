// ═══════════════════════════════════════════════════════════════════════════
//  NAIJA 5S — RETRO PIXEL ART LAYER
//  Player sprites are rendered from one Blender rig (art/blender). The atlas PNGs
//  hold part numbers and shade bands, not colours, so any kit is painted on here.
//  Everything draws at 1 unit = 1 art pixel; index.html scales the result up.
// ═══════════════════════════════════════════════════════════════════════════
import { STYLES, styleOf } from './signatures.js';
import { PITCH, CANVAS } from './game.config.js';
import STAMP from 'virtual:art';

const { x: PX, y: PY, w: PW, h: PH, midX: MX, midY: MY } = PITCH;
export const INK = '#10131c';
// The drawn world is much bigger than the 800x480 pitch area: phones scroll past the goals to keep play clear of the thumbs.
export const WORLD = { x0: PX - 428, y0: -100, x1: PX + PW + 428, y1: PY + PH + 102 };
const TOP = 16, TY1 = PY + PH + 44;
/** Where a spot on the flat pitch appears across the picture (see CANVAS.lean), and the way back. */
const widthAt = y => 1 + CANVAS.lean * (Math.max(TOP, Math.min(TY1, y)) - MY);
export const lean = (x, y) => MX + (x - MX) * widthAt(y);
export const unlean = (x, y) => MX + (x - MX) / widthAt(y);
const TRACK = 28, TX0 = PX - 106, TX1 = PX + PW + 106, SEEN0 = PX - 228, SEEN1 = PX + PW + 228;   // turf edges; how far the desktop camera looks
const along = x => Math.round(PX + (x - 28) * PW / 744);   // spreads touchline people over the pitch length

const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const lum = h => { const [r, g, b] = rgb(h); return (r * 3 + g * 6 + b) / 2550; };
export const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h ^ h >>> 9) >>> 0; };
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ── ATLASES ───────────────────────────────────────────────────────────────────
const atlas = {}, fileOf = f => `./sprites/retro/${f}?v=${STAMP[f] ?? 0}`;
const loadImage = async src => {
  const r = await fetch(src); if (!r.ok) throw new Error('missing ' + src);
  return createImageBitmap(await r.blob());   // unpacked off the main thread
};
// One byte per pixel (part * 3 + shade, 0 = empty) instead of a canvas per sheet: phones close pages that hold too much canvas.
// Read a few rows at a time, one sheet after another: a match opens while this goes on and must not stutter.
let reader = null, reading = Promise.resolve();
const breathe = () => new Promise(r => setTimeout(r));
const indexed = img => reading = reading.catch(() => {}).then(async () => {
  const w = img.width, h = img.height, out = new Uint8Array(w * h), ROWS = 64; let since = performance.now();
  reader ??= mkCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  for (let y = 0; y < h; y += ROWS) {
    if (performance.now() - since > 5) { await breathe(); since = performance.now(); }
    if (reader.canvas.width !== w || reader.canvas.height !== ROWS) { reader.canvas.width = w; reader.canvas.height = ROWS; }
    const n = Math.min(ROWS, h - y); reader.clearRect(0, 0, w, ROWS); reader.drawImage(img, 0, y, w, n, 0, 0, w, n);
    const q = reader.getImageData(0, 0, w, n).data;
    for (let k = 0, o = y * w; k < q.length; k += 4, o++) if (q[k + 3]) out[o] = Math.round(q[k] / 12) * 3 + Math.round(q[k + 1] / 80);
  }
  img.close?.(); return { w, px: out };
});
// The menus need the portraits and the crowd's own small sheets: well under a megabyte, loaded before the game opens. Match and
// cutscene sheets (one per head and build) and the star runs (one per head and style) load when somebody needs them: all of them
// together would be far too much for a phone.
const FANS = [[0, 1], [1, 1], [2, 1], [3, 1], [6, 1], [7, 1], [0, 0], [3, 2]];        // [hair, build] of the crowd; keep in step with CROWD in pack_sprites.py
const sheetNo = lk => lk.build * HEADS + lk.hair, asking = new Map();
function fetchSheet(set, no) {
  const A = atlas[set]; if (!A || A.sheets[no]) return Promise.resolve();
  const src = fileOf(`${set}-${no}.webp`);
  if (!asking.has(src)) asking.set(src, loadImage(src).then(indexed).then(sheet => { A.sheets[no] = sheet; }).catch(e => console.warn(e.message)).finally(() => asking.delete(src)));
  return asking.get(src);
}
/** Everything the menus need. progress(0..1) is told as it comes in. */
export async function loadArt(progress = () => {}) {
  const first = { crowd: FANS.map(([hair, build]) => sheetNo({ hair, build })), card: Array.from({ length: HEADS }, (_, h) => h), coach: Array.from({ length: STAFF }, (_, h) => h), small: [], hero: [], styles: [] };
  const sets = Object.keys(first), all = sets.length + 1 + sets.reduce((n, k) => n + first[k].length, 0); let done = 0; const tick = () => progress(++done / all);
  const font = Promise.race([document.fonts.load(`8px 'Press Start 2P'`), new Promise(r => setTimeout(r, 3000))]).catch(() => { /* falls back to monospace */ }).then(tick);
  await Promise.all([font, ...sets.map(async n => {
    const got = await fetch(fileOf(n + '.json')); if (!got.ok) throw new Error('missing ' + n); const meta = await got.json(); tick();
    if (n === 'styles') { for (const k in meta) atlas['style-' + k] = { anims: meta[k], sheets: [] }; return; }
    atlas[n] = { ...meta, sheets: [] };
    await Promise.all(first[n].map(no => fetchSheet(n, no).then(tick)));
  })]);
}
/** Once the game is open: one body of each size to stand in for anybody whose own sheet is not here yet. */
export const loadStandIns = () => fetchSheet('small', HEADS).then(() => fetchSheet('hero', HEADS));
/** Fetch these players' sheets into the phone's store without unpacking them, one at a time, so their match opens quickly. */
export async function warm(looks) {
  const files = new Set(looks.flatMap(lk => [`small-${sheetNo(lk)}`, `hero-${sheetNo(lk)}`, ...(lk.style ? [`style-${lk.style}-${lk.hair}`] : [])]));
  for (const f of files) try { await (await fetch(fileOf(f + '.webp'), { priority: 'low' })).blob(); } catch { return; }
}
/** Get the sheets these looks need, and let go of the ones nobody does. */
export function prepare(looks) {
  const keep = new Map([['small', new Set([HEADS])], ['hero', new Set([HEADS])]]), want = (set, no) => (keep.get(set) ?? keep.set(set, new Set()).get(set)).add(no);
  for (const lk of looks) { want('small', sheetNo(lk)); want('hero', sheetNo(lk)); if (lk.style) want('style-' + lk.style, lk.hair); }
  for (const set in atlas) if (set !== 'card' && set !== 'coach' && set !== 'crowd') atlas[set].sheets.forEach((_, no) => { if (!keep.get(set)?.has(no)) delete atlas[set].sheets[no]; });
  return Promise.all([...keep].flatMap(([set, nos]) => [...nos].map(no => fetchSheet(set, no))));
}

// ── LOOKS: who wears what ─────────────────────────────────────────────────────
const SKIN = [.58, .66, .76, .86, .94, 1.02, 1.09, 1.16];
const HAIR = ['#17110f', '#17110f', '#221611', '#17110f', '#2c1a10', '#17110f', '#3a2012', '#17110f', '#c9952f', '#17110f', '#8a3a1c', '#17110f'];
const HEADS = 14, STAFF = 7;      // player hairstyles and coach characters in the atlases
const scale = (h, f) => '#' + rgb(h).map(v => Math.min(255, Math.round(v * f)).toString(16).padStart(2, '0')).join('');
const make = (hair, parts, build = 1, style = null) => ({ hair, parts, build, style, key: hair + '/' + build + (style ?? '') + parts.join('') });
// Part order matches PARTS in art/blender/footballer.py; the last entry is the outline.
function look(hair, o) {
  const legs = o.legs ?? o.skin;
  return make(hair, [o.skin, o.hairCol, o.shirt, o.trim, o.shorts, o.sock, o.boot ?? '#20232f', o.hand ?? o.skin, '#0c0a10', o.number ?? o.trim, legs, o.arm ?? o.skin, o.prop ?? '#2b3040', o.glass ?? '#f2c033', o.beard ?? o.skin, o.band ?? o.hairCol, INK], o.build, o.style);   // no beard = skin, no band = hair
}
/** Height in cm and body build (0 compact, 1 standard, 2 tall). His build goes with the way he runs, so it never changes. Keepers are the big ones. */
export function physique(p) {
  const h = hash('body' + String(p.name).toUpperCase()), style = styleOf(p), k = h % 10, build = style ? STYLES[style].build : (p.natural ?? p.role) === 'gk' ? k < 2 ? 1 : 2 : k < 3 ? 0 : k < 8 ? 1 : 2;
  return { build, cm: [167, 176, 187][build] + (h >>> 5) % 9 };
}
const grassy = c => { const [r, g, b] = rgb(c); return g > r * 1.25 && g > b * 1.15; };   // green socks vanish into the pitch
const lookCache = new Map(), faceOf = p => String(p.name).toUpperCase() + (p.face ?? p.role) + (p.alt || '');
const features = p => { const h = hash(faceOf(p)); return { h, hair: (h >>> 4) % HEADS, skin: (h >>> 9) % SKIN.length, tint: (h >>> 13) % HAIR.length, beard: (h >>> 17) % 5 < 2 }; };
const dyed = f => f.hair === 11 || lum(HAIR[f.tint]) > .25;
/** No doubles: at most two of these players share a haircut, and those two differ in skin and beard. Bright hair stays rare. Settles p.alt for anyone who has none. */
export function distinct(players) {
  const seen = []; const clash = f => { const same = seen.filter(q => q.hair === f.hair); return same.length > 1 || dyed(f) && seen.filter(dyed).length * 7 >= players.length || same.some(q => Math.abs(q.skin - f.skin) < 2 || q.beard === f.beard); };
  for (const p of players) if (p.alt != null) seen.push(features(p));
  for (const p of players) if (p.alt == null) { p.alt = 0; for (let n = 0; n < 3000 && clash(features(p)); n++) p.alt++; seen.push(features(p)); }
}
export function playerLook(p, col) {
  const id = [p.name, p.team, p.face ?? p.role, p.natural, p.alt, p.star, col.shirt, col.gkShirt, col.shorts, col.skin].join();
  if (!lookCache.has(id)) {
    const { h, hair, skin, tint, beard } = features(p), gk = p.role === 'gk', shirt = gk ? col.gkShirt ?? col.shirt : col.shirt, more = hash('kit' + faceOf(p)), odds = n => (more >>> n * 4) % 16;
    const trim = Math.abs(lum(col.shorts) - lum(shirt)) > .22 ? col.shorts : lum(shirt) > .5 ? '#1c1917' : '#f4f1e4', black = '#17110f';
    const hairCol = HAIR[tint], bright = ['#e3b341', '#efe6d2', '#c4512a', '#e3b341', '#7a4a22'][odds(0) % 5];
    // Head 11 wears the band colour as dyed curls, head 8 as beads. Sleeves: his own arms, long, or a layer underneath.
    const band = hair === 11 ? bright : hair === 8 ? ['#e3b341', '#f4f1e4', shirt, '#3fe0ff'][odds(0) % 4] : [null, null, trim, '#f4f1e4', shirt, black][odds(0) % 6], arm = odds(1) < 3 ? shirt : odds(1) < 5 ? '#f4f1e4' : odds(1) === 5 ? '#1c1a20' : null;
    lookCache.set(id, look(hair, { build: physique(p).build, style: p.star && !gk ? styleOf(p) : null, skin: scale(col.skin, SKIN[skin]), hairCol, beard: beard ? black : null, band, shirt, trim, shorts: gk ? '#20232f' : col.shorts, sock: grassy(shirt) ? '#f4f1e4' : shirt,
      hand: gk ? col.gloves ?? '#ffffff' : odds(2) === 0 ? '#20232f' : null, arm: gk ? shirt : arm, legs: !gk && odds(3) < 2 ? '#1c1a20' : null, prop: hair === 12 ? '#101116' : null, boot: ['#ffffff', '#ffd23e', '#ff5a36', '#3fe0ff', '#ff5fb0', '#b6ff3a'][odds(4) % 6] }));
  }
  return lookCache.get(id);
}
export const wearsSuit = who => who === 1 || who === 2 || who === 4;
/** One of seven staff characters; the same name always gets the same colours. */
export function coachLook(name, who, col) {
  const h = hash(name), suited = wearsSuit(who), jacket = suited ? ['#33406b', '#4a4a55', '#5b3a30'][h % 3] : [col.shirt, '#20232f', '#d9592b'][h % 3];
  const hairCol = who === 6 || who === 2 ? ['#b9b6ae', '#8b8b90'][(h >>> 4) % 2] : '#17110f', beard = who === 1 && (h >>> 6) & 1 ? null : who === 6 ? '#d8d2c4' : hairCol;
  return look(who, { skin: scale(col.skin, SKIN[(h >>> 3) % 8]), hairCol, beard, band: [col.shirt, '#b3262e', '#1d4ed8', col.shirt, '#b3262e', ['#14625a', '#6d3a8c', '#1d3f8a'][h % 3], null][who], shirt: jacket, trim: '#f4f1e4', shorts: '#232838', sock: scale(jacket, .72), legs: '#232838', arm: jacket, number: '#f4f1e4', glass: '#20232f' });
}
const suit = (shirt, i) => look(0, { skin: ['#7a4a28', '#8f5a34'][i], hairCol: i ? '#8b8b90' : '#17110f', shirt, trim: '#f4f1e4', shorts: '#232838', sock: '#232838', legs: '#232838', arm: shirt });

// Recoloured strip of one animation, painted once per look.
const strips = new Map(); let blank;
function strip(set, lk, anim) {
  const key = set + anim + lk.key; let s = strips.get(key);
  if (s) { strips.delete(key); strips.set(key, s); return s; }           // most recently used go to the back
  const styled = set === 'small' && lk.style && atlas['style-' + lk.style]?.anims[anim] ? 'style-' + lk.style : null;
  const at = set === 'card' || set === 'coach' ? lk.hair : sheetNo(lk), S = atlas[set];
  if (styled) fetchSheet(styled, lk.hair); if (!S.sheets[at]) fetchSheet(set, at);
  // Not here yet: his ordinary run, or anybody's body, until it is. Never kept.
  const A = styled && atlas[styled].sheets[lk.hair] ? atlas[styled] : S, src = A !== S ? A.sheets[lk.hair] : S.sheets[at] ?? S.sheets[HEADS] ?? S.sheets.find(Boolean), draft = !!(styled && A === S || !styled && !S.sheets[at]);
  if (!src) return blank ??= Object.assign(mkCanvas(1, 1), { n: 1, w: 1, h: 1, ox: 0, oy: 1 });   // nothing at all yet: leave the spot empty for a moment
  if (draft && (s = strips.get(key + '?'))) return s;
  if (strips.size >= 600) for (const k of [...strips.keys()].slice(0, 60)) strips.delete(k);
  const [sx, sy, n, w, h, ox, oy] = A.anims[anim];
  s = mkCanvas(w * n, h); const g = s.getContext('2d');
  const pal = lk.parts.map((c, i) => { const [r, gr, b] = rgb(set !== 'small' && set !== 'crowd' && i === 12 ? '#f4f4f0' : c);   // hero slot 12 = eye whites
    return i === lk.parts.length - 1 ? [[r, gr, b], [r, gr, b], [r, gr, b]]
    : [[r * .68, gr * .68, b * .76 + 6], [r, gr, b], [r * 1.16 + 10, gr * 1.16 + 10, b * 1.12 + 8]]; });
  const d = g.createImageData(w * n, h), q = d.data;
  for (let y = 0, k = 0; y < h; y++) for (let o = (sy + y) * src.w + sx, e = o + w * n; o < e; o++, k += 4) {
    const v = src.px[o]; if (v) { const c = pal[(v / 3 | 0) - 1][v % 3]; q[k] = c[0]; q[k + 1] = c[1]; q[k + 2] = c[2]; q[k + 3] = 255; }
  }
  g.putImageData(d, 0, 0);
  strips.set(draft ? key + '?' : key, s); return Object.assign(s, { n, w, h, ox, oy });
}
export const frameCount = (set, anim) => atlas[set].anims[anim][2];
/** Every match animation, in an order both phones of a friend match agree on. */
export const animNames = () => Object.keys(atlas.small.anims).sort();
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
export function line(g, x0, y0, x1, y1, w = 1) {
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
const SIDEWAYS = BALLS.map(b => b.map((_, j) => b.map(r => r[j]).join('')));
/** side: spinning round like a top (a curler). squash: 0..0.45, flat against the turf. */
export function drawBall(g, x, y, z, spin, fire, side, squash = 0) {
  x = Math.round(x); y = Math.round(y); const by = Math.round(y - z);
  ellipse(g, x, y + 1, z > 14 ? 2 : 3, 1, 'rgba(0,0,0,.35)');
  if (squash > .16 && z < 5) { ellipse(g, x, by - 1, 5, 2, INK); g.fillStyle = BC.w; g.fillRect(x - 4, by - 2, 8, 2); g.fillRect(x - 3, by - 3, 6, 1); g.fillStyle = BC.k; g.fillRect(x - 1, by - 2, 2, 1); g.fillStyle = BC.s; g.fillRect(x - 3, by, 6, 1); return; }
  ellipse(g, x, by - 2, 4, 3, INK); g.fillRect(x - 3, by - 5, 6, 7);
  (side ? SIDEWAYS : BALLS)[((Math.floor(spin * 1.3) % 4) + 4) % 4].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = fire ? { w: '#ffe27a', k: '#e8481f', s: '#ff9a2e' }[c] : BC[c]; g.fillRect(x - 3 + i + (i > 2 ? 1 : 0), by - 4 + j, i === 2 ? 2 : 1, 1); } }));
}

// ── PITCH + STADIUM SHELL (static, painted once) ──────────────────────────────
export function buildPitch() {
  // Painted flat, then every row is squeezed or stretched into the leaning picture
  const out = mkCanvas(WORLD.x1 - WORLD.x0, WORLD.y1 - WORLD.y0), FX0 = Math.floor(unlean(WORLD.x0, TOP)), FX1 = Math.ceil(unlean(WORLD.x1, TOP));
  const c = mkCanvas(FX1 - FX0, out.height), g = c.getContext('2d'), r = rnd(77);
  g.translate(-FX0, -WORLD.y0);
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  box(FX0, WORLD.y0, c.width, c.height, '#161b2b');
  // top stand: roof, back wall, then one concrete step per row of fans
  box(FX0, WORLD.y0, c.width, 9, '#39435e'); box(FX0, WORLD.y0 + 9, c.width, 3, '#f2c033'); box(FX0, WORLD.y0 + 12, c.width, 8, '#0f1320');
  for (let x = FX0 + 20; x < FX1; x += 96) box(x, WORLD.y0 + 3, 40, 3, '#fff6c9');
  for (let y = WORLD.y0 + 20; y < 6; y += 14) { box(FX0, y, c.width, 14, '#2a3147'); box(FX0, y, c.width, 1, '#3d4763'); }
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
  for (const [x0, w] of [[FX0, TX0 - FX0], [TX1, FX1 - TX1]]) { box(x0, 14, w, c.height, '#2a3147'); for (let x = x0; x < x0 + w; x += 11) box(x, 14, 1, c.height, '#3d4763'); }
  const fh = TY1 - 16; box(TX0, 16, 4, fh, '#e9e4d2'); box(TX1 - 4, 16, 4, fh, '#e9e4d2'); box(TX0 + 4, 16, 1, fh, '#1a4d1e'); box(TX1 - 5, 16, 1, fh, '#1a4d1e');
  // dirt track behind each goal, and the sponsors' mats lying on the grass either side of the net
  for (const x0 of [TX0 + 5, TX1 - 5 - TRACK]) {
    box(x0, TOP, TRACK, fh, '#8a5b41');
    for (let i = 0; i < fh * 3; i++) box(x0 + Math.floor(r() * TRACK), TOP + Math.floor(r() * fh), r() < .4 ? 2 : 1, 1, r() < .5 ? '#7a4e37' : '#9a6a4d');
  }
  for (const s of [-1, 1]) for (const [y, msg, bg, fg] of [[MY - 164, 'NAIJA 5S', '#0a8f4c', '#f4f1e4'], [MY + 164, s < 0 ? 'SUYA SPOT' : 'EJE O!', '#b3261e', '#ffd84e']]) {
    const x = (s < 0 ? PX : PX + PW) + s * 40; box(x - 19, y - 74, 38, 148, INK); box(x - 18, y - 73, 36, 146, bg);
    const t = mkCanvas(146, 36); text(t.getContext('2d'), msg, 73, 11, fg, { size: 2, out: null });   // lettered flat, then turned as a picture
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.rotate(s * -Math.PI / 2); g.drawImage(t, -73, -18); g.restore();
  }
  // technical area and dugouts
  for (let x = MX - 180; x < MX + 180; x += 10) box(x, PY + PH + 12, 6, 1, L);
  for (const s of [-1, 1]) {
    const x = MX + s * 62 - 52; box(x, TY1 - 8, 104, 14, INK); box(x + 1, TY1 - 7, 102, 6, '#7fb4d6'); box(x + 1, TY1 - 7, 102, 2, '#c4e4f5'); box(x + 1, TY1 - 1, 102, 6, '#39435e');
    for (let k = 20; k < 104; k += 20) box(x + k, TY1 - 7, 1, 12, INK);
  }
  box(FX0, TY1, MX - 114 - FX0, 9, '#1c2234'); box(MX + 114, TY1, FX1 - MX - 114, 9, '#1c2234');
  box(FX0, TY1, MX - 114 - FX0, 2, '#4a5573'); box(MX + 114, TY1, FX1 - MX - 114, 2, '#4a5573');
  box(FX0, TY1 + 9, c.width, 60, '#232a3e');
  const o = out.getContext('2d'); o.imageSmoothingEnabled = false;
  for (let i = 0; i < out.height; i++) { const y = i + WORLD.y0, k = widthAt(y); o.drawImage(c, unlean(WORLD.x0, y) - FX0, i, out.width / k, 1, 0, i, out.width, 1); }
  return out;
}

// ── ADVERTISING BOARDS ────────────────────────────────────────────────────────
const ADS = [['NAIJA 5S', '#0a8f4c', '#fff'], ['JOLLOF HOT!', '#e2492f', '#fff'], ['SUPER LEAGUE', '#f2c033', '#1c1917'], ['SUYA SPOT', '#7b2fb8', '#fff'], ['OKADA XPRESS', '#1f5fd0', '#fff'], ['EJE O!', '#f4f1e4', '#0a8f4c'], ['PUFF PUFF', '#e98b1b', '#fff'], ['ZOBO COLD', '#a11d4d', '#fff'], ['NO STOP!', '#1c2234', '#f2c033']];
export function drawBoards(g, t, goalCol) {
  const n = 9, x0 = Math.round(lean(TX0 + 4, TOP)), w = Math.floor((lean(TX1 - 4, TOP) - x0) / n);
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
    return look(FANS[i % 8][0], { build: FANS[i % 8][1], beard: i % 3 ? null : '#17110f', skin, hairCol: HAIR[i % 12], shirt, trim: own ? '#f4f1e4' : shirt, shorts: '#2b3040', sock: '#2b3040', legs: '#2b3040' }); });
  const looks = { home: wardrobe(home), away: wardrobe(away) }; fans = [];
  const add = (x, y, team, kind, dir = 1) => fans.push({ x: x + Math.round(r() * 3 - 1), y, team, kind, dir, look: pick(looks[r() < .9 ? team : team === 'home' ? 'away' : 'home']), ph: r() * 6.28, seed: r(), flag: kind === 'top' && r() < .035 });
  for (let y = WORLD.y0 + 50; y <= 8; y += 14) for (let x = WORLD.x0 + 4 + (y / 14 & 1) * 6; x < WORLD.x1; x += 13) add(x, y, x < MX ? 'home' : 'away', 'top');
  for (let y = 34; y < TY1 + 10; y += 15) for (let k = 0; ; k++) { const Y = y + k % 3 * 5, a = lean(TX0, Y) - 9 - k * 14; if (a < WORLD.x0 + 4) break; add(a, Y, 'home', 'side', 1); add(2 * MX - a, Y, 'away', 'side', -1); }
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
    for (const f of far) if (f.x > x0 - 12 && f.x < x0 + W + 12) sprite(a, 'crowd', f.look, f.kind === 'low' ? 'idle_back' : f.kind === 'side' ? 'idle_side' : 'idle_front', 0, f.x, f.y, f.dir < 0);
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
    sprite(g, 'crowd', f.look, a, k, f.x, f.y + dy, f.dir < 0);
    if (f.flag) { const w = Math.round(Math.sin(t * .09 + f.ph) * 2), X = Math.round(f.x) + 7, Y = f.y - 46; g.fillStyle = '#d9d2bd'; g.fillRect(X, Y, 1, 24); ['#0a8f4c', '#f4f1e4', '#0a8f4c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(X + 1 + i * 5, Y + (i === 1 ? w : i === 2 ? -w : 0), 5, 9); }); }
  }
}
export function drawExtras(g, t) { extras.forEach(([x, a, lk, rate], i) => { x = lean(x, 40); shadow(g, x, 40, 6); sprite(g, 'crowd', lk, a, t / rate + i, x, 40); }); }
const MGR = { calm: ['idle_front', 16], celebrate: ['cheer_front', 5], disappointed: ['sad_front', 14], point: ['point_side', 14], clap: ['clap_front', 9] };
export function drawManager(g, x, y, shirt, i, pose, t) { const [a, rate] = MGR[pose] ?? MGR.calm; shadow(g, x, y, 6); sprite(g, 'crowd', suit(shirt, i), a, t / rate, x, y, i === 1); }
export function shadow(g, x, y, r = 7) { ellipse(g, x, y, r, 2, 'rgba(8,28,10,.38)'); }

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
// ── THE WALK OUT: tunnel, the whole stadium, the two lines, the line-up ───────
const SHOTS = [0, 135, 290, 430, 580];
export const WALK_IN = SHOTS[4];
const STEP = 3.6, PACE = 1.07;                                   // ticks per walk frame, and the ground one tick covers at that rhythm
const dimmed = new Map();
const dim = (lk, f, b = 0) => { const k = lk.key + f; if (!dimmed.has(k)) dimmed.set(k, { ...lk, key: k, parts: lk.parts.map(h => '#' + rgb(h).map((v, i) => Math.min(255, Math.round(v * f + (i === 2 ? b : 0))).toString(16).padStart(2, '0')).join('')) }); return dimmed.get(k); };
const heroAt = (g, lk, a, k, x, y, s, flip) => { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(s, s); sprite(g, 'hero', lk, a, k, 0, 0, flip); g.restore(); };
const REF = () => look(0, { build: 1, skin: '#7a4a28', hairCol: '#17110f', shirt: '#f2d21f', trim: '#20232f', shorts: '#20232f', sock: '#20232f' });
const smooth = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));
let bowl = null;
/** The far side of the ground, floor to roof, painted once per fixture: three tiers and thousands of people. */
function bigStand(W, hc, ac) {
  const key = [W, hc, ac].join(); if (bowl?.key === key) return bowl;
  const H = 420, c = mkCanvas(W + 40, H), g = c.getContext('2d'), r = rnd(41), w = W + 40, m = w / 2; c.key = key;
  for (let y = 0; y < 120; y += 4) { g.fillStyle = `rgb(${8 + y * .10 | 0},${10 + y * .16 | 0},${26 + y * .34 | 0})`; g.fillRect(0, y, w, 4); }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(r() * w | 0, r() * 70 | 0, 1, 1); }
  const bend = x => Math.round(((x - m) / m) ** 2 * 26);           // the bowl wraps round: ends sit higher and nearer
  // roof: a deep steel lip with a row of lamps
  for (let x = 0; x < w; x++) { const y = 74 - bend(x); g.fillStyle = '#0a0d18'; g.fillRect(x, y, 1, 30); g.fillStyle = '#39415a'; g.fillRect(x, y, 1, 2); g.fillStyle = '#1a2036'; g.fillRect(x, y + 12, 1, 1); if (x % 14 < 1) { g.fillStyle = '#39415a'; g.fillRect(x, y + 2, 1, 22); } if (x % 12 > 3) { g.fillStyle = '#fff6c9'; g.fillRect(x, y + 24, 1, 3); } }
  const fan = ['#7a4a28', '#5d3820', '#8f5a34', '#4a2c18'];
  [[104, 24, 2, .62], [172, 26, 3, .80], [262, 18, 4, 1]].forEach(([top, rows, s, lit], tier) => {
    for (let j = 0; j < rows; j++) for (let x = (j & 1) * (s >> 1); x < w; x += s) {
      const y = top + j * s - bend(x) * (1 - tier * .22) | 0, home = x < m - 12 || (x < m + 12 && r() < .5), q = r();
      let col = q < .60 ? (home ? hc : ac) : q < .74 ? '#f4f1e4' : q < .86 ? fan[r() * 4 | 0] : '#1b2036';
      const letter = tier === 1 && (home ? (x - j * 3) : (x + j * 3)) % 60; if (letter >= 0 && letter < 14 && tier === 1) col = home ? '#f4f1e4' : '#ffd84e';   // card display: slanted bars
      const [R, G, B] = rgb(col), f = lit * (.72 + .28 * r());
      g.fillStyle = `rgb(${R * f | 0},${G * f | 0},${B * f + 6 | 0})`; g.fillRect(x, y, s, s); if (s > 2 && r() < .55) { const [a, b, d] = rgb(fan[r() * 4 | 0]); g.fillStyle = `rgb(${a * f | 0},${b * f | 0},${d * f | 0})`; g.fillRect(x, y, s - 1, s >> 1); }
      if (x % 74 < s) { g.fillStyle = `rgba(150,158,180,${.55 * lit})`; g.fillRect(x, y, s, s); }                  // stairways
    }
    for (let x = 0; x < w; x++) { const y = top + rows * s - bend(x) * (1 - tier * .22) | 0; g.fillStyle = INK; g.fillRect(x, y, 1, 14); g.fillStyle = tier === 2 ? '#0a8f4c' : '#2b3352'; g.fillRect(x, y + 1, 1, 8); if (tier < 2 && (x >> 3) % 9 < 6) { g.fillStyle = x < m ? hc : ac; g.fillRect(x, y + 3, 1, 4); } }
  });
  // pitch side
  for (let y = 340; y < H; y++) { const v = (y - 340) / 80; g.fillStyle = Math.floor(v * v * 3 + v * 5) & 1 ? '#4ba440' : '#419638'; g.fillRect(0, y, w, 1); }
  g.fillStyle = '#c98a52'; g.fillRect(0, 334, w, 7);
  // tunnel mouth
  g.fillStyle = INK; g.fillRect(m - 25, 300, 50, 40); g.fillStyle = '#5b6470'; g.fillRect(m - 25, 298, 50, 3); g.fillStyle = '#05070d'; g.fillRect(m - 21, 304, 42, 36); g.fillStyle = '#fff6c9'; g.fillRect(m - 14, 304, 28, 1);
  return bowl = c;
}
function lights(g, W, H, t, y0) {                                  // slow searchlights and camera flashes
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const x = W * (.12 + i * .253), a = Math.sin(t / 46 + i * 1.9) * .5, L = H * 1.5; g.fillStyle = 'rgba(150,170,255,.055)'; for (const w of [.10, .05]) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + Math.sin(a - w) * L, y0 + Math.cos(a - w) * L); g.lineTo(x + Math.sin(a + w) * L, y0 + Math.cos(a + w) * L); g.fill(); } }
  g.restore();
}
function flashes(g, W, y0, y1, t, n) { for (let i = 0; i < n; i++) { const h = hash(i * 31 + (Math.floor(t / 5) + i * 3 >> 2) * 977); if (h % 5) continue; const x = h % W, y = y0 + (h >>> 7) % (y1 - y0); g.fillStyle = '#fff'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
function walkIn(g, W, H, c, fansOf) {
  const { age, home, away } = c, n = SHOTS.findLastIndex(s => age >= s), s = Math.min(3, n), t = age - SHOTS[s], len = SHOTS[s + 1] - SHOTS[s], cxm = Math.round(W / 2), hc = home[0].parts[2], ac = away[0].parts[2], gold = '#ffd84e';
  if (s === 0) {                                                   // behind them in the dark, walking at the light
    const u = t / len, e = u * u, ow = Math.round(34 + u * 30 + e * W * .34), oh = Math.round(30 + u * 20 + e * H * .34), hy = Math.round(H * .40), L = cxm - ow, R0 = cxm + ow, top = hy - oh, bot = hy + Math.round(oh * .72);
    g.fillStyle = '#0b0e18'; g.fillRect(0, 0, W, H);
    const quad = (a, b, d, f, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...d); g.lineTo(...f); g.fill(); };
    quad([0, -40], [L, top], [L, bot], [0, H + 60], '#1a2034'); quad([W, -40], [R0, top], [R0, bot], [W, H + 60], '#161b2d'); quad([0, H + 60], [L, bot], [R0, bot], [W, H + 60], '#23293c');
    for (let i = 0; i < 9; i++) {                                    // lamps, ribs and floor joints slide past
      const z = ((i - t / 26) % 9 + 9) % 9, k = 1 / (1 + z * .62), X = v => cxm + (v < 0 ? -1 : 1) * (ow + (W * .62 - ow) * k), y0 = top + (-46 - top) * k, y1 = bot + (H + 50 - bot) * k, a = Math.min(1, k * 1.6);
      g.fillStyle = `rgba(6,8,16,${.75 * a})`; for (const d of [-1, 1]) g.fillRect(Math.round(X(d)), Math.round(y0), Math.max(1, Math.round(5 * k)) * -d, Math.round(y1 - y0));
      g.fillStyle = `rgba(6,8,16,${.5 * a})`; g.fillRect(Math.round(X(-1)), Math.round(y1), Math.round(X(1) - X(-1)), Math.max(1, Math.round(3 * k)));
      g.fillStyle = `rgba(255,240,190,${.9 * a})`; const lw = Math.round(34 * k + 3); g.fillRect(cxm - lw, Math.round(y0 + 10 * k), lw * 2, Math.max(1, Math.round(4 * k)));
      g.fillStyle = hc; g.fillRect(Math.round(X(-1) + 6 * k), Math.round(y0 + (y1 - y0) * .55), Math.round(16 * k), Math.round(5 * k) + 1); g.fillStyle = ac; g.fillRect(Math.round(X(1) - 22 * k), Math.round(y0 + (y1 - y0) * .55), Math.round(16 * k), Math.round(5 * k) + 1);
    }
    g.save(); g.beginPath(); g.rect(L, top, ow * 2, bot - top); g.clip(); const b = bigStand(W, hc, ac), z = .42 + u * .4; g.drawImage(b, 0, 90, b.width, 330, cxm - b.width * z / 2, bot - 330 * z + 20, b.width * z, 330 * z); flashes(g, W, top, bot, t, 30); g.fillStyle = `rgba(255,250,225,${.42 - u * .3})`; g.fillRect(L, top, ow * 2, bot - top); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,240,200,.05)'; quad([L - i * 9, bot], [R0 + i * 9, bot], [cxm + ow * (1.7 + i * .35), H], [cxm - ow * (1.7 + i * .35), H], 'rgba(255,240,200,.05)'); } g.restore();
    for (let i = 4; i >= 0; i--) {                                   // two lines, far to near, dark against the glare
      const k = 1.45 / (1 + i * .42), y = bot + (H + 34 - bot) * Math.min(1.1, k * .82) , gap = 20 + 34 * k;
      for (const [d, team] of [[-1, home], [1, away]]) { const x = cxm + d * gap, lk = dim(team[(4 - i) % team.length], .34 + i * .07 + u * .22, 10); ellipse(g, x, y + 1, 17 * k, 3 * k, 'rgba(0,0,0,.45)'); heroAt(g, lk, 'walk_back', t / STEP + i * 5 + (d > 0 ? 8 : 0), x, y, k); }
    }
  } else if (s === 1) {                                            // the size of the place: roof first, then down to eleven tiny figures
    const b = bigStand(W, hc, ac), y = Math.round(smooth((t - 14) / (len - 50)) * (b.height - H)), sx = Math.round(20 + Math.sin(t / 60) * 8);
    g.drawImage(b, -sx, -y); flashes(g, W, 104 - y, 330 - y, t, 60); lights(g, W, H, t, 84 - y);
    for (let i = 10; i >= 0; i--) { const go = (t - i * 14) * .56, py = 338 + Math.max(0, go) - y; if (go > 0) for (const [d, team] of [[-1, home], [1, away]]) { const x = cxm + 20 - sx + d * (8 + Math.min(18, go * .35)); g.save(); g.translate(Math.round(x), Math.round(py)); g.scale(.5, .5); ellipse(g, 0, 0, 7, 2, 'rgba(8,28,10,.5)'); sprite(g, 'small', i ? team[(i - 1) % team.length] : REF(), 'walk_front', t / 4 + i * 3, 0, 0); g.restore(); } }
  } else if (s === 2) {                                            // alongside them: the pace of the camera is the pace of their feet
    const pan = t * PACE + 260; backdrop(g, W, H, t, [...fansOf('home'), ...fansOf('away')], .8, pan); flashes(g, W, 26, H - 80, t, 26); lights(g, W, H, t, 0);
    const row = (team, y, off, col) => { for (let i = 6; i >= -1; i--) { const x = W * .68 - i * 62 + off + Math.sin(t / 90) * 6, lk = i < 0 ? REF() : team[i % team.length]; hero(g, lk, 'walk_side', t / STEP + (i + 2) * 5 + off, x, y); if (i < 0 && off === 0) drawBall(g, x + 13, y, 41 + Math.round(Math.abs(Math.sin(t / 29 * Math.PI))), 0); } };
    row(away, H - 40, 22); row(home, H - 14, 0);
  } else {                                                         // the line-up
    const b = bigStand(W, hc, ac), line = [...home].reverse().concat([REF()], away), gap = 38, from = (line.length - 1) * gap / 2, go = smooth(t / (len - 20)), camX = -from * .72 + go * from * 1.44;
    g.drawImage(b, -20 - Math.round(camX * .05), -(b.height - H)); flashes(g, W, 0, H - 90, t, 40);
    for (let y = H - 54; y < H; y += 9) { g.fillStyle = (y - H + 54) / 9 & 1 ? '#4ba440' : '#419638'; g.fillRect(0, y, W, 9); }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, H - 9, W, 2);
    line.forEach((lk, i) => { const x = cxm + i * gap - from - camX; if (x > -30 && x < W + 30) hero(g, lk, 'idle_front', t / 14 + i * 3, x, H - 12 + (i & 1)); });
    lights(g, W, H, t, 0); drawBall(g, cxm + home.length * gap - from - camX, H - 4, 0, 0);
  }
  if (s === 3) caption(g, W, 16, c.title, c.sub, '#6effc1'); else if (s === 1 && t > 40) { const a = Math.min(1, (t - 40) / 14); g.globalAlpha = a; text(g, c.sub, cxm, 14, '#f4f1e4'); g.globalAlpha = 1; }
  g.fillStyle = INK; const bar = s === 3 ? 0 : 10; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);   // widescreen bars
  if (age > 40) text(g, 'SHOOT: SKIP', W - 6, H - (bar ? 9 : 12), '#b9bccb', { align: 'right' });
  const cut = Math.max(0, 1 - t / 8, s === 3 ? 1 - (len - t) / 10 : 0); if (cut > 0) { g.fillStyle = s === 1 && t < 8 ? `rgba(255,250,230,${cut})` : `rgba(10,12,20,${cut})`; g.fillRect(0, 0, W, H); }   // out of the tunnel into white light
}
/** c: {kind, age, duration, title, sub, home[], away[], star, team, variant} where home/away/star are looks. */
export function drawScene(g, W, H, c) {
  const { kind, age: t, home, away } = c, f = H - 18, crowd = [...new Set(fans.slice(0, 60).map(f => f.look))], fansOf = team => fans.filter(f => f.team === team).slice(0, 24).map(f => f.look);
  const won = c.team === 'away' ? away : home, lost = c.team === 'away' ? home : away, gold = '#ffd84e';
  if (kind === 'walkIn') { walkIn(g, W, H, c, fansOf); return; }
  if (kind === 'goal') {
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
    for (let i = 0; i < 6; i++) hero(g, (i & 1 ? away : home)[(i >> 1) + 1], 'walk_side', t / 3.6 + i * 5, W * .9 - i * 44 - t * 1.07, f - 4 + (i % 3) * 5, true);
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
  const [a, rate, col] = STRIP[c.kind] ?? STRIP.nearMiss, k = Math.min(1, c.age / 7, (c.duration - c.age) / 7), y = Math.round(H - 40 * k), n = a.startsWith('dive') ? Math.min(9, 2 + c.age / rate) : c.age / rate;
  g.fillStyle = 'rgba(8,10,20,.82)'; g.fillRect(0, y, W, 40); g.fillStyle = col; g.fillRect(0, y, W, 2);
  if (c.star) {
    const lying = a.startsWith('dive'), w = lying ? 108 : 92, up = lying ? 30 : 17, x = Math.round(W / 2 - 44 - w);      // a full-length dive needs a bigger window
    g.fillStyle = INK; g.fillRect(x - 1, y - up - 1, w + 2, up + 37); g.fillStyle = '#4ba440'; g.fillRect(x, y - up, w, up + 35); g.fillStyle = '#419638'; g.fillRect(x, y + 11, w, 24);
    g.save(); g.beginPath(); g.rect(x, y - up, w, up + 35); g.clip(); sprite(g, 'hero', c.star, a, a === 'slide_side' ? Math.min(3, n) : n, x + (lying ? 34 : a.startsWith('slide') ? 38 : 46), y + (lying ? 28 : a.startsWith('slide') ? 31 : 62)); g.restore();
  }
  const cx = c.star ? W / 2 + 52 : W / 2; text(g, c.title, cx, y + 8, col, { size: c.title.length > 11 ? 1 : 2 }); text(g, c.sub, cx, y + 27, '#f4f1e4');
}

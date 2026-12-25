// ── The clips on the CONTROLS pages ───────────────────────────────────────────
// Each is a piece of the real game, recorded by scripts/record-lessons.py as positions and poses and drawn again here with the
// game's own sprites, so it is sharp on every screen, weighs next to nothing and never touches a match that is on hold.
import { clipFile } from './retro.js';

/** tab -> [id, name, what to do, when it is worth it, height of the picture in pitch px]. {SHOOT} and so on become the reader's own buttons. */
export const LESSONS = {
  PASS: [
    ['pass', 'SHORT PASS', 'TAP {PASS}', 'AIM AT WHO YOU WANT', 150],
    ['long', 'LONG BALL', 'TAP {PASS} TWICE', 'OVER THE TOP, FOR A RUNNER', 210],
    ['bounce', 'BOUNCE PASS', 'HOLD {PASS}, LET GO', 'HOPS OVER A LEG IN THE WAY', 150],
    ['first', 'ONE TOUCH', '{PASS} BEFORE THE BALL ARRIVES', 'HE MOVES IT ON FIRST TIME', 140],
    ['dummy', 'DUMMY', '{SKILL} AS A PASS ARRIVES', 'LETS IT RUN TO THE NEXT MAN', 140],
  ],
  SHOOT: [
    ['power', 'POWER SHOT', 'HOLD {SHOOT}, LET GO', 'STOP IN THE BLUE PART OF THE BAR', 150],
    ['green', 'LONG SHOT', 'LET GO ON THE GREEN STRIP', 'STRAIGHT AND HARD, FROM FAR OUT', 160],
    ['fire', 'FIRE SHOT', 'HOLD {SHOOT} INTO THE ORANGE', 'ONLY PLAYERS WITH SHOOTING 8 OR MORE', 160],
    ['dink', 'DINK', 'TAP {SHOOT} TWICE', 'WHEN THE KEEPER IS OFF HIS LINE', 140],
    ['volley', 'VOLLEY', '{SHOOT} WHILE IT IS IN THE AIR', 'WELL TIMED IS A CLEAN STRIKE', 170],
  ],
  SKILLS: [
    ['chop', 'CHOP', '{SKILL} + AIM WHERE YOU GO', 'CUTS THE BALL PAST HIM', 110],
    ['cut', 'CHOP, SHOOT', '{SKILL}, THEN HOLD {SHOOT}', 'ONE FOOT CUTS, THE OTHER SHOOTS', 140],
    ['fake', 'FAKE SHOT', 'HOLD {SHOOT}, THEN {SKILL}', 'HE GOES TO BLOCK, YOU ARE GONE', 110],
    ['drag', 'DRAG BACK', '{BACK}', 'TURNS AWAY FROM TROUBLE', 110],
    ['step', 'STEP-OVER', 'LET GO OF {STICK} NEAR HIM', 'THEN PUSH ON PAST HIM', 110],
  ],
  MOVE: [
    ['sprint', 'SPRINT', '{SPRINT}', 'USES STAMINA. WALK TO GET IT BACK', 140],
    ['tackle', 'TACKLE', '{TACKLE} WHEN YOU ARE CLOSE', 'TOO EARLY AND HE RUNS PAST YOU', 130],
    ['switch', 'SWITCH MAN', 'TAP {SWITCH}', 'TAKES THE MAN NEAREST THE BALL', 150],
  ],
};
const WORDS = {
  touch: { STICK: 'THE STICK', BACK: 'PULL THE STICK BACK', SHOOT: 'X', PASS: 'SQUARE', SKILL: 'A', SPRINT: 'PUSH THE STICK PAST ITS EDGE', TACKLE: 'X', SWITCH: 'SQUARE' },
  pad:   { STICK: 'THE STICK', BACK: 'PULL THE STICK BACK', SHOOT: 'X', PASS: 'SQUARE', SKILL: 'SQUARE + X', SPRINT: 'HOLD R2', TACKLE: 'CIRCLE', SWITCH: 'TRIANGLE' },
  keys:  { STICK: 'WASD', BACK: 'PRESS THE OTHER WAY', SHOOT: 'SPACE', PASS: 'E', SKILL: 'Q', SPRINT: 'HOLD SHIFT', TACKLE: 'C', SWITCH: 'TAB' },
};
export const say = (line, device) => line.replace(/\{(\w+)\}/g, (_, k) => WORDS[device][k]);

let tapes = null, asked = false;
const undiff = v => { let s = 0; return v.map(d => s += d); };
/** The recordings, opened up the first time somebody looks. */
async function fetchTapes() {
  try {
    const r = await fetch(clipFile()); if (!r.ok) throw new Error(r.status); const all = await r.json();
    for (const c of Object.values(all)) { c.m = c.m.map(man => man.map(undiff)); c.b = c.b.map(undiff); c.len = c.o.length; c.at = pace(c); }
    tapes = all;
  } catch (e) { console.warn('Clips not loaded:', e.message); setTimeout(() => { asked = false; }, 4000); }
}
/** When each frame comes up, in ticks. A quick tap would be over before you saw it, so the clip slows down round every one. */
function pace(c) {
  const down = c.i.map(q => q[2] & 62), slow = down.map(() => 1);
  for (let n = 0; n < c.len; n++) if (down[n] && !down[n - 1]) { let e = n; while (down[e + 1]) e++; const tap = e - n < 5; for (let j = n - (tap ? 3 : 0); j <= e + (tap ? 2 : 0); j++) if (j >= 0 && j < c.len) slow[j] = Math.max(slow[j], tap ? 3 : 1.5); }
  let t = 0; return slow.map(k => { const now = t; t += k * c.every; return now; });
}
export function clip(id) { if (!asked) { asked = true; fetchTapes(); } return tapes?.[id] ?? null; }

const REST = 34;   // ticks it stands still at the end before it starts again
const mix = (a, b, k) => a + (b - a) * k, shape = s => s ? Float32Array.from(s, c => (c.charCodeAt(0) - 63) / 2) : null;
/** Which moment of the clip to show after `age` ticks: [frame, how far to the next one, nearly over]. */
function at(c, age) {
  const T = c.at[c.len - 1], t = age % (T + REST); let n = 0; while (n < c.len - 2 && c.at[n + 1] <= t) n++;
  return [n, Math.min(1, (t - c.at[n]) / (c.at[n + 1] - c.at[n])), Math.max(0, 1 - t / 8, (t - T - REST + 8) / 8)];
}
/** The buttons that are down at this moment: { x, y, sprint, shoot, pass, skill, tackle, swap }. */
export function buttons(c, age) {
  const [x, y, k] = c.i[at(c, age)[0]]; return { x, y, sprint: k & 1, shoot: k & 2, pass: k & 4, skill: k & 8, tackle: k & 16, swap: k & 32 };
}
/** Everything needed to paint this moment. */
export function moment(c, age) {
  const [n, k, cover] = at(c, age), o = n + 1, spot = f => c.b.slice(0, 2).map(v => v[Math.max(0, Math.min(c.len - 1, f))] / 2);
  const men = c.m.map(([a, f, x, y, bits, lean]) => {
    const near = Math.hypot(x[o] - x[n], y[o] - y[n]) < 20;
    return [c.anims[a[n]], f[n], near ? mix(x[n], x[o], k) : x[n], near ? mix(y[n], y[o], k) : y[n], !!(bits[n] & 1), bits[n] & 2 ? 0.7 : 1, lean[n]];
  });
  const b = c.b.map((v, i) => i === 4 ? v[n] : mix(v[n], v[o], Math.hypot(c.b[0][o] - c.b[0][n], c.b[1][o] - c.b[1][n]) < 70 ? k : 0));
  let lx = 0, ly = 0, w = 0; for (let d = -14; d <= 22; d += 3) { const p = spot(n + d); lx += p[0]; ly += p[1]; w++; }   // the future is known, so the picture glides
  const trail = []; if (c.o[n] < 0) for (let j = 1; j < 9 && n - j >= 0 && c.o[n - j] < 0; j++) trail.push([c.b[0][n - j] / 2, c.b[1][n - j] / 2 - c.b[2][n - j] / 2]);
  return {
    men, cover, trail, own: c.o[n], me: c.c[n], look: [lx / w, ly / w], fire: !!(b[4] & 1),
    ball: [b[0] / 2, b[1] / 2, b[2] / 2, b[3] / 10, !!(b[4] & 1), !!(b[4] & 2), b[5] / 20],
    bar: c.p && c.p[n] >= 0 ? c.p[n] / 100 : -1, guide: c.g?.[n] || null, nets: [shape(c.n0?.[n]), shape(c.n?.[n])],
    calls: c.calls.filter(q => n >= q[0] && n < q[0] + q[1] / c.every).map(q => [q[4], q[2], q[3], (n - q[0]) * c.every]),
  };
}

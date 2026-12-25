// Goal replays. The match is taped as it is drawn, so a replay shows exactly what happened, just closer and slower.
// A frame is { t, men, ball, own, nets }: men and ball are the arguments they were last painted with.
import { netShape, poseNets, resetNets } from './net.js';
import { REPLAY } from './game.config.js';

const KEY = 'naija5s-replays', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
let tape = [], clock = 0, goalAt = -1, show = null, on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode */ }

export const wanted = () => on;
export function toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* not kept */ } }
export const playing = () => !!show;

export function wipeTape() { tape = []; goalAt = -1; show = null; }
export function markGoal() { goalAt = clock; }

/** Tape one drawn frame. dt is match time, so slow motion in the match is not slowed twice. */
export function record(dt, men, ball, own) {
  if (dt <= 0 || goalAt >= 0 && clock - goalAt > REPLAY.after + 4) return;
  clock += dt; tape.push({ t: clock, men, ball, own, nets: netShape() });
  if (goalAt < 0) { let n = 0; while (tape[n].t < clock - REPLAY.keep) n++; if (n) tape.splice(0, n); }
}

/** Cut the clip: the build-up, the skill if there was one, the strike, the net. False if there is nothing worth showing. */
export function play(info, done, always) {   // always: a friend's match, where the other phone decides
  if (!on && !always || goalAt < 0 || tape.length < 40) return false;
  const last = tape.findLastIndex(f => f.t <= goalAt && f.own >= 0), hit = tape[Math.max(0, last)], who = hit.own;
  const skill = who < 0 ? [] : tape.filter(f => f.t <= hit.t && f.t > hit.t - REPLAY.skillWithin && REPLAY.skills.test(f.men[who][1]));
  const from = Math.max(tape[0].t, Math.min(hit.t - REPLAY.before, skill.length ? skill[0].t - 24 : Infinity)), end = Math.min(tape.at(-1).t, goalAt + REPLAY.after);
  if (end - from < 40) return false;
  show = { ...info, done, tape, t: from, from, end, hit: hit.t, goal: goalAt, skill: skill.length ? [skill[0].t, skill.at(-1).t] : null, i: 0, age: 0, out: 0, speed: 1, view: REPLAY.near };
  return true;
}

/** Moves the replay on. `skip` ends it early. Returns true when it is over and the match goes on. */
export function tick(dt, skip) {
  const s = show; s.age += dt;
  if (skip && s.age > 14 && !s.out) s.out = 0.01;
  const slow = s.t > s.hit - 14 && s.t < s.goal + 14, trick = s.skill && s.t > s.skill[0] - 4 && s.t < s.skill[1] + 4;
  s.speed += ((slow ? REPLAY.slow : trick ? REPLAY.trick : 1) - s.speed) * (1 - Math.pow(0.8, dt));
  s.view += ((s.t > s.hit + 5 ? REPLAY.far : REPLAY.near) - s.view) * (1 - Math.pow(0.95, dt));
  s.t = Math.min(s.end, s.t + dt * s.speed);
  if (s.t >= s.end && !s.out) s.out = 0.01;
  if (s.out) s.out += dt;
  if (s.out <= REPLAY.wipe) return false;
  const done = s.done; wipeTape(); resetNets(); done(); return true;
}

const ballAt = t => { const T = show.tape, n = T.findIndex(f => f.t >= t), f = T[n < 0 ? T.length - 1 : n]; return f.ball; };
/** What to paint now: { men, ball, own, inNet, look: [x, y] for the camera, cover: 0..1 wipe, info }. */
export function picture() {
  const s = show, T = s.tape; while (s.i < T.length - 2 && T[s.i + 1].t <= s.t) s.i++;
  const a = T[s.i], b = T[Math.min(s.i + 1, T.length - 1)], k = clamp((s.t - a.t) / ((b.t - a.t) || 1), 0, 1);
  const men = a.men.map((m, n) => { const o = b.men[n], c = m.slice(); if (Math.hypot(o[3] - m[3], o[4] - m[4]) < 30) { c[3] = mix(m[3], o[3], k); c[4] = mix(m[4], o[4], k); } return c; });
  const ball = a.ball.slice(); if (Math.hypot(b.ball[0] - ball[0], b.ball[1] - ball[1]) < 40) for (const n of [0, 1, 2, 3]) ball[n] = mix(ball[n], b.ball[n], k);
  poseNets(a.nets);
  let x = 0, y = 0, w = 0; for (let d = -20; d <= 28; d += 6) { const p = ballAt(clamp(s.t + d, s.from, s.end)); x += p[0]; y += p[1]; w++; }   // the future is known, so the camera glides
  return { men, ball, own: a.own, look: [x / w, y / w], cover: Math.max(1 - s.age / REPLAY.wipe, s.out / REPLAY.wipe), closing: s.out > 0, info: s };
}

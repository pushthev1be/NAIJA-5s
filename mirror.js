// The friend's screen. One phone plays the match and sends pictures of it; the other paints them a moment later.
// This file packs a picture into about 200 bytes, unpacks it, and works out what to show between two of them.
const MEN = 20, HEAD = 50, MAN = 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const PHASES = ['kickoff', 'play', 'goal', 'end'], KINDS = [null, 'curl', 'trivela', 'dip', 'knuckle'];
const bits = (...f) => f.reduce((n, b, i) => n | (b ? 1 << i : 0), 0);

/** s: { t, sim, timer, phase, own, to, ctrl:[a,b], ball:{x,y,z,spin,squash,nudge,onFire,curve,kind,land}, charge, slow, show, mine, theirs, men:[{x,y,anim,frame,flip,ctrl,dash,feint,dim,lean,stamina}], nets } */
export function pack(s) {
  const nets = s.nets.map(n => n ?? []), v = new DataView(new ArrayBuffer(HEAD + MEN * MAN + nets[0].length + nets[1].length)), b = s.ball; let o = 0;
  const u8 = n => v.setUint8(o++, n), i8 = n => v.setInt8(o++, clamp(Math.round(n), -127, 127)), i16 = n => { v.setInt16(o, clamp(Math.round(n), -32767, 32767)); o += 2; }, u32 = n => { v.setUint32(o, n); o += 4; };
  u8(3); u32(s.t); u32(Math.round(s.sim * 16)); i16(s.timer * 50); u8(PHASES.indexOf(s.phase)); i8(s.own); i8(s.to); u8(s.ctrl[0]); u8(s.ctrl[1]);
  i16(b.x * 16); i16(b.y * 16); i16(b.z * 16); v.setFloat32(o, b.spin); o += 4; i8(b.squash * 100); i8(b.nudge[0] * 16); i8(b.nudge[1] * 16);
  u8(bits(b.onFire, b.curve, !!b.land)); u8(Math.max(0, KINDS.indexOf(b.kind ?? null))); i16((b.land?.x ?? 0) * 8); i16((b.land?.y ?? 0) * 8);
  u8(s.charge == null ? 255 : clamp(Math.round(s.charge * 150), 0, 254)); u8(Math.round(s.slow * 255)); u8(bits(s.show, s.mine, s.theirs)); u8(nets[0].length ? 1 : 0); u8(nets[1].length ? 1 : 0); v.setUint16(o, nets[0].length || nets[1].length); o = HEAD;
  for (const m of s.men) { i16(m.x * 16); i16(m.y * 16); i16(m.anim); u8(clamp(Math.floor(m.frame * 8), 0, 255)); u8(bits(m.flip, m.ctrl, m.dash, m.feint, m.dim)); i8(m.lean); u8(clamp(Math.ceil(m.stamina), 0, 100)); }
  for (const n of nets) for (const k of n) i8(k * 4);
  return v.buffer;
}
export function unpack(buf) {
  const v = new DataView(buf); if (v.byteLength < HEAD + MEN * MAN || v.getUint8(0) !== 3) return null; let o = 1;
  const u8 = () => v.getUint8(o++), i8 = () => v.getInt8(o++), i16 = () => { o += 2; return v.getInt16(o - 2); }, u32 = () => { o += 4; return v.getUint32(o - 4); };
  const s = { t: u32(), sim: u32() / 16, timer: i16() / 50, phase: PHASES[u8()], own: i8(), to: i8(), ctrl: [u8(), u8()] };
  const b = s.ball = { x: i16() / 16, y: i16() / 16, z: i16() / 16, spin: 0 }; b.spin = v.getFloat32(o); o += 4; b.squash = i8() / 100; b.nudge = [i8() / 16, i8() / 16];
  const f = u8(); b.onFire = !!(f & 1); b.curve = !!(f & 2); b.kind = KINDS[u8()] ?? null; const lx = i16() / 8, ly = i16() / 8; b.land = f & 4 ? { x: lx, y: ly } : null;
  const c = u8(); s.charge = c === 255 ? null : c / 150; s.slow = u8() / 255; const g = u8(); s.show = !!(g & 1); s.mine = !!(g & 2); s.theirs = !!(g & 4);
  const awake = [u8(), u8()], n = v.getUint16(o); if (HEAD + MEN * MAN + n * (awake[0] + awake[1]) !== v.byteLength) return null; o = HEAD;
  s.men = Array.from({ length: MEN }, () => { const m = { x: i16() / 16, y: i16() / 16, anim: i16(), frame: u8() / 8 }, k = u8(); m.flip = !!(k & 1); m.ctrl = !!(k & 2); m.dash = !!(k & 4); m.feint = !!(k & 8); m.dim = !!(k & 16); m.lean = i8(); m.stamina = u8(); return m; });
  s.nets = awake.map(a => a ? Float32Array.from({ length: n }, () => i8() / 4) : null);
  return s;
}

/** Keeps the last few pictures and a clock that runs just far enough behind for the next one to have arrived. */
export function makeScreen([least, most]) {
  let pics = [], late = [], behind = null, at = -1, wait = least;
  return {
    get lag() { return wait; },
    clear() { pics = []; late = []; behind = null; at = -1; },
    add(s, now) {
      late.push(now - s.t); if (late.length > 90) late.shift();
      if (pics.length && s.t <= pics.at(-1).t) { const i = pics.findIndex(p => p.t >= s.t); if (pics[i].t !== s.t && s.t > at) pics.splice(i, 0, s); return; }
      pics.push(s); if (pics.length > 40) pics.shift();
    },
    /** Host time to paint now. */
    clock(now) {
      if (late.length) {
        const s = [...late].sort((a, b) => a - b), base = s[0], shake = s[Math.floor(s.length * .94)] - base; wait = clamp(shake + 42, least, most);
        const want = base + wait; behind = behind == null || Math.abs(want - behind) > 400 ? want : behind + clamp(want - behind, -1.2, 1.2);
      }
      return at = behind == null ? -1 : Math.max(at, now - behind);
    },
    /** The picture at that time, mixed from its two neighbours. */
    picture() {
      if (!pics.length) return null;
      while (pics.length > 2 && pics[1].t <= at) pics.shift();
      const a = pics[0], b = pics[1] ?? a, span = b.t - a.t, k = span > 0 && span < 260 ? clamp((at - a.t) / span, 0, 1.6) : at >= b.t ? 1 : 0;   // a little past the last one when the next is late
      const n = k >= 1 ? b : a, near = (p, q, far) => Math.hypot(p.x - q.x, p.y - q.y) < far, frames = Math.max(1, span / 16.67);
      const men = n.men.map((m, i) => { const p = a.men[i], q = b.men[i], ok = near(p, q, 30); return { ...m, x: ok ? mix(p.x, q.x, k) : m.x, y: ok ? mix(p.y, q.y, k) : m.y, vx: ok ? (q.x - p.x) / frames : 0, vy: ok ? (q.y - p.y) / frames : 0 }; });
      const p = a.ball, q = b.ball, ok = near(p, q, 60), ball = { ...n.ball, vx: ok ? (q.x - p.x) / frames : 0, vy: ok ? (q.y - p.y) / frames : 0 };
      if (ok) { ball.x = mix(p.x, q.x, k); ball.y = mix(p.y, q.y, k); ball.z = Math.max(0, mix(p.z, q.z, k)); ball.spin = mix(p.spin, q.spin, k); ball.nudge = [mix(p.nudge[0], q.nudge[0], Math.min(1, k)), mix(p.nudge[1], q.nudge[1], Math.min(1, k))]; }
      return { ...n, men, ball, sim: mix(a.sim, b.sim, k), timer: mix(a.timer, b.timer, clamp(k, 0, 1)) };
    },
  };
}

// ── The friend's buttons, on their way to the phone that plays the match ──
// Presses are counted, not flagged, so one is never missed when a message is lost.
const TAPS = ['kick', 'tackle', 'swap', 'pass', 'skill'], axis = n => clamp(Math.round(n * 120), -120, 120);
export function makePad() {
  const count = [0, 0, 0, 0, 0]; let was = {}, last = '', sentAt = 0;
  return {
    /** Bytes to send for this frame's input, or null when nothing needs saying yet. */
    send(inp, now, every) {
      const down = { kick: inp.kickHeld && !was.kick, tackle: inp.tacklePressed, swap: inp.swPressed, pass: inp.passPressed, skill: inp.skill && !was.skill };
      TAPS.forEach((k, i) => { if (down[k]) count[i] = count[i] + 1 & 255; }); was = { kick: inp.kickHeld, skill: inp.skill };
      const held = bits(inp.sprint, inp.kickHeld, inp.passHeld, inp.freeAim, inp.aimActive, inp.skill), key = held + ':' + count;
      if (key === last && now - sentAt < every) return null; last = key; sentAt = now;
      return Uint8Array.of(2, held, ...count, ...new Uint8Array(Int8Array.of(axis(inp.dx), axis(inp.dy), axis(inp.aimDx), axis(inp.aimDy)).buffer), ...new Uint8Array(Uint32Array.of(Math.round(now)).buffer)).buffer;
    },
  };
}
export function makeHands() {
  let seen = null, due = [0, 0, 0, 0, 0], held = 0, ax = [0, 0, 0, 0], at = 0, stamp = -1, lastKick = false;
  return {
    hear(buf, now) {
      const u = new Uint8Array(buf); if (u.length !== 15 || u[0] !== 2) return;
      const t = new DataView(buf).getUint32(11, true); if (t < stamp && stamp - t < 60000) return; stamp = t;   // an old one that got overtaken
      const c = [...u.slice(2, 7)]; if (seen) c.forEach((n, i) => { due[i] = Math.min(3, due[i] + (n - seen[i] & 255)); }); seen = c;
      held = u[1]; ax = [...new Int8Array(buf, 7, 4)].map(n => clamp(n / 120, -1, 1)); at = now;
    },
    /** This frame's input, in the shape readInput() gives. Silence means hands off. */
    read(now) {
      const on = now - at < 500, h = on ? held : 0, take = i => { const d = due[i] > 0; if (d) due[i]--; return d; };
      const tapKick = take(0), kick = !!(h & 2) || tapKick && !lastKick; lastKick = kick;
      return { sprint: !!(h & 1), kickHeld: kick, passHeld: !!(h & 4), freeAim: !!(h & 8), aimActive: !!(h & 16), tacklePressed: take(1), swPressed: take(2), passPressed: take(3), skill: take(4) || !!(h & 32),
        dx: on ? ax[0] : 0, dy: on ? ax[1] : 0, aimDx: on ? ax[2] : 0, aimDy: on ? ax[3] : 0, pausePressed: false, quitPressed: false };
    },
    clear() { due = [0, 0, 0, 0, 0]; held = 0; ax = [0, 0, 0, 0]; },
  };
}

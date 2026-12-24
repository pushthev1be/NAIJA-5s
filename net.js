// Goals: the frame, and a net made of knots joined by string that the ball really pushes into.
// Every knot has a resting place and a 3D offset from it, so the shape of a bulge comes from where
// the ball hit, how fast, and from what angle. Coordinates: d = depth behind the line, y = across
// the goal from its middle, z = height.
import { PITCH, NET } from './game.config.js';
import { INK, line, lean } from './retro.js';

const { x: PX, w: PW, midY: MY, goalHeight: GH, goalDepth: GD } = PITCH;
const { bar: BAR, roofDepth: RD, roofBack: RB } = NET, HALF = GH / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Panels: outward direction, and how far a point is outside each one at rest
const unit = (d, y, z) => { const l = Math.hypot(d, y, z); return [d / l, y / l, z / l]; };
const PANELS = {
  far:  { n: [0, -1, 0], out: (d, y) => -y - HALF },
  back: { n: unit(RB, 0, GD - RD), out: (d, y, z) => (d - RD) * PANELS.back.n[0] + (z - RB) * PANELS.back.n[2] },
  roof: { n: unit(BAR - RB, 0, RD), out: (d, y, z) => d * PANELS.roof.n[0] + (z - BAR) * PANELS.roof.n[2] },
  near: { n: [0, 1, 0], out: (d, y) => y - HALF },
};
const depthAt = z => RD + (GD - RD) * (1 - z / RB);
const across = Math.round(GH / NET.mesh), deep = Math.round(GD / NET.mesh), top = Math.round(RD / NET.mesh), up = Math.round(Math.hypot(RB, GD - RD) / NET.mesh);

// rows × cols of knots; the outer edge of every panel is tied to the frame, except where roof and back meet
const GRIDS = {
  back: [up, across, (r, c) => [depthAt(RB * (1 - r / up)), GH * c / across - HALF, RB * (1 - r / up)]],
  roof: [top, across, (r, c) => [RD * r / top, GH * c / across - HALF, BAR + (RB - BAR) * r / top]],
  far:  [up, deep, (r, c) => { const z = RB * (1 - r / up); return [depthAt(z) * c / deep, -HALF, z]; }],
  near: [up, deep, (r, c) => { const z = RB * (1 - r / up); return [depthAt(z) * c / deep, HALF, z]; }],
};

function makeNet(side) {
  const knots = [], strings = [], first = {};
  for (const name in GRIDS) {
    const [R, C, at] = GRIDS[name]; first[name] = knots.length;
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) {
      const [d, y, z] = at(r, c), seam = (name === 'back' && r === 0) || (name === 'roof' && r === R);
      const tied = c === 0 || c === C || (!seam && (r === 0 || r === R));
      knots.push({ panel: name, d, y, z, tied, ud: 0, uy: 0, uz: 0, vd: 0, vy: 0, vz: 0, ad: 0, ay: 0, az: 0 });
      const i = knots.length - 1;
      if (c && !(r === 0 && name === 'back')) strings.push([i - 1, i]);
      if (r) strings.push([i - C - 1, i]);
    }
  }
  // The back hangs from the rear edge of the roof: both rows move as one
  const seam = Array.from({ length: across + 1 }, (_, c) => [knots[first.roof + top * (across + 1) + c], knots[first.back + c]]);
  return { side, knots, strings: strings.map(([a, b]) => [knots[a], knots[b]]), seam, touch: null, awake: 0, art: null };
}
const nets = { [-1]: makeNet(-1), 1: makeNet(1) };

export function resetNets() {
  for (const net of Object.values(nets)) { net.touch = null; net.awake = 0; for (const k of net.knots) k.ud = k.uy = k.uz = k.vd = k.vy = k.vz = 0; }
}

/** Shake the net around a point, e.g. when the woodwork is hit. */
export function rattle(side, y, z, force) {
  const net = nets[side]; net.awake = 1;
  for (const k of net.knots) if (!k.tied) k.vd += force * Math.exp(-Math.hypot(k.y - y, k.z - z, k.d) / 16);
}

/** The shape of both nets, for a replay: null when hanging still. */
export const netShape = () => [-1, 1].map(s => nets[s].awake ? Float32Array.from(nets[s].knots.flatMap(k => [k.ud, k.uy, k.uz])) : null);
export function poseNets(shape) {
  [-1, 1].forEach((s, n) => { const net = nets[s], u = shape[n]; net.touch = null; net.awake = u ? 1 : 0; net.knots.forEach((k, i) => { k.ud = u ? u[i * 3] : 0; k.uy = u ? u[i * 3 + 1] : 0; k.uz = u ? u[i * 3 + 2] : 0; k.vd = k.vy = k.vz = 0; }); });
}

/** Moves the nets on. `gust` is a sideways push in windy weather. */
export function tickNets(dt, gust = 0, time = 0) {
  for (const net of Object.values(nets)) {
    if (gust) net.awake = 1;
    if (!net.awake || !dt) continue;
    const steps = Math.max(1, Math.ceil(dt * 2)), h = dt / steps, drag = Math.pow(NET.drag, h);
    for (let s = 0; s < steps; s++) {
      for (const k of net.knots) { k.ad = -NET.hold * k.ud; k.ay = -NET.hold * k.uy; k.az = -NET.hold * k.uz; }
      for (const [a, b] of net.strings) {
        const d = (b.ud - a.ud) * NET.pull, y = (b.uy - a.uy) * NET.pull, z = (b.uz - a.uz) * NET.pull;
        a.ad += d; a.ay += y; a.az += z; b.ad -= d; b.ay -= y; b.az -= z;
      }
      for (const [a, b] of net.seam) { a.ad = b.ad = (a.ad + b.ad) / 2; a.ay = b.ay = (a.ay + b.ay) / 2; a.az = b.az = (a.az + b.az) / 2; }
      let busy = 0;
      for (const k of net.knots) {
        if (k.tied) continue;
        if (gust) k.ad += gust * net.side * (1 + Math.sin(time * 0.07 + k.y * 0.09 + k.z * 0.05));
        k.vd = (k.vd + k.ad * h) * drag; k.vy = (k.vy + k.ay * h) * drag; k.vz = (k.vz + k.az * h) * drag;
        k.ud += k.vd * h; k.uy += k.vy * h; k.uz += k.vz * h;
        busy = Math.max(busy, Math.abs(k.vd), Math.abs(k.vy), Math.abs(k.vz), Math.abs(k.ud) * 0.1, Math.abs(k.uy) * 0.1, Math.abs(k.uz) * 0.1);
      }
      if (net.touch) press(net);
      else if (busy < 0.02 && !gust) { net.awake = 0; for (const k of net.knots) k.ud = k.uy = k.uz = k.vd = k.vy = k.vz = 0; break; }
    }
  }
}
// The string round the ball goes where the ball goes; the rest of the net follows it
function press(net) {
  for (const t of net.touch) for (const k of net.knots) {
    if (k.tied || k.panel !== t.panel && !(k.panel === 'roof' && t.panel === 'back') && !(k.panel === 'back' && t.panel === 'roof')) continue;
    const near = 1 - Math.hypot(k.d - t.at[0], k.y - t.at[1], k.z - t.at[2]) / NET.pocket; if (near <= 0) continue;
    const w = Math.min(1, near * 1.6), n = PANELS[t.panel].n, gap = (t.push[0] * w - k.ud) * n[0] + (t.push[1] * w - k.uy) * n[1] + (t.push[2] * w - k.uz) * n[2];
    if (gap <= 0) continue;   // a net can be pushed, not sucked in
    k.ud += (t.push[0] * w - k.ud) * 0.7; k.uy += (t.push[1] * w - k.uy) * 0.7; k.uz += (t.push[2] * w - k.uz) * 0.7;
    k.vd *= 0.5; k.vy *= 0.5; k.vz *= 0.5;
  }
}

/** Keeps a ball that has crossed the line inside the net. Returns the first hit: {panel, speed, y, z}. */
export function catchBall(ball, side, dt) {
  const net = nets[side], line0 = side < 0 ? PX : PX + PW, R = NET.ball; let hit = null;
  let d = (ball.x - line0) * side, y = ball.y - MY, z = ball.z + R, vd = ball.vx * side, vy = ball.vy, vz = ball.vz;
  const old = net.touch ?? [], now = [];
  if (d > -2) for (const name in PANELS) {
    const { n, out } = PANELS[name], pen = out(d, y, z) + R;
    if (pen <= 0 || name === 'roof' && d > RD + 4) continue;
    const speed = vd * n[0] + vy * n[1] + vz * n[2], edge = Math.min(HALF - Math.abs(y) + (n[1] ? 99 : 0), z, n[1] ? 99 : BAR - z + 9);
    const stiff = NET.stiff * (1 + 1.6 * Math.exp(-Math.max(0, edge) / 6));   // tight near the frame and pegs, loose in the middle
    let force = -stiff * pen * (speed > 0 ? 1 : NET.rebound) - (speed > 0 ? 0.10 * speed : 0.06 * speed);
    if (pen > NET.maxBulge) { const back = pen - NET.maxBulge; d -= n[0] * back; y -= n[1] * back; z -= n[2] * back; if (speed > 0) force -= speed / Math.max(dt, 0.01); }
    vd += force * n[0] * dt; vy += force * n[1] * dt; vz += force * n[2] * dt;
    const grip = Math.pow(NET.grip, dt), vn = vd * n[0] + vy * n[1] + vz * n[2];   // string drags on the ball along the panel
    vd = vn * n[0] + (vd - vn * n[0]) * grip; vy = vn * n[1] + (vy - vn * n[1]) * grip; vz = vn * n[2] + (vz - vn * n[2]) * grip;
    const flat = [d - n[0] * (pen - R), y - n[1] * (pen - R), z - n[2] * (pen - R)];
    const was = old.find(t => t.panel === name), at = was ? was.at.map((v, i) => v + (flat[i] - v) * (1 - Math.pow(0.9, dt))) : flat;
    now.push({ panel: name, at, push: [d + n[0] * R - at[0], y + n[1] * R - at[1], z + n[2] * R - at[2]] });
    if (!ball.netted && speed > 0.25) { ball.netted = true; hit = { panel: name, speed: Math.hypot(vd, vy, vz), y, z }; }
  }
  net.touch = now.length ? now : null; if (now.length) net.awake = 1;
  ball.x = line0 + side * d; ball.y = MY + y; ball.z = Math.max(0, z - R); ball.vx = vd * side; ball.vy = vy; ball.vz = vz;
  return hit;
}
export function releaseBall() { for (const net of Object.values(nets)) net.touch = null; }

// ── Drawing ───────────────────────────────────────────────────────────────────
const SHADE = { far: 0.32, back: 0.34, roof: 0.50, near: 0.42 };
function drawPanels(g, net, names, X, Y) {
  const tight = [], px = k => X(k.d + k.ud, k.y + k.uy), py = k => Y(k.y + k.uy, k.z + k.uz);
  for (const name of names) {
    g.fillStyle = `rgba(236,243,255,${SHADE[name]})`;
    for (const s of net.strings) {
      const [a, b] = s; if (a.panel !== name) continue;
      const pull = Math.abs(a.ud - b.ud) + Math.abs(a.uy - b.uy) + Math.abs(a.uz - b.uz);
      if (pull > 1.1) { tight.push(s, pull); continue; }
      line(g, px(a), py(a), px(b), py(b));
    }
  }
  for (let i = 0; i < tight.length; i += 2) {   // stretched string catches the light
    const [a, b] = tight[i]; g.fillStyle = `rgba(255,255,255,${clamp(0.45 + tight[i + 1] * 0.12, 0, 0.95)})`; line(g, px(a), py(a), px(b), py(b));
  }
}
function drawFrame(g, X, Y, white) {
  const pole = (a, b, w, c) => { g.fillStyle = c; line(g, X(a[0], a[1]), Y(a[1], a[2]), X(b[0], b[1]), Y(b[1], b[2]), w); };
  const front = [[[0, -HALF, 0], [0, -HALF, BAR]], [[0, -HALF, BAR], [0, HALF, BAR]], [[0, HALF, 0], [0, HALF, BAR]]];
  for (const y of [-HALF, HALF]) for (const [a, b] of [[[0, y, BAR], [RD, y, RB]], [[RD, y, RB], [GD, y, 0]], [[0, y, 0], [GD, y, 0]]]) pole(a, b, 1, '#aebccd');
  pole([GD, -HALF, 0], [GD, HALF, 0], 1, '#aebccd');
  for (const y of [-HALF, HALF]) {   // the net hangs from ropes on two poles behind the goal
    pole([RD, y, RB], [GD + 9, y, BAR], 1, '#dfe7f2');
    pole([GD + 9, y, 0], [GD + 9, y, BAR], 3, INK); pole([GD + 9, y, 0], [GD + 9, y, BAR], 2, '#d5dde8');
  }
  for (const [a, b] of front) pole(a, b, 3, INK);
  for (const [a, b] of front) pole(a, b, 2, white);
}
/** side -1 = left goal, 1 = right. `ball` draws the ball when it is inside; hot tints the frame when a shot is close. */
export function drawGoal(g, side, hot, ball) {
  const net = nets[side], x0 = side < 0 ? PX : PX + PW - 2, at = (d, y) => lean(x0 + side * d, MY + y), left = Math.floor(Math.min(...[-HALF, HALF].flatMap(y => [at(0, y), at(GD + 12, y)]))) - 3, white = hot ? '#ffd84e' : '#ffffff';
  const paint = (c, X, Y, inside) => {
    c.fillStyle = 'rgba(8,28,10,.30)';
    for (let y = -HALF; y < HALF + 6; y++) { const a = X(0, y), b = X(GD + 9, y); c.fillRect(Math.round(Math.min(a, b)), Y(y, 0), Math.round(Math.abs(b - a)), 1); }
    drawPanels(c, net, ['far'], X, Y); inside?.();
    drawPanels(c, net, ['back', 'roof', 'near'], X, Y); drawFrame(c, X, Y, white);
  };
  if (net.awake || ball || hot) { paint(g, at, (y, z) => MY + y - z, ball); return; }
  if (!net.art) {   // at rest it is a picture
    net.art = document.createElement('canvas'); net.art.width = GD + 60; net.art.height = GH + BAR + 14;
    paint(net.art.getContext('2d'), (d, y) => at(d, y) - left, (y, z) => y + HALF + BAR + 6 - z);
  }
  g.drawImage(net.art, left, MY - HALF - BAR - 6);
}

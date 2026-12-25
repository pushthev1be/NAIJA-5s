// ── Naija 5s — On-screen touch controls (mobile / tablet) ────────────────────
// PlayStation-style prompts (× □, ○ for menu BACK, OPTIONS, SHARE). Buttons write into
// the same key map the keyboard uses, so every menu and gameplay path works
// unchanged. The joystick is analog and read via `stick`.
//
// Sizing follows platform touch guidance: targets never below 48px
// (Apple 44pt / Material 48dp), ≥8px between targets, floating joystick with a
// ~120px base and a small dead zone. Everything scales with the short screen
// side so tablets get bigger controls.
//
// Players can rearrange the controls (LAYOUT): drag to move, resize the
// selected control, set overall opacity, pick a floating or fixed joystick,
// or reset. The layout is saved per browser.

export const stick = { active: false, dx: 0, dy: 0, sprint: false };

import { SAVE } from './career.js';

export const isTouchDevice =
  'ontouchstart' in window || navigator.maxTouchPoints > 0;

const STICK_R = 52;        // px the knob can travel from the base (at size 1)
const DEADZONE = 0.18;
// Push past the edge of the stick to sprint. Two thresholds, so it never flickers.
const SPRINT_ON = 1.2, SPRINT_OFF = 1.02, REACH = 1.4;
const MIN_PRESS_MS = 60;   // keep quick taps down long enough for the game loop to see them
const LAYOUT_KEY = 'naija5s.touchLayout.v1';
const SIZE_MIN = 0.7, SIZE_MAX = 1.6, SIZE_STEP = 0.1;
const OP_MIN = 0.3, OP_STEP = 0.1;
const MOVABLE = ['cross', 'square', 'skill'];   // ○ (menu BACK) shares □'s spot

const GLYPH = {
  circle:   '<circle cx="12" cy="12" r="7.5" />',
  cross:    '<path d="M5 5L19 19M19 5L5 19" />',
  square:   '<rect x="5" y="5" width="14" height="14" />',
  camera:   '<path d="M3 7h4l2-3h6l2 3h4v13H3z" /><circle cx="12" cy="13" r="4" />',
};

const CSS = `
#tc{--b:clamp(48px,15vmin,76px);--d:calc(var(--b)*0.9);--op:1;position:fixed;inset:0;pointer-events:none;z-index:10;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:'Press Start 2P',monospace}
#tc *{touch-action:none}
#tc-zone{position:absolute;left:0;top:18%;width:34%;height:82%;pointer-events:auto}
#tc-base,#tc-knob{position:absolute;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);display:none;opacity:var(--op)}
#tc-base{width:${STICK_R * 2}px;height:${STICK_R * 2}px;background:rgba(20,22,27,.16);border:2px solid rgba(255,255,255,.3)}
#tc-knob{width:48px;height:48px;background:rgba(35,38,45,.5);border:2px solid rgba(255,255,255,.5)}
#tc-ring{position:absolute;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%);display:none;opacity:var(--op);border:3px dashed rgba(255,255,255,.28);transition:border-color .1s,box-shadow .1s}
#tc-ring.on{border:3px solid rgba(253,224,71,.8)}
#tc-ring::after{content:'SPRINT';position:absolute;left:50%;top:-14px;transform:translateX(-50%);font-size:6px;color:rgba(255,255,255,.6)}
#tc-ring.on::after{color:#fde047}
#tc-hint{position:absolute;left:calc(36px + env(safe-area-inset-left));bottom:calc(28px + env(safe-area-inset-bottom));width:${STICK_R * 2}px;height:${STICK_R * 2}px;border-radius:50%;border:2px dashed rgba(255,255,255,.18);pointer-events:none;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.3);font-size:9px;opacity:var(--op)}
#tc-hint.custom{bottom:auto;transform:translate(-50%,-50%)}

.tc-btn{position:absolute;pointer-events:auto;display:flex;align-items:center;justify-content:center;color:#e8e8ea;background:rgba(24,26,32,.42);border:2px solid rgba(255,255,255,.2);box-shadow:inset 0 -3px 0 rgba(0,0,0,.35),0 2px 6px rgba(0,0,0,.45);transition:transform .05s,background .05s;opacity:var(--op)}
.tc-btn.on{background:rgba(70,76,90,.85)}
.tc-face{transform:translate(-50%,-50%) scale(var(--s,1))}
.tc-face.on{transform:translate(-50%,-50%) scale(calc(var(--s,1)*.92))}
.tc-pill.on{transform:scale(.95)}
.tc-btn.hide{display:none}
.tc-btn svg{width:46%;height:46%;fill:none;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;overflow:visible}
.tc-pill svg{width:26px;height:26px;stroke:#fff;stroke-width:2}
.tc-cap{position:absolute;top:100%;margin-top:3px;font-size:6px;color:rgba(255,255,255,.75);text-shadow:0 1px 2px #000;white-space:nowrap}

#tc-pad{position:absolute;width:0;height:0;right:calc(var(--b)*0.6 + 40px + env(safe-area-inset-right));bottom:calc(var(--b)*0.6 + 44px + env(safe-area-inset-bottom))}
.tc-face{width:var(--b);height:var(--b);border-radius:50%}
#tc-pad #tc-cross{left:0;top:0}
#tc-pad #tc-square,#tc-pad #tc-circle{left:calc(var(--b)*-1.35);top:calc(var(--b)*0.2)}
#tc.editing #tc-circle{display:none !important}
#tc-pad #tc-skill{left:calc(var(--b)*-0.62);top:calc(var(--b)*-0.98)}
#tc-skill{width:calc(var(--b)*.8);height:calc(var(--b)*.8);font-size:calc(var(--b)*.3);color:#fde047}
#tc-cross{width:calc(var(--b)*1.15);height:calc(var(--b)*1.15)}
#tc-circle svg{stroke:#ff5f6f}
#tc-cross svg{stroke:#7fa9ff}
#tc-square svg{stroke:#f08ad2}

.tc-pill{height:44px;min-width:64px;padding:0 10px;border-radius:22px;top:calc(8px + env(safe-area-inset-top));font-size:6px;letter-spacing:1px}
#tc-share{left:calc(8px + env(safe-area-inset-left))}
#tc-options{left:calc(84px + env(safe-area-inset-left))}
#tc-layout{left:calc(8px + env(safe-area-inset-left))}
#tc:not([data-mode=paused]) #tc-options{left:calc(8px + env(safe-area-inset-left))}
#tc-view{right:calc(8px + env(safe-area-inset-right))}
#tc.has-full #tc-view{right:calc(84px + env(safe-area-inset-right))}
#tc[data-mode=paused] #tc-layout{left:calc(160px + env(safe-area-inset-left))}
#tc-full{right:calc(8px + env(safe-area-inset-right))}

/* ── layout editor ── */
#tc.editing{pointer-events:auto;background:rgba(0,0,0,.45)}
#tc[data-mode=front] #tc-zone,#tc[data-mode=front] #tc-hint,#tc[data-mode=tap] #tc-zone,#tc[data-mode=tap] .tc-pill,#tc[data-mode=tap] #tc-hint{display:none !important}
#tc.editing #tc-zone,#tc.editing .tc-pill{display:none !important}
#tc.editing .tc-btn.hide{display:flex}
#tc.editing #tc-hint{pointer-events:auto;display:flex !important;border-color:rgba(255,255,255,.6);color:#fff}
#tc.editing .sel{outline:3px solid #fde047;outline-offset:4px}
#tc-hint.sel{border-radius:50%}
#tc-ed{display:none;position:absolute;left:50%;top:calc(6px + env(safe-area-inset-top));transform:translateX(-50%);pointer-events:auto;flex-direction:column;align-items:center;gap:6px;background:rgba(10,12,16,.92);border:2px solid #fde047;border-radius:10px;padding:8px 10px;color:#fff;font-size:7px;max-width:calc(100vw - 16px)}
#tc.editing #tc-ed{display:flex}
#tc-ed .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center}
#tc-ed button{font:inherit;color:#fff;background:#23262d;border:2px solid rgba(255,255,255,.3);border-radius:8px;min-height:40px;min-width:40px;padding:0 10px}
#tc-ed button.done{background:#166534;border-color:#22c55e}
#tc-ed .val{min-width:40px;text-align:center;color:#fde047}
#tc-ed .grp{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}

#tc-rotate{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;flex-direction:column;gap:18px;background:#050A05;color:#fde047;font-family:'Press Start 2P',monospace;font-size:12px;text-align:center;line-height:1.8;padding:24px}
@media (orientation:portrait){#tc-rotate.touch{display:flex}}
#tc-home{position:fixed;inset:0;z-index:21;display:flex;align-items:center;justify-content:center;gap:28px;background:#0a7a43;color:#fffdf2;font-family:'Press Start 2P',monospace;font-size:11px;line-height:1.7;padding:max(16px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));touch-action:manipulation}
#tc-home img{width:84px;height:84px;border:3px solid #fffdf2;image-rendering:pixelated;display:block;margin:0 auto 12px}
#tc-home .head{text-align:center;max-width:250px}
#tc-home b{display:block;font-weight:400;font-size:14px;color:#ffe14a;margin-bottom:8px}
#tc-home ol{list-style:none;display:flex;flex-direction:column;gap:12px;max-width:330px}
#tc-home li{display:flex;align-items:center;gap:12px}
#tc-home li i{flex:none;width:32px;height:32px;display:grid;place-items:center;font-style:normal;background:#06331d;border:2px solid #fffdf2}
#tc-home small{display:block;font-size:8px;color:#bfe8cf;margin-top:10px}
#tc-home button{font:inherit;padding:12px 14px;margin-top:16px;min-height:44px;background:#e8b62c;color:#10131c;border:3px solid #fffdf2;border-radius:0}
@media (orientation:portrait){#tc-home{flex-direction:column}}
`;

// id, glyph/label, key code per mode, caption per mode ({play, menu, paused})
// In a match the buttons are context-sensitive (like FC Mobile's attack/defend
// sets), so only × and □ are needed; sprinting is on the stick. State: 'mine' (we have the ball),
// 'loose', 'theirs' (they have it); plus 'menu' and 'paused'.
const PLAY = ['mine', 'loose', 'theirs'];
const BUTTONS = [
  { id: 'cross',  glyph: 'cross',  face: true,
    code: { mine: 'Space', loose: 'Space', theirs: 'KeyC', menu: 'Space' },
    cap:  { mine: 'SHOOT', loose: 'SHOOT', theirs: 'TACKLE', menu: 'OK' } },
  { id: 'square', glyph: 'square', face: true,
    code: { mine: 'KeyE', loose: 'Tab', theirs: 'Tab' },
    cap:  { mine: 'PASS', loose: 'SWITCH', theirs: 'SWITCH' } },
  { id: 'skill', label: 'A', face: true, code: { mine: 'KeyQ' }, cap: { mine: 'SKILL' } },   // Q on a keyboard, SQUARE + X on a gamepad
  { id: 'circle', glyph: 'circle', face: true, code: { menu: 'Escape' }, cap: { menu: 'BACK' } },
  { id: 'options', label: 'OPTIONS', pill: true,
    code: { mine: 'Escape', loose: 'Escape', theirs: 'Escape', paused: 'Escape' },
    cap:  { mine: 'PAUSE', loose: 'PAUSE', theirs: 'PAUSE', paused: 'RESUME' } },
  { id: 'view', glyph: 'camera', pill: true,
    code: { mine: 'TouchView', loose: 'TouchView', theirs: 'TouchView' }, cap: {} },
  { id: 'share',  label: 'SHARE', pill: true, code: { paused: 'Backspace' }, cap: { paused: 'QUIT' } },
];

let mode = 'menu';
let editing = false;
const btnEls = {};
let root, pad, hint, ring, base, knob, ed;

// layout: { opacity, stick:{x,y,s,fixed}, controls:{id:{x,y,s}} } — x/y are viewport fractions
let layout = loadLayout();

function loadLayout() {
  try { const v = JSON.parse(localStorage.getItem(LAYOUT_KEY)); if (v && typeof v === 'object') return v; }
  catch { /* storage blocked or corrupt — use defaults */ }
  return {};
}
function saveLayout() {
  try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch { /* not persisted */ }
}

// Asks phone players to put the game on their home screen, where it opens without the browser's bars.
// Comes back on later visits, three times at most, and never once it runs from the home screen.
const HOME_KEY = 'naija5s-home-tip';
export const onHomeScreen = () => !!navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; document.getElementById('tc-home')?.classList.add('ready'); });
function homeScreenTip() {
  let seen = 0; try { seen = +localStorage.getItem(HOME_KEY) || 0; } catch { /* private mode */ }
  if (!isTouchDevice || onHomeScreen() || seen >= 3 || location.search.includes('join=')) return;   // a friend is waiting: straight to the match
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua), inApp = ios && !/Safari\//.test(ua);
  const share = '<svg width="18" height="20" viewBox="0 0 18 20" fill="none" stroke="#fffdf2" stroke-width="2"><path d="M5 7H2v11h14V7h-3M9 13V2M5 5l4-4 4 4"/></svg>';
  const steps = ios
    ? [...(inApp ? [['!', 'OPEN THIS PAGE IN SAFARI FIRST']] : []), [share, 'TAP SHARE<br><small style="margin:0">NOT THERE? TAP ... FIRST</small>'], ['+', 'TAP ADD TO HOME SCREEN'], ['>', 'OPEN NAIJA 5S FROM YOUR HOME SCREEN']]
    : [['<svg width="4" height="18" fill="#fffdf2"><path d="M0 0h4v4H0zM0 7h4v4H0zM0 14h4v4H0z"/></svg>', 'OPEN THE BROWSER MENU'], ['+', 'TAP ADD TO HOME SCREEN OR INSTALL'], ['>', 'OPEN NAIJA 5S FROM YOUR HOME SCREEN']];
  // An iPhone keeps home screen saves apart from the browser's, so say so to anyone with a career going
  let career = false; try { career = !!localStorage.getItem(SAVE); } catch { /* private mode */ }
  const el = document.createElement('div'); el.id = 'tc-home';
  el.innerHTML = `<div class="head"><img src="./icon-180.png" alt=""><b>FOR THE BEST EXPERIENCE</b>ADD THE GAME TO YOUR HOME SCREEN<small>IT OPENS IN FULL SCREEN, WITH NO BROWSER BARS</small></div>
    <div><ol>${steps.map(([k, s]) => `<li><i>${k}</i><span>${s}</span></li>`).join('')}</ol>${ios && career ? '<small>YOUR CAREER HERE STAYS IN THE BROWSER. THE HOME SCREEN GAME STARTS A NEW ONE.</small>' : ''}<button type="button">PLAY IN BROWSER</button></div>`;
  for (const n of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) el.addEventListener(n, e => e.stopPropagation());   // nothing behind it gets pressed
  const shut = () => { el.remove(); try { localStorage.setItem(HOME_KEY, seen + 1); } catch { /* private mode */ } };
  el.querySelector('button').addEventListener('click', shut);
  if (!ios) {   // Android can offer its own install box; use it as soon as the browser allows
    const add = document.createElement('button'); add.type = 'button'; add.textContent = 'ADD IT NOW'; add.style.cssText = 'margin-right:10px;display:none';
    el.querySelector('button').before(add);
    const show = () => { if (installPrompt) add.style.display = ''; };
    show(); new MutationObserver(show).observe(el, { attributes: true, attributeFilter: ['class'] });
    add.addEventListener('click', async () => { installPrompt?.prompt(); const r = await installPrompt?.userChoice; installPrompt = null; add.style.display = 'none'; if (r?.outcome === 'accepted') shut(); });
  }
  document.body.appendChild(el);
}

export function initTouchControls(K, onFirstTouch) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const rotate = document.createElement('div');
  rotate.id = 'tc-rotate';
  rotate.innerHTML = '<div style="font-size:40px">⟳</div>ROTATE YOUR PHONE<br>TO LANDSCAPE';
  document.body.appendChild(rotate);
  if (isTouchDevice) rotate.classList.add('touch');
  homeScreenTip();

  if (!isTouchDevice) return;

  root = document.createElement('div');
  root.id = 'tc';
  root.innerHTML = '<div id="tc-zone"></div><div id="tc-hint">L3</div><div id="tc-ring"></div><div id="tc-base"></div><div id="tc-knob"></div><div id="tc-pad"></div>';
  document.body.appendChild(root);
  pad = root.querySelector('#tc-pad');
  hint = root.querySelector('#tc-hint');
  ring = root.querySelector('#tc-ring');
  base = root.querySelector('#tc-base');
  knob = root.querySelector('#tc-knob');
  // Block page scroll, pinch-zoom and double-tap zoom everywhere.
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault());
  addEventListener('contextmenu', e => e.preventDefault());
  setupAutoFullscreen();

  const keys = (code, on) => { for (const k of code.split('+')) K[k] = on; };
  for (const def of BUTTONS) {
    const b = document.createElement('div');
    b.id = 'tc-' + def.id;
    b.className = 'tc-btn' + (def.face ? ' tc-face' : '') + (def.pill ? ' tc-pill' : '');
    b.innerHTML = def.glyph
      ? `<svg viewBox="0 0 24 24">${GLYPH[def.glyph]}</svg>`
      : def.label;
    const cap = document.createElement('span');
    cap.className = 'tc-cap';
    b.appendChild(cap);

    // The key is chosen at press time so a mode change mid-press releases the right one.
    let held = null, downAt = 0, timer = 0;
    const press = e => {
      e.preventDefault();
      onFirstTouch();
      if (editing) return;
      const code = def.code[mode];
      if (!code) return;
      b.setPointerCapture?.(e.pointerId);
      clearTimeout(timer);
      if (held && held !== code) keys(held, false);
      held = code;
      downAt = performance.now();
      keys(code, true);
      b.classList.add('on');
    };
    const release = () => {
      b.classList.remove('on');
      if (!held) return;
      const code = held;
      clearTimeout(timer);
      timer = setTimeout(() => { keys(code, false); if (held === code) held = null; },
        Math.max(0, MIN_PRESS_MS - (performance.now() - downAt)));
    };
    b.addEventListener('pointerdown', press);
    b.addEventListener('pointerup', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('lostpointercapture', release);
    (def.face ? pad : root).appendChild(b);
    btnEls[def.id] = { el: b, cap, def };
    if (MOVABLE.includes(def.id)) makeDraggable(b, def.id);
  }
  makeDraggable(hint, 'stick');

  const lay = document.createElement('div');
  lay.id = 'tc-layout';
  lay.className = 'tc-btn tc-pill';
  lay.textContent = 'LAYOUT';
  lay.addEventListener('click', () => setEditing(true));
  root.appendChild(lay);

  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
    const fs = document.createElement('div');
    fs.id = 'tc-full';
    root.classList.add('has-full');
    fs.className = 'tc-btn tc-pill';
    fs.textContent = 'FULL';
    // Fullscreen needs a completed tap (click), not just a touch start.
    fs.addEventListener('click', toggleFullscreen);
    root.appendChild(fs);
  }

  buildEditor();
  applyLayout();
  applyMode();
  addEventListener('resize', applyLayout);

  // ── Joystick (floating, or fixed at the player's chosen spot) ───────────────
  const zone = root.querySelector('#tc-zone');
  let pid = null, ox = 0, oy = 0;
  const radius = () => STICK_R * (layout.stick?.s ?? 1);

  const move = e => {
    const R = radius(), far = R * REACH;
    let x = e.clientX - ox, y = e.clientY - oy;
    const d = Math.hypot(x, y);
    // The stick stays where it was first touched; only the knob moves, up to the sprint ring.
    if (d > far) { x *= far / d; y *= far / d; }
    knob.style.left = ox + x + 'px';
    knob.style.top = oy + y + 'px';
    const push = Math.min(d, far) / R, was = stick.sprint;
    stick.sprint = push > (was ? SPRINT_OFF : SPRINT_ON);
    if (stick.sprint !== was) { ring.classList.toggle('on', stick.sprint); if (stick.sprint) navigator.vibrate?.(12); }
    if (push < DEADZONE) { stick.dx = 0; stick.dy = 0; }
    else { const m = Math.max(1, push) * R; stick.dx = x / m; stick.dy = y / m; }
  };
  const place = R => {
    for (const el of [base, ring]) { el.style.left = ox + 'px'; el.style.top = oy + 'px'; }
    ring.style.width = ring.style.height = R * SPRINT_ON * 2 + 28 + 'px';
  };
  const end = e => {
    if (e.pointerId !== pid) return;
    pid = null;
    stick.active = stick.sprint = false; stick.dx = 0; stick.dy = 0;
    ring.classList.remove('on');
    ring.style.display = base.style.display = knob.style.display = 'none';
    hint.style.display = '';
  };
  zone.addEventListener('pointerdown', e => {
    e.preventDefault();
    onFirstTouch();
    if (pid !== null || editing) return;
    pid = e.pointerId;
    zone.setPointerCapture?.(pid);
    if (layout.stick?.fixed) {
      const r = hint.getBoundingClientRect();
      ox = r.left + r.width / 2; oy = r.top + r.height / 2;
    } else { ox = e.clientX; oy = e.clientY; }
    const R = radius();
    base.style.width = base.style.height = R * 2 + 'px';
    place(R);
    ring.style.display = base.style.display = knob.style.display = 'block';
    hint.style.display = 'none';
    stick.active = true;
    move(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
}

// m: 'menu' | 'play' | 'paused'; ctx (in a match): { mine, theirs } ball possession
export function setTouchMode(m, ctx) {
  const next = m === 'play' ? (ctx?.mine ? 'mine' : ctx?.theirs ? 'theirs' : 'loose') : m;
  if (next === mode) return;
  mode = next;
  applyMode();
}

/** The camera button carries the name of the view in use. */
export function setViewLabel(name) {
  const cap = BUTTONS.find(b => b.id === 'view').cap;
  for (const m of PLAY) cap[m] = name;
  applyMode();
}

function applyMode() {
  if (!root) return;
  root.dataset.mode = mode;
  for (const { el, cap, def } of Object.values(btnEls)) {
    el.classList.toggle('hide', !def.code[mode]);
    cap.textContent = (editing ? def.cap.mine : def.cap[mode]) ?? '';
  }
  root.querySelector('#tc-layout')?.classList.toggle('hide', PLAY.includes(mode));
}

// ── Layout ────────────────────────────────────────────────────────────────────
function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: (r.left + r.width / 2) / root.clientWidth, y: (r.top + r.height / 2) / root.clientHeight };
}

// Freeze the current on-screen positions into the layout so they can be dragged.
function snapshotLayout() {
  layout.controls ??= {};
  for (const id of MOVABLE) {
    if (!layout.controls[id]) layout.controls[id] = { ...centerOf(btnEls[id].el), s: 1 };
  }
  if (!layout.stick || layout.stick.x == null) {
    layout.stick = { ...centerOf(hint), s: layout.stick?.s ?? 1, fixed: !!layout.stick?.fixed };
  }
}

function applyLayout() {
  if (!root) return;
  root.style.setProperty('--op', layout.opacity ?? 1);
  for (const id of [...MOVABLE, 'circle']) {
    const el = btnEls[id].el, c = layout.controls?.[id === 'circle' ? 'square' : id];
    if (c) {
      if (el.parentNode !== root) root.appendChild(el);
      el.style.left = c.x * 100 + '%';
      el.style.top = c.y * 100 + '%';
      el.style.setProperty('--s', c.s);
    } else {
      if (el.parentNode !== pad) pad.appendChild(el);
      el.style.left = el.style.top = '';
      el.style.removeProperty('--s');
    }
  }
  const st = layout.stick;
  const size = STICK_R * 2 * (st?.s ?? 1) + 'px';
  hint.style.width = hint.style.height = size;
  if (st?.x != null) {
    hint.classList.add('custom');
    hint.style.left = st.x * 100 + '%';
    hint.style.top = st.y * 100 + '%';
  } else {
    hint.classList.remove('custom');
    hint.style.left = hint.style.top = '';
  }
  updateEditorValues();
}

let selected = 'cross';
function select(id) {
  selected = id;
  for (const id2 of MOVABLE) btnEls[id2].el.classList.toggle('sel', id2 === id);
  hint.classList.toggle('sel', id === 'stick');
  updateEditorValues();
}
const entry = id => (id === 'stick' ? layout.stick : layout.controls[id]);

function makeDraggable(el, id) {
  let drag = null;
  el.addEventListener('pointerdown', e => {
    if (!editing) return;
    e.preventDefault(); e.stopPropagation();
    select(id);
    el.setPointerCapture?.(e.pointerId);
    const c = entry(id);
    drag = { pid: e.pointerId, sx: e.clientX, sy: e.clientY, x: c.x * root.clientWidth, y: c.y * root.clientHeight };
  });
  el.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    const m = 24;
    const x = Math.min(root.clientWidth - m, Math.max(m, drag.x + e.clientX - drag.sx));
    const y = Math.min(root.clientHeight - m, Math.max(m, drag.y + e.clientY - drag.sy));
    const c = entry(id);
    c.x = x / root.clientWidth; c.y = y / root.clientHeight;
    applyLayout();
  });
  const stop = e => { if (drag && e.pointerId === drag.pid) { drag = null; saveLayout(); } };
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
}

function buildEditor() {
  ed = document.createElement('div');
  ed.id = 'tc-ed';
  ed.innerHTML = `
    <div>DRAG TO MOVE · TAP TO SELECT</div>
    <div class="row">
      <span class="grp">SIZE<button data-a="size-">−</button><span class="val" data-v="size"></span><button data-a="size+">+</button></span>
      <span class="grp">OPACITY<button data-a="op-">−</button><span class="val" data-v="op"></span><button data-a="op+">+</button></span>
    </div>
    <div class="row">
      <button data-a="stick" data-v="stick"></button>
      <button data-a="reset">RESET</button>
      <button data-a="done" class="done">DONE</button>
    </div>`;
  ed.addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    const clamp = (v, lo, hi) => Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10;
    if (a === 'size-' || a === 'size+') {
      const c = entry(selected);
      c.s = clamp((c.s ?? 1) + (a === 'size+' ? SIZE_STEP : -SIZE_STEP), SIZE_MIN, SIZE_MAX);
    } else if (a === 'op-' || a === 'op+') {
      layout.opacity = clamp((layout.opacity ?? 1) + (a === 'op+' ? OP_STEP : -OP_STEP), OP_MIN, 1);
    } else if (a === 'stick') {
      layout.stick.fixed = !layout.stick.fixed;
    } else if (a === 'reset') {
      layout = {};
      applyLayout();
      snapshotLayout();
    } else if (a === 'done') {
      setEditing(false);
      return;
    }
    applyLayout();
    saveLayout();
  });
  root.appendChild(ed);
}

function updateEditorValues() {
  if (!ed) return;
  const c = selected === 'stick' ? layout.stick : layout.controls?.[selected];
  ed.querySelector('[data-v=size]').textContent = Math.round((c?.s ?? 1) * 100) + '%';
  ed.querySelector('[data-v=op]').textContent = Math.round((layout.opacity ?? 1) * 100) + '%';
  ed.querySelector('[data-v=stick]').textContent = 'STICK: ' + (layout.stick?.fixed ? 'FIXED' : 'FLOATING');
}

function setEditing(on) {
  editing = on;
  // Toggle the class first: editing reveals mode-hidden buttons so they can be measured.
  root.classList.toggle('editing', on);
  if (on) { snapshotLayout(); applyLayout(); select(selected); }
  if (!on) saveLayout();
  applyMode();
}

// ── Fullscreen ────────────────────────────────────────────────────────────────
// Go fullscreen on the first completed tap (browsers only allow it from a user
// gesture). If the player leaves fullscreen we don't force it again; FULL toggles.
// iPhone Safari has no element fullscreen, so this quietly does nothing there.
export const canFullscreen = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
function setupAutoFullscreen() {
  const d = document;
  if (!canFullscreen()) return;
  const once = e => {
    if (e.target.closest?.('#tc-full,#tc-ed,#tc-layout')) return;
    d.removeEventListener('click', once, true);
    d.removeEventListener('touchend', once, true);
    if (!(d.fullscreenElement || d.webkitFullscreenElement)) toggleFullscreen();
  };
  d.addEventListener('click', once, true);
  d.addEventListener('touchend', once, true);
}

export function toggleFullscreen() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) {
    (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    return;
  }
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  Promise.resolve(req?.call(el))
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {});
}

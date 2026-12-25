// A friend match, from the lobby to full time. One phone (the host) plays the real match; the other shows it and sends its buttons.
// online.js moves the messages, mirror.js packs the pictures, index.html plays and paints.
import * as NET from './online.js';
import { ONLINE, ALL_TEAMS } from './game.config.js';
import { makeScreen, makePad, makeHands, pack, unpack } from './mirror.js';

export const link = NET.link, available = NET.available, now = () => Math.round(performance.now());
/** picks and ready are [host, friend]. hold: why the match stands still, null while it runs. */
export const room = { picks: [0, 1], ready: [false, false], met: false, older: false, match: false, hold: null, by: '', holdAt: 0, scene: 0, votes: [false, false] };
export const screen = makeScreen(ONLINE.delay);
let game = null, pad = makePad(), hands = makeHands(), version = '', queue = [], sentAt = 0, lastState = '';
export const hosting = () => room.match && link.role === 'host', watching = () => room.match && link.role === 'guest';
const mine = () => link.role === 'guest' ? 1 : 0, count = ALL_TEAMS.length;

/** game: { start(home, away), freeze(why), thaw(), left(why), apply(state), event(name, args), replay(info), endReplay(), busy() } */
export function init(g) {
  game = g;
  NET.listen({
    change() { if (link.error) dropped(link.error); },
    fresh(again) {   // a new page at the other end
      say('hello', { v: version }); hands.clear();
      if (hosting()) { lastState = ''; say('start', { teams: room.picks, on: true }); hold('ready'); } else if (watching() && again) { NET.leave(); dropped('lost'); }
      else share();
    },
    fast(b) { if (watching()) { const s = unpack(b); if (s) screen.add(s, performance.now()); } else if (hosting()) hands.hear(b, performance.now()); },
    say(kind, d) { if (Object.hasOwn(hear, kind)) hear[kind](d ?? {}); },
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && room.match && !room.hold) askPause(); });
  addEventListener('pagehide', e => { if (link.on && !e.persisted && !room.match) NET.leave(); });
}
export const setVersion = v => { version = v; };
const say = NET.say;
const team = i => Number.isInteger(i) && i >= 0 && i < count ? i : 0;

// ── Lobby ──
function reset() { Object.assign(room, { ready: [false, false], met: false, older: false, match: false, hold: null, scene: 0, votes: [false, false] }); queue = []; screen.clear(); hands.clear(); }
export function open() { reset(); room.picks = [0, 1]; NET.open(); }
export function join(code) { reset(); room.picks = [0, 1]; NET.join(code); }
export function leave() { reset(); NET.leave(); }
export const seat = NET.seat;
function share() { if (link.role === 'host' && room.met) say('room', { picks: room.picks, ready: room.ready }); }
export function pick(step) {
  const me = mine(); if (room.ready[me]) return;
  let i = room.picks[me]; do i = (i + step + count) % count; while (i === room.picks[1 - me]);
  room.picks[me] = i; if (me) say('pick', { i }); else share();
}
export function ready() { const me = mine(); if (!room.met || room.older) return; room.ready[me] = !room.ready[me]; if (me) say('ready', { on: room.ready[1] }); else { share(); begin(); } }
function begin() {
  if (link.role !== 'host' || !room.ready[0] || !room.ready[1] || room.match) return;
  say('start', { teams: room.picks }); started();
}
function started() { Object.assign(room, { ready: [false, false], match: true, hold: null, scene: 0, votes: [false, false] }); queue = []; screen.clear(); hands.clear(); lastState = ''; game.start(...room.picks); }
/** Back to the lobby after full time, still connected. */
export function finished() { Object.assign(room, { match: false, hold: null, ready: [false, false] }); share(); }
/** Leave the friend behind and keep the match. */
export function goSolo() { Object.assign(room, { match: false, hold: null }); NET.leave(); }

const hear = {
  hello({ v }) { room.met = true; room.older = v !== version; if (!room.match) share(); },
  pick({ i }) { if (link.role !== 'host' || room.ready[1]) return; i = team(i); if (i === room.picks[0]) i = (i + 1) % count; room.picks[1] = i; share(); },
  ready({ on }) { if (link.role !== 'host' || room.match) return; room.ready[1] = !!on; share(); begin(); },
  room({ picks, ready }) { if (link.role !== 'guest' || !Array.isArray(picks) || !Array.isArray(ready)) return; room.picks = picks.map(team); room.ready = [!!ready[0], !!ready[1]]; },
  start({ teams, on }) { if (link.role !== 'guest' || !Array.isArray(teams)) return; room.picks = teams.map(team); started(); if (on) freeze('ready'); },
  // while playing
  now(m) { if (watching() && Array.isArray(m) && queue.length < 600) queue.push(m); },
  hold({ why, by }) { if (watching()) freeze(why === 'pause' || why === 'ready' ? why : 'lost', by); },
  go() { if (watching()) thaw(); },
  replay(info) { if (watching()) queue.push([info.t, null, [], info]); },
  over(m) { if (watching()) queue.push([m.t, null, [], null]); },
  skip({ n }) { if (n === room.scene) room.votes[1 - mine()] = true; },
  want({ what }) {
    if (!hosting()) return;
    if (what === 'pause' && !room.hold) hold('pause', 'them'); else if (what === 'resume' && room.hold === 'pause') hold('ready');
    else if (what === 'sync') { if (room.hold) say('hold', { why: room.hold, by: room.by }); else hold('ready'); }
  },
};

// ── Standing still, together ──
function freeze(why, by = '') { room.hold = why; room.by = by; room.holdAt = now(); hands.clear(); game.freeze(why); }
function thaw() { room.hold = null; hands.clear(); game.thaw(); }
function hold(why, by = '') { say('hold', { why, by: by === 'them' ? 'you' : by === 'me' ? 'them' : '' }); freeze(why, by); }
export function askPause() { if (hosting()) { if (!room.hold && game.busy()) hold('pause', 'me'); } else if (watching() && !room.hold) say('want', { what: 'pause' }); }
export function askResume() { if (NET.quiet() > ONLINE.lost) freeze('lost'); else if (hosting()) hold('ready'); else say('want', { what: 'resume' }); }
/** Every frame of a match, moving or not: notices a silent friend, and gets things going again. */
export function watch() {
  if (!room.match || !game.busy()) return;
  const silent = NET.quiet();
  if (room.hold !== 'lost' && room.hold !== 'pause' && silent > ONLINE.lost) freeze('lost');
  else if (room.hold === 'lost' && silent < 500) { if (hosting()) hold('ready'); else if (now() - room.holdAt > 700) { room.holdAt = now(); say('want', { what: 'sync' }); } }
  else if (room.hold === 'ready' && hosting() && now() - room.holdAt > ONLINE.ready * 16.67) { say('go'); thaw(); }
}
function dropped(why) { const was = room.match; reset(); if (was) game.left(why); }

// ── Skipping, together ──
/** True once both have asked. `pressed` is this phone's button; call every frame a scene or replay is on. */
export function skips(pressed) {
  const me = mine(); if (pressed && !room.votes[me]) { room.votes[me] = true; say('skip', { n: room.scene }); }
  return room.votes[0] && room.votes[1];
}
export function newScene(n) { room.scene = n; room.votes = [false, false]; }
export const skipNote = () => room.votes[mine()] ? 'WAITING FOR YOUR FRIEND TO SKIP' : room.votes[1 - mine()] ? 'YOUR FRIEND WANTS TO SKIP' : '';

// ── Host: send ──
/** What changed since the last frame, in order with everything that happened in it. */
export function report(state, events) {
  const s = JSON.stringify(state), news = s !== lastState; if (!news && !events.length) return;
  lastState = s; say('now', [now(), news ? state : null, events]);
}
export function picture(make) { const t = performance.now(); if (t - sentAt < 1000 / ONLINE.rate - 4) return; sentAt = t; NET.fast(pack({ t: now(), ...make() })); }
export const tellReplay = info => say('replay', { t: now(), ...info }), tellOver = () => say('over', { t: now() });
export const theirPad = () => hands.read(performance.now());

// ── Friend: receive ──
export function sendPad(inp) { const b = pad.send(inp, performance.now(), 33); if (b) NET.fast(b); }
/** Plays everything due by now, then returns the picture to paint (null until the first one is in). */
export function advance() {
  const t = screen.clock(performance.now());
  while (queue.length && (t < 0 || queue[0][0] <= t)) {
    const [, state, events, replay] = queue.shift();
    if (replay) game.replay(replay); else if (replay === null) game.endReplay();
    if (state) game.apply(state); if (Array.isArray(events)) for (const [name, ...args] of events) game.event(name, args);
  }
  return screen.picture();
}
/** Bars for the corner of the screen: 3 good, 2 fine, 1 poor. */
export const bars = () => { const lag = link.ping + (watching() ? screen.lag : 0); return NET.quiet() > 700 || lag > 420 ? 1 : lag > 230 ? 2 : 3; };

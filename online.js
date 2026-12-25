// The link between two phones for a friend match. It finds the other phone through the server in server/, talks to it
// directly when the network allows, goes through the server when it does not, and comes back by itself after a drop.
// It carries two kinds of traffic and knows nothing about football:
//   say(kind, data)  always arrives, once, in order
//   fast(bytes)      newest matters, a lost one is never repeated
import { ONLINE } from './game.config.js';

const SEAT = 'naija5s-seat', now = () => performance.now();
const dev = import.meta.env?.DEV;
/** Where the go-between runs. While developing it is the same computer the page came from. */
const SERVER = import.meta.env?.VITE_ONLINE_URL || ONLINE.server || (dev ? `ws://${location.hostname}:8787` : '');
export const available = () => !!SERVER && 'WebSocket' in window;

export const link = { on: false, role: null, code: '', peer: false, error: '', since: 0, ping: 0, direct: false };
let ears = { say() {}, fast() {}, change() {}, fresh() {} };
export const listen = e => { ears = { ...ears, ...e }; };

let ws = null, token = null, want = null, tries = 0, retryAt = 0, wsHeard = 0, timer = 0;
let pc = null, quick = null, sure = null, gen = 0, rtcHeard = 0, rtcAt = 0, rtcTries = 0, chain = Promise.resolve();
let me = '', them = '', sent = 0, got = 0, out = [], heard = 0, pingAt = 0, relayPingAt = 0;

// ── Getting in and out ──
function begin(w) {
  leave(); want = w; me = Math.random().toString(36).slice(2, 8);
  Object.assign(link, { on: true, role: w.op === 'open' ? 'host' : 'guest', code: w.code ?? '', error: '', since: now() });
  connect(); timer = setInterval(tick, 100); ears.change();
}
export const open = () => begin({ op: 'open' });
export function join(code) {
  let was = null; try { was = JSON.parse(sessionStorage.getItem(SEAT)); } catch { /* none */ }
  begin({ op: 'join', code: String(code) }); if (was?.code === String(code)) token = was.token;
}
/** The match this tab was in before it was reloaded, if any. */
export function seat() { try { return JSON.parse(sessionStorage.getItem(SEAT))?.code ?? null; } catch { return null; } }
export function leave() {
  if (!link.on) return;
  if (link.peer) say('bye');
  if (ws?.readyState === 1) ws.send('!{"op":"leave"}');
  clearInterval(timer); try { sessionStorage.removeItem(SEAT); } catch { /* none */ }
  const old = ws; ws = null; if (old) setTimeout(() => old.close(), 300);   // let the goodbye out first
  const wasPc = pc; pc = quick = sure = null; setTimeout(() => wasPc?.close(), 300);
  token = want = null; them = ''; sent = got = heard = tries = retryAt = rtcTries = 0; out = [];
  Object.assign(link, { on: false, role: null, code: '', peer: false, ping: 0, direct: false }); ears.change();
}
function fail(why) { const role = link.role; leave(); link.error = why; link.lastRole = role; ears.change(); }

// ── Through the server ──
function connect() {
  let s; try { s = new WebSocket(SERVER); } catch { return fail('server'); }
  ws = s; s.binaryType = 'arraybuffer'; retryAt = 0; const born = now();
  s.onopen = () => { tries = 0; wsHeard = now(); s.send('!' + JSON.stringify(token ? { op: 'join', code: link.code, token } : want)); };
  s.onmessage = e => {
    if (s !== ws) return; wsHeard = now();
    if (typeof e.data !== 'string') return bytes(e.data);
    if (e.data[0] === '!') return server(JSON.parse(e.data.slice(1)));
    text(e.data);
  };
  s.onclose = () => { if (s !== ws) return; ws = null; tries++; retryAt = now() + Math.min(3000, 400 * tries) - Math.min(400, now() - born); };
  s.onerror = () => {};
}
function server(m) {
  if (m.op === 'seat') {
    link.code = m.code; token = m.token; link.peer = m.peer; link.role = m.seat ? 'guest' : 'host';
    try { sessionStorage.setItem(SEAT, JSON.stringify({ code: m.code, token })); } catch { /* private mode */ }
    if (m.peer) meet(); ears.change();
  } else if (m.op === 'peer') {
    if (m.here) { link.peer = true; meet(); } else if (m.gone) fail('left');
    ears.change();
  } else if (m.op === 'no' && !link.direct) fail(m.why === 'code' && them ? 'gone' : m.why);
}
function meet() { rtcTries = 0; ping(true); if (link.role === 'host' && !link.direct) dial(); }

// ── Directly ──
function wire(g) {
  pc?.close(); gen = g; rtcAt = now(); rtcHeard = 0;
  const c = pc = new RTCPeerConnection({ iceServers: ONLINE.stun.map(urls => ({ urls })) });
  quick = c.createDataChannel('quick', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); quick.binaryType = 'arraybuffer';
  sure = c.createDataChannel('sure', { negotiated: true, id: 2 });
  for (const d of [quick, sure]) { d.onmessage = e => { if (c !== pc) return; rtcHeard = now(); typeof e.data === 'string' ? text(e.data) : bytes(e.data); }; d.onopen = () => ping(true); }
  c.onicecandidate = e => { if (c === pc && e.candidate) signal('ice', { g, c: e.candidate.toJSON() }); };
  return c;
}
const signal = (k, d) => { if (ws?.readyState === 1) ws.send(JSON.stringify([me, 0, got, k, d])); };
const inTurn = f => { chain = chain.then(f).catch(() => {}); };   // descriptions before candidates, one at a time
function dial() {
  if (!('RTCPeerConnection' in window) || rtcTries++ > 3) return;
  const g = Date.now(); inTurn(async () => { const c = wire(g); await c.setLocalDescription(await c.createOffer()); signal('sdp', { g, d: c.localDescription.toJSON() }); });
}
function heardSignal(k, m) {
  if (!m || !('RTCPeerConnection' in window)) return;
  if (k === 'ice') return inTurn(() => m.g === gen && pc?.addIceCandidate(m.c));
  inTurn(async () => {
    if (m.d.type === 'answer') { if (m.g === gen) await pc.setRemoteDescription(m.d); return; }
    if (link.role === 'host') return;
    const c = wire(m.g); await c.setRemoteDescription(m.d); await c.setLocalDescription(await c.createAnswer()); signal('sdp', { g: m.g, d: c.localDescription.toJSON() });
  });
}
const straight = () => sure?.readyState === 'open' && quick?.readyState === 'open' && now() - rtcHeard < 1200;

// ── Both kinds of traffic ──
function post(str) { if (link.direct) sure.send(str); else if (ws?.readyState === 1) ws.send(str); }
export function say(kind, data = null) {
  if (!link.on) return;
  const m = { n: ++sent, kind, data, at: now() }; out.push(m); post(JSON.stringify([me, m.n, got, kind, data]));
}
export function fast(buf) {
  if (link.direct) { if (quick.bufferedAmount < 16000) quick.send(buf); } else if (ws?.readyState === 1 && link.peer && ws.bufferedAmount < 16000) ws.send(buf);
}
function bytes(b) { heard = now(); ears.fast(b); }
function text(s) {
  let m; try { m = JSON.parse(s); } catch { return; } if (!Array.isArray(m)) return;
  const [who, n, ack, kind, data] = m; heard = now(); link.peer = true;
  if (who !== them) { const again = !!them; them = who; got = sent = 0; out = []; if (again) { link.direct = false; rtcHeard = 0; if (link.role === 'host') dial(); } ears.fresh(again); }   // a new page at the other end: both start counting again
  if (kind === 'sdp' || kind === 'ice') return heardSignal(kind, data);
  if (ack) out = out.filter(o => o.n > ack);
  if (kind === 'ping') { const a = JSON.stringify([me, 0, got, 'pong', data]); if (data?.[1] === 'd' && sure?.readyState === 'open') sure.send(a); else if (ws?.readyState === 1) ws.send(a); return; }
  if (kind === 'pong') { if (link.direct === (data?.[1] === 'd')) { const r = now() - data[0]; link.ping = link.ping ? link.ping + (r - link.ping) * .25 : r; } return; }
  if (n !== got + 1) return;                                                  // seen it, or one before it is still missing
  got = n; if (kind === 'bye') return fail('left'); ears.say(kind, data);
}
function ping(all) {
  const t = now(); pingAt = t; const m = p => JSON.stringify([me, 0, got, 'ping', [t, p]]);
  if (sure?.readyState === 'open') sure.send(m('d'));
  if (ws?.readyState === 1 && link.peer && (all || !link.direct || t - relayPingAt > 2000)) { relayPingAt = t; ws.send(m('r')); }
}
/** Milliseconds since anything was heard from the other phone. */
export const quiet = () => heard ? now() - heard : 0;

function tick() {
  const t = now(), was = link.direct; link.direct = straight(); if (was !== link.direct) { link.ping = 0; ears.change(); }
  if (t - pingAt > 350) ping();
  if (out.length && t - out[0].at > 500 + link.ping * 1.5) for (const m of out) { m.at = t; post(JSON.stringify([me, m.n, got, m.kind, m.data])); }
  if (!ws && retryAt && t > retryAt) { if (!them && t - link.since > ONLINE.wake * 1000) return fail('server'); connect(); }
  if (ws?.readyState === 1) { if (t - wsHeard > 9000) { ws.onclose(); return; } if (t - wsHeard > 4000 && t - relayPingAt > 1000) { relayPingAt = t; ws.send('!{"op":"ping"}'); } }
  if (link.role === 'host' && link.peer && !link.direct && ws?.readyState === 1 && t - rtcAt > 9000) dial();
}
addEventListener('online', () => { if (link.on && !ws) { retryAt = 1; } });

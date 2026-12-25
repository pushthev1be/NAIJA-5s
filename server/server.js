// The go-between for friend matches. It puts two phones in a room under a short code, helps them find each other,
// and passes their messages along when they cannot talk directly. It knows nothing about football and stores nothing.
//
// Frames that start with "!" are for the server, as JSON: !{"op":"open"} or !{"op":"join","code":"482913","token":"..."}.
// Everything else goes to the other phone untouched.
import { createServer } from 'node:http';
import { randomBytes, randomInt } from 'node:crypto';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT ?? 8787;
const ORIGINS = (process.env.ORIGINS ?? '').split(',').map(s => s.trim()).filter(Boolean);   // empty: any page may connect
const ROOM_MAX = 2000, EMPTY_MS = 3 * 60_000, OLD_MS = 3 * 3600_000;   // rooms open at once; how long one waits empty; how long one may live
const PER_IP = 20, WRONG = 12, FRAMES = 240, BYTES = 200_000, BACKLOG = 32_000;   // sockets and wrong codes a minute per address; per second; unsent bytes

const rooms = new Map(), visits = new Map();   // code -> { seats: [{ token, ws }, { token, ws }], born, idle }
const tell = (ws, m) => ws?.readyState === 1 && ws.send('!' + JSON.stringify(m));
const visit = ip => { if (!visits.has(ip)) visits.set(ip, { open: 0, wrong: 0 }); return visits.get(ip); };

function leave(ws, gone) {
  const { room, seat } = ws; if (!room || room.seats[seat].ws !== ws) return;
  ws.room = null; room.seats[seat].ws = null;
  tell(room.seats[1 - seat].ws, { op: 'peer', here: false, gone });
  if (gone && seat === 0) rooms.delete(room.code);          // the host closed it
  else if (gone) room.seats[1].token = null;                // the friend left: the seat is free again
  if (!room.seats.some(s => s.ws)) room.idle = Date.now();
}
function sit(ws, room, seat) {
  const S = room.seats[seat], old = S.ws, other = room.seats[1 - seat].ws;
  if (old && old !== ws) { old.room = null; old.close(4001, 'moved'); }
  S.ws = ws; S.token ??= randomBytes(12).toString('hex'); ws.room = room; ws.seat = seat; room.idle = 0;
  tell(ws, { op: 'seat', code: room.code, seat, token: S.token, peer: !!other });
  tell(other, { op: 'peer', here: true });
}
const ops = {
  open(ws) {
    if (ws.room) return;
    if (rooms.size >= ROOM_MAX) return tell(ws, { op: 'no', why: 'full' });
    let code; do code = String(randomInt(100000, 1000000)); while (rooms.has(code));
    const room = { code, seats: [{ token: null, ws: null }, { token: null, ws: null }], born: Date.now(), idle: 0 };
    rooms.set(code, room); sit(ws, room, 0);
  },
  join(ws, { code, token }) {
    if (ws.room) return;
    const v = visit(ws.ip); if (v.wrong >= WRONG) return tell(ws, { op: 'no', why: 'slow' });
    const room = rooms.get(String(code)); if (!room) { v.wrong++; return tell(ws, { op: 'no', why: 'code' }); }
    const back = token ? room.seats.findIndex(s => s.token === token) : -1;   // the same phone, back after a drop
    if (back < 0 && room.seats[1].token) { v.wrong++; return tell(ws, { op: 'no', why: 'taken' }); }
    sit(ws, room, back < 0 ? 1 : back);
  },
  leave(ws) { leave(ws, true); },
  ping(ws) { tell(ws, { op: 'pong' }); },
};

const http = createServer((_, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' }); res.end('Naija 5s online: ok'); });
const wss = new WebSocketServer({ server: http, maxPayload: 32_768, perMessageDeflate: false,
  verifyClient: ({ origin }) => !ORIGINS.length || ORIGINS.includes(origin) });

wss.on('connection', (ws, req) => {
  ws.ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',')[0].trim();
  if (++visit(ws.ip).open > PER_IP) return ws.close(4008, 'slow down');
  ws.alive = true; ws.frames = ws.bytes = 0; ws.second = 0;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => leave(ws, false));
  ws.on('message', (data, binary) => {
    const s = Math.floor(Date.now() / 1000); if (s !== ws.second) { ws.second = s; ws.frames = ws.bytes = 0; }
    if (++ws.frames > FRAMES || (ws.bytes += data.length) > BYTES) return ws.close(4008, 'too much');
    ws.alive = true;
    if (!binary && data[0] === 33) {
      let m; try { m = JSON.parse(data.toString('utf8', 1)); } catch { return; }
      if (m && Object.hasOwn(ops, m.op)) ops[m.op](ws, m);
      return;
    }
    const to = ws.room?.seats[1 - ws.seat].ws; if (to?.readyState !== 1) return;
    if (binary && to.bufferedAmount > BACKLOG) return;       // a slow phone gets the newest picture, not a queue of old ones
    to.send(data, { binary });
  });
});
setInterval(() => {   // silent sockets and forgotten rooms
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  const now = Date.now();
  for (const [code, r] of rooms) if (now - r.born > OLD_MS || r.idle && now - r.idle > EMPTY_MS) { rooms.delete(code); for (const s of r.seats) s.ws?.close(4000, 'closed'); }
}, 15_000);
setInterval(() => visits.clear(), 60_000);
http.listen(PORT, () => console.log('Naija 5s online on port ' + PORT));

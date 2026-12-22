// ═══════════════════════════════════════════════════════════════════════════
//  NAIJA 5S — CAREER: club economy, squad cards, morale, staff, and its pages
//  Pages draw on a 400x240 pixel canvas scaled by a whole number. Every button is
//  registered as it is drawn, so mouse, touch, keyboard and pad share one path.
//  All the numbers worth tuning are in ECON.
// ═══════════════════════════════════════════════════════════════════════════
import { ALL_TEAMS, BALANCE } from './game.config.js';
import * as RETRO from './retro.js';

export const ECON = {
  startCowries: 10, startFans: 40, cap: 100, capStep: 10, capCost: 20, squadMax: 16,
  income: fans => 1 + (fans >= 35) + (fans >= 70),            // cowries per match
  facility: { stadium: [8, 14, 22, 32, 45], training: [4, 8, 14, 22, 32], rehab: [4, 8, 14, 22, 32] },
  coachCost: s => 6 + Math.round(s * 5), wage: s => Math.round(s * s * 1.2) + 1, fee: s => Math.max(2, Math.round(s * 2)),
  meeting: m => m < 20 ? 6 : m < 40 ? 5 : m < 60 ? 4 : m < 80 ? 3 : 2,
  prize: { champion: 10, league: 5, target: 3 }, tips: 6, picks: 3,
};
const SAVE = 'naija5s-career-v2', OLD = 'naija5s-career-v1', REGULAR = 14;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0], ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const GRP = r => r === 'gk' ? 'GK' : /b$/.test(r) ? 'DEF' : /cm$/.test(r) ? 'MID' : 'FWD';
const ATTR = [['spd', 'SPEED'], ['sho', 'SHOOTING'], ['pas', 'PASSING'], ['tac', 'TACKLING'], ['sta', 'STAMINA']];
const attrName = (p, k, n) => p.grp === 'GK' && k === 'sho' ? 'REFLEXES' : n;
const TRAITS = {
  LOYAL: 'NEW DEALS COST HALF', TIRELESS: 'TIRES HALF AS FAST', UNBREAKABLE: 'NEVER GETS INJURED', 'TEAM MAN': 'HAPPY ON THE BENCH', 'QUICK LEARNER': '+25% XP',
  DEMANDING: 'WANTS 25% MORE WAGES', FRAGILE: 'INJURED TWICE AS OFTEN', HOTHEAD: 'MORALE SWINGS DOUBLE', LAZY: '-25% XP',
};
const COACH = {
  PHYSIO: '+5% CONDITION EVERY WEEK', LIKEABLE: 'MAXED PLAYERS EARN COWRIES', MOTIVATOR: 'BIG MORALE BOOST ON ARRIVAL', NEGOTIATOR: 'TOXIC PLAYERS HURT NOBODY ELSE',
  'DRILL MASTER': '+25% XP BUT MORALE DROPS', TACTICIAN: 'SHARPER SHOTS AND TACKLES', 'YOUTH COACH': '+40% XP FOR UNDER 22S', 'DEAL MAKER': 'NEW CONTRACTS COST HALF',
  'FAN FAVOURITE': '+1% FANS EVERY WEEK', POSITIVE: 'TIRED PLAYERS STAY HAPPY', SCOUT: '+3 SCOUTING TIPS AT TRIALS', 'TALENT SPOTTER': '+HALF STAR POTENTIAL',
};
const NAMES = 'ADEBAYO AKPAN BAKARE BASSEY DANLADI DIKE EDET EFE EKONG ENEH ETIM FALOLA GIWA HARUNA IDOWU IGWE JAJA KALU LADIPO MADU NWOSU OBASI ODU OGBU OJO OKORO OKOYE OLA ONYEKA OSAGIE PETERS SANI SHEHU TIJANI UDOH UMEH USMAN WALI YAKUBU ZUBAIRU'.split(' ');

const PRESS = {
  w: [['THE BOYS WERE TOO HOT TODAY! WHO GETS THE CREDIT?', ['PRAISE TEAM', { tm: 5 }], ['PRAISE FANS', { fans: 3 }]],
    ['{P} WAS EVERYWHERE OUT THERE. YOUR THOUGHTS?', ['PRAISE PLAYER', { pm: 14 }], ['PRAISE TEAM', { tm: 5 }]],
    ['WHAT PLEASED YOU MOST ABOUT THE WIN?', ['THE COACHING', { cm: 15 }], ['THE SUPPORT', { fans: 3 }]],
    ['PEOPLE SAY YOU ONLY GOT LUCKY. ANY REPLY?', ['BACK THE TEAM', { tm: 6, fans: -1 }], ['STAY HUMBLE', { fans: 3, tm: -1 }]]],
  d: [['ONE POINT. IS THAT GOOD ENOUGH FOR THIS CLUB?', ['WE FOUGHT HARD', { tm: 5, fans: -1 }], ['FANS WANT MORE', { fans: 3, tm: -3 }]],
    ['{P} HAD CHANCES TO WIN IT. DISAPPOINTED?', ['DEFEND PLAYER', { pm: 12, fans: -1 }], ['MUST DO BETTER', { pm: -10, fans: 3 }]]],
  l: [['{P} DID NOT PLAY WELL TODAY. YOUR THOUGHTS?', ['BLAME PLAYER', { pm: -18 }], ['BLAME TEAM', { tm: -5 }]],
    ['THE FANS WERE BOOING AT THE END. WHAT HAPPENED?', ['BLAME MYSELF', { fans: -3 }], ['BLAME COACHES', { cm: -20 }]],
    ['WAHALA DEY! IS YOUR JOB STILL SAFE?', ['ASK FOR TIME', { tm: 4, fans: -3 }], ['PROMISE A WIN', { fans: 4, tm: -3 }]]],
};
const DILEMMAS = [
  ['{P} MISSED TRAINING AFTER A LATE NIGHT AT AN OWAMBE. WHAT WILL YOU DO?', ['FINE PLAYER', { pm: -16, cow: 1 }], ['LET IT GO', { tm: -4 }]],
  ['THE OWNER WANTS A MEETING, BUT THE FANS PLANNED A MEET AND GREET.', ['MEET OWNER', { cow: 1 }], ['MEET FANS', { fans: 4 }]],
  ['{P} WANTS A DAY OFF FOR A FAMILY WEDDING IN THE VILLAGE.', ['GRANT IT', { pm: 15, xp: -20 }], ['REFUSE', { pm: -14, xp: 25 }]],
  ['A JOLLOF SPOT OFFERS CASH TO FILM AN ADVERT ON MATCH WEEK.', ['TAKE CASH', { cow: 3, cond: -8 }], ['STAY FOCUSED', { tm: 4 }]],
  ['{P} IS CAUGHT ON VIDEO ARGUING WITH A REFEREE. IT IS TRENDING.', ['FINE PLAYER', { pm: -16, fans: 2 }], ['BACK PLAYER', { pm: 10, fans: -4 }]],
  ['HEAVY RAIN FLOODED THE TRAINING PITCH. WHAT NOW?', ['TRAIN ANYWAY', { xp: 20, cond: -8 }], ['REST DAY', { cond: 10 }]],
  ['LOCAL KIDS NEED FOOTBALLS FOR THEIR STREET LEAGUE.', ['DONATE', { cow: -2, fans: 7 }], ['NOT NOW', { fans: -2 }]],
  ['{P} WANTS TO LEAD THE TEAM TALK BEFORE THE NEXT GAME.', ['LET THEM TALK', { pm: 12, tm: 2 }], ['COACH TALKS', { cm: 15, pm: -8 }]],
  ['NEPA TOOK LIGHT DURING RECOVERY SESSION. HIRE A GENERATOR?', ['HIRE IT', { cow: -1, cond: 12 }], ['MANAGE IT', { cond: -5 }]],
  ['TWO PLAYERS ARE FIGHTING OVER PENALTIES. {P} SAYS IT IS HIS TURN.', ['GIVE HIM', { pm: 14, tm: -3 }], ['TEAM DECIDES', { tm: 3, pm: -8 }]],
];

// ── STATE ─────────────────────────────────────────────────────────────────────
let S = null, hooks = {}, goals = {}, recent = [];
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch { /* private mode: play on without saving */ } };
export const init = h => { hooks = h; };
export const exists = () => !!(S || read(SAVE)?.version === 2 || read(OLD)?.version === 1);
export const state = () => S;

const avg = p => ATTR.reduce((s, [k]) => s + p[k], 0) / ATTR.length;
const stars = p => clamp(Math.round(avg(p)) / 2, .5, 5);
const maxed = p => Math.round(avg(p) + 1 / ATTR.length) / 2 > p.pot || ATTR.every(([k]) => p[k] >= 10);
const wageFor = p => Math.round(ECON.wage(stars(p)) * (p.trait === 'DEMANDING' ? 1.25 : 1));
const extendCost = p => Math.max(1, Math.round((1 + stars(p)) * (p.trait === 'LOYAL' ? .5 : 1) * (hasCoach('DEAL MAKER') ? .5 : 1)));
const CUT = [3, 2, 3, 3, 3, 3, 3];   // per club: the starting place that was removed
/** Older saves have no PASSING; give everyone their average, which keeps their stars the same. */
const upgrade = d => { for (const p of [d.squad, d.market, d.trial?.list].flat()) if (p && p.pas == null) p.pas = clamp(Math.round((p.spd + p.sho + p.tac + p.sta) / 4), 1, 10);
  if (d.squad && !d.ten) { const gone = CUT[d.team]; for (const p of d.squad) p.slot = p.slot === gone ? -1 : p.slot > gone ? p.slot - 1 : p.slot; d.ten = true; }   // eleven a side became ten: that centre-back moves to the bench
  return d; };
const payroll = () => S.squad.reduce((s, p) => s + p.wage, 0);
const team = () => ALL_TEAMS[S.team];
const lineup = () => S.squad.filter(p => p.slot >= 0);
const mean = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
const morale = () => Math.round(mean(lineup(), p => p.morale));
const coachOf = p => S.coach[p.grp === 'GK' || p.grp === 'DEF' ? 'def' : 'att'];
const hasCoach = t => S.coach.att.trait === t || S.coach.def.trait === t;
const addCowries = n => { S.cowries = Math.max(0, S.cowries + n); };
const mood = (p, d) => { p.morale = clamp(p.morale + d * (p.trait === 'HOTHEAD' ? 2 : 1), 0, 100); };

function makePlayer(st, role, o = {}) {
  const grp = GRP(role), used = new Set([...S.squad, ...(S.market ?? [])].map(q => q.name).concat(recent)), p = { id: S.nextId++, look: 'L' + ri(0, 1e6), name: pick(NAMES.filter(n => !used.has(n))), role, grp, slot: -1, age: ri(19, 31), xp: 0, pts: 0, morale: ri(50, 80), cond: 100, inj: 0, years: ri(1, 3), goals: 0, apps: 0,
    trait: Math.random() < .55 ? pick(Object.keys(TRAITS)) : '', ...o };
  recent = [p.name, ...recent].slice(0, 9);
  const lean = { GK: [0, 1, 0, -2, 1], DEF: [0, -2, 0, 2, 0], MID: [0, -1, 2, -1, 0], FWD: [1, 1, 0, -2, 0] }[grp];
  ATTR.forEach(([k], i) => { p[k] = clamp(Math.round(st * 2) + lean[i], 1, 10); });
  while (stars(p) > st) { const k = pick(ATTR)[0]; if (p[k] > 1) p[k]--; }
  while (stars(p) < st) { const k = pick(ATTR)[0]; if (p[k] < 10) p[k]++; }
  p.pot = clamp(Math.max(stars(p), o.pot ?? stars(p) + pick([0, .5, .5, 1, 1.5])), .5, 5);
  p.skills ??= { GK: [], DEF: ['steal'], MID: [pick(['longShot', 'steal', 'speedBoost'])], FWD: ['powerShot', 'speedBoost'] }[grp];
  p.wage = wageFor(p); return p;
}
const makeCoach = (level, trait) => ({ name: pick(NAMES), who: ri(0, 6), level, trait, morale: 70, years: 2 });
const newMarket = () => ['gk', 'cb', 'cb', 'cm', 'cm', 'st', 'lw', pick(['lb', 'rb']), 'rw', 'st'].map(r => makePlayer(pick([1.5, 2, 2, 2.5, 2.5, 3, 3, 3.5, 4]), r));
const newCoaches = () => {
  const kinds = Object.keys(COACH).sort(() => Math.random() - .5), faces = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - .5);   // four different people, four different styles
  return kinds.slice(0, 4).map((k, i) => ({ ...makeCoach(pick([1.5, 2, 2.5, 3, 3.5, 4]), k), who: faces[i] }));
};

function newLeague() {
  const ids = ALL_TEAMS.map((_, i) => i).sort(() => Math.random() - .5), n = ids.push(-1), weeks = [];
  for (let r = 0; r < n - 1; r++) {
    const w = [];
    for (let i = 0; i < n / 2; i++) { const a = ids[i], b = ids[n - 1 - i]; if (a >= 0 && b >= 0) w.push(r & 1 ? { h: a, a: b } : { h: b, a }); }
    weeks.push(w); ids.splice(1, 0, ids.pop());
  }
  if (!weeks[0].some(m => m.h === S.team || m.a === S.team)) weeks.push(weeks.shift());   // never open with a rest week
  S.weeks = [...weeks, ...weeks.map(w => w.map(g => ({ h: g.a, a: g.h })))]; S.week = 0;
}
export function begin(teamIdx, old) {
  const prev = localStorage.getItem(SAVE); if (prev) try { localStorage.setItem(SAVE + '-backup', prev); } catch { /* no room */ }
  S = { version: 2, ten: true, team: teamIdx, season: old?.season ?? 1, cowries: ECON.startCowries + (old ? Math.min(20, Math.round(old.credits / 8)) : 0), fans: ECON.startFans, cap: ECON.cap, nextId: 1, train: 1,
    fac: { stadium: 0, training: 0, rehab: 0 }, squad: [], queue: [], hall: [], rec: { goals: {}, best: null } };
  S.coach = { att: makeCoach(1, ''), def: makeCoach(1, '') };
  team().formation.forEach((f, slot) => {
    const q = Math.max(f.gkRating ?? 1, ...f.skills.map(s => s[1]));
    S.squad.push(makePlayer([1.5, 1.5, 2.5, 3.5][q], f.role, { pot: [2, 2, 3.5, 4][q] + pick([0, .5, 1]), name: f.name.toUpperCase(), look: f.role, slot, skills: f.skills.map(s => s[0]), years: ri(2, 3) }));
  });
  for (const r of ['gk', 'cb', 'cm']) S.squad.push(makePlayer(1, r, { pot: 2.5, age: 18 }));
  S.cap = Math.max(ECON.cap, Math.ceil((payroll() + 6) / 10) * 10);
  S.market = newMarket(); S.staff = newCoaches(); S.target = pick([3, 4]);
  newLeague(); save(); go('welcome', null, true); if (old) toast('YOUR CLUB MOVED TO THE NEW CAREER');
}
export function resume() {
  const d = read(SAVE);
  if (d?.version === 2) { S = upgrade(d); go(S.queue.length ? 'queue' : S.trial ? 'trials' : S.over ? 'season' : 'hub', null, true); }
  else { const o = read(OLD); if (o) begin(o.teamIdx, o); }
}

// ── LEAGUE ────────────────────────────────────────────────────────────────────
function table() {
  const t = ALL_TEAMS.map((c, i) => ({ i, name: c.name, w: 0, d: 0, l: 0, gd: 0, pts: 0 }));
  S.weeks.slice(0, REGULAR).flat().forEach(g => {
    if (g.hg == null) return; const h = t[g.h], a = t[g.a], d = g.hg - g.ag; h.gd += d; a.gd -= d;
    if (d > 0) { h.w++; a.l++; h.pts += 3; } else if (d < 0) { a.w++; h.l++; a.pts += 3; } else { h.d++; a.d++; h.pts++; a.pts++; }
  });
  return t.sort((a, b) => b.pts - a.pts || b.gd - a.gd || a.i - b.i);
}
const place = () => table().findIndex(r => r.i === S.team) + 1;
const myGame = (w = S.week) => S.weeks[w]?.find(g => g.h === S.team || g.a === S.team);
const oppOf = g => g.h === S.team ? g.a : g.h;
const power = i => ALL_TEAMS[i].formation.reduce((s, f) => s + (Math.max(f.gkRating ?? 1, ...f.skills.map(k => k[1])) > 2), 0);
function simGame(g, cup) {
  const roll = (a, b) => { let n = 0; for (let i = 0; i < 5; i++) if (Math.random() < .25 + (power(a) - power(b)) * .04) n++; return n; };
  g.hg = roll(g.h, g.a); g.ag = roll(g.a, g.h); if (cup && g.hg === g.ag) g.pens = Math.random() < .5 ? g.h : g.a;
}
const winner = g => g.hg === g.ag ? g.pens : g.hg > g.ag ? g.h : g.a;
function endWeek() {
  S.weeks[S.week].forEach(g => { if (g.hg == null) simGame(g, S.week >= REGULAR); });
  S.week++;
  if (S.week === REGULAR) { const t = table(); S.weeks.push([{ h: t[0].i, a: t[3].i }, { h: t[1].i, a: t[2].i }]); }
  else if (S.week === REGULAR + 1) S.weeks.push([{ h: winner(S.weeks[REGULAR][0]), a: winner(S.weeks[REGULAR][1]) }]);
  else if (S.week === REGULAR + 2) endSeason();
  if (S.week % 3 === 0) { S.market = newMarket(); S.staff = newCoaches(); }
}
function endSeason() {
  const pos = place(), champ = winner(S.weeks[REGULAR + 1][0]), won = champ === S.team, prizes = [];
  if (won) prizes.push(['SUPER CUP WINNERS', ECON.prize.champion]);
  if (pos === 1) prizes.push(['TOP OF THE LEAGUE', ECON.prize.league]);
  if (pos <= S.target) prizes.push(['OWNER TARGET MET', ECON.prize.target]); else S.fans = clamp(S.fans - 8, 0, 100);
  prizes.forEach(p => addCowries(p[1]));
  const top = [...S.squad].sort((a, b) => (b.sg ?? 0) - (a.sg ?? 0))[0];
  S.hall.unshift({ season: S.season, team: team().name, pos, won, top: top?.sg ? `${top.name} ${top.sg}` : '-' });
  const left = []; S.squad.forEach(p => { p.age++; p.years--; if (p.years <= 0 || p.age > 35) left.push(p); });
  S.squad = S.squad.filter(p => !left.includes(p));
  S.over = { pos, champ, prizes, left: left.map(p => p.name + (p.age > 35 ? ' RETIRED' : ' LEFT')) };
  for (const k of ['att', 'def']) if (--S.coach[k].years <= 0) S.coach[k] = makeCoach(1, '');
}
function openTrials() {
  const spot = hasCoach('TALENT SPOTTER') ? .5 : 0;
  S.trial = { tips: ECON.tips + (hasCoach('SCOUT') ? 3 : 0), picks: ECON.picks,
    list: ['gk', 'cb', 'lb', 'cm', 'cm', 'lw', 'st', 'st', 'rw', 'cb'].map(r => ({ ...makePlayer(pick([1, 1, 1.5, 1.5, 2]), r, { age: ri(16, 19), years: 3, pot: pick([1.5, 2, 2.5, 3, 3.5, 4, 5]) + spot }), hidden: true })) };
  S.over = null; save(); go('trials', null, true);
}
function nextSeason() {
  S.trial = null; S.season++; S.target = clamp(place() - 1, 1, 4); fillSlots(true);
  S.squad.forEach(p => { p.cond = 100; p.inj = 0; p.sg = 0; }); S.market = newMarket(); S.staff = newCoaches();
  newLeague(); save(); go('hub', null, true); toast(`SEASON ${S.season} BEGINS`);
}
/** Put a fit player in every slot; the academy covers positions with nobody left. */
function fillSlots(quiet) {
  const moved = [];
  team().formation.forEach((f, slot) => {
    const cur = S.squad.find(p => p.slot === slot); if (cur && !cur.inj) return;
    let sub = S.squad.filter(p => p.slot < 0 && !p.inj && p.grp === GRP(f.role)).sort((a, b) => avg(b) - avg(a))[0];
    if (!sub) { sub = makePlayer(1, f.role, { age: 17, pot: 3, years: 1 }); S.squad.push(sub); }
    if (cur) cur.slot = -1; sub.slot = slot; moved.push(sub.name);
  });
  if (moved.length && !quiet) toast(`${moved.slice(0, 2).join(' AND ')} STEPPED IN`);
}

// ── MATCHES ───────────────────────────────────────────────────────────────────
function playNext() {
  if (S.over) return go('season', null, true);
  const g = myGame();
  if (!g) { weekly(null); endWeek(); save(); if (S.over) go('season', null, true); else toast(S.week > REGULAR ? 'YOU WATCH THIS ONE FROM HOME' : 'REST WEEK: LEGS RECOVERED'); return; }
  fillSlots(); save(); go('preview', { home: S.team, away: oppOf(g), career: true });
}
function kickOff() {
  const g = myGame(); fillSlots(true); goals = {}; save();
  const SKILL_BY = { speedBoost: 'spd', steal: 'tac', powerShot: 'sho', longShot: 'sho' }, lvOf = v => v >= 8 ? 3 : v >= 5 ? 2 : 1;
  // The human always plays from the left, so the club is always the "home" side on the pitch.
  hooks.play({ ...team(), formation: team().formation.map((f, slot) => { const p = S.squad.find(q => q.slot === slot), keeper = p.grp === 'GK'; return { ...f, name: p.name, skills: p.skills.map(s => [s, lvOf(p[SKILL_BY[s]])]), gkRating: keeper ? lvOf(p.sho) : 1, at: pitchRatings(p), start: 60 + p.cond * .4, fireball: !keeper && p.sho >= BALANCE.fireballRating, card: p.id, face: p.look, natural: p.role }; }) }, ALL_TEAMS[oppOf(g)]);
}
export const scored = p => { if (p?.card) goals[p.card] = (goals[p.card] ?? 0) + 1; };
/** A card's ratings on the pitch: morale, coach and tiredness move them by a point or so. */
function pitchRatings(c) {
  const m = (c.morale - 50) / 50 - (c.cond < 60 ? 1 : 0), aim = m + (coachOf(c).trait === 'TACTICIAN' ? 1 : 0), r = (v, d) => clamp(v + d, 1, 10), gk = c.grp === 'GK';
  return { spd: r(c.spd, m), sho: gk ? 3 : r(c.sho, aim), pas: r(c.pas, m), tac: r(c.tac, aim), sta: r(c.sta, m), gk: gk ? r(c.sho, aim) : 1 };   // a keeper's second rating is REFLEXES
}
/** Clubs in the config only list skill levels, so their ratings are read from those. */
export function clubRatings(f, lift = 0) {
  const lv = (...names) => Math.max(0, ...f.skills.filter(s => names.includes(s[0])).map(s => s[1])), SK = [0, 4.5, 6.5, 8.5], line = { GK: 0, DEF: 0, MID: 1, FWD: 2 }[GRP(f.role)];
  let seed = 0; for (const c of f.name ?? f.role) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const r = (base, i) => clamp(base + lift + ((seed >> (i * 5)) % 11) / 10 - .5, 1, 10);
  if (f.role === 'gk') return { spd: r(4, 0), sho: 3, pas: r(4, 4), tac: r(4, 1), sta: r(5, 2), gk: r([0, 4, 6, 8][f.gkRating ?? 1], 3) };
  return { spd: r(SK[lv('speedBoost')] || [4, 4.5, 5][line], 0), sho: r(SK[lv('powerShot', 'longShot')] || [3, 4.5, 5][line], 1), pas: r([4.5, 6.5, 5.5][line], 4),
    tac: r(SK[lv('steal')] || [5, 4.5, 3][line], 2), sta: r([5, 6, 5][line], 3), gk: 1 };
}
/** The forward and defender whose speeds are furthest apart. */
function keyBattle(home, away, career) {
  const att = (career ? lineup().filter(p => p.grp === 'FWD').map(p => [p.name, pitchRatings(p).spd]) : ALL_TEAMS[home].formation.filter(f => GRP(f.role) === 'FWD').map(f => [f.name, clubRatings(f).spd])),
    def = ALL_TEAMS[away].formation.filter(f => GRP(f.role) === 'DEF').map(f => [f.name, clubRatings(f, career ? rivalLift() : 0).spd]);
  const [a, x] = att.sort((p, q) => q[1] - p[1])[0], [b, y] = def.sort((p, q) => p[1] - q[1])[0]; return [a, Math.round(x), b, Math.round(y)];
}
/** Rivals get a little better with your success. */
export const rivalLift = () => clamp((S.season - 1) * .3 + (S.form ?? 0) * .2, -1, 3);
function weekly(res) {
  const work = [.7, 1, 1.4][S.train], toxic = hasCoach('NEGOTIATOR') ? 0 : S.squad.filter(p => p.morale < 20).length, ups = [];
  S.squad.forEach(p => {
    const on = res && p.slot >= 0, co = coachOf(p);
    if (p.inj) p.inj--;
    if (on) {
      p.apps++; const g = goals[p.id] ?? 0; p.goals += g; p.sg = (p.sg ?? 0) + g;
      p.xp += 1.25 * (20 + (res === 'w' ? 10 : 0) + g * 12) * work * (1 + S.fac.training * .12) * (.8 + co.level * .1) * (co.morale < 40 ? .8 : 1) * (co.trait === 'DRILL MASTER' ? 1.25 : co.trait === 'YOUTH COACH' && p.age < 22 ? 1.4 : 1) * (p.trait === 'LAZY' ? .75 : p.trait === 'QUICK LEARNER' ? 1.25 : 1);
      p.cond -= (22 - p.sta) * (.8 + S.train * .2) * (p.trait === 'TIRELESS' ? .5 : 1);
      mood(p, { w: 4, d: 0, l: -5 }[res] + g * 5);
      if (p.trait !== 'UNBREAKABLE' && Math.random() < (.02 + Math.max(0, 60 - p.cond) * .004) * (1 - S.fac.rehab * .12) * (p.trait === 'FRAGILE' ? 2 : 1)) { p.inj = Math.max(1, ri(1, 3) - (S.fac.rehab > 2 ? 1 : 0)); (S.hurt ??= []).push(p.name); }
    } else { p.cond += 28; if (res && !p.inj && p.trait !== 'TEAM MAN') mood(p, -2); }
    p.cond = clamp(Math.round(p.cond + 9 + S.fac.rehab * 2 + (hasCoach('PHYSIO') ? 5 : 0)), 5, 100);
    if (p.cond < 60 && !hasCoach('POSITIVE')) mood(p, -2);
    if (on && co.trait === 'DRILL MASTER') mood(p, -1);
    if (toxic && p.morale >= 20) mood(p, -toxic);
    while (p.xp >= 100) { p.xp -= 100; if (maxed(p)) { if (coachOf(p).trait === 'LIKEABLE') addCowries(1); } else { p.pts++; ups.push(p.id); } }
    p.xp = Math.round(p.xp);
  });
  if (hasCoach('FAN FAVOURITE')) S.fans = clamp(S.fans + 1, 0, 100);
  return ups;
}
export function finish(us, them, quit) {
  if (quit) { them = Math.max(3, them - us + 3); us = 0; }     // walking off is a forfeit
  const g = myGame(), cup = S.week >= REGULAR, home = g.h === S.team, opp = oppOf(g);
  g.hg = home ? us : them; g.ag = home ? them : us;
  if (cup && us === them) g.pens = Math.random() < .5 ? S.team : opp;
  const res = us > them || g.pens === S.team ? 'w' : us < them || g.pens != null ? 'l' : 'd', before = S.fans;
  S.fans = clamp(Math.round(S.fans + (res === 'w' ? (3 + Math.min(3, us - them)) * (1 + S.fac.stadium * .15) : res === 'd' ? 1 : -Math.min(10, 2 + them - us))), 0, 100);
  S.form = clamp((S.form ?? 0) + { w: 1, d: 0, l: -1 }[res], -5, 5);
  const pay = ECON.income(S.fans); addCowries(pay); S.hurt = [];
  const ups = weekly(res), who = Object.entries(goals).map(([id, n]) => { const p = S.squad.find(q => q.id === +id); S.rec.goals[p.name] = (S.rec.goals[p.name] ?? 0) + n; return p.name + (n > 1 ? ` X${n}` : ''); });
  if (res === 'w' && us - them > (S.rec.best?.d ?? 0)) S.rec.best = { d: us - them, t: `${us}-${them} V ${ALL_TEAMS[opp].name}` };
  S.queue = [{ page: 'report', us, them, opp, res, before, pay, ups, who, hurt: S.hurt, pens: g.pens != null, quit }];
  if (Math.random() < .75) S.queue.push(ask('PRESS INTERVIEW', pick(PRESS[res])));
  if (Math.random() < .4) S.queue.push(ask('DILEMMA', pick(DILEMMAS)));
  endWeek(); S.flow = [...S.queue.map(x => x.page === 'report' ? 'REPORT' : x.title === 'DILEMMA' ? 'DILEMMA' : 'PRESS'), S.over ? 'SEASON REVIEW' : 'NEXT WEEK']; save(); go('queue', null, true);
}
const ask = (title, [q, a, b]) => { const p = pick(lineup()); return { page: 'ask', title, q: q.replace('{P}', p.name), who: p.id, opts: [a, b] }; };
function apply(fx, id) {
  const p = S.squad.find(q => q.id === id), xi = lineup();
  if (fx.pm && p) mood(p, fx.pm); if (fx.tm) S.squad.forEach(q => mood(q, fx.tm)); if (fx.fans) S.fans = clamp(S.fans + fx.fans, 0, 100); if (fx.cow) addCowries(fx.cow);
  if (fx.cm) for (const c of Object.values(S.coach)) c.morale = clamp(c.morale + fx.cm, 0, 100);
  if (fx.cond) xi.forEach(q => { q.cond = clamp(q.cond + fx.cond, 5, 100); }); if (fx.xp && p) p.xp = clamp(p.xp + fx.xp, 0, 99);
}
const nextInQueue = () => { S.queue.shift(); save(); S.queue.length ? go('queue', null, true) : S.over ? go('season', null, true) : go('hub', null, true); };

// ── PIXEL UI KIT ──────────────────────────────────────────────────────────────
const W = 400, H = 240, cvs = document.createElement('canvas'), g = cvs.getContext('2d'); cvs.width = W; cvs.height = H;
const C = { bg: '#0a7a45', deep: '#075a33', edge: '#04321d', gold: '#e8b62c', white: '#fffdf2', dim: '#9fd3b5', grey: '#4d5459', red: '#ff5b4d', green: '#5bea6b' };
const POS = { GK: '#f2c84b', DEF: '#62b8f2', MID: '#f29a4b', FWD: '#ee5a50' };
// 5x7 letters, one byte per column, from space to Z. Small enough for long names on a card.
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0005030000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0050300000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090901 3E4149497A 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F020C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0708700807 6151494543'.split(' ').map(h => h.match(/../g).map(b => parseInt(b, 16)));
const cache = new Map();
function t(str, x, y, col = C.white, al = 'c') {
  str = String(str).toUpperCase(); const key = str + col; let c = cache.get(key), w = str.length * 6 - 1;
  if (!c) {
    if (cache.size > 900) cache.clear();
    c = document.createElement('canvas'); c.width = Math.max(1, w + 1); c.height = 8; const q = c.getContext('2d');
    for (const [o, f] of col === C.edge ? [[0, col]] : [[1, 'rgba(0,0,0,.45)'], [0, col]]) { q.fillStyle = f; [...str].forEach((ch, i) => (F[ch.charCodeAt(0) - 32] ?? F[0]).forEach((b, X) => { for (let Y = 0; Y < 7; Y++) if (b >> Y & 1) q.fillRect(i * 6 + X + o, Y + o, 1, 1); })); }
    cache.set(key, c);
  }
  g.drawImage(c, Math.round(al === 'c' ? x - w / 2 : al === 'r' ? x - w : x), Math.round(y));
}
function wrap(str, n) { const out = ['']; for (const w of str.split(' ')) { const l = out[out.length - 1]; if ((l + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (l + ' ' + w).trim(); } return out; }
let side = 0;                            // extra columns either side of the 400-wide page on wide screens
const R = (x, y, w, h, c) => { if (!x && w === W) { x = -side; w += side * 2; } g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function frame(x, y, w, h, fill, line = C.white) { R(x + 2, y + 2, w, h, C.edge); R(x + 1, y, w - 2, h, line); R(x, y + 1, w, h - 2, line); R(x + 2, y + 2, w - 4, h - 4, fill); }
function box(x, y, w, h, label) { frame(x, y, w, h, C.bg); if (label) { const n = label.length * 6 + 5; R(x + w / 2 - n / 2, y - 1, n, 5, C.bg); t(label, x + w / 2, y - 3); } }
function bar(x, y, w, h, v, col) { R(x, y, w, h, '#10131c'); R(x + 1, y + 1, (w - 2) * clamp(v, 0, 1), h - 2, col); }
const arts = new Map();
function mapArt(rows, x, y, pal) {
  const key = rows.join() + Object.values(pal).join(); let c = arts.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const q = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) { q.fillStyle = pal[k]; q.fillRect(i, j, 1, 1); } })); arts.set(key, c); }
  g.drawImage(c, Math.round(x), Math.round(y));
}
const COWRIE = ['...##...', '..#ww#..', '.#wkws#.', '#wwwkss#', '#wwkwss#', '#wwwkss#', '#wwkwss#', '.#wwks#.', '..####..'];
const cowrie = (x, y) => mapArt(COWRIE, x, y, { '#': '#4a2c12', w: '#fff3d6', s: '#e2b878', k: '#8a5426' });
const STAR = ['...#...', '..###..', '#######', '.#####.', '.##.##.'];
function starRow(cx, y, n, col = '#ffe14a', max) { const k = Math.ceil(max ?? n); let x = Math.round(cx - k * 4); for (let i = 0; i < k; i++, x += 8) { mapArt(STAR, x, y, { '#': i < n ? '#10131c' : '#2b3338' }); const h = n - i; if (h > 0) mapArt(STAR.map(r => h >= 1 ? r : r.slice(0, 4)), x, y, { '#': col }); } }
function face(x, y, m) {
  const c = m >= 80 ? '#6cf04e' : m >= 60 ? '#ffe14a' : m >= 40 ? '#ffb02e' : m >= 20 ? '#ff6a3a' : '#4fc3ff';
  R(x + 1, y, 8, 10, '#10131c'); R(x, y + 1, 10, 8, '#10131c'); R(x + 1, y + 1, 8, 8, c); R(x + 3, y + 3, 1, 2, '#10131c'); R(x + 6, y + 3, 1, 2, '#10131c');
  if (m >= 60) { R(x + 3, y + 7, 4, 1, '#10131c'); R(x + 2, y + 6, 1, 1, '#10131c'); R(x + 7, y + 6, 1, 1, '#10131c'); } else if (m >= 40) R(x + 3, y + 7, 4, 1, '#10131c'); else { R(x + 3, y + 6, 4, 1, '#10131c'); R(x + 2, y + 7, 1, 1, '#10131c'); R(x + 7, y + 7, 1, 1, '#10131c'); }
}
let hits = [], focus = '', page = 'title', arg = null, trail = [], note = null, tick = 0, pointer = null, sure = '', view = { k: 1, x: 0, y: 0 }, backTo = null, list = 0;
const toMenu = () => { save(); go('menu', null, true); };
export const show = (p, a) => go(p, a, true);
/** Pages where the touch layout and fullscreen buttons stay on screen. */
export const open = () => page === 'title' || page === 'pause';
const pageName = () => page;
export { pageName as page };
const toast = m => { note = { m, until: tick + 150 }; };
function go(p, a, root) { if (root) trail = []; else trail.push([page, arg, list]); page = p; arg = a; list = 0; focus = ''; sure = ''; }
function back() { const p = trail.pop(); if (p) { [page, arg, list] = p; focus = ''; sure = ''; } }
const hit = (id, x, y, w, h, fn) => { if (fn) hits.push({ id, x, y, w, h, fn }); return focus === id; };
function btn(id, x, y, w, h, label, fn, on) {
  const f = hit(id, x, y, w, h, fn); frame(x, y, w, h, f ? C.gold : on ? '#d9592b' : fn ? C.bg : '#24423a', fn ? C.white : '#6d8a7c');
  const ls = String(label).split('|'); ls.forEach((l, i) => t(l, x + w / 2, y + h / 2 - ls.length * 5 + 2 + i * 10, !fn ? '#8aa89a' : f ? C.edge : C.white));
}
function price(x, y, n) { t(n, x, y + 1, C.white, 'r'); cowrie(x + 3, y); }
function head(title, right) {
  if (!FRONT.has(page) || arg?.career) { frame(6, 7, 44, 15, C.bg); price(33, 10, S.cowries); } if (right) { frame(350, 7, 44, 15, C.bg); t(right, 372, 11); }
  const w = title.length * 16; RETRO.text(g, title, W / 2, 7, '#fffdf2', { size: 2, out: '#04321d' });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = W / 2 + s * (w / 2 + 10 + i * 10) - 3; if (x > 54 && x < 338) mapArt(STAR, x, 14, { '#': i ? C.gold : C.white }); }
}
function portrait(p, x, y, w, h, shirt = team().colors, dx = 0) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  RETRO.sprite(g, 'card', RETRO.playerLook({ name: p.name, role: p.role, face: p.look, team: 'card' }, shirt), 'idle_front', 0, x + w / 2 + dx, y + h + 69); g.restore();
}
const CW = 58, CH = 74;
function card(p, x, y, fn, foot, colors) {
  const f = hit('c' + p.id, x, y, CW, CH, fn), up = p.pts > 0 && !p.hidden;
  frame(x, y, CW, CH, C.grey, f ? C.gold : up && tick % 40 < 20 ? C.green : C.white); R(x + 2, y + 2, CW - 4, 38, POS[p.grp]); R(x + 2, y + 2, CW - 4, 12, 'rgba(255,255,255,.16)');
  portrait(p, x + 2, y + 2, CW - 4, 38, colors, 2); R(x + 2, y + 40, CW - 4, 1, '#10131c'); t({ GK: 'GK', DEF: 'DF', MID: 'MF', FWD: 'FW' }[p.grp], x + 5, y + 5, C.white, 'l'); face(x + CW - 14, y + 4, p.morale);
  if (p.inj) { R(x + 4, y + 26, 10, 10, '#fff'); R(x + 8, y + 27, 2, 8, '#e0342b'); R(x + 5, y + 30, 8, 2, '#e0342b'); } else if (p.years === 1 && foot == null) t('!', x + 7, y + 28, C.red);
  t(p.name.slice(0, 9), x + CW / 2, y + 44); starRow(x + CW / 2, y + 54, stars(p));
  if (up) t('+' + p.pts, x + CW - 9, y + 28, C.green);
  if (foot != null) t(foot, x + CW / 2, y + 63); else bar(x + 4, y + 65, CW - 8, 6, p.cond / 100, p.cond < 60 ? C.red : C.green);
}
const FREE = () => ({ ...team().colors, shirt: '#8d959b', gkShirt: '#8d959b', shorts: '#fffdf2' });   // unsigned players wear grey
function grid(all, fn, foot, colors, y = 36) {
  const pages = Math.max(1, Math.ceil(all.length / 10)); list = clamp(list, 0, pages - 1);
  all.slice(list * 10, list * 10 + 10).forEach((p, i) => card(p, 38 + (i % 5) * 66, y + (i / 5 | 0) * 80, () => fn(p), foot?.(p), colors));
  if (pages > 1) { if (list) btn('prev', 8, 100, 20, 28, '<', () => { list--; focus = ''; }); if (list < pages - 1) btn('next', 372, 100, 20, 28, '>', () => { list++; focus = ''; }); }
}
const capBar = (x, w) => { box(x, 206, w, 25, `WAGE CAP ${payroll()}M/${S.cap}M`); bar(x + 6, 214, w - 12, 11, payroll() / S.cap, payroll() > S.cap ? C.red : C.gold); };
const buy = (n, fn) => S.cowries >= n ? () => { addCowries(-n); fn(); save(); } : null;
function effectBox(fx, x, y, w) {
  const L = Object.entries(fx); box(x, y, w, 14 + L.length * 11, 'EFFECT');
  L.forEach(([k, v], i) => { const Y = y + 8 + i * 11, col = v > 0 ? C.green : C.red, up = v > 0 ? '+' : '';
    if (k === 'cow') { t(up + v, x + w / 2 - 3, Y + 1, col, 'r'); cowrie(x + w / 2 + 2, Y); }
    else if (k === 'pm' || k === 'tm' || k === 'cm') { face(x + 6, Y - 1, v > 0 ? 85 : 25); t({ pm: 'PLAYER', tm: 'TEAM', cm: 'COACH' }[k], x + 20, Y + 1, col, 'l'); }
    else t(`${{ fans: 'FANS', cond: 'FITNESS', xp: 'XP' }[k]} ${up}${v}`, x + w / 2, Y + 1, col); });
}
const weekName = w => w === REGULAR ? 'SEMI FINAL' : w === REGULAR + 1 ? 'CUP FINAL' : `WEEK ${w + 1}`;

// ── PAGES ─────────────────────────────────────────────────────────────────────
const PAGES = {
  hub() {
    head('SUPER LEAGUE', 'S' + S.season);
    R(0, 30, W, 58, C.gold); R(0, 30, W, 1, C.edge); R(0, 87, W, 1, C.edge); R(0, 65, W, 2, C.edge);
    [-1, 0, 1].forEach(d => {
      const w = S.week + d, x = 200 + d * 134; if (w < 0 || w > REGULAR + 1) return; const m = myGame(w), known = S.weeks[w];
      t(weekName(w), x, 36); t(m ? `${m.h === S.team ? 'V' : 'AT'} ${ALL_TEAMS[oppOf(m)].name}` : known ? (w < REGULAR ? 'REST WEEK' : 'NOT INVOLVED') : 'TOP FOUR ONLY', x, 48);
      const done = m?.hg != null, us = done && (m.h === S.team ? m.hg : m.ag), them = done && (m.h === S.team ? m.ag : m.hg);
      RETRO.ellipse(g, x, 65, 11, 5, C.edge); RETRO.ellipse(g, x, 65, 9, 3, done ? (us > them || m.pens === S.team ? C.green : us < them || m.pens != null ? C.red : '#ffd23c') : d ? '#b9b9b0' : '#fff');
      if (done) t(`${us}-${them}`, x, 75);
    });
    const tb = table(); box(10, 98, 186, 96); R(36, 97, 60, 5, C.bg); t('LEAGUE', 66, 95); ['W', 'D', 'L', 'PT'].forEach((l, i) => t(l, 124 + i * 19 + (i === 3 ? 5 : 0), 104, C.dim));
    tb.forEach((r, i) => { const y = 115 + i * 11, me = r.i === S.team, c = me ? '#ffe14a' : C.white; t(i + 1, 17, y, i < 4 ? C.green : C.dim, 'l'); t(r.name.slice(0, 13), 28, y, c, 'l'); [r.w, r.d, r.l, r.pts].forEach((v, k) => t(v, 124 + k * 19 + (k === 3 ? 5 : 0), y, c)); });
    box(204, 98, 186, 26, `FANS ${S.fans}%`); bar(211, 107, 146, 11, S.fans / 100, C.gold); R(211 + 146 * .35, 107, 1, 11, '#fff'); R(211 + 146 * .7, 107, 1, 11, '#fff'); price(374, 108, '+' + ECON.income(S.fans));
    const m = morale(), part = f => Math.round(mean(lineup().filter(f), stars) * 2) / 2;
    box(204, 133, 58, 27, 'MORALE'); t(m + '%', 228, 144); face(243, 142, m);
    box(268, 133, 58, 27, 'ATTACK'); starRow(297, 144, part(p => p.grp === 'FWD' || p.grp === 'MID')); box(332, 133, 58, 27, 'DEFENCE'); starRow(361, 144, part(p => p.grp === 'DEF' || p.grp === 'GK'));
    const low = Math.round(mean(lineup(), p => p.cond)); box(204, 169, 122, 25, `CONDITION ${low}%`); bar(211, 177, 108, 11, low / 100, low < 60 ? C.red : C.green); box(332, 169, 58, 25, 'TARGET'); t('TOP ' + S.target, 361, 178, place() <= S.target ? C.green : C.red);
    const pts = S.squad.reduce((s, p) => s + p.pts, 0);
    btn('menu', 10, 204, 44, 28, 'MENU', toMenu); btn('office', 72, 204, 74, 28, 'FRONT|OFFICE', () => go('office')); btn('squad', 152, 204, 74, 28, 'SQUAD', () => go('squad'));
    if (pts) { RETRO.ellipse(g, 222, 205, 7, 6, '#e0342b'); t(pts, 222, 202); }
    const deal = lineup().filter(p => p.years === 1).length, build = Object.entries(S.fac).some(([k, v]) => ECON.facility[k][v] <= S.cowries); if (build) { RETRO.ellipse(g, 142, 205, 7, 6, '#e0342b'); t('!', 142, 202); }
    if (deal && !pts) { RETRO.ellipse(g, 222, 205, 7, 6, '#e0342b'); t('!', 222, 202); }
    btn('hall', 232, 204, 74, 28, 'HALL OF|FAME', () => go('hall')); btn('next', 312, 204, 78, 28, S.over ? 'SEASON|REVIEW' : !myGame() ? 'SKIP WEEK' : 'PLAY >', playNext, true);
    if (!focus) focus = 'next'; backTo = toMenu;
  },
  squad() {
    head(list ? 'BENCH' : 'SQUAD', `${S.squad.length}/${ECON.squadMax}`); grid([...S.squad].sort((a, b) => (a.slot < 0 ? 99 : a.slot) - (b.slot < 0 ? 99 : b.slot)), p => go('player', p.id));
    backBtn(); capBar(82, 180); btn('agents', 274, 204, 116, 28, 'FREE AGENTS', () => go('agents'));
  },
  player() {
    const tr = S.trial?.list.find(p => p.id === arg), fa = !tr && S.market.find(p => p.id === arg), p = tr ?? fa ?? S.squad.find(q => q.id === arg); if (!p) return back();
    head(p.name.slice(0, 10)); g.save(); card(p, 14, 40, null, null, tr || fa ? FREE() : undefined); g.restore();
    t(p.inj ? `OUT ${p.inj} WK` : `FIT ${p.cond}%`, 43, 120, p.inj ? C.red : C.white); if (p.slot >= 0) t('STARTER', 43, 131, C.green);
    box(84, 42, 190, 98, p.pts ? `${p.pts} POINTS TO SPEND` : 'ABILITY');
    ATTR.forEach(([k, n], i) => { const y = 53 + i * 14; t(attrName(p, k, n), 92, y + 1, C.white, 'l'); for (let j = 0; j < 10; j++) R(146 + j * 9, y, 7, 9, j < p[k] ? (j > 7 ? '#ffe14a' : C.green) : '#0c2b1c'); t(p[k], 246, y + 1);
      if (p.pts && !tr && !fa && p[k] < 10) btn('up' + k, 254, y - 2, 16, 13, '+', () => { const was = stars(p); p[k]++; p.pts--; if (maxed(p) && p.pts) { addCowries(p.pts); p.pts = 0; } toast(stars(p) > was ? `${p.name} IS NOW ${stars(p)} STARS!` : k === 'sho' && p.grp !== 'GK' && p[k] === BALANCE.fireballRating ? 'FIREBALL SHOT UNLOCKED!' : `${attrName(p, k, n)} UP TO ${p[k]}`); hooks.sound?.(); save(); }); });
    t('XP', 92, 126, C.white, 'l'); bar(108, 125, 158, 8, p.xp / 100, '#7fd4ff');
    box(284, 42, 106, 98, 'DETAILS'); [['HEIGHT', RETRO.physique(p).cm + 'CM'], ['AGE', p.age], ['CONTRACT', p.years + ' YR'], ['WAGE', p.wage + 'M'], ['GOALS', p.goals]].forEach(([a, b], i) => { t(a, 291, 49 + i * 11, C.dim, 'l'); t(b, 384, 49 + i * 11, C.white, 'r'); });
    t('POTENTIAL', 337, 110, C.dim); if (p.hidden) t('? ? ?', 337, 123); else starRow(337, 123, stars(p), '#ffe14a', p.pot);
    box(14, 152, 376, 38, 'CHARACTER'); face(24, 165, p.morale); t(p.morale < 20 ? 'TOXIC' : p.morale < 40 ? 'UNHAPPY' : p.morale < 60 ? 'OKAY' : p.morale < 80 ? 'HAPPY' : 'BUZZING', 40, 167, C.white, 'l');
    t(p.trait ? `${p.trait}: ${TRAITS[p.trait]}` : 'NO SPECIAL TRAIT', 384, 167, p.trait ? '#ffe14a' : C.dim, 'r'); if (p.morale < 20) t('DRAGS THE WHOLE TEAM DOWN', 200, 180, C.red);
    backBtn(56);
    const full = S.squad.length >= ECON.squadMax, over = payroll() + p.wage > S.cap;
    if (tr) {
      btn('scout', 76, 204, 130, 28, p.hidden ? `SCOUT (${S.trial.tips} LEFT)` : 'SCOUTED', p.hidden && S.trial.tips ? () => { S.trial.tips--; p.hidden = false; save(); } : null);
      btn('sign', 216, 204, 174, 28, full ? 'SQUAD IS FULL' : over ? 'OVER WAGE CAP' : S.trial.picks ? `SIGN (${S.trial.picks} PICKS)` : 'NO PICKS LEFT', S.trial.picks && !full && !over ? () => { S.trial.picks--; S.trial.list = S.trial.list.filter(q => q !== p); delete p.hidden; S.squad.push(p); save(); toast(`${p.name} JOINED THE CLUB`); back(); } : null);
    } else if (fa) {
      const n = ECON.fee(stars(p));
      btn('sign', 216, 204, 174, 28, full ? 'SQUAD IS FULL' : over ? 'OVER WAGE CAP' : `SIGN FOR ${n} COWRIES`, full || over ? null : buy(n, () => { S.market = S.market.filter(q => q !== p); S.squad.push(p); toast(`${p.name} SIGNED!`); hooks.sound?.(); back(); }));
    } else {
      const meet = ECON.meeting(p.morale), ext = extendCost(p), mates = S.squad.filter(q => q.grp === p.grp && (q.slot < 0) !== (p.slot < 0) && !q.inj).sort((a, b) => p.slot < 0 ? avg(a) - avg(b) : avg(b) - avg(a)), s = mates[0];
      btn('swap', 72, 204, 74, 28, p.slot < 0 ? 'START' : 'REST', s && !p.inj ? () => { [p.slot, s.slot] = [s.slot, p.slot]; save(); toast(p.slot < 0 ? `${s.name} COMES IN` : `${s.name} DROPS OUT`); } : null);
      btn('meet', 152, 204, 74, 28, `MEETING|${meet} COWRIES`, p.morale < 100 ? buy(meet, () => { p.morale = clamp(p.morale + 30, 0, 100); toast(`${p.name} FEELS VALUED`); }) : null);
      const w = wageFor(p); btn('ext', 232, 204, 82, 28, `+2 YEARS|${ext} COWRIES`, p.years < 4 && payroll() - p.wage + w <= S.cap ? buy(ext, () => { p.years += 2; p.wage = w; mood(p, 8); toast(`${p.name} SIGNED ON`); }) : null);
      btn('cut', 320, 204, 70, 28, sure === 'cut' ? 'SURE?' : 'RELEASE', p.slot < 0 ? () => { if (sure !== 'cut') { sure = 'cut'; return; } S.squad = S.squad.filter(q => q !== p); save(); toast(`${p.name} LEFT THE CLUB`); back(); } : null);
    }
  },
  agents() {
    head('FREE AGENTS', `${3 - S.week % 3} WK`); grid(S.market, p => go('player', p.id), p => p.wage + 'M', FREE());
    backBtn(); capBar(82, 180); btn('squad', 274, 204, 116, 28, 'SQUAD', () => go('squad'));
  },
  office() {
    head('FRONT OFFICE');
    [['stadium', 'STADIUM', 'WIN MORE FANS', 'PER VICTORY'], ['training', 'TRAINING', '+12% PLAYER XP', 'PER LEVEL'], ['rehab', 'REHAB', 'FASTER RECOVERY', 'FEWER INJURIES']].forEach(([k, n, a, b], i) => {
      const x = 10 + i * 128, lv = S.fac[k], c = ECON.facility[k][lv]; box(x, 38, 124, 80, n); drawFacility(k, x + 8, 48, lv);
      for (let j = 0; j < 5; j++) R(x + 54 + j * 12, 50, 10, 6, j < lv ? '#ffe14a' : '#0c2b1c'); t(a.length > 11 ? a.split(' ')[0] : a, x + 84, 62, C.dim); t(a.split(' ').slice(1).join(' ').slice(0, 11), x + 84, 72, C.dim);
      const fn = c == null ? null : buy(c, () => { S.fac[k]++; toast(`${n} IS NOW LEVEL ${S.fac[k]}`); hooks.sound?.(); }); btn('f' + k, x + 6, 91, 112, 20, c == null ? 'MAXED OUT' : `UPGRADE  ${c}`, fn); if (c != null) cowrie(x + 98, 96); });
    [['att', 'ATTACK COACH'], ['def', 'DEFENCE COACH']].forEach(([k, n], i) => {
      const x = 10 + i * 128, c = S.coach[k]; box(x, 128, 124, 66, n); R(x + 6, 137, 30, 34, '#9aa3a8'); coachFace(c, x + 6, 137, 30, 34); t(c.name.slice(0, 9), x + 41, 138, C.white, 'l'); starRow(x + 41 + Math.ceil(c.level) * 4, 148, c.level); face(x + 107, 137, c.morale);
      t(c.trait ? c.trait.slice(0, 13) : 'NO TRAIT', x + 41, 158, c.trait ? '#ffe14a' : C.dim, 'l'); btn('h' + k, x + 6, 174, 112, 15, 'HIRE NEW COACH', () => go('staff', k)); });
    box(266, 128, 124, 66, 'TRAINING LOAD'); ['EASY', 'NORMAL', 'HARD'].forEach((l, i) => btn('t' + i, [271, 305, 351][i], 140, [32, 44, 34][i], 20, l, () => { S.train = i; save(); }, S.train === i)); t(['LESS XP', 'STEADY XP', 'MORE XP'][S.train], 328, 168); t(['FRESH LEGS', 'NORMAL LEGS', 'TIRED LEGS'][S.train], 328, 180, C.dim);
    backBtn(); capBar(82, 180); btn('cap', 274, 204, 116, 28, `RAISE CAP +${ECON.capStep}M|${ECON.capCost} COWRIES`, buy(ECON.capCost, () => { S.cap += ECON.capStep; toast(`WAGE CAP IS NOW ${S.cap}M`); }));
  },
  staff() {
    head(arg === 'att' ? 'ATTACK COACH' : 'DEFENCE COACH');
    S.staff.forEach((c, i) => {
      const y = 34 + i * 41, n = ECON.coachCost(c.level); frame(10, y, 380, 38, C.deep); R(13, y + 3, 36, 32, '#9aa3a8'); coachFace(c, 13, y + 3, 36, 32);
      t(c.name, 56, y + 9, C.white, 'l'); starRow(56 + Math.ceil(c.level) * 4, y + 22, c.level); t(c.trait, 122, y + 9, '#ffe14a', 'l'); t(COACH[c.trait], 122, y + 22, C.dim, 'l');
      btn('s' + i, 316, y + 9, 70, 20, `HIRE ${n}`, buy(n, () => { S.coach[arg] = { ...c }; S.staff.splice(i, 1); if (c.trait === 'MOTIVATOR') S.squad.filter(p => coachOf(p) === S.coach[arg]).forEach(p => mood(p, 25)); if (c.trait === 'TALENT SPOTTER') S.squad.filter(p => coachOf(p) === S.coach[arg]).forEach(p => { p.pot = Math.min(5, p.pot + .5); }); toast(`${c.name} IS THE NEW COACH`); back(); })); cowrie(373, y + 14); });
    backBtn(); t('BETTER COACHES GIVE MORE XP. TWO YEAR DEALS.', 232, 214, C.dim);
  },
  hall() {
    head('HALL OF FAME'); box(10, 38, 232, 156, 'SEASONS'); if (!S.hall.length) { t('YOUR STORY STARTS HERE', 126, 100, C.dim); }
    S.hall.slice(0, 10).forEach((h, i) => { const y = 50 + i * 14; t('S' + h.season, 18, y, C.dim, 'l'); t(h.won ? 'CUP WINNERS' : ['1ST', '2ND', '3RD'][h.pos - 1] ?? h.pos + 'TH', 44, y, h.won ? '#ffe14a' : C.white, 'l'); t(h.top, 236, y, C.white, 'r'); });
    box(250, 38, 140, 104, 'TOP SCORERS'); Object.entries(S.rec.goals).sort((a, b) => b[1] - a[1]).slice(0, 7).forEach(([n, v], i) => { t(n.slice(0, 14), 258, 50 + i * 12, C.white, 'l'); t(v, 384, 50 + i * 12, '#ffe14a', 'r'); });
    box(250, 152, 140, 42, 'BIGGEST WIN'); wrap(S.rec.best?.t ?? 'NONE YET', 20).forEach((l, i) => t(l, 320, 164 + i * 11)); backBtn();
  },
  queue() { const q = S.queue[0]; if (!q) return go('hub', null, true); PAGES[q.page](q); if (S.flow) steps(S.flow, S.flow.length - 1 - S.queue.length); backTo = null; },
  report(q) {
    const age = tick - (q.t0 ??= tick), f = clamp(age / 50, 0, 1); head(q.quit ? 'FORFEIT' : q.res === 'w' ? 'VICTORY!' : q.res === 'l' ? 'DEFEAT' : 'DRAW');
    R(0, 37, W, 34, q.res === 'w' ? '#1f9e4f' : q.res === 'l' ? '#a3322a' : '#8d7a1e'); RETRO.text(g, `${team().name} ${q.us}-${q.them} ${ALL_TEAMS[q.opp].name}`, 200, 45, '#fffdf2'); t(q.pens ? 'DECIDED ON PENALTIES' : q.who.length ? q.who.join('  ') : 'NO SCORERS', 200, 59);
    box(14, 82, 180, 30, `FANS ${Math.round(q.before + (S.fans - q.before) * f)}%`); bar(22, 93, 164, 12, (q.before + (S.fans - q.before) * f) / 100, C.gold);
    box(206, 82, 180, 30, 'EARNED'); for (let i = 0; i < q.pay; i++) if (age > 20 + i * 14) cowrie(270 + i * 18, 92); t('+' + q.pay, 256, 93, C.green);
    const ups = [...new Set(q.ups)].map(id => S.squad.find(p => p.id === id)).filter(Boolean); t(ups.length ? 'LEVEL UP!' : q.hurt.length ? '' : 'KEEP PLAYING TO LEVEL UP YOUR SQUAD', 200, 118, ups.length && tick % 30 < 15 ? '#ffe14a' : C.white);
    ups.slice(0, 5).forEach((p, i) => { if (age > 30 + i * 10) card(p, 200 - Math.min(5, ups.length) * 33 + 4 + i * 66, 126, () => go('player', p.id)); });
    if (q.hurt.length) t(`INJURED: ${q.hurt.join(', ')}`.slice(0, 40), 146, 214, C.red); btn('ok', 292, 204, 98, 28, 'CONTINUE >', nextInQueue, true); if (!focus) focus = 'ok';
  },
  ask(q) {
    head(q.title); const L = wrap(q.q, 44); box(56, 40, 288, 26 + L.length * 12); L.forEach((l, i) => t(l, 200, 54 + i * 12));
    const p = S.squad.find(x => x.id === q.who); box(171, 164, 58, 28, 'MORALE'); t(morale() + '%', 195, 175); face(210, 173, morale());
    q.opts.forEach(([label, fx], i) => { const x = i ? 246 : 10, about = fx.pm || fx.xp, cost = -(fx.cow ?? 0), can = S.cowries >= cost; if (about && p) card(p, i ? 328 : 14, 108, null);
      effectBox(fx, i ? 246 : 78, 134, 76); btn('o' + i, x, 204, 144, 28, can ? label : 'NEED COWRIES', can ? () => { apply(fx, q.who); nextInQueue(); } : null); });
  },
  season() {
    const o = S.over; if (!o) return go('hub', null, true); const won = o.champ === S.team; head('SEASON ' + S.season); steps(['SEASON REVIEW', 'YOUTH TRIALS', 'NEW SEASON'], 0);
    R(0, 36, W, 34, won ? C.gold : C.deep); RETRO.text(g, won ? 'SUPER CUP CHAMPIONS!' : `${ALL_TEAMS[o.champ].name} WIN THE CUP`, 200, 44, '#fffdf2'); t(`YOU FINISHED ${['1ST', '2ND', '3RD'][o.pos - 1] ?? o.pos + 'TH'} IN THE LEAGUE`, 200, 58);
    box(14, 84, 180, 106, 'REWARDS'); if (!o.prizes.length) { t('OWNER TARGET MISSED', 104, 104, C.red); t('SOME FANS WALKED AWAY', 104, 118, C.dim); } o.prizes.forEach(([n, v], i) => { t(n, 22, 100 + i * 18, C.white, 'l'); price(172, 99 + i * 18, '+' + v); });
    box(206, 84, 180, 106, 'GOODBYE'); if (!o.left.length) t('EVERYBODY STAYED', 296, 104, C.dim); o.left.slice(0, 7).forEach((n, i) => t(n, 296, 98 + i * 13)); btn('trials', 246, 204, 144, 28, 'YOUTH TRIALS >', openTrials, true); if (!focus) focus = 'trials'; backTo = null;
  },
  trials() {
    if (!S.trial) return go('hub', null, true); head('YOUTH TRIALS'); steps(['SEASON REVIEW', 'YOUTH TRIALS', 'NEW SEASON'], 1); grid(S.trial.list, p => go('player', p.id), p => p.hidden ? '? ? ?' : `UP TO ${p.pot}`, FREE());
    btn('squad', 10, 204, 60, 28, 'SQUAD', () => go('squad')); box(82, 206, 80, 25, 'SCOUT TIPS'); t(S.trial.tips, 122, 215); box(172, 206, 80, 25, 'PICKS'); t(S.trial.picks, 212, 215); btn('go', 264, 204, 126, 28, 'START SEASON >', nextSeason, true); backTo = null;
  },
};
// Title backdrop, painted once.
const EDGE=240;   // painted this far past both sides of the page, for wide screens
const skyline=document.createElement('canvas');
skyline.width=400+EDGE*2;skyline.height=240;
{
  const g=skyline.getContext('2d'), X0=-EDGE, FULL=400+EDGE*2, wrapX=n=>n%FULL-EDGE;
  g.translate(EDGE,0);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const sky=g.createLinearGradient(0,0,0,132);
  ['#101637','#372361','#b74474','#ff8856','#ffcb66'].forEach((c,i)=>sky.addColorStop(i/4,c));
  rect(X0,0,FULL,240,sky);
  for(let i=1;i<220;i++)rect(wrapX(i*73),i*i*17%74,1,1,'#ffe4ac88');
  for(let y=-29;y<=29;y++){
    const w=Math.round(Math.sqrt(29*29-y*y));
    if(y<0||y%4)rect(316-w,94+y,2*w,1,y<0?'#ffed93':'#ffba56');
  }
  for(let i=-27;i<72;i++){
    const x=i*9,h=5+(Math.abs(i)*31%27);
    rect(x,127-h,8,h,'#77345c');
    rect(x+2,124-h,4,3,'#77345c');
  }
  for(let i=-20;i<54;i++){
    const x=i*12,h=9+(Math.abs(i)*17%29);
    rect(x,137-h,11,h,'#241c43');
    for(let j=0;j<h-4;j+=4)rect(x+2,139-h+j,2+j%3,1,'#ff9866');
  }
  for(const x of [35,365]){
    rect(x-1,57,3,75,'#161933');
    rect(x-15,43,31,17,'#121831');
    for(let i=0;i<6;i++)for(let j=0;j<3;j++)rect(x-14+i*5,44+j*5,4,4,'#fff6c0');
  }
  rect(X0,128,FULL,112,'#091a2d');
  for(let i=0;i<1190;i++)rect(wrapX(i*67),129+i*i%12,2,1,['#fca447','#00c994','#d7648b'][i%3]);
  rect(X0,141,FULL,2,'#68ffc4');
  for(let y=0;y<97;y++){
    const fade=1-y/130;
    rect(X0,143+y,FULL,1,'rgb(5,'+Math.round(85*fade)+',59)');
    for(let i=-22;i<=22;i++)rect(Math.round(200+i*(20+y*.55)),143+y,1,1,'#58f6a633');
  }
  for(let y=0;y<240;y+=2)rect(X0,y,FULL,1,'#0a07211a');
}
// ── FRONT PAGES: title, menu, club choice, match preview, result, pause ───────
const FRONT = new Set(['title', 'menu', 'clubs', 'restart', 'result', 'pause', 'controls', 'preview']);
const PLACE = { hub: 'CLUB', squad: 'SQUAD', agents: 'AGENTS', office: 'OFFICE', trials: 'TRIALS', queue: 'REPORT', menu: 'MENU', title: 'TITLE', clubs: 'TEAMS', pause: 'PAUSE', player: 'PLAYER', welcome: 'CLUB', season: 'SEASON' };
const backBtn = (w = 60) => btn('back', 10, 204, w, 28, trail.length ? '< ' + (PLACE[trail[trail.length - 1][0]] ?? 'BACK') : 'BACK', trail.length ? back : null);
/** Progress line under the title: where you are and what comes next. */
function steps(list, at) {
  const w = list.reduce((s, l) => s + l.length * 6 + 18, -18); let x = 200 - w / 2;
  list.forEach((l, i) => { t(l, x, 26, i === at ? '#ffe14a' : i < at ? C.green : C.dim, 'l'); x += l.length * 6 + 5; if (i < list.length - 1) t('>', x, 26, C.dim, 'l'); x += 13; });
}
const QUICK = ['YOUR CLUB', 'RIVAL', 'PREVIEW', 'MATCH', 'RESULT'];
function crest(i, x, y, big) {
  const { shirt, shorts } = ALL_TEAMS[i].colors, k = big ? 2 : 1, rows = ['.############.', ...Array(9).fill('#aaaaaabbbbbb#'), '#aaaaaabbbbbb#', '.#aaaaabbbbb#.', '..#aaaabbbb#..', '...#aaabbb#...', '....##ab##....', '......##......'];
  const art = rows.map((r, j) => [...r].map((c, n) => c === '#' || c === '.' ? c : [c, 'a', j % 4 < 2 ? 'a' : 'b', n % 4 < 2 ? 'a' : 'b', n + j < 12 ? 'a' : 'b', j < 6 ? 'a' : 'b', Math.abs(n - 6.5) < 2 ? 'b' : 'a'][i % 7]).join(''));
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(k, k); mapArt(art, 0, 0, { '#': '#10131c', a: shirt, b: shorts }); g.restore();
  RETRO.text(g, ALL_TEAMS[i].name[0], x + 7 * k + 1, y + (big ? 7 : 3), '#fffdf2', { size: k });
}
const lv = f => Math.max(f.gkRating ?? 1, ...f.skills.map(s => s[1])), LV = [1, 1.5, 2.5, 3.5];
const clubStars = (i, test) => Math.round(mean(ALL_TEAMS[i].formation.filter(f => test(GRP(f.role))), f => LV[lv(f)]) * 2) / 2;
const ATT = r => r === 'MID' || r === 'FWD', DEF = r => r === 'GK' || r === 'DEF';
function peek() { if (S) return S; const d = read(SAVE); return d?.version === 2 ? upgrade(d) : null; }

Object.assign(PAGES, {
  title() {
    g.drawImage(skyline, -EDGE, 0);
    const letters = { N: [17, 25, 25, 21, 19, 19, 17], A: [14, 17, 17, 31, 17, 17, 17], I: [31, 4, 4, 4, 4, 4, 31], J: [31, 2, 2, 2, 2, 18, 12], 5: [31, 16, 16, 30, 1, 17, 14], S: [15, 16, 16, 14, 1, 1, 30] };
    for (const [o, pad] of [[5, 2], [3, 1], [0, 0]]) [...'NAIJA5S'].forEach((ch, i) => letters[ch].forEach((row, y) => {
      const c = o === 5 ? '#100e2b' : o ? '#057463' : i >= 5 ? (y < 4 ? '#ffe87b' : '#ffb638') : (y < 4 ? '#fffee0' : '#93ffda');
      for (let x = 0; x < 5; x++) if (row & (16 >> x)) R(92 + i * 30 + (i >= 5 ? 10 : 0) + x * 5 + (6 - y) - pad, 22 + y * 5 + o - pad, 5 + pad * 2, 5 + pad * 2, c); }));
    R(141, 70, 118, 14, '#101632'); RETRO.text(g, 'SUPER LEAGUE', 200, 73, '#fff5c8');
    [[8, 132, 'cheer_front', 6, 0], [7, 74, 'sprint_side', 4, 0], [2, 268, 'idle_front', 14, 1], [9, 326, 'sprint_side', 4, 1]].forEach(([n, x, a, sp, i]) => { const c = ALL_TEAMS[i], f = c.formation[n]; RETRO.ellipse(g, x, 206, 20, 3, 'rgba(4,20,12,.5)'); RETRO.sprite(g, 'hero', RETRO.playerLook({ name: f.name, role: f.role, team: 'title' + i }, c.colors), a, a === 'sprint_side' ? tick / 2.5 : tick / sp, x, 205, i === 1); });
    RETRO.drawBall(g, 200, 204, Math.abs(Math.sin(tick / 18)) * 34, tick / 10); hit('start', -EDGE, 0, W + EDGE * 2, H, () => go('menu')); focus = 'start';
    if (tick % 60 < 40) { R(130, 215, 140, 15, '#101632'); RETRO.text(g, hooks.info().touch ? 'TAP TO START' : 'PRESS START', 200, 219, '#ffce56'); }
    if (hooks.info().install) t('FULL SCREEN: TAP SHARE, THEN ADD TO HOME SCREEN', 200, 90, '#fff5c8'); else if (!hooks.info().touch) t('F: FULL SCREEN', 200, 90, '#fff5c8');
  },
  menu() {
    head('MAIN MENU'); const d = peek(), old = !d && exists();
    box(10, 38, 380, 78, 'CAREER');
    if (d) {
      crest(d.team, 24, 56, true); t(ALL_TEAMS[d.team].name, 66, 54, '#ffe14a', 'l'); t(`SEASON ${d.season}   ${d.over || d.trial ? 'SEASON OVER' : weekName(d.week)}`, 66, 68, C.white, 'l');
      t(`FANS ${d.fans}%`, 66, 82, C.white, 'l'); price(150, 82, d.cowries); t(d.hall.filter(h => h.won).length + ' CUPS WON', 66, 96, C.dim, 'l');
      btn('continue', 262, 54, 116, 44, 'CONTINUE >', () => resume(), true);
    } else { [2, 0, 4].forEach((i, k) => crest(i, 24 + k * 34, 56 + (k === 1 ? 0 : 6), true)); [old ? 'YOUR OLD CLUB' : 'BUILD YOUR CLUB', old ? 'IS WAITING' : 'EARN COWRIES', old ? '' : 'LIFT THE CUP'].forEach((l, i) => t(l, 196, 62 + i * 14, i ? C.white : '#ffe14a'));
      btn('continue', 262, 62, 116, 36, old ? 'CONTINUE >' : 'START CAREER >', () => old ? resume() : go('clubs', { mode: 'career', step: 0 }), true); }
    [['quick', 'QUICK MATCH', 'YOU V COMPUTER', () => go('clubs', { mode: 'quick', step: 0 })], ['two', '2 PLAYERS', 'SAME KEYBOARD|OR GAMEPADS', () => go('clubs', { mode: 'two', step: 0 })], ['new', 'NEW CAREER', 'PICK A|DIFFERENT CLUB', () => go('clubs', { mode: 'career', step: 0 })], ['keys', 'CONTROLS', 'HOW TO PLAY', () => go('controls')]].forEach(([id, n, s, fn], i) => {
      const x = 10 + i * 96; btn(id, x, 128, 92, 62, '', fn); t(n, x + 46, 142, focus === id ? C.edge : C.white); s.split('|').forEach((l, k) => t(l, x + 46, 160 + k * 11, focus === id ? C.edge : C.dim)); });
    btn('back', 10, 204, 60, 28, '< TITLE', () => go('title', null, true)); if (!focus) focus = 'continue'; backTo = () => go('title', null, true);
  },
  clubs() {
    const { mode, step, p1 } = arg; head(step ? (mode === 'two' ? 'PLAYER 2' : 'PICK RIVAL') : mode === 'two' ? 'PLAYER 1' : 'PICK CLUB');
    steps(mode === 'career' ? ['YOUR CLUB', 'WELCOME', 'FIRST MATCH'] : QUICK, step);
    const choose = i => mode === 'career' ? (exists() ? go('restart', i) : begin(i)) : step ? go('preview', { home: p1, away: i, two: mode === 'two' }) : go('clubs', { mode, step: 1, p1: i });
    for (let i = 0; i < 8; i++) {
      const x = 14 + (i % 4) * 94, y = 38 + (i >> 2) * 82, id = 'k' + i, taken = step && i === p1;
      if (i === 7) { btn(id, x, y, 90, 78, '', () => { let r; do r = ri(0, 6); while (step && r === p1); choose(r); }); RETRO.text(g, '?', x + 46, y + 20, '#ffe14a', { size: 3 }); t('SURPRISE ME', x + 45, y + 60, focus === id ? C.edge : C.white); continue; }
      const best = ALL_TEAMS[i].formation.filter(f => lv(f) > 2).pop(); btn(id, x, y, 90, 78, '', taken ? null : () => choose(i)); crest(i, x + 6, y + 6, false); R(x + 2, y + 26, 86, 13, focus === id ? C.edge : C.grey); t(ALL_TEAMS[i].name, x + 45, y + 29, focus === id ? '#ffe14a' : C.white);
      starRow(x + 54, y + 11, Math.round((clubStars(i, ATT) + clubStars(i, DEF))) / 2); t(taken ? (mode === 'two' ? 'PLAYER 1' : 'PICKED') : 'STAR MAN', x + 45, y + 47, focus === id ? C.edge : C.dim); t(taken ? 'YOUR CLUB' : best.name, x + 45, y + 60, focus === id ? C.edge : C.white);
    }
    backBtn(); t(mode === 'career' ? 'YOU WILL BUILD THIS CLUB SEASON AFTER SEASON' : step ? 'WHO DO YOU WANT TO FACE?' : 'WHO DO YOU WANT TO PLAY AS?', 232, 214, C.dim); if (!focus) focus = step && p1 === 0 ? 'k1' : 'k0';
  },
  restart() {
    const d = peek(); head('START OVER?'); box(50, 50, 300, 126); if (d) { crest(d.team, 110, 72, true); t(`SEASON ${d.season}`, 124, 112, C.dim); } RETRO.text(g, '>', 200, 82, '#ffe14a', { size: 2 }); crest(arg, 262, 72, true); t('SEASON 1', 276, 112, C.dim);
    t(d ? `YOUR ${ALL_TEAMS[d.team].name} CAREER WILL END.` : 'YOUR OLD CAREER WILL END.', 200, 136); t(`START AGAIN WITH ${ALL_TEAMS[arg].name}?`, 200, 150, '#ffe14a'); backBtn(); btn('yes', 236, 204, 154, 28, 'YES, NEW CAREER >', () => begin(arg), true); if (!focus) focus = 'back';
  },
  welcome() {
    head('WELCOME'); steps(['YOUR CLUB', 'WELCOME', 'FIRST MATCH'], 1); crest(S.team, 22, 42, true); RETRO.text(g, team().name, 62, 44, '#ffe14a', { align: 'left' }); t(`THE OWNER WANTS A TOP ${S.target} FINISH THIS SEASON.`, 62, 60, C.white, 'l');
    [['1. PLAY', 'WIN MATCHES AND', 'THE FANS GROW'], ['2. EARN', 'MORE FANS MEANS', 'MORE COWRIES'], ['3. BUILD', 'SPEND ON PLAYERS', 'COACHES, STADIUM']].forEach(([a, b, c], i) => { const x = 10 + i * 128; box(x, 88, 124, 100, a); t(b, x + 62, 162); t(c, x + 62, 174); if (i < 2) t('>', x + 126, 136, '#ffe14a');
      if (i === 0) { R(x + 8, 100, 108, 54, '#3d9a3a'); g.save(); g.beginPath(); g.rect(x + 8, 100, 108, 54); g.clip(); const f = lineup().find(p => p.grp === 'FWD'); RETRO.sprite(g, 'hero', RETRO.playerLook({ name: f.name, role: f.role, face: f.look, team: 'card' }, team().colors), 'kick_side', tick / 5, x + 46, 176); RETRO.drawBall(g, x + 92, 148, 0, tick / 8); g.restore(); }
      else if (i === 1) { bar(x + 12, 106, 100, 12, .4 + .3 * Math.abs(Math.sin(tick / 60)), C.gold); for (let k = 0; k < 3; k++) cowrie(x + 38 + k * 20, 132); }
      else [['stadium', 0], ['training', 1], ['rehab', 2]].forEach(([k, n]) => drawFacility(k, x + 4 + n * 39, 108, 2)); });
    btn('go', 262, 204, 128, 28, 'TO THE CLUB >', () => go('hub', null, true), true); if (!focus) focus = 'go'; backTo = null;
  },
  preview() {
    const { home, away, two, career } = arg; head('MATCH DAY'); steps(career ? ['CLUB', 'PREVIEW', 'MATCH', 'REPORT'] : QUICK, career ? 1 : 2);
    const mine = p => career ? Math.round(mean(lineup().filter(q => p(q.grp)), stars) * 2) / 2 : clubStars(home, p); RETRO.text(g, 'V', 201, 56, '#ffe14a', { size: 3 });
    [[home, 0], [away, 1]].forEach(([i, s]) => { const x = s ? 226 : 10; box(x, 40, 164, 118); crest(i, x + 68, 48, true); t(ALL_TEAMS[i].name, x + 82, 86, s ? C.white : '#ffe14a'); t(career ? (s ? 'OPPONENT' : 'YOU') : two ? `PLAYER ${s + 1}` : s ? 'COMPUTER' : 'YOU', x + 82, 98, C.dim);
      [['ATTACK', ATT], ['DEFENCE', DEF]].forEach(([n, f], k) => { t(n, x + 14, 114 + k * 14, C.white, 'l'); starRow(x + 118, 115 + k * 14, s ? clubStars(i, f) : mine(f)); });
      const best = !s && career ? [...lineup()].sort((a, b) => avg(b) - avg(a))[0].name : ALL_TEAMS[i].formation.filter(f => lv(f) > 2).pop().name; t('STAR MAN', x + 14, 142, C.white, 'l'); t(best, x + 152, 142, '#ffe14a', 'r'); });
    const battle = () => { const [a, x, b, y] = keyBattle(home, away, career); box(10, 168, 380, 28, 'KEY BATTLE'); t(`${a} SPEED ${x}`, 178, 179, '#ffe14a', 'r'); t('V', 200, 179); t(`${b} SPEED ${y}`, 222, 179, C.white, 'l'); };
    if (career) { const tired = lineup().filter(p => p.cond < 60), sad = lineup().filter(p => p.morale < 40), pts = S.squad.reduce((s, p) => s + p.pts, 0); if (!tired.length && !sad.length && !pts) battle(); else { box(10, 168, 380, 28, 'TEAM NEWS'); t(tired.length ? `${tired.length} TIRED STARTER${tired.length > 1 ? 'S' : ''}: REST THEM ON THE SQUAD PAGE` : sad.length ? `${sad[0].name} IS UNHAPPY. A MEETING WOULD HELP` : `${pts} SKILL POINT${pts > 1 ? 'S' : ''} WAITING ON THE SQUAD PAGE`, 200, 179, tired.length || sad.length ? C.red : C.green); } btn('squad', 152, 204, 74, 28, 'SQUAD', () => go('squad')); }
    else if (two) { box(10, 168, 380, 28, 'HOW IT WORKS'); t('P2: IJKL MOVE  N SHOOT  O PASS  M TACKLE  U SPRINT', 200, 179); }
    else battle();
    backBtn(); btn('kick', 262, 204, 128, 28, 'KICK OFF >', () => career ? kickOff() : hooks.quick(home, away, two), true); if (!focus) focus = 'kick';
  },
  result() {
    const { home, away, two, score, poss, shots } = arg, [a, b] = score; head('FULL TIME'); steps(QUICK, 4);
    R(0, 40, W, 58, a === b ? '#8d7a1e' : a > b || two ? '#1f9e4f' : '#a3322a'); crest(home, 44, 52, true); crest(away, 328, 52, true); RETRO.text(g, `${a} - ${b}`, 200, 50, '#fffdf2', { size: 3 }); t(a === b ? 'HONOURS EVEN' : `${ALL_TEAMS[a > b ? home : away].name} WIN`, 200, 84, '#ffe14a');
    box(60, 112, 280, 76, 'MATCH STATS'); [['POSSESSION', poss, '%'], ['SHOTS', shots, '']].forEach(([n, [l, r], u], i) => { const y = 126 + i * 28, f = l + r ? l / (l + r) : .5; t(n, 200, y, C.dim); t(l + u, 84, y + 1); t(r + u, 316, y + 1); R(104, y + 11, 192, 7, '#10131c'); R(105, y + 12, 190 * f, 5, ALL_TEAMS[home].colors.shirt); R(105 + 190 * f, y + 12, 190 * (1 - f), 5, ALL_TEAMS[away].colors.shirt); });
    btn('menu', 10, 204, 92, 28, 'MAIN MENU', () => go('menu', null, true)); btn('teams', 126, 204, 118, 28, 'CHANGE TEAMS', () => { go('menu', null, true); go('clubs', { mode: two ? 'two' : 'quick', step: 0 }); }); btn('again', 262, 204, 128, 28, 'REMATCH >', () => hooks.quick(home, away, two), true); if (!focus) focus = 'again'; backTo = null;
  },
  pause() {
    const m = hooks.info(); head('PAUSED'); R(0, 40, W, 30, C.edge); RETRO.text(g, `${m.home} ${m.score[0]}-${m.score[1]} ${m.away}`, 200, 51, '#fffdf2');
    btn('resume', 120, 86, 160, 30, 'RESUME', () => hooks.resume(), true); btn('keys', 120, 124, 160, 30, 'CONTROLS', () => go('controls'));
    btn('quit', 120, 162, 160, 30, sure === 'quit' ? (m.career ? 'SURE? YOU LOSE 3-0' : 'SURE?') : m.career ? 'FORFEIT MATCH' : 'QUIT TO MENU', () => { if (sure !== 'quit') sure = 'quit'; else { sure = ''; hooks.quit(); } });
    if (m.career) t('LEAVING NOW COUNTS AS A 3-0 DEFEAT', 200, 206, C.dim); if (!focus) focus = 'resume'; backTo = null;
  },
  controls() {
    head('CONTROLS'); const touch = hooks.info().touch, rows = touch ? [['MOVE', 'LEFT STICK'], ['SHOOT / TACKLE', 'X BUTTON. HOLD FOR POWER'], ['PASS / SWITCH', 'SQUARE BUTTON'], ['', 'TAP TWICE: LONG BALL'], ['', 'HOLD: BOUNCE PASS'], ['SPRINT', 'PUSH STICK PAST ITS EDGE'], ['SKILLS', 'FLICK STICK NEAR A DEFENDER'], ['', 'PULL BACK TO DRAG AND TURN'], ['PAUSE', 'OPTIONS']] : [['MOVE', 'WASD', 'LEFT STICK'], ['SHOOT', 'HOLD SPACE', 'HOLD X'], ['PASS', 'E', 'SQUARE'], ['', 'TWICE: LONG. HOLD: BOUNCE'], ['SPRINT', 'SHIFT', 'R2'], ['TACKLE', 'C', 'CIRCLE'], ['SWITCH PLAYER', 'TAB', 'TRIANGLE'], ['CAMERA / FULL', 'V / F', '-'], ['PAUSE', 'ESC', 'OPTIONS']];
    box(30, 40, 340, 150); if (touch) t('ON SCREEN', 160, 50, '#ffe14a', 'l'); else { t('KEYBOARD', 160, 50, '#ffe14a', 'l'); t('GAMEPAD', 270, 50, '#ffe14a', 'l'); } rows.forEach((r, i) => r.forEach((c, k) => t(c, [44, 160, 270][k], 64 + i * 13.5, k ? C.white : C.dim, 'l'))); backBtn(); if (!focus) focus = 'back';
  },
});
function coachFace(c, x, y, w, h) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); RETRO.sprite(g, 'coach', RETRO.coachLook(c.name, c.who ?? 0, team().colors), 'idle_front', 0, x + w / 2, y + h + 70);
  if (!RETRO.wearsSuit(c.who ?? 0)) mapArt(['#####', '#ccc#', '#c###', '#c###', '#ccc#', '#####'], x + w / 2 + 3, y + h - 9, { '#': '#10131c', c: '#ffe14a' });   // C for coach, on the breast
  g.restore(); }
function drawFacility(k, x, y, lv) {
  R(x, y, 38, 34, '#7ec8ee'); R(x, y + 26, 38, 8, '#3d9a3a');
  if (k === 'stadium') { const h = 8 + lv * 2; R(x + 3, y + 26 - h, 32, h, '#5b6470'); for (let j = 0; j < h - 2; j += 3) for (let i = 0; i < 15; i++) R(x + 4 + i * 2, y + 27 - h + j, 1, 1, ['#ffd23c', '#fff', '#5bea6b'][(i + j) % 3]); R(x + 2, y + 25 - h, 34, 2, '#fff'); }
  else if (k === 'training') { R(x + 6, y + 12, 26, 1, '#fff'); R(x + 6, y + 12, 1, 15, '#fff'); R(x + 31, y + 12, 1, 15, '#fff'); for (let i = 0; i <= lv; i++) { R(x + 4 + i * 6, y + 29, 3, 2, '#ff7a2e'); R(x + 5 + i * 6, y + 27, 1, 2, '#ff7a2e'); } }
  else { const h = 14 + lv; R(x + 6, y + 27 - h, 26, h, '#f4f1e4'); R(x + 16, y + 30 - h, 5, 9, '#e0342b'); R(x + 14, y + 32 - h, 9, 5, '#e0342b'); R(x + 16, y + 22, 5, 5, '#5b6470'); }
}

// ── FRAME ─────────────────────────────────────────────────────────────────────
export const pointAt = (px, py, down) => { pointer = { x: (px - view.x) / view.k, y: (py - view.y) / view.k, down }; };
/** Draw the current page to the screen context and act on this frame's input. */
export function draw(cx, sw, sh, mi, dt = 1) {
  // Sharp phone screens can take any scale; coarse ones need whole pixels to stay even.
  const fit = Math.min(sw / W, sh / H), k = fit > 1 && devicePixelRatio < 2 ? Math.floor(fit) : fit;
  side = Math.min(EDGE, Math.max(0, Math.ceil((sw / k - W) / 2))); if (cvs.width !== W + side * 2) cvs.width = W + side * 2;
  g.setTransform(1, 0, 0, 1, side, 0);
  tick += dt; hits = []; backTo = trail.length ? back : null; g.imageSmoothingEnabled = false; R(0, 0, W, H, C.bg);
  for (let y = 0; y < H; y += 24) for (let x = (y / 24 & 1) * 24 - 48 * Math.ceil(side / 48); x < W + side; x += 48) R(x, y, 24, 24, '#0b7f48');
  const was = page + arg; PAGES[page](); if (page + arg !== was) return draw(cx, sw, sh, {}, 0);
  if (note && tick < note.until) { const w = note.m.length * 6 + 18; frame(200 - w / 2, 4, w, 20, '#10131c', C.gold); t(note.m, 200, 11, '#ffe14a'); }
  view = { k, x: Math.round((sw - W * k) / 2), y: Math.round((sh - H * k) / 2) };
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.imageSmoothingEnabled = false; cx.fillStyle = C.bg; cx.fillRect(0, 0, sw, sh); cx.drawImage(cvs, view.x - side * k, view.y, cvs.width * k, H * k);
  let run = null; const at = pointer && hits.find(h => pointer.x >= h.x && pointer.x < h.x + h.w && pointer.y >= h.y && pointer.y < h.y + h.h);
  if (pointer) { if (at) focus = at.id; if (pointer.down && at) run = at.fn; pointer = null; }
  const cur = hits.find(h => h.id === focus), dir = mi.left ? [-1, 0] : mi.right ? [1, 0] : mi.up ? [0, -1] : mi.down ? [0, 1] : null;
  if (dir) {
    const mid = h => [h.x + h.w / 2, h.y + h.h / 2]; let best = cur ? null : hits[0], score = 1e9;
    if (cur) for (const h of hits) { const [a, b] = mid(cur), [c, d] = mid(h), along = (c - a) * dir[0] + (d - b) * dir[1], off = Math.abs((c - a) * dir[1]) + Math.abs((d - b) * dir[0]); if (along > 3 && off <= along * 2.2 && along + off * 2.5 < score) { score = along + off * 2.5; best = h; } }
    if (best) { focus = best.id; sure = ''; }
  } else if (!run && mi.confirm && cur) run = cur.fn; else if (!run && mi.back && backTo) run = backTo;
  if (run) { hooks.tap?.(); run(); }
}

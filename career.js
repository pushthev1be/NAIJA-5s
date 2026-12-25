// ═══════════════════════════════════════════════════════════════════════════
//  NAIJA 5S — CAREER: club economy, squad cards, morale, staff, and its pages
//  Pages draw on a 400x240 pixel canvas scaled by a whole number. Every button is
//  registered as it is drawn, so mouse, touch, keyboard and pad share one path.
//  All the numbers worth tuning are in ECON.
// ═══════════════════════════════════════════════════════════════════════════
import { STYLES, SHOTS_OF, styleOf, shotOf, isStar } from './signatures.js';
import { ALL_TEAMS, BALANCE } from './game.config.js';
import * as RETRO from './retro.js';
import { LESSONS, say, clip, moment as frameOf, buttons } from './lessons.js';

export const ECON = {
  startCowries: 10, startFans: 40, cap: 100, capStep: 10, capCost: 20, squadMax: 16,
  income: fans => 1 + (fans >= 35) + (fans >= 70),            // cowries per match
  facility: { stadium: [8, 14, 22, 32, 45], training: [4, 8, 14, 22, 32], rehab: [4, 8, 14, 22, 32] },
  coachCost: s => 6 + Math.round(s * 5), wage: s => Math.round(s * s * 1.2) + 1, fee: s => Math.max(2, Math.round(s * 2)),
  value: s => Math.round(s * s * .7) + 1, quickSale: .5, bid: [.7, 1.15], bidChance: .3,   // transfers between clubs
  windows: [[0, 2], [7, 8]],                                                                // first and last week of each transfer window
  meeting: m => m < 20 ? 6 : m < 40 ? 5 : m < 60 ? 4 : m < 80 ? 3 : 2,
  prize: { champion: 10, league: 5, target: 3 }, tips: 6, picks: 3,
};
export const SAVE = 'naija5s-career-v2';
const OLD = 'naija5s-career-v1', REGULAR = 14;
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
/** The saved first ten, dressed for a match: whose pictures to fetch ahead of time. */
export function squadLooks() {
  const d = S ?? read(SAVE); if (!d?.squad || !ALL_TEAMS[d.team]) return [];
  return d.squad.filter(p => p.slot >= 0).map(p => RETRO.playerLook({ name: p.name, role: p.role, natural: p.role, face: p.look, alt: p.alt, star: famous(p), team: 'home' }, ALL_TEAMS[d.team].colors));
}

const avg = p => ATTR.reduce((s, [k]) => s + p[k], 0) / ATTR.length;
const stars = p => clamp(Math.round(avg(p)) / 2, .5, 5);
const maxed = p => Math.round(avg(p) + 1 / ATTR.length) / 2 > p.pot || ATTR.every(([k]) => p[k] >= 10);
const wageFor = p => Math.round(ECON.wage(stars(p)) * (p.trait === 'DEMANDING' ? 1.25 : 1));
const extendCost = p => Math.max(1, Math.round((1 + stars(p)) * (p.trait === 'LOYAL' ? .5 : 1) * (hasCoach('DEAL MAKER') ? .5 : 1)));
const CUT = [3, 2, 3, 3, 3, 3, 3];   // per club: the starting place that was removed
/** Older saves have no PASSING; give everyone their average, which keeps their stars the same. */
const upgrade = d => { for (const p of [d.squad, d.market, d.trial?.list].flat()) if (p && p.pas == null) p.pas = clamp(Math.round((p.spd + p.sho + p.tac + p.sta) / 4), 1, 10);
  if (d.squad && !d.ten) { const gone = CUT[d.team]; for (const p of d.squad) p.slot = p.slot === gone ? -1 : p.slot > gone ? p.slot - 1 : p.slot; d.ten = true; }   // eleven a side became ten: that centre-back moves to the bench
  if (d.squad) RETRO.distinct(d.squad);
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
  p.wage = wageFor(p); RETRO.distinct([...S.squad, p]); return p;
}
/** Good enough to run and shoot his own way on the pitch (signatures.js). */
const famous = p => p.grp !== 'GK' && isStar(stars(p), p.hidden ? 0 : p.pot, p.trait);
const makeCoach = (level, trait) => ({ name: pick(NAMES), who: ri(0, 6), level, trait, morale: 70, years: 2 });
const newMarket = () => ['gk', 'cb', 'cb', 'cm', 'cm', 'st', 'lw', pick(['lb', 'rb']), 'rw', 'st'].map(r => makePlayer(pick([1.5, 2, 2, 2.5, 2.5, 3, 3, 3.5, 4]), r));
/** Transfer windows: rival clubs only buy and sell while one is open. Free agents and coaches can sign any week. */
const windowNow = () => { const w = !S.over && !S.trial && ECON.windows.find(([a, b]) => S.week >= a && S.week <= b); return w ? w[1] - S.week + 1 : 0; };   // weeks left, 0 = shut
const windowNext = () => ECON.windows.find(([a]) => a > S.week)?.[0];
const newListed = () => ['cb', 'st', 'cm', 'lw', 'gk', 'cb', 'cm', 'rw', 'lb', 'st'].map(r => { const st = pick([2.5, 3, 3, 3.5, 3.5, 4, 4.5]);
  return makePlayer(st, r, { age: ri(18, 27), pot: st + pick([.5, 1, 1, 1.5]), club: pick(ALL_TEAMS.map((_, i) => i).filter(i => i !== S.team)) }); });
const listed = () => S.listed ??= newListed();
const feeFor = p => p.club != null ? ECON.value(stars(p)) : ECON.fee(stars(p));
const canSell = p => windowNow() > 0 && p.since !== S.season;   // nobody is bought and sold on in the same season
const signOn = p => { S.market = S.market.filter(q => q !== p); S.listed = S.listed?.filter(q => q !== p); delete p.club; p.since = S.season; S.squad.push(p); };
const saleFor = p => Math.max(1, Math.round(ECON.value(stars(p)) * ECON.quickSale));
function rivalBid() {
  const p = pick(lineup().filter(q => canSell(q) && stars(q) >= 2 && !q.inj)); if (!p) return null;
  const club = pick(ALL_TEAMS.filter((_, i) => i !== S.team)).name, n = Math.max(2, Math.round(ECON.value(stars(p)) * (ECON.bid[0] + Math.random() * (ECON.bid[1] - ECON.bid[0]))));
  return { page: 'ask', title: 'TRANSFER BID', q: `${club} OFFER ${n} COWRIES FOR ${p.name}. DO YOU SELL?`, who: p.id, opts: [['SELL', { cow: n, sell: 1 }], ['REFUSE', { pm: -5, fans: 1 }]] };
}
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
  eased.clear();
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
  if (ECON.windows.some(([a]) => a === S.week)) S.listed = newListed();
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
  for (const k of ['att', 'def']) if (--S.coach[k].years <= 0) { if (S.coach[k].trait) S.over.left.unshift(`COACH ${S.coach[k].name} LEFT`); S.coach[k] = makeCoach(1, ''); }
}
function openTrials() {
  const spot = hasCoach('TALENT SPOTTER') ? .5 : 0;
  S.trial = { tips: ECON.tips + (hasCoach('SCOUT') ? 3 : 0), picks: ECON.picks,
    list: ['gk', 'cb', 'lb', 'cm', 'cm', 'lw', 'st', 'st', 'rw', 'cb'].map(r => ({ ...makePlayer(pick([1, 1, 1.5, 1.5, 2]), r, { age: ri(16, 19), years: 3, pot: pick([1.5, 2, 2.5, 3, 3.5, 4, 5]) + spot }), hidden: true })) };
  S.over = null; save(); go('trials', null, true);
}
function nextSeason() {
  S.trial = null; S.season++; S.target = clamp(place() - 1, 1, 4); fillSlots(true);
  S.squad.forEach(p => { p.cond = 100; p.inj = 0; p.sg = 0; }); S.market = newMarket(); S.staff = newCoaches(); S.listed = null;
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
  hooks.play({ ...team(), formation: team().formation.map((f, slot) => { const p = S.squad.find(q => q.slot === slot), keeper = p.grp === 'GK'; return { ...f, name: p.name, skills: p.skills.map(s => [s, lvOf(p[SKILL_BY[s]])]), gkRating: keeper ? lvOf(p.sho) : 1, at: pitchRatings(p), start: 60 + p.cond * .4, fireball: !keeper && p.sho >= BALANCE.fireballRating, card: p.id, face: p.look, natural: p.role, alt: p.alt, star: famous(p) }; }) }, ALL_TEAMS[oppOf(g)]);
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
  const mb = morale(); S.form = clamp((S.form ?? 0) + { w: 1, d: 0, l: -1 }[res], -5, 5);
  const pay = ECON.income(S.fans); addCowries(pay); S.hurt = [];
  const ups = weekly(res), who = Object.entries(goals).map(([id, n]) => { const p = S.squad.find(q => q.id === +id); S.rec.goals[p.name] = (S.rec.goals[p.name] ?? 0) + n; return p.name + (n > 1 ? ` X${n}` : ''); });
  if (res === 'w' && us - them > (S.rec.best?.d ?? 0)) S.rec.best = { d: us - them, t: `${us}-${them} V ${ALL_TEAMS[opp].name}` };
  S.queue = [{ page: 'report', us, them, opp, res, before, mb, ma: morale(), pay, ups, who, hurt: S.hurt, pens: g.pens != null, quit }];
  if (Math.random() < .75) S.queue.push(ask('PRESS INTERVIEW', pick(PRESS[res])));
  if (Math.random() < .4) S.queue.push(ask('DILEMMA', pick(DILEMMAS)));
  endWeek(); const bid = Math.random() < ECON.bidChance && rivalBid(); if (bid) S.queue.push(bid);
  S.flow = [...S.queue.map(x => x.page === 'report' ? 'REPORT' : x.title === 'TRANSFER BID' ? 'BID' : x.title === 'DILEMMA' ? 'DILEMMA' : 'PRESS'), S.over ? 'SEASON REVIEW' : 'NEXT WEEK']; save(); go('queue', null, true);
}
const ask = (title, [q, a, b]) => { const p = pick(lineup()); return { page: 'ask', title, q: q.replace('{P}', p.name), who: p.id, opts: [a, b] }; };
function apply(fx, id) {
  const p = S.squad.find(q => q.id === id), xi = lineup();
  if (fx.pm && p) mood(p, fx.pm); if (fx.tm) S.squad.forEach(q => mood(q, fx.tm)); if (fx.fans) S.fans = clamp(S.fans + fx.fans, 0, 100); if (fx.cow) addCowries(fx.cow);
  if (fx.cm) for (const c of Object.values(S.coach)) c.morale = clamp(c.morale + fx.cm, 0, 100);
  if (fx.sell && p) { S.squad = S.squad.filter(q => q !== p); fillSlots(true); }
  if (fx.cond) xi.forEach(q => { q.cond = clamp(q.cond + fx.cond, 5, 100); }); if (fx.xp && p) p.xp = clamp(p.xp + fx.xp, 0, 99);
}
const advance = () => S.queue.length ? go('queue', null, true) : S.over ? go('season', null, true) : go('hub', null, true);
const nextInQueue = () => { S.queue.shift(); save(); advance(); };

// ── PIXEL UI KIT ──────────────────────────────────────────────────────────────
const W = 400, H = 240, cvs = document.createElement('canvas'); let g = cvs.getContext('2d'); cvs.width = W; cvs.height = H;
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
  const c = faceHue(m);
  R(x + 1, y, 8, 10, '#10131c'); R(x, y + 1, 10, 8, '#10131c'); R(x + 1, y + 1, 8, 8, c); R(x + 3, y + 3, 1, 2, '#10131c'); R(x + 6, y + 3, 1, 2, '#10131c');
  if (m >= 60) { R(x + 3, y + 7, 4, 1, '#10131c'); R(x + 2, y + 6, 1, 1, '#10131c'); R(x + 7, y + 6, 1, 1, '#10131c'); } else if (m >= 40) R(x + 3, y + 7, 4, 1, '#10131c'); else { R(x + 3, y + 6, 4, 1, '#10131c'); R(x + 2, y + 7, 1, 1, '#10131c'); R(x + 7, y + 7, 1, 1, '#10131c'); }
}
let typed = [];                          // digits pressed on a keyboard this frame
let hits = [], focus = '', page = 'title', arg = null, trail = [], note = null, tick = 0, pointer = null, sure = '', view = { k: 1, x: 0, y: 0 }, backTo = null, list = 0;
const toMenu = () => { save(); go('menu', null, true); };
export const show = (p, a) => go(p, a, true);
/** Pages where the touch layout and fullscreen buttons stay on screen. */
export const open = () => page === 'title' || page === 'pause';
const pageName = () => page;
export { pageName as page };
const GIFTS = { 'b837818db9230e97d713a927f0a2607fdbf794ca5523c1f13b700f40475801ab': 100, '9a0a7e995335971d0906a2cc259db8a3328a87d19f2ec6c5990be8866a8e2728': 200 };   // only the scrambled form of a code is kept here, so reading this file does not give it away
const giftHash = async code => { const B = new TextEncoder(), key = await crypto.subtle.importKey('raw', B.encode(code), 'PBKDF2', false, ['deriveBits']);
  return [...new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: B.encode('naija5s-gift'), iterations: 300000 }, key, 256))].map(b => b.toString(16).padStart(2, '0')).join(''); };
const toast = m => { note = { m, until: tick + 150 }; };
function go(p, a, root) { scene = null; if (root) trail = []; else trail.push([page, arg, list]); page = p; arg = a; list = 0; focus = ''; sure = ''; }
function back() { const p = trail.pop(); if (p) { [page, arg, list] = p; focus = ''; sure = ''; } }
const hit = (id, x, y, w, h, fn) => { if (fn) hits.push({ id, x, y, w, h, fn }); return focus === id; };
function btn(id, x, y, w, h, label, fn, on) {
  const f = hit(id, x, y, w, h, fn); frame(x, y, w, h, f ? C.gold : on ? '#d9592b' : fn ? C.bg : '#24423a', fn ? C.white : '#6d8a7c');
  const ls = String(label).split('|'); ls.forEach((l, i) => t(l, x + w / 2, y + h / 2 - ls.length * 5 + 2 + i * 10, !fn ? '#8aa89a' : f ? C.edge : C.white));
}
function price(x, y, n) { t(n, x, y + 1, C.white, 'r'); cowrie(x + 3, y); }
function head(title, right) {
  if (!FRONT.has(page) || arg?.career) { const h = hot('cow'); frame(6, 7, 44, 15, C.bg, h && tick % 10 < 5 ? C.gold : C.white); price(33, 10, Math.round(glide('cow', S.cowries, 28, 26))); if (page === 'hub' || page === 'office') hit('cow', 6, 7, 44, 15, () => go('gift', '')); } if (right) { frame(350, 7, 44, 15, C.bg); t(right, 372, 11); }
  const w = title.length * 16; RETRO.text(g, title, W / 2, 7, '#fffdf2', { size: 2, out: '#04321d' });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = W / 2 + s * (w / 2 + 10 + i * 10) - 3; if (x > 54 && x < 338) mapArt(STAR, x, 14, { '#': i ? C.gold : C.white }); }
}
function portrait(p, x, y, w, h, shirt = team().colors, dx = 0) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  RETRO.sprite(g, 'card', RETRO.playerLook({ name: p.name, role: p.role, face: p.look, alt: p.alt, team: 'card' }, shirt), 'idle_front', 0, x + w / 2 + dx, y + h + 69); g.restore();
}
const CW = 58, CH = 74;
function card(p, x, y, fn, foot, colors) {
  const f = hit('c' + p.id, x, y, CW, CH, fn), need = own(p) && foot == null ? needOf(p) : null, up = need && marks;
  if (up) { const b = tick % 36 < 18; R(x - 3, y - 3, CW + 6, CH + 6, b ? need[2] : '#10131c'); R(x - 2, y - 2, CW + 4, CH + 4, '#10131c'); }
  frame(x, y, CW, CH, C.grey, f ? C.gold : up ? need[2] : C.white); R(x + 2, y + 2, CW - 4, 38, POS[p.grp]); R(x + 2, y + 2, CW - 4, 12, 'rgba(255,255,255,.16)');
  portrait(p, x + 2, y + 2, CW - 4, 38, colors, 2); R(x + 2, y + 40, CW - 4, 1, '#10131c'); t({ GK: 'GK', DEF: 'DF', MID: 'MF', FWD: 'FW' }[p.grp], x + 5, y + 5, C.white, 'l'); face(x + CW - 14, y + 4, foot == null ? glide('m' + p.id, p.morale) : p.morale);
  if (p.inj) { R(x + 4, y + 26, 10, 10, '#fff'); R(x + 8, y + 27, 2, 8, '#e0342b'); R(x + 5, y + 30, 8, 2, '#e0342b'); }
  t(p.name.slice(0, 9), x + CW / 2, y + 44); starRow(x + CW / 2, y + 54, stars(p));
  if (foot != null) t(foot, x + CW / 2 - (p.club != null ? 6 : 0), y + 63), p.club != null && cowrie(x + CW - 17, y + 62); else bar(x + 4, y + 65, CW - 8, 6, p.cond / 100, p.cond < 60 ? C.red : C.green);
  if (up) { R(x + 2, y + 29, CW - 4, 12, '#10131c'); R(x + 2, y + 30, CW - 4, 10, need[2]); t(need[0] === 'pts' ? `UP +${p.pts}` : need[1], x + CW / 2, y + 32, need[3] === '#10131c' ? C.edge : need[3]); }
  else if (marks && !f) R(x, y, CW, CH, 'rgba(4,40,24,.55)');   // nothing to do here, so it steps back
}
const own = p => !p.hidden && S.squad.includes(p); let marks = false;
const FREE = () => ({ ...team().colors, shirt: '#8d959b', gkShirt: '#8d959b', shorts: '#fffdf2' });   // unsigned players wear grey
function grid(all, fn, foot, colors, y = 36) {
  const pages = Math.max(1, Math.ceil(all.length / 10)); list = clamp(list, 0, pages - 1);
  const show = all.slice(list * 10, list * 10 + 10); marks = !foot && show.some(needOf);
  show.forEach((p, i) => card(p, 38 + (i % 5) * 66, y + (i / 5 | 0) * 80, () => fn(p), foot?.(p), p.club != null ? ALL_TEAMS[p.club].colors : colors)); marks = false;
  if (pages > 1) { if (list) btn('prev', 8, 100, 20, 28, '<', () => { list--; focus = ''; }); if (list < pages - 1) btn('next', 372, 100, 20, 28, '>', () => { list++; focus = ''; }); }
}
const capBar = (x, w) => { const pay = glide('pay', payroll()), cap = glide('cap', S.cap, x + w - 20, 200, 'M'); box(x, 206, w, 25, `WAGE CAP ${Math.round(pay)}M/${Math.round(cap)}M`); bar(x + 6, 214, w - 12, 11, pay / cap, payroll() > S.cap ? C.red : C.gold); };
const BEST = { GK: 'sho', DEF: 'tac', MID: 'pas', FWD: 'sho' };
/** Pay for something that people react to. */
const deal = (n, label, fn, o, first) => S.cowries >= n ? () => { first?.(); moment(label, () => { addCowries(-n); fn(); }, o()); } : null;
const buy = (n, fn) => S.cowries >= n ? () => { addCowries(-n); fn(); save(); } : null;
function effectBox(fx, x, y, w) {
  const L = Object.entries(fx); box(x, y, w, 14 + L.length * 11, 'EFFECT');
  L.forEach(([k, v], i) => { const Y = y + 8 + i * 11, col = v > 0 ? C.green : C.red, up = v > 0 ? '+' : '';
    if (k === 'cow') { t(up + v, x + w / 2 - 3, Y + 1, col, 'r'); cowrie(x + w / 2 + 2, Y); }
    else if (k === 'pm' || k === 'tm' || k === 'cm') { face(x + 6, Y - 1, v > 0 ? 85 : 25); t({ pm: 'PLAYER', tm: 'TEAM', cm: 'COACH' }[k], x + 20, Y + 1, col, 'l'); }
    else if (k === 'sell') t('LEAVES CLUB', x + w / 2, Y + 1, C.red);
    else t(`${{ fans: 'FANS', cond: 'FITNESS', xp: 'XP' }[k]} ${up}${v}`, x + w / 2, Y + 1, col); });
}
const weekName = w => w === REGULAR ? 'SEMI FINAL' : w === REGULAR + 1 ? 'CUP FINAL' : `WEEK ${w + 1}`;

// ── REACTIONS ─────────────────────────────────────────────────────────────────
// Numbers glide to their new value, with the change floating off them.
const still = matchMedia('(prefers-reduced-motion: reduce)'), eased = new Map(); let pops = [], step = 1;
const pop = (x, y, str, col) => { pops.push({ x, y, str, col, t0: tick, page: page + arg }); };
/** The value to draw for something that may just have changed. x, y: where the "+5" appears. */
function glide(key, v, x, y, unit = '') {
  let e = eased.get(key); if (!e || tick - e.seen > 30 && key !== 'cow') eased.set(key, e = { v, shown: v });
  if (v !== e.v) { const d = Math.round(v - e.v); if (x != null && d) pop(x, y, (d > 0 ? '+' : '') + d + unit, d > 0 ? '#8dff7a' : '#ff9c8f'); e.v = v; e.hot = tick; }
  e.shown = still.matches ? v : e.shown + (v - e.shown) * (1 - Math.pow(.9, step)); if (Math.abs(v - e.shown) < .4) e.shown = v; e.seen = tick; return e.shown;
}
const hot = (key, n = 45) => tick - (eased.get(key)?.hot ?? -99) < n;
function drawPops() { pops = pops.filter(p => tick - p.t0 < 55 && p.page === page + arg); pops.forEach(p => { const y = p.y - (still.matches ? 0 : (tick - p.t0) * .3), w = p.str.length * 6 + 5; R(p.x - w / 2, y - 2, w, 11, C.edge); t(p.str, p.x, y, p.col); }); }

const SAY = {
  up: ['THANK YOU, COACH!', 'WE MOVE!', 'I GO SCORE AGAIN!', 'THIS CLUB GET SENSE!', 'YOU BELIEVE IN ME!'], down: ['AH AH! WHY ME?', 'THIS ONE PAIN ME', 'I NO HAPPY AT ALL', 'NA WA O!', 'IT IS WELL...'],
  star: ['I DON LEVEL UP!', 'WATCH ME NOW!'], join: ['HAPPY TO BE HERE!', 'MAKE WE WIN AM!'], bye: ['IT IS WELL...', 'I GO MISS UNA'], meh: ['OKAY, COACH', 'NO WAHALA'],
};
/** What the reaction compares: everything an interaction can change. */
const snap = () => ({ fans: S.fans, cow: S.cowries, tm: mean(S.squad, p => p.morale), cm: mean(Object.values(S.coach), c => c.morale), cond: mean(lineup(), p => p.cond), p: new Map(S.squad.map(p => [p.id, { morale: p.morale, xp: p.xp }])) });
let scene = null;
/** Do something, then show everyone it touched reacting to it. o: star (player), say, title, build (facility), coach. */
function moment(label, act, o = {}) {
  const a = snap(); act(); save(); const b = snap(), p = o.star, was = p && (a.p.get(p.id) ?? { morale: p.morale, xp: p.xp }), now = p && { morale: p.morale, xp: p.xp };
  const team = lineup().filter(q => q !== p).map(q => ({ p: q, was: a.p.get(q.id)?.morale ?? q.morale, now: q.morale })), all = team.some(q => q.was !== q.now), d = p ? now.morale - was.morale : 0;
  const M = [], add = (n, x, y, unit, col) => { if (Math.round(x) !== Math.round(y)) M.push({ n, x, y, unit, col }); };
  if (p) add(p.name.slice(0, 10), was.morale, now.morale, '%', 'face'); if (all) add('TEAM MORALE', a.tm, b.tm, '%', 'face'); add('FANS', a.fans, b.fans, '%', C.gold); add('COACHES', a.cm, b.cm, '%', 'face');
  add('FITNESS', a.cond, b.cond, '%', C.green); if (p) add('XP', was.xp, now.xp, '', '#7fd4ff');
  const good = o.good ?? (d || b.tm - a.tm || b.fans - a.fans || b.cm - a.cm || b.cond - a.cond) >= 0;
  scene = { t0: tick, label, p, was, now, d, team, all, M: M.slice(0, 4), fans: b.fans - a.fans, cm: b.cm - a.cm, cond: b.cond - a.cond, cow: b.cow - a.cow, from: a.cow, good, line: pick(SAY[o.say ?? (d > 0 ? 'up' : d < 0 ? 'down' : 'meh')]), ...o };
  pops = []; note = null; focus = 'go'; hooks.mood?.(good);
}
function bigFace(x, y, m, k) { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(k, k); face(-5, -5, m); g.restore(); }
function bubble(x, y, str) { const w = str.length * 6 + 9; x = clamp(x, w / 2 + 4, W - w / 2 - 4); R(x - w / 2, y + 1, w, 13, C.edge); R(x - w / 2 + 1, y, w - 2, 15, C.edge); R(x - w / 2 + 1, y + 1, w - 2, 13, '#fffdf2'); R(x - 3, y + 14, 6, 2, '#fffdf2'); R(x - 1, y + 16, 2, 2, '#fffdf2'); t(str, x, y + 4, C.edge); }
function drawMoment() {
  const m = scene, a = tick - m.t0, calm = still.matches, k = clamp((a - 26) / 45, 0, 1), hop = (i, h) => calm ? 0 : Math.abs(Math.sin((tick + i * 7) / 7)) * h, wake = i => a > 22 + i * 4, end = () => { scene = null; focus = ''; m.then?.(); };
  head(m.title ?? 'REACTION'); R(0, 34, W, 120, '#1b2440');
  // the stand: fans jump when they like it and sink into their seats when they do not
  const mine = team().colors; for (let r = 0; r < 4; r++) for (let x = -side - 4 + (r & 1) * 5, i = 0; x < W + side; x += 10, i++) {
    const h = (i * 7 + r * 13 + i * i) % 11, up = m.fans > 0 && a > 24 ? hop(h * 3 + i, 5) : 0, y = 40 + r * 13 - up + (m.fans < 0 && a > 24 ? 3 : 0);
    R(x, y + 5, 8, 9, [mine.shirt, '#fffdf2', mine.shorts, mine.shirt, '#d9592b'][h % 5]); R(x + 2, y, 5, 5, ['#6b4226', '#8a5a36', '#4d2f1c'][h % 3]); R(x + 2, y, 5, 2, '#17110f'); if (up > 2) { R(x - 1, y - 1, 2, 6, '#6b4226'); R(x + 7, y - 1, 2, 6, '#6b4226'); }
  }
  R(0, 34, W, 58, m.fans ? 'rgba(16,19,44,.25)' : 'rgba(16,19,44,.68)');
  R(0, 92, W, 11, '#10131c'); for (let x = -side; x < W + side; x += 100) t('NAIJA 5S', x + 50, 94, '#e0a63c'); R(0, 103, W, 5, '#8a5a3f'); R(0, 108, W, 46, '#2f8f3a'); for (let x = -Math.ceil(side / 80) * 80; x < W + side; x += 80) R(x, 108, 40, 46, '#37a043'); R(0, 120, W, 1, '#bfe8a8');
  if (m.fans && a > 30) bubble(m.p ? 78 : 200, 40, m.fans > 0 ? 'FANS: WE DEY HAPPY!' : 'FANS: BOOOO!');
  // the team, reacting one after another
  const spots = m.p || m.build || m.coach ? [22, 54, 86, 118, 150, 250, 282, 314, 346, 378] : m.team.map((_, i) => 200 + (i - (m.team.length - 1) / 2) * 37);
  m.team.forEach((q, i) => {
    const d = q.now - q.was, on = wake(i), x = spots[i] ?? 200, up = d > 0 || !d && m.good && m.cond > 0, moved = d || m.cond, y = 136 + (i & 1) * 9;
    RETRO.ellipse(g, x, y, 8, 2, 'rgba(8,28,10,.4)'); RETRO.sprite(g, 'small', RETRO.playerLook({ name: q.p.name, role: q.p.role, face: q.p.look, alt: q.p.alt, team: 'card' }, mine), on && moved ? up ? 'cheer_front' : 'sad_front' : 'idle_front', calm ? 0 : tick / (on && moved && up ? 6 : 14) + i, x, y - (on && moved && up ? hop(i, 5) : 0));
    if (d) { const s = on ? clamp(1.9 - (a - 22 - i * 4) / 12, 1, 1.9) : 1; bigFace(x, y - 52, on ? q.now : q.was, calm ? 1 : s); if (on && a < 110 + i * 4) R(x - 11, y - 71, 22, 10, '#10131c'), t(d > 0 ? '+' + Math.round(d) : Math.round(d), x, y - 69, d > 0 ? '#8dff7a' : '#ff9c8f'); }
  });
  if (m.cm) ['att', 'def'].forEach((s, i) => { const c = S.coach[s], x = i ? 352 : 12, y = 58 - (m.cm > 0 && a > 24 ? hop(i * 9, 4) : 0); frame(x, y, 36, 38, '#9aa3a8'); coachFace(c, x + 2, y + 2, 32, 34); bigFace(x + 18, y - 3, c.morale - m.cm * (1 - k), 1.5); });
  // whoever it was about, in front
  if (m.p) {
    const on = a > 20, joy = m.d > 0 || m.say === 'star' || m.say === 'join', gone = m.say === 'bye', x = gone && !calm ? 200 + Math.max(0, a - 40) * 1.6 : m.say === 'join' && !calm ? 200 - Math.max(0, 40 - a) * 5 : 200, pose = m.say === 'join' && a < 40 ? 'walk_side' : gone && a > 40 ? 'walk_side' : !on ? 'idle_front' : joy ? 'cheer_front' : m.d < 0 || gone ? 'sad_front' : 'clap_front';
    if (on && joy && !calm) for (let i = 0; i < 12; i++) { const y = 150 - (a * 1.3 + i * 37) % 104, px = x + Math.sin(i * 2.4) * (22 + i * 2); R(px, y, 2, 2, ['#ffe14a', '#8dff7a', '#fffdf2'][i % 3]); }
    if (on && m.d < 0 && !calm) for (let i = 0; i < 6; i++) R(x - 18 + i * 7, 62 + (a * 2 + i * 23) % 60, 1, 4, '#7fb4ff');
    RETRO.ellipse(g, x, 151, 17, 3, 'rgba(8,28,10,.5)'); RETRO.sprite(g, 'hero', RETRO.playerLook({ name: m.p.name, role: m.p.role, face: m.p.look, alt: m.p.alt, team: 'card' }, mine), pose, calm ? 0 : tick / (joy && on ? 6 : 10), x, 151);
    if (m.d) bigFace(x + 32, 74, m.was.morale + m.d * k, calm ? 2 : 2 + Math.max(0, .8 - Math.abs(a - 40) / 25)); if (a > 34 && !gone || gone && a < 80) bubble(x + 74, 42, m.line);
    if (m.stars) starRow(x, 40, a > 30 ? m.stars[1] : m.stars[0], '#ffe14a', Math.max(...m.stars));
  }
  if (m.coach) { const y = 66 - (a > 20 ? hop(0, 4) : 0); frame(178, y, 44, 48, '#9aa3a8', C.gold); coachFace(m.coach, 180, y + 2, 40, 44); starRow(200, 122, m.coach.level); if (a > 30) bubble(200, 42, 'LET US WORK!'); }
  if (m.build) {   // dust and hammering, then the new building
    const done = a > 48; g.save(); g.translate(200 - 57 + (!done && !calm ? Math.sin(a * 2) : 0), 46); g.scale(3, 3); drawFacility(m.build, 0, 0, S.fac[m.build] - (done ? 0 : 1)); g.restore();
    if (!calm && a < 66) for (let i = 0; i < 26; i++) { const q = (a * 1.7 + i * 11) % 46, x = 200 + Math.sin(i * 5.1) * (40 + q), sz = 9 - q / 6; R(x, 144 - q * 1.2 - i % 5 * 8, sz, sz, ['#d8cbb0', '#bfae8e', '#efe6d2'][i % 3]); }
    if (done) bubble(200, 38, `LEVEL ${S.fac[m.build]}!`);
  }
  if (m.cow) { const n = Math.min(12, Math.abs(m.cow)); for (let i = 0; i < n; i++) { const q = clamp((a - 14 - i * 4) / 22, 0, 1), e = q * q; if (q > 0 && q < 1 && !calm) { const [x0, y0, x1, y1] = m.cow > 0 ? [196, 100, 30, 10] : [30, 10, 196, 100]; cowrie(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(q * 3.1) * 20); } } }
  R(0, 154, W, 1, C.edge); frame(200 - m.label.length * 3 - 9, 149, m.label.length * 6 + 18, 14, '#10131c', C.gold); t(m.label, 200, 153, '#ffe14a');
  // before and after
  const n = m.M.length, w = Math.min(120, (380 - (n - 1) * 8) / Math.max(1, n)); if (!n && !m.cow && !m.build && !m.coach && !m.stars && !m.say) t('NOBODY MINDED', 200, 178, C.dim);
  m.M.forEach((q, i) => { const x = 200 - (n * (w + 8) - 8) / 2 + i * (w + 8), v = q.x + (q.y - q.x) * k, up = q.y > q.x, hue = q.col === 'face' ? faceHue(v) : q.col; box(x, 170, w, 28, q.n);
    R(x + 5, 178, w - 34, 10, '#10131c'); R(x + 6, 179, (w - 36) * clamp(Math.max(q.x, q.y) / 100, 0, 1), 8, up ? '#1f5c39' : '#a3322a'); R(x + 6, 179, (w - 36) * clamp(v / 100, 0, 1), 8, hue); R(x + 6 + (w - 36) * clamp(q.x / 100, 0, 1), 177, 1, 12, '#fff'); t(Math.round(v) + q.unit, x + w - 5, 179, C.white, 'r');
    if (a > 26) { const l = (up ? '+' : '') + (Math.round(q.y) - Math.round(q.x)); R(x + w - l.length * 6 - 4, 190, l.length * 6 + 3, 9, C.bg); t(l, x + w - 3, 191, up ? '#8dff7a' : '#ff9c8f', 'r'); } });
  btn('go', 292, 204, 98, 28, 'CONTINUE >', end, true); focus = 'go'; backTo = end; if (a > 240) end();
}
const faceHue = m => m >= 80 ? '#6cf04e' : m >= 60 ? '#ffe14a' : m >= 40 ? '#ffb02e' : m >= 20 ? '#ff6a3a' : '#4fc3ff';

// ── WHAT NEEDS DOING ──────────────────────────────────────────────────────────
// One list drives the club page's TO DO button, the tags on cards and the marked buttons.
const NEEDS = [
  ['pts', 'UPGRADE', '#ffd21f', '#10131c', p => p.pts > 0, n => n > 1 ? `UPGRADE ${n} PLAYERS` : 'UPGRADE 1 PLAYER', 'READY TO UPGRADE'],
  ['deal', 'CONTRACT', '#fffdf2', '#a3221a', p => p.years === 1 && p.slot >= 0, n => n > 1 ? `RENEW ${n} CONTRACTS` : 'RENEW 1 CONTRACT', 'CONTRACT ENDING'],
  ['sad', 'UNHAPPY', '#2f6bff', '#ffffff', p => p.morale < 40, n => n > 1 ? `CHEER UP ${n} PLAYERS` : 'CHEER UP 1 PLAYER', 'UNHAPPY'],
  ['tired', 'TIRED', '#d8321f', '#ffffff', p => p.cond < 60 && p.slot >= 0 && !p.inj, n => n > 1 ? `REST ${n} TIRED PLAYERS` : 'REST 1 TIRED PLAYER', 'TIRED LEGS'],
];
const needOf = p => NEEDS.find(n => n[4](p));
const nextBuild = () => Object.keys(S.fac).filter(k => ECON.facility[k][S.fac[k]] <= S.cowries).sort((a, b) => S.fac[a] - S.fac[b])[0];   // the one that has fallen behind
const coachless = () => S.staff.some(c => ECON.coachCost(c.level) <= S.cowries) && Object.values(S.coach).some(c => !c.trait);
function tasks() {
  const L = NEEDS.map(n => [n, S.squad.filter(n[4]).length]).filter(x => x[1]).map(([n, c]) => ({ label: n[5](c), go: () => go('squad', n[0]) }));
  const k = nextBuild(); if (coachless()) L.push({ label: 'HIRE A BETTER COACH', go: () => go('agents', 'staff') }); if (k) L.push({ label: `BUILD UP ${k === 'rehab' ? 'REHAB' : 'THE ' + k.toUpperCase()}`, go: () => go('office') }); return L;
}
/** A bouncing arrow over the button that sorts the problem out. */
const mark = (x, y) => { const b = still.matches ? 0 : Math.round(Math.abs(Math.sin(tick / 9)) * 3); mapArt(['#########', '#yyyyyyy#', '.#yyyyy#.', '..#yyy#..', '...#y#...', '....#....'], x - 4, y - 8 - b, { '#': '#10131c', y: '#ffd21f' }); };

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
    const tb = table(); box(10, 98, 186, 96); R(16, 97, 90, 5, C.bg); t(`TARGET TOP ${S.target}`, 61, 95, place() <= S.target ? C.white : '#ff9c8f'); ['W', 'D', 'L', 'PT'].forEach((l, i) => t(l, 124 + i * 19 + (i === 3 ? 5 : 0), 104, C.dim));
    tb.forEach((r, i) => { const y = 115 + i * 11, me = r.i === S.team, c = me ? '#ffe14a' : C.white; t(i + 1, 17, y, i < 4 ? C.green : C.dim, 'l'); t(r.name.slice(0, 13), 28, y, c, 'l'); [r.w, r.d, r.l, r.pts].forEach((v, k) => t(v, 124 + k * 19 + (k === 3 ? 5 : 0), y, c)); });
    const fans = glide('fans', S.fans, 300, 112, '%'), low = Math.round(mean(lineup(), p => p.cond)); box(204, 98, 122, 26, `FANS ${Math.round(fans)}%`); bar(210, 107, 84, 11, fans / 100, C.gold); R(210 + 84 * .35, 107, 1, 11, '#fff'); R(210 + 84 * .7, 107, 1, 11, '#fff'); price(311, 108, '+' + ECON.income(S.fans)); box(332, 98, 58, 26, 'FITNESS'); t(low + '%', 361, 108, low < 60 ? '#ff9c8f' : C.white);
    const m = Math.round(glide('hubm', morale(), 233, 126, '%')), part = f => Math.round(mean(lineup().filter(f), stars) * 2) / 2;
    box(204, 131, 58, 25, 'MORALE'); t(m + '%', 228, 141); face(243, 139, m);
    box(268, 131, 58, 25, 'ATTACK'); starRow(297, 141, part(p => p.grp === 'FWD' || p.grp === 'MID')); box(332, 131, 58, 25, 'DEFENCE'); starRow(361, 141, part(p => p.grp === 'DEF' || p.grp === 'GK'));
    const T = tasks(), top = T[0]; if (top) { const f = hit('todo', 204, 163, 186, 31, top.go); frame(204, 163, 186, 31, f ? C.gold : '#c42a1c', tick % 50 < 25 ? '#ffd21f' : C.white); R(208, 167, 23, 23, '#ffd21f'); RETRO.text(g, '!', 220, 173, '#10131c', { size: 1, out: null });
      t(top.label, 237, 169, f ? C.edge : C.white, 'l'); t(T.length > 1 ? `THEN ${T.length - 1} MORE JOB${T.length > 2 ? 'S' : ''}` : 'LAST JOB', 237, 181, f ? C.edge : '#ffd9a0', 'l'); t('>', 382, 175, f ? C.edge : C.white); }
    else { box(204, 163, 186, 31); t('ALL JOBS DONE', 297, 169, '#8dff7a'); t('READY FOR THE MATCH', 297, 181, C.dim); }
    const left = windowNow(); btn('menu', 10, 204, 40, 28, 'MENU', toMenu); btn('office', 55, 204, 56, 28, 'FRONT|OFFICE', () => go('office')); btn('squad', 116, 204, 56, 28, 'SQUAD', () => go('squad'));
    btn('market', 177, 204, 80, 28, `TRANSFERS|${left > 1 ? `OPEN ${left} WEEKS` : left ? 'LAST WEEK!' : 'AND COACHES'}`, () => go('agents'), left === 1 && tick % 60 < 30); btn('hall', 262, 204, 45, 28, 'HALL OF|FAME', () => go('hall')); btn('next', 312, 204, 78, 28, S.over ? 'SEASON|REVIEW' : !myGame() ? 'SKIP WEEK' : 'PLAY >', playNext, true);
    if (!focus) focus = 'next'; backTo = toMenu;
  },
  squad() {
    const N = NEEDS.find(n => n[0] === arg), only = N && S.squad.filter(N[4]); if (N && !only.length) { toast('ALL SORTED!'); return trail.length ? back() : go('hub', null, true); }
    head(N ? N[6].length > 12 ? N[1] : N[6] : list ? 'BENCH' : 'SQUAD', `${S.squad.length}/${ECON.squadMax}`); if (N) t(N[0] === 'pts' ? 'TAP A PLAYER, THEN SPEND THE POINTS' : N[0] === 'deal' ? 'THEY LEAVE AFTER THIS SEASON' : N[0] === 'sad' ? 'A MEETING LIFTS THEIR MOOD' : 'REST THEM OR THEY GET INJURED', 200, 26, '#ffd21f');
    grid((only ?? [...S.squad]).sort((a, b) => (a.slot < 0 ? 99 : a.slot) - (b.slot < 0 ? 99 : b.slot)), p => go('player', p.id), null, undefined, N ? 43 : 36);
    backBtn(); if (N) { btn('all', 274, 204, 116, 28, 'WHOLE SQUAD', () => { arg = null; focus = ''; }); capBar(82, 180); return; } capBar(82, 180); btn('agents', 274, 204, 116, 28, 'TRANSFERS', () => go('agents'));
  },
  player() {
    const tr = S.trial?.list.find(p => p.id === arg), fa = !tr && (S.market.find(p => p.id === arg) ?? (windowNow() ? listed().find(p => p.id === arg) : null)), p = tr ?? fa ?? S.squad.find(q => q.id === arg); if (!p) return back();
    const mine = !tr && !fa, need = mine ? needOf(p) : null, hop = mine && !still.matches && hot('m' + p.id) ? Math.abs(Math.sin(tick / 6)) * 5 : 0;
    head(p.name.slice(0, 10)); card(p, 14, 40 - hop, null, null, p.club != null ? ALL_TEAMS[p.club].colors : tr || fa ? FREE() : undefined); if (p.club != null) t(ALL_TEAMS[p.club].name.slice(0, 11), 43, 131, '#ffe14a');
    t(p.inj ? `OUT ${p.inj} WK` : `FIT ${p.cond}%`, 43, 120, p.inj ? C.red : C.white); if (p.slot >= 0) t('STARTER', 43, 131, C.green);
    box(84, 42, 190, 98, p.pts ? `${p.pts} POINTS TO SPEND` : 'ABILITY');
    ATTR.forEach(([k, n], i) => { const y = 53 + i * 14; t(attrName(p, k, n), 92, y + 1, C.white, 'l'); for (let j = 0; j < 10; j++) R(146 + j * 9, y, 7, 9, j < p[k] ? j === p[k] - 1 && hot('a' + k + p.id, 50) && tick % 10 < 5 ? '#ffffff' : (j > 7 ? '#ffe14a' : C.green) : '#0c2b1c'); if (mine) glide('a' + k + p.id, p[k], 262, y); t(p[k], 246, y + 1);
      if (p.pts && mine && BEST[p.grp] === k && p[k] < 10) mapArt(STAR, 137, y + 2, { '#': '#ffd21f' });
      if (p.pts && !tr && !fa && p[k] < 10) btn('up' + k, 254, y - 2, 16, 13, '+', () => { const was = stars(p), known = famous(p); p[k]++; p.pts--; if (maxed(p) && p.pts) { addCowries(p.pts); p.pts = 0; } if (stars(p) > was) return moment(!known && famous(p) ? `${p.name} IS NOW ${STYLES[styleOf(p)].name}!` : `${p.name} IS NOW ${stars(p)} STARS!`, () => {}, { star: p, say: 'star', stars: [was, stars(p)], title: 'STAR UP!' }); toast(k === 'sho' && p.grp !== 'GK' && p[k] === BALANCE.fireballRating ? 'FIREBALL SHOT UNLOCKED!' : `${attrName(p, k, n)} UP TO ${p[k]}`); hooks.sound?.(); save(); }); });
    if (p.pts && mine) t('* BEST FOR THIS POSITION', 92, 126, '#ffd21f', 'l'); else { t('XP', 92, 126, C.white, 'l'); bar(108, 125, 158, 8, p.xp / 100, '#7fd4ff'); }
    box(284, 42, 106, 98, 'DETAILS'); [['HEIGHT', RETRO.physique(p).cm + 'CM'], ['AGE', p.age], ['CONTRACT', p.years + ' YR'], ['WAGE', p.wage + 'M'], ['GOALS', p.goals]].forEach(([a, b], i) => { t(a, 291, 49 + i * 11, C.dim, 'l'); t(b, 384, 49 + i * 11, C.white, 'r'); });
    t('POTENTIAL', 337, 110, C.dim); if (p.hidden) t('? ? ?', 337, 123); else starRow(337, 123, stars(p), '#ffe14a', p.pot);
    const mor = mine ? glide('m' + p.id, p.morale, 150, 170, '%') : p.morale; box(14, 152, 376, 38, 'CHARACTER'); face(24, 160, mor); bar(24, 175, 118, 9, mor / 100, faceHue(mor)); t(Math.round(mor) + '%', 142, 162, C.white, 'r'); t(p.morale < 20 ? 'TOXIC' : p.morale < 40 ? 'UNHAPPY' : p.morale < 60 ? 'OKAY' : p.morale < 80 ? 'HAPPY' : 'BUZZING', 40, 162, C.white, 'l');
    t(p.trait ? `${p.trait}: ${TRAITS[p.trait]}` : 'NO SPECIAL TRAIT', 384, 162, p.trait ? '#ffe14a' : C.dim, 'r'); if (need) t({ pts: 'SPEND THE POINTS ABOVE', deal: 'LEAVES AT THE END OF THE SEASON', sad: p.morale < 20 ? 'DRAGS THE WHOLE TEAM DOWN' : 'NEEDS A MEETING', tired: 'NEEDS A REST' }[need[0]], 384, 176, need[0] === 'pts' ? '#ffd21f' : '#ffb0a4', 'r');
    else if (p.grp !== 'GK') { const on = famous(p); (on || p.pot >= 3.5) && t(on ? `${STYLES[styleOf(p)].name} + ${SHOTS_OF[shotOf(p)]}` : 'OWN STYLE AT 3.5 STARS', 384, 176, on ? '#7fd4ff' : C.dim, 'r'); }
    backBtn(56);
    const full = S.squad.length >= ECON.squadMax, over = payroll() + p.wage > S.cap;
    if (tr) {
      btn('scout', 76, 204, 130, 28, p.hidden ? `SCOUT (${S.trial.tips} LEFT)` : 'SCOUTED', p.hidden && S.trial.tips ? () => { S.trial.tips--; p.hidden = false; save(); } : null);
      btn('sign', 216, 204, 174, 28, full ? 'SQUAD IS FULL' : over ? 'OVER WAGE CAP' : S.trial.picks ? `SIGN (${S.trial.picks} PICKS)` : 'NO PICKS LEFT', S.trial.picks && !full && !over ? () => { S.trial.picks--; S.trial.list = S.trial.list.filter(q => q !== p); delete p.hidden; back(); moment(`${p.name} JOINED THE CLUB`, () => { S.squad.push(p); }, { star: p, say: 'join', title: 'WELCOME!' }); } : null);
    } else if (fa) {
      const n = feeFor(p);
      btn('sign', 216, 204, 174, 28, full ? 'SQUAD IS FULL' : over ? 'OVER WAGE CAP' : `${p.club != null ? 'BUY' : 'SIGN'} FOR ${n} COWRIES`, full || over ? null : deal(n, `${p.name} SIGNED!`, () => signOn(p), () => ({ star: p, say: 'join', title: 'WELCOME!' }), back));
    } else {
      const meet = ECON.meeting(p.morale), ext = extendCost(p), mates = S.squad.filter(q => q.grp === p.grp && (q.slot < 0) !== (p.slot < 0) && !q.inj).sort((a, b) => p.slot < 0 ? avg(a) - avg(b) : avg(b) - avg(a)), s = mates[0];
      btn('swap', 72, 204, 74, 28, p.slot < 0 ? 'START' : 'REST', s && !p.inj ? () => { [p.slot, s.slot] = [s.slot, p.slot]; save(); toast(p.slot < 0 ? `${s.name} COMES IN` : `${s.name} DROPS OUT`); } : null);
      btn('meet', 152, 204, 74, 28, `MEETING|${meet} COWRIES`, p.morale < 100 ? deal(meet, 'YOU TALKED IT OVER', () => { p.morale = clamp(p.morale + 30, 0, 100); }, () => ({ star: p, title: 'MEETING' })) : null);
      const w = wageFor(p); btn('ext', 232, 204, 82, 28, `+2 YEARS|${ext} COWRIES`, p.years < 4 && payroll() - p.wage + w <= S.cap ? deal(ext, `SIGNED ON UNTIL SEASON ${S.season + p.years + 1}`, () => { p.years += 2; p.wage = w; mood(p, 8); }, () => ({ star: p, title: 'NEW DEAL' })) : null);
      if (need && need[0] !== 'pts') mark({ deal: 273, sad: 189, tired: 109 }[need[0]], 203);
      const sell = p.slot < 0 && canSell(p) ? saleFor(p) : 0; btn('cut', 320, 204, 70, 28, sure === 'cut' ? 'SURE?' : sell ? `SELL FOR|${sell} COWRIES` : 'RELEASE', p.slot < 0 ? () => { if (sure !== 'cut') { sure = 'cut'; return; } back(); moment(`${p.name} LEFT THE CLUB`, () => { S.squad = S.squad.filter(q => q !== p); if (sell) addCowries(sell); }, { star: p, say: 'bye', good: false, title: sell ? 'SOLD' : 'GOODBYE' }); } : null);
    }
  },
  agents() {
    const tab = arg ?? 'free', left = windowNow(), next = windowNext(), renew = 3 - S.week % 3; head('TRANSFERS');
    [['free', 'FREE AGENTS'], ['clubs', 'OTHER CLUBS'], ['staff', 'COACHES']].forEach(([k, n], i) => { btn('tab' + k, 74 + i * 86, 25, 80, 14, n, () => { arg = k; list = 0; }, tab === k); if (k === 'staff' && coachless() && tab !== k) mark(318, 27); });
    if (tab === 'staff') {
      S.staff.forEach((c, i) => {
        const y = 43 + i * 39, n = ECON.coachCost(c.level); frame(10, y, 380, 37, C.deep); R(13, y + 3, 36, 31, '#9aa3a8'); coachFace(c, 13, y + 3, 36, 31);
        t(c.name, 55, y + 9, C.white, 'l'); starRow(55 + Math.ceil(c.level) * 4, y + 21, c.level); t(c.trait, 114, y + 9, '#ffe14a', 'l'); t(COACH[c.trait], 114, y + 22, C.dim, 'l'); price(274, y + 8, n);
        [['att', 'ATTACK'], ['def', 'DEFENCE']].forEach(([k, l], j) => btn('s' + i + k, 296 + j * 46, y + 9, 43, 19, l, deal(n, `${c.name} IS THE NEW COACH`, () => { S.coach[k] = { ...c }; S.staff.splice(i, 1); const own = S.squad.filter(p => coachOf(p) === S.coach[k]); if (c.trait === 'MOTIVATOR') own.forEach(p => mood(p, 25)); if (c.trait === 'TALENT SPOTTER') own.forEach(p => { p.pot = Math.min(5, p.pot + .5); }); }, () => ({ coach: c, title: 'NEW COACH', cm: 0 }))));
      });
      if (!S.staff.length) t(`NEW COACHES IN ${renew} WEEK${renew > 1 ? 'S' : ''}`, 200, 110, C.dim);
      backBtn(); ['att', 'def'].forEach((k, i) => { const c = S.coach[k], x = 82 + i * 156; box(x, 206, 152, 25, `${i ? 'DEFENCE' : 'ATTACK'} NOW: ${c.years} YR`); t(c.trait ? c.name.slice(0, 10) : 'NO REAL COACH', x + 8, 217, c.trait ? C.white : '#ff9c8f', 'l'); starRow(x + 122, 217, c.level); }); return;
    }
    if (tab === 'clubs' && !left) { box(70, 70, 260, 92, 'WINDOW SHUT'); t('CLUBS ARE NOT SELLING RIGHT NOW', 200, 88); t(next != null ? `NEXT WINDOW OPENS IN WEEK ${next + 1}` : 'IT OPENS AGAIN NEXT SEASON', 200, 106, '#ffe14a'); t('FREE AGENTS AND COACHES CAN', 200, 128, C.dim); t('STILL JOIN YOU ANY WEEK', 200, 140, C.dim); }
    else grid(tab === 'clubs' ? listed() : S.market, p => go('player', p.id), p => tab === 'clubs' ? feeFor(p) : p.wage + 'M', FREE(), 43);
    backBtn(); capBar(82, 180); const hot1 = left === 1; box(274, 206, 116, 25, tab === 'free' ? 'NEW FACES' : left ? 'WINDOW OPEN' : 'WINDOW SHUT');
    t(tab === 'free' ? `IN ${renew} WEEK${renew > 1 ? 'S' : ''}` : hot1 ? 'LAST WEEK!' : left ? `${left} WEEKS LEFT` : next != null ? `OPENS WEEK ${next + 1}` : 'NEXT SEASON', 332, 217, hot1 && tab !== 'free' && tick % 40 < 20 ? '#ffd21f' : C.white);
  },
  office() {
    head('FRONT OFFICE');
    [['stadium', 'STADIUM', 'WIN MORE FANS', 'PER VICTORY'], ['training', 'TRAINING', '+12% PLAYER XP', 'PER LEVEL'], ['rehab', 'REHAB', 'FASTER RECOVERY', 'FEWER INJURIES']].forEach(([k, n, a, b], i) => {
      const x = 10 + i * 128, lv = S.fac[k], c = ECON.facility[k][lv]; box(x, 38, 124, 80, n); drawFacility(k, x + 8, 48, lv);
      for (let j = 0; j < 5; j++) R(x + 54 + j * 12, 50, 10, 6, j < lv ? '#ffe14a' : '#0c2b1c'); t(a.length > 11 ? a.split(' ')[0] : a, x + 84, 62, C.dim); t(a.split(' ').slice(1).join(' ').slice(0, 11), x + 84, 72, C.dim);
      const fn = c == null ? null : deal(c, `${n} UPGRADED`, () => { S.fac[k]++; }, () => ({ build: k, title: 'BUILDING' })); btn('f' + k, x + 6, 91, 112, 20, c == null ? 'MAXED OUT' : `UPGRADE  ${c}`, fn); if (c != null) cowrie(x + 98, 96); if (fn && k === nextBuild()) mark(x + 14, 92); });
    [['att', 'ATTACK COACH'], ['def', 'DEFENCE COACH']].forEach(([k, n], i) => {
      const x = 10 + i * 128, c = S.coach[k]; box(x, 128, 124, 66, n); R(x + 6, 137, 30, 34, '#9aa3a8'); coachFace(c, x + 6, 137, 30, 34); t(c.name.slice(0, 9), x + 41, 138, C.white, 'l'); starRow(x + 41 + Math.ceil(c.level) * 4, 148, c.level); face(x + 107, 137, c.morale);
      t(c.trait ? c.trait.slice(0, 13) : 'NO TRAIT', x + 41, 158, c.trait ? '#ffe14a' : C.dim, 'l'); btn('h' + k, x + 6, 174, 112, 15, 'HIRE NEW COACH', () => go('agents', 'staff')); });
    box(266, 128, 124, 66, 'TRAINING LOAD'); ['EASY', 'NORMAL', 'HARD'].forEach((l, i) => btn('t' + i, [271, 305, 351][i], 140, [32, 44, 34][i], 20, l, () => { if (S.train !== i) pop([287, 327, 368][i], 134, ['PHEW!', 'OKAY!', 'WORK!'][i], ['#8dff7a', '#fffdf2', '#ffb02e'][i]); S.train = i; save(); }, S.train === i)); t(['LESS XP', 'STEADY XP', 'MORE XP'][S.train], 328, 168); t(['FRESH LEGS', 'NORMAL LEGS', 'TIRED LEGS'][S.train], 328, 180, C.dim);
    backBtn(); capBar(82, 180); btn('cap', 274, 204, 116, 28, `RAISE CAP +${ECON.capStep}M|${ECON.capCost} COWRIES`, buy(ECON.capCost, () => { S.cap += ECON.capStep; toast(`WAGE CAP IS NOW ${S.cap}M`); }));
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
    if (q.mb != null) { const v = q.mb + (q.ma - q.mb) * f, d = q.ma - q.mb; box(140, 82, 120, 30, `MORALE ${Math.round(v)}%`); face(147, 93, v); bar(162, 93, 70, 11, v / 100, faceHue(v)); if (d && age > 30) t((d > 0 ? '+' : '') + d, 255, 95, d > 0 ? '#8dff7a' : '#ff9c8f', 'r'); }
    box(14, 82, 120, 30, `FANS ${Math.round(q.before + (S.fans - q.before) * f)}%`); bar(20, 93, 82, 11, (q.before + (S.fans - q.before) * f) / 100, C.gold);
    if (S.fans !== q.before && age > 30) t((S.fans > q.before ? '+' : '') + (S.fans - q.before), 129, 95, S.fans > q.before ? '#8dff7a' : '#ff9c8f', 'r');
    box(266, 82, 120, 30, 'EARNED'); for (let i = 0; i < q.pay; i++) if (age > 20 + i * 14) cowrie(310 + i * 16, 92); t('+' + q.pay, 298, 93, '#8dff7a');
    const ups = [...new Set(q.ups)].map(id => S.squad.find(p => p.id === id)).filter(Boolean); t(ups.length ? 'LEVEL UP!' : q.hurt.length ? '' : 'KEEP PLAYING TO LEVEL UP YOUR SQUAD', 200, 118, ups.length && tick % 30 < 15 ? '#ffe14a' : C.white);
    ups.slice(0, 5).forEach((p, i) => { if (age > 30 + i * 10) card(p, 200 - Math.min(5, ups.length) * 33 + 4 + i * 66, 126, () => go('player', p.id)); });
    if (q.hurt.length) t(`INJURED: ${q.hurt.join(', ')}`.slice(0, 40), 146, 214, C.red); btn('ok', 292, 204, 98, 28, 'CONTINUE >', nextInQueue, true); if (!focus) focus = 'ok';
  },
  ask(q) {
    head(q.title); const L = wrap(q.q, 44); box(56, 40, 288, 26 + L.length * 12); L.forEach((l, i) => t(l, 200, 54 + i * 12));
    const p = S.squad.find(x => x.id === q.who); box(171, 164, 58, 28, 'MORALE'); t(morale() + '%', 195, 175); face(210, 173, morale());
    q.opts.forEach(([label, fx], i) => { const x = i ? 246 : 10, about = fx.pm || fx.xp || fx.sell, cost = -(fx.cow ?? 0), can = S.cowries >= cost; if (about && p) card(p, i ? 328 : 14, 108, null);
      effectBox(fx, i ? 246 : 78, 134, 76); btn('o' + i, x, 204, 144, 28, can ? label : 'NEED COWRIES', can ? () => { const who = about ? p : null; moment(label, () => { apply(fx, q.who); S.queue.shift(); }, { star: who, title: q.title, then: advance, ...(fx.sell ? { say: 'bye', good: false } : {}) }); } : null); });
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
// ── CONTROLS: which clip is playing, and the reader's own buttons drawn over it, lit while they are down ──
let lesson = { tab: 'PASS', id: '', t0: 0 }, film = null;
const CAMERAS = [['CLOSE', 'BIG PLAYERS', 'BEST FOR SKILLS'], ['NORMAL', 'A BIT OF BOTH', 'THE USUAL VIEW'], ['FAR', 'MORE OF THE PITCH', 'BEST FOR LONG PASSES'], ['PITCH', 'THE WHOLE PITCH', 'NOTHING IS OUT OF SIGHT']];
const GLYPH = { cross: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '.#...#.', '#.....#'], square: ['#######', '#.....#', '#.....#', '#.....#', '#.....#', '#.....#', '#######'], circle: ['..###..', '.#...#.', '#.....#', '#.....#', '#.....#', '.#...#.', '..###..'], triangle: ['...#...', '...#...', '..#.#..', '..#.#..', '.#...#.', '.#...#.', '#######'] };
const TINT = { cross: '#7fa9ff', square: '#f08ad2', circle: '#ff5f6f', triangle: '#5fe0a0' };
function knob(x, y, r, down, mark) {   // a round button; down = pressed
  RETRO.ellipse(g, x, y, r + 1, r + 1, down ? '#fffdf2' : 'rgba(255,253,242,.55)'); RETRO.ellipse(g, x, y, r - 1, r - 1, down ? '#e8b62c' : '#1b2030');
  if (GLYPH[mark]) mapArt(GLYPH[mark], x - 3, y - 3, { '#': down ? '#10131c' : TINT[mark] }); else t(mark, x + 1, y - 3, down ? '#10131c' : '#fde047');
}
function keycap(x, y, w, down, name) { R(x, y, w, 13, down ? '#fffdf2' : '#8b93ab'); R(x + 1, y + 1, w - 2, 11, down ? '#e8b62c' : '#1b2030'); t(name, x + w / 2 + 0.5, y + 3, down ? '#10131c' : C.white); }
function pads(b, device, id) {
  const x0 = 116, x1 = 386, y1 = 166;
  if (device === 'keys') {
    keycap(x0 + 14, y1 - 28, 13, b.y < 0, 'W'); keycap(x0, y1 - 14, 13, b.x < 0, 'A'); keycap(x0 + 14, y1 - 14, 13, b.y > 0, 'S'); keycap(x0 + 28, y1 - 14, 13, b.x > 0, 'D');
    if (id === 'sprint') keycap(x1 - 40, y1 - 14, 38, b.sprint, 'SHIFT'); else if (id === 'tackle') keycap(x1 - 16, y1 - 14, 14, b.tackle, 'C'); else if (id === 'switch') keycap(x1 - 26, y1 - 14, 24, b.swap, 'TAB');
    else { keycap(x1 - 40, y1 - 14, 38, b.shoot, 'SPACE'); keycap(x1 - 40, y1 - 28, 18, b.skill, 'Q'); keycap(x1 - 20, y1 - 28, 18, b.pass, 'E'); }
    return;
  }
  const n = Math.hypot(b.x, b.y) || 1, far = b.sprint && device === 'touch' ? 17 : 9, sx = x0 + 22, sy = y1 - 20;
  RETRO.ellipse(g, sx, sy, 16, 16, b.sprint && device === 'touch' ? 'rgba(232,182,44,.55)' : 'rgba(16,19,28,.45)'); RETRO.ellipse(g, sx + b.x / n * far, sy + b.y / n * far, 7, 7, '#fffdf2');
  if (device === 'touch') { knob(x1 - 14, y1 - 14, 12, b.shoot || b.tackle, 'cross'); knob(x1 - 42, y1 - 11, 10, b.pass || b.swap, 'square'); knob(x1 - 27, y1 - 35, 9, b.skill, 'A'); return; }
  const cx = x1 - 26, cy = y1 - 26; knob(cx, cy + 15, 9, b.shoot || b.skill, 'cross'); knob(cx - 16, cy, 9, b.pass || b.skill, 'square'); knob(cx + 16, cy, 9, b.tackle, 'circle'); knob(cx, cy - 15, 9, b.swap, 'triangle');
  if (id === 'sprint') { R(cx - 52, y1 - 16, 22, 13, b.sprint ? '#e8b62c' : '#1b2030'); t('R2', cx - 40, y1 - 13, b.sprint ? '#10131c' : C.white); }
}
// ── FRONT PAGES: title, menu, club choice, match preview, result, pause ───────
const FRONT = new Set(['title', 'menu', 'clubs', 'restart', 'result', 'pause', 'controls', 'preview', 'friend', 'code', 'lobby', 'wait', 'gone']);
const PLACE = { hub: 'CLUB', squad: 'SQUAD', agents: 'MARKET', office: 'OFFICE', trials: 'TRIALS', queue: 'REPORT', menu: 'MENU', friend: 'BACK', title: 'TITLE', clubs: 'TEAMS', pause: 'PAUSE', player: 'PLAYER', welcome: 'CLUB', season: 'SEASON' };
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
    [['quick', 'QUICK MATCH', 'YOU V COMPUTER', () => go('clubs', { mode: 'quick', step: 0 })], ['two', 'PLAY A FRIEND', hooks.info().touch ? 'EACH ON YOUR|OWN PHONE' : 'ONLINE OR|SAME SCREEN', () => go('friend')], ['new', 'NEW CAREER', 'PICK A|DIFFERENT CLUB', () => go('clubs', { mode: 'career', step: 0 })], ['keys', 'CONTROLS', 'HOW TO PLAY', () => go('controls')]].forEach(([id, n, s, fn], i) => {
      const x = 10 + i * 96; btn(id, x, 128, 92, 62, '', fn); t(n, x + 46, 142, focus === id ? C.edge : C.white); s.split('|').forEach((l, k) => t(l, x + 46, 160 + k * 11, focus === id ? C.edge : C.dim)); });
    btn('back', 10, 204, 60, 28, '< TITLE', () => go('title', null, true)); btn('music', 298, 204, 92, 28, 'MUSIC: ' + (hooks.info().music ? 'ON' : 'OFF'), () => hooks.music()); if (!focus) focus = 'continue'; backTo = () => go('title', null, true);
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
      if (i === 0) { R(x + 8, 100, 108, 54, '#3d9a3a'); g.save(); g.beginPath(); g.rect(x + 8, 100, 108, 54); g.clip(); const f = lineup().find(p => p.grp === 'FWD'); RETRO.sprite(g, 'hero', RETRO.playerLook({ name: f.name, role: f.role, face: f.look, alt: f.alt, team: 'card' }, team().colors), 'kick_side', tick / 5, x + 46, 176); RETRO.drawBall(g, x + 92, 148, 0, tick / 8); g.restore(); }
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
    const { home, away, two, score, poss, shots } = arg, [a, b] = score; const me = arg.me ?? 0, online = arg.online; head('FULL TIME'); if (!online) steps(QUICK, 4);
    R(0, 40, W, 58, a === b ? '#8d7a1e' : (me ? b > a : a > b) || two ? '#1f9e4f' : '#a3322a'); crest(home, 44, 52, true); crest(away, 328, 52, true); RETRO.text(g, `${a} - ${b}`, 200, 50, '#fffdf2', { size: 3 }); t(a === b ? 'HONOURS EVEN' : online ? ((me ? b > a : a > b) ? 'YOU WIN' : 'YOUR FRIEND WINS') : `${ALL_TEAMS[a > b ? home : away].name} WIN`, 200, 84, '#ffe14a');
    box(60, 112, 280, 76, 'MATCH STATS'); [['POSSESSION', poss, '%'], ['SHOTS', shots, '']].forEach(([n, [l, r], u], i) => { const y = 126 + i * 28, f = l + r ? l / (l + r) : .5; t(n, 200, y, C.dim); t(l + u, 84, y + 1); t(r + u, 316, y + 1); R(104, y + 11, 192, 7, '#10131c'); R(105, y + 12, 190 * f, 5, ALL_TEAMS[home].colors.shirt); R(105 + 190 * f, y + 12, 190 * (1 - f), 5, ALL_TEAMS[away].colors.shirt); });
    if (online) { btn('menu', 10, 204, 92, 28, 'MAIN MENU', () => { hooks.friend.leave(); go('menu', null, true); }); btn('again', 236, 204, 154, 28, 'PLAY AGAIN >', () => go('lobby', {}, true), true); if (!focus) focus = 'again'; backTo = null; return; }
    btn('menu', 10, 204, 92, 28, 'MAIN MENU', () => go('menu', null, true)); btn('teams', 126, 204, 118, 28, 'CHANGE TEAMS', () => { go('menu', null, true); go('clubs', { mode: two ? 'two' : 'quick', step: 0 }); }); btn('again', 262, 204, 128, 28, 'REMATCH >', () => hooks.quick(home, away, two), true); if (!focus) focus = 'again'; backTo = null;
  },
  // ── A match over the internet
  friend() {
    const F = hooks.friend, on = F.available(), touch = hooks.info().touch; head('PLAY A FRIEND');
    box(10, 40, 380, 42); t(on ? 'EACH ON YOUR OWN PHONE OR COMPUTER, ANYWHERE.' : 'ONLINE MATCHES ARE NOT SWITCHED ON YET.', 200, 53, '#ffe14a'); t(on ? 'ONE STARTS THE MATCH AND SENDS THE OTHER A LINK.' : 'YOU CAN STILL SHARE ONE SCREEN.', 200, 66);
    btn('open', 10, 94, 186, 46, 'START A MATCH|GET A LINK TO SEND', on ? () => { F.open(); go('lobby', {}); } : null, true); btn('code', 204, 94, 186, 46, 'I HAVE A CODE|JOIN A FRIEND', on ? () => go('code', '') : null);
    btn('same', 10, 148, 380, 40, touch ? 'SAME SCREEN|NEEDS TWO GAMEPADS OR A KEYBOARD' : 'SAME SCREEN|ONE KEYBOARD OR GAMEPADS', () => go('clubs', { mode: 'two', step: 0 })); backBtn(); if (!focus) focus = on ? 'open' : 'same';
  },
  /** Reached by pressing the cowrie counter. Each code works once in a career. */
  gift() {
    const N = 10, add = d => { if (arg.length < N) arg += d; if (arg.length === N) focus = 'use'; }, del = () => { arg = arg.slice(0, -1); }; head('GIFT CODE');
    const use = async () => {
      if (!crypto.subtle) return toast('OPEN THE GAME FROM ITS HTTPS ADDRESS');
      const club = S, h = await giftHash(arg), n = GIFTS[h]; if (page !== 'gift' || S !== club) return;
      if (!n) { arg = ''; focus = ''; return toast('THAT CODE IS NOT RIGHT'); }
      if (S.gifts?.includes(h)) return toast('YOU HAVE USED THAT CODE');
      (S.gifts ??= []).push(h); addCowries(n); save(); back(); toast(`${n} COWRIES FOR YOU!`);
    };
    for (const d of typed) d === '<' ? del() : add(d);
    for (let i = 0; i < N; i++) { const x = 18 + (i % 5) * 34, y = 52 + (i / 5 | 0) * 42; frame(x, y, 28, 34, C.edge, i === arg.length ? C.gold : C.white); if (arg[i]) RETRO.text(g, arg[i], x + 15, y + 9, '#ffe14a', { size: 2 }); }
    t('EACH CODE WORKS ONCE', 101, 148, C.dim);
    [...'123456789<0'].forEach((k, i) => { const x = 206 + (i % 3) * 62, y = 38 + (i / 3 | 0) * 40; btn('n' + k, x, y, 58, 36, k === '<' ? 'DELETE' : k, k === '<' ? (arg ? del : null) : arg.length < N ? () => add(k) : null); });
    btn('use', 330, 158, 58, 36, 'USE', arg.length === N ? use : null, true); backBtn(); if (!focus) focus = 'n5'; if (typed.includes('<')) backTo = () => {};
  },
  code() {
    const add = d => { if (arg.length < 6) arg += d; if (arg.length === 6) focus = 'join'; }, del = () => { arg = arg.slice(0, -1); }, join = () => { hooks.friend.join(arg); go('lobby', {}); }; head('ENTER CODE');
    for (const d of typed) d === '<' ? del() : add(d);
    for (let i = 0; i < 6; i++) { const x = 22 + i * 27; frame(x, 62, 24, 34, C.edge, i === arg.length ? C.gold : C.white); if (arg[i]) RETRO.text(g, arg[i], x + 13, 71, '#ffe14a', { size: 2 }); }
    t('ASK YOUR FRIEND FOR', 102, 116); t('THE SIX NUMBERS', 102, 128); t('OR JUST OPEN THEIR LINK', 102, 148, C.dim);
    [...'123456789<0'].forEach((k, i) => { const x = 206 + (i % 3) * 62, y = 38 + (i / 3 | 0) * 40; btn('n' + k, x, y, 58, 36, k === '<' ? 'DELETE' : k, k === '<' ? (arg ? del : null) : arg.length < 6 ? () => add(k) : null); });
    btn('join', 330, 158, 58, 36, 'JOIN', arg.length === 6 ? join : null, true); backBtn(); if (!focus) focus = 'n5'; if (typed.includes('<')) backTo = () => {};   // backspace rubs out a digit here
  },
  lobby() {
    const F = hooks.friend, L = F.link, r = F.room, me = L.role === 'guest' ? 1 : 0, out = () => { F.leave(); L.error = ''; go('friend', null, true); trail = [['menu', null, 0]]; }, stage = L.error || !L.on ? 'off' : !L.code || !L.peer && me ? 'dial' : r.met ? 'pick' : 'wait'; head('PLAY A FRIEND');
    if (arg.stage !== stage) { arg.stage = stage; focus = ''; }   // never leave the highlight on LEAVE when the page changes
    if (L.error || !L.on) {
      const [a, b] = { code: ['NO MATCH WITH THAT CODE', 'CHECK THE NUMBERS, OR ASK FOR A NEW LINK'], taken: ['THAT MATCH IS FULL', 'TWO PLAYERS ARE ALREADY IN IT'], slow: ['TOO MANY WRONG CODES', 'WAIT A MINUTE, THEN TRY AGAIN'], full: ['ALL PITCHES ARE BUSY', 'TRY AGAIN IN A FEW MINUTES'],
        left: ['YOUR FRIEND LEFT', 'START A NEW MATCH TO PLAY AGAIN'], server: ['NO CONNECTION', 'CHECK YOUR INTERNET AND TRY AGAIN'] }[L.error] ?? ['THE CONNECTION WAS LOST', 'START A NEW MATCH TO PLAY AGAIN'];
      box(40, 70, 320, 70); RETRO.text(g, a, 200, 88, '#ffe14a'); t(b, 200, 112); btn('back', 126, 204, 148, 28, 'BACK', out, true); if (!focus) focus = 'back'; backTo = out; return;
    }
    backTo = out; const wait = '.'.repeat(1 + (tick / 20 | 0) % 3).padEnd(3);
    if (!L.code || !L.peer && me) { box(60, 74, 280, 60); RETRO.text(g, 'CONNECTING' + wait, 200, 92, '#ffe14a'); t(performance.now() - L.since > 5000 ? 'WAKING UP THE SERVER. THIS CAN TAKE A MINUTE.' : me ? 'LOOKING FOR YOUR FRIEND' : 'GETTING YOUR CODE', 200, 114); btn('back', 10, 204, 72, 28, '< LEAVE', out); if (!focus) focus = 'back'; return; }
    if (!r.met) {
      box(10, 40, 380, 94, 'YOUR MATCH CODE'); RETRO.text(g, L.code.slice(0, 3) + ' ' + L.code.slice(3), 200, 58, '#ffe14a', { size: 4 }); t(arg.told ?? 'SEND YOUR FRIEND THE LINK, OR READ THEM THE CODE', 200, 106); t('WAITING FOR YOUR FRIEND' + wait, 200, 120, C.dim);
      btn('share', 90, 146, 220, 42, hooks.info().touch ? 'SEND THE LINK' : 'COPY THE LINK', () => hooks.share(L.code, s => { arg.told = s === 'copied' ? 'LINK COPIED. PASTE IT IN A CHAT.' : 'TELL THEM THE CODE'; }), true);
      btn('back', 10, 204, 72, 28, '< LEAVE', out); if (!focus) focus = 'share'; return;
    }
    if (r.older) { box(30, 70, 340, 70); RETRO.text(g, 'DIFFERENT GAME VERSIONS', 200, 88, '#ffe14a'); t('BOTH OF YOU: CLOSE THE GAME AND OPEN IT AGAIN', 200, 112); btn('back', 10, 204, 72, 28, '< LEAVE', out); focus = 'back'; return; }
    [me, 1 - me].forEach((who, s) => {
      const x = s ? 206 : 10, i = r.picks[who], on = r.ready[who]; box(x, 40, 184, 116, s ? 'YOUR FRIEND' : 'YOU'); crest(i, x + 78, 50, true); t(ALL_TEAMS[i].name, x + 92, 90, s ? C.white : '#ffe14a');
      [['ATTACK', ATT], ['DEFENCE', DEF]].forEach(([n, f], k) => { t(n, x + 24, 104 + k * 13, C.white, 'l'); starRow(x + 128, 105 + k * 13, clubStars(i, f)); });
      R(x + 8, 134, 168, 15, on ? '#1f9e4f' : C.edge); t(on ? 'READY' : s ? 'CHOOSING' + wait : 'PICK YOUR TEAM', x + 92, 138, on ? C.white : C.dim);
      if (!s) { btn('prev', x + 8, 52, 44, 34, '<', on ? null : () => F.pick(-1)); btn('next', x + 132, 52, 44, 34, '>', on ? null : () => F.pick(1)); }
    });
    t(me ? 'YOU ARE THE BLUE RING AND ATTACK TO THE LEFT' : 'YOU ARE THE YELLOW RING AND ATTACK TO THE RIGHT', 200, 168); t(L.ping ? `CONNECTION: ${L.ping < 90 ? 'GREAT' : L.ping < 180 ? 'GOOD' : L.ping < 300 ? 'SLOW' : 'POOR'}${L.direct ? '' : ', THROUGH THE SERVER'}` : 'CHECKING THE CONNECTION' + wait, 200, 184, C.dim);
    btn('back', 10, 204, 72, 28, '< LEAVE', out); btn('ready', 236, 204, 154, 28, r.ready[me] ? 'WAIT, NOT READY' : 'READY >', () => F.ready(), !r.ready[me]); if (!focus) focus = 'ready';
  },
  wait() {
    const F = hooks.friend, r = F.room, m = hooks.info(), s = (F.now() - r.holdAt) / 1000; R(0, 40, W, 30, C.edge); RETRO.text(g, `${m.home} ${m.score[0]}-${m.score[1]} ${m.away}`, 200, 51, '#fffdf2'); backTo = null;
    if (r.hold !== 'lost') { head('GET READY'); RETRO.text(g, String(Math.max(1, 2 - (s | 0))), 200, 110, '#ffe14a', { size: 5 }); return; }
    head('CONNECTION LOST'); const late = (arg = { ...arg, t: (arg?.t ?? 0) + step }).t > hooks.giveUp * 60; box(40, 84, 320, 60); t('WAITING FOR YOUR FRIEND' + '.'.repeat(1 + (tick / 20 | 0) % 3).padEnd(3), 200, 100, '#ffe14a'); t('THE MATCH IS STOPPED AND GOES ON WHEN THEY ARE BACK', 200, 120);
    if (late) { if (F.link.role === 'host') btn('solo', 100, 154, 200, 28, 'PLAY ON V COMPUTER', () => hooks.solo(), true); btn('quit', 100, 188, 200, 28, 'LEAVE THE MATCH', () => hooks.quit()); if (!focus) focus = F.link.role === 'host' ? 'solo' : 'quit'; }
  },
  gone() {
    const m = hooks.info(); head('MATCH STOPPED'); R(0, 40, W, 30, C.edge); RETRO.text(g, `${m.home} ${m.score[0]}-${m.score[1]} ${m.away}`, 200, 51, '#fffdf2'); backTo = null;
    box(40, 84, 320, 50); t(arg.why === 'left' ? 'YOUR FRIEND LEFT THE MATCH' : 'THE CONNECTION WAS LOST', 200, 98, '#ffe14a'); t(arg.host ? 'THE COMPUTER CAN TAKE OVER THEIR TEAM' : 'IT WAS RUNNING ON THEIR PHONE, SO IT ENDS HERE', 200, 114);
    if (arg.host) btn('solo', 100, 146, 200, 30, 'PLAY ON V COMPUTER', () => hooks.solo(), true); btn('quit', 100, 182, 200, 30, 'MAIN MENU', () => hooks.quit()); if (!focus) focus = arg.host ? 'solo' : 'quit';
  },
  pause() {
    const m = hooks.info(); head(m.online && hooks.friend.room.by === 'them' ? 'FRIEND PAUSED' : 'PAUSED'); R(0, 40, W, 30, C.edge); RETRO.text(g, `${m.home} ${m.score[0]}-${m.score[1]} ${m.away}`, 200, 51, '#fffdf2');
    btn('resume', 120, 74, 160, 20, 'RESUME', () => hooks.resume(), true); btn('view', 120, 96, 160, 20, 'CAMERA: ' + m.view, () => hooks.view()); btn('replays', 120, 118, 160, 20, 'GOAL REPLAYS: ' + (m.replays ? 'ON' : 'OFF'), () => hooks.replays()); btn('music', 120, 140, 160, 20, 'MUSIC: ' + (m.music ? 'ON' : 'OFF'), () => hooks.music()); btn('keys', 120, 162, 160, 20, 'CONTROLS', () => go('controls'));
    btn('quit', 120, 184, 160, 20, sure === 'quit' ? (m.career ? 'SURE? YOU LOSE 3-0' : 'SURE?') : m.career ? 'FORFEIT MATCH' : 'QUIT TO MENU', () => { if (sure !== 'quit') sure = 'quit'; else { sure = ''; hooks.quit(); } });
    if (m.career) t('LEAVING NOW COUNTS AS A 3-0 DEFEAT', 200, 210, C.dim); if (m.online) t('EITHER OF YOU CAN START IT AGAIN', 200, 210, C.dim); if (!focus) focus = 'resume'; backTo = null;
  },
  controls() {
    const m = hooks.info(), device = m.using, touch = device === 'touch', tabs = [...Object.keys(LESSONS), 'CAMERA', 'BUTTONS']; head('CONTROLS'); backBtn(46);
    tabs.forEach((n, i) => btn('tab' + n, 59 + i * 55.5, 204, 53, 28, n, () => { lesson = { tab: n, id: '', t0: tick }; focus = 'tab' + n; }, lesson.tab === n));
    if (lesson.tab === 'BUTTONS') {
      const rows = touch ? [['MOVE', 'LEFT STICK'], ['SPRINT', 'PUSH STICK PAST ITS EDGE'], ['SHOOT', 'X BUTTON. HOLD FOR POWER'], ['TACKLE', 'X BUTTON'], ['PASS', 'SQUARE BUTTON'], ['SWITCH PLAYER', 'SQUARE BUTTON'], ['SKILL MOVE', 'A BUTTON'], ['PLACED SHOT', 'SHORT HOLD CLOSE TO GOAL'], ['CAMERA', 'CAMERA BUTTON'], ['PAUSE', 'OPTIONS']]
        : [['MOVE', 'WASD', 'LEFT STICK'], ['SPRINT', 'SHIFT', 'R2'], ['SHOOT', 'HOLD SPACE', 'HOLD X'], ['PASS', 'E', 'SQUARE'], ['SKILL MOVE', 'Q', 'SQUARE + X'], ['TACKLE', 'C', 'CIRCLE'], ['SWITCH PLAYER', 'TAB', 'TRIANGLE'], ['PLACED SHOT', 'SHORT HOLD', 'NEAR GOAL'], ['CAMERA', 'V', 'R3'], ['FULL SCREEN', 'F', '-'], ['PAUSE', 'ESC', 'OPTIONS']];
      box(30, 40, 340, 154); const mine = device === 'pad' ? 2 : 1; if (touch) t('ON SCREEN', 160, 50, '#ffe14a', 'l'); else { ['KEYBOARD', 'GAMEPAD'].forEach((n, i) => t(n, 160 + i * 110, 50, i + 1 === mine ? '#ffe14a' : C.dim, 'l')); }
      rows.forEach((r, i) => r.forEach((c, k) => t(c, [44, 160, 270][k], 65 + i * 11.6, k === mine ? C.white : C.dim, 'l'))); if (!focus) focus = 'tabBUTTONS'; return;
    }
    const cam = lesson.tab === 'CAMERA', list = cam ? CAMERAS.map(([n, a, b]) => [n, n, a, b, n]) : LESSONS[lesson.tab], high = cam ? 36 : 29;
    if (!focus) focus = 'l' + (list.some(l => l[0] === lesson.id) ? lesson.id : cam ? m.view : list[0][0]);
    const want = focus[0] === 'l' && list.find(l => 'l' + l[0] === focus)?.[0]; if (want && want !== lesson.id) { lesson.id = want; if (!cam) lesson.t0 = tick; }
    const L = list.find(l => l[0] === lesson.id) ?? list[0], used = cam && m.view === L[0];
    list.forEach(([id, n], i) => btn('l' + id, 10, 38 + i * (high + 3), 96, high, cam && m.view === id ? n + '|IN USE' : n, () => { if (cam) hooks.setView(id); else lesson.t0 = tick; }, id === L[0]));
    frame(112, 38, 278, 132, '#10131c'); const c = clip(cam ? 'camera' : L[0]);
    if (c) { const age = tick - lesson.t0, M = frameOf(c, age); M.star = L[0] === 'fire'; film = { M, cast: c.men, x: 114, y: 40, w: 274, h: 128, see: L[4], over: cam ? null : () => pads(buttons(c, age), device, L[0]) }; } else t('LOADING...', 251, 101, C.dim);
    t(say(L[2], device), 251, 177, '#ffe14a'); t(cam && !used ? (touch ? 'TAP IT TO USE IT' : 'PRESS IT TO USE IT') : L[3], 251, 190, C.white);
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
  typed = mi.typed ?? []; tick += dt; step = dt; hits = []; backTo = trail.length ? back : null; g.imageSmoothingEnabled = false; R(0, 0, W, H, C.bg);
  for (let y = 0; y < H; y += 24) for (let x = (y / 24 & 1) * 24 - 48 * Math.ceil(side / 48); x < W + side; x += 48) R(x, y, 24, 24, '#0b7f48');
  film = null;
  if (scene) drawMoment(); else { const was = page + arg; PAGES[page](); if (page + arg !== was) return draw(cx, sw, sh, {}, 0); }
  drawPops();
  if (note && tick < note.until) { const w = note.m.length * 6 + 18; frame(200 - w / 2, 4, w, 20, '#10131c', C.gold); t(note.m, 200, 11, '#ffe14a'); }
  view = { k, x: Math.round((sw - W * k) / 2), y: Math.round((sh - H * k) / 2) };
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = 1; cx.imageSmoothingEnabled = false; cx.fillStyle = C.bg; cx.fillRect(0, 0, sw, sh); cx.drawImage(cvs, view.x - side * k, view.y, cvs.width * k, H * k);
  if (film) {   // painted straight on the screen, so it is as sharp as the match
    const f = film, page = g; hooks.film(f.M, f.cast, view.x + f.x * k, view.y + f.y * k, f.w * k, f.h * k, f.see, k);
    if (f.over) { g = cx; cx.setTransform(k, 0, 0, k, view.x, view.y); try { f.over(); } finally { g = page; cx.setTransform(1, 0, 0, 1, 0, 0); } }
  }
  let run = null; const at = pointer && hits.find(h => pointer.x >= h.x && pointer.x < h.x + h.w && pointer.y >= h.y && pointer.y < h.y + h.h);
  if (pointer) { if (at) focus = at.id; if (pointer.down && at) run = at.fn; pointer = null; }
  const cur = hits.find(h => h.id === focus), dir = mi.left ? [-1, 0] : mi.right ? [1, 0] : mi.up ? [0, -1] : mi.down ? [0, 1] : null;
  if (dir) {
    const mid = h => [h.x + h.w / 2, h.y + h.h / 2]; let best = cur ? null : hits.find(h => h.id !== 'cow'), score = 1e9;
    if (cur) for (const h of hits) if (h.id !== 'cow') { const [a, b] = mid(cur), [c, d] = mid(h), along = (c - a) * dir[0] + (d - b) * dir[1], off = Math.abs((c - a) * dir[1]) + Math.abs((d - b) * dir[0]); if (along > 3 && off <= along * 2.2 && along + off * 2.5 < score) { score = along + off * 2.5; best = h; } }
    if (best) { focus = best.id; sure = ''; }
  } else if (!run && mi.confirm && cur) run = cur.fn; else if (!run && mi.back && backTo) run = backTo;
  if (run) { hooks.tap?.(); run(); }
}

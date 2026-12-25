// What makes a player himself: how he runs (art/blender/styles.py) and the shot he always goes for.
// Everyone is born with both, and his build comes with the way he runs. They only show once he is good enough (isStar).
export const STYLES = {
  dart:     { build: 0, name: 'THE DART',      say: 'LOW, QUICK FEET, ARMS OUT' },
  power:    { build: 2, name: 'THE MACHINE',   say: 'HUGE STRIDES, CHEST UP' },
  spring:   { build: 2, name: 'THE SPRING',    say: 'KNEES AND ELBOWS, ALWAYS BOUNDING' },
  bull:     { build: 1, name: 'THE BULL',      say: 'HEAD DOWN, ELBOWS OUT' },
  waltz:    { build: 0, name: 'THE DANCER',    say: 'UPRIGHT, NEVER IN A HURRY' },
  maestro:  { build: 0, name: 'THE MAESTRO',   say: 'TINY TOUCHES, CLOSE TO THE GROUND' },
  stroller: { build: 2, name: 'THE LAMP POST', say: 'LONG LEGS, HEAD ALWAYS UP' },
  colossus: { build: 2, name: 'THE BOSS',      say: 'CHEST OUT, SHOULDERS BACK' },
  beast:    { build: 1, name: 'THE MADMAN',    say: 'KNEES TO HIS CHEST' },
  raider:   { build: 1, name: 'THE EXPRESS',   say: 'A SPRINTER UP THE WING' },
};
const BY_ROLE = {
  lw: ['dart', 'dart', 'maestro', 'raider'], rw: ['dart', 'maestro', 'raider', 'dart'], st: ['power', 'spring', 'bull'],
  cm: ['stroller', 'waltz', 'maestro', 'bull'], lcm: ['waltz', 'maestro', 'bull', 'stroller'], rcm: ['maestro', 'waltz', 'stroller', 'bull'],
  cb: ['colossus', 'beast', 'colossus'], lb: ['raider', 'raider', 'dart', 'beast'], rb: ['raider', 'beast', 'raider', 'dart'],
};
const KNOWN = { VICTOR: 'spring', MOSES: 'dart' };
// The shot he goes for whenever there is a real choice (technique in index.html).
export const SHOTS_OF = { dip: 'DIPPER', blast: 'THUNDERBOLT', curl: 'CURLER', knuckle: 'KNUCKLEBALL', skim: 'DAISY CUTTER', trivela: 'OUTSIDE FOOT', placed: 'PASS INTO THE NET' };
const SHOT_BY_STYLE = {
  dart: ['curl', 'skim', 'trivela'], power: ['skim', 'dip', 'blast'], spring: ['dip', 'blast', 'knuckle'], bull: ['dip', 'curl', 'skim'], waltz: ['placed', 'curl', 'placed'],
  maestro: ['curl', 'curl', 'placed'], stroller: ['placed', 'dip', 'curl'], colossus: ['knuckle', 'dip', 'blast'], beast: ['blast', 'knuckle'], raider: ['skim', 'blast', 'trivela'],
};
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
const roleOf = p => p.natural ?? p.role;
/** The way he runs. null for keepers, referees and the like. */
export function styleOf(p) {
  const list = BY_ROLE[roleOf(p)]; if (!list) return null;
  const name = String(p.name).toUpperCase(), known = KNOWN[name]; return known && list.includes(known) ? known : list[hash('run' + name) % list.length];
}
export function shotOf(p) { const list = SHOT_BY_STYLE[styleOf(p)]; return list ? list[hash('shot' + String(p.name).toUpperCase()) % list.length] : null; }
const GOOD = new Set(['TIRELESS', 'UNBREAKABLE', 'TEAM MAN', 'QUICK LEARNER', 'LOYAL']);
/** Strong, or on the way to being it, or strong enough with the right character. s and pot are star ratings. */
export const isStar = (s, pot = 0, trait = '') => s >= 3.5 || pot >= 4 || s >= 3 && GOOD.has(trait);

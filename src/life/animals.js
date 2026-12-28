// Animals: hatched from eggs, collected, displayed, traded, entered in shows, and taken along as a companion.
// Every trait comes from the egg's own seed, which is fixed when the auction lot is written. Nothing is rolled at purchase or at hatching.
// There is no breeding, no bloodline and no income here.
import { rng } from '../core/math.js';
import { SPECIES, SID, CATN } from './species.js';
import { EGGS, EGGID } from './eggs.js';
import { ABILITIES, SIZES, strength } from './abilities.js';
export { SPECIES, SID, CATN, EGGS, EGGID, SIZES };
/** Eight rarities. The ninth exists only on a few animals hatched before version 3.2, which keep it. */
export const TIERS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythical', 'Divine', 'Transcendent', 'Primordial'];
export const TCOL = ['#b9c4d2', '#6fd6a0', '#5fb2ff', '#c08bff', '#ffc65c', '#ff8fb8', '#fff0b8', '#8ff2ff', '#ff9a5c'];
export const TVAL = [1, 1.35, 1.9, 2.8, 4.2, 6.5, 9.5, 14, 14], ZVAL = [0.92, 1, 1.08, 1.22, 1.5, 1.9];
/** Model scale of each size, and how common each size is before a species' own limits */
export const ZSCALE = [0.72, 0.87, 1, 1.15, 1.34, 1.56], ZW = [12, 34, 30, 16, 6, 2];
/** t: colour. f: value. g: glow. no: mutations it cannot share a body with. */
export const MUT = {
  Golden: { t: [1.35, 1.05, 0.45], f: 1.8, w: 14, m: 0.75, r: 0.22, no: ['Shadow', 'Void'], fx: [1, 0.8, 0.3], note: 'Coat of beaten gold.' }, Crystal: { t: [0.8, 1.1, 1.3], f: 1.9, w: 13, m: 0.1, r: 0.06, no: ['Shadow'], fx: [0.7, 0.95, 1], note: 'Clear, hard and bright.' }, Frost: { t: [0.72, 0.98, 1.3], f: 1.6, w: 16, m: 0, r: 0.3, no: ['Radiant'], fx: [0.8, 0.95, 1], note: 'Breath shows, even in summer.' },
  Shadow: { t: [0.34, 0.32, 0.42], f: 1.7, w: 15, m: 0, r: 0.8, no: ['Golden', 'Crystal', 'Radiant'], fx: [0.35, 0.2, 0.5], note: 'Light bends away from it.' }, Radiant: { t: [1.3, 1.25, 1.1], f: 2, w: 11, g: 0.4, m: 0.1, r: 0.4, no: ['Shadow', 'Void', 'Frost'], fx: [1, 0.95, 0.7], note: 'Glows softly from inside.' }, Celestial: { t: [0.8, 0.75, 1.35], f: 2.6, w: 7, g: 0.35, m: 0.2, r: 0.3, no: ['Void'], fx: [0.75, 0.7, 1], note: 'Small stars drift in its coat.' },
  Void: { t: [0.42, 0.26, 0.62], f: 2.8, w: 5, g: 0.25, m: 0, r: 0.5, no: ['Golden', 'Radiant', 'Celestial'], fx: [0.6, 0.2, 1], note: 'Its outline is a little too deep.' }, Ancient: { t: [0.9, 0.82, 0.6], f: 2.2, w: 9, m: 0, r: 0.9, no: [], fx: [0.8, 0.75, 0.45], note: 'Weathered like a carving.' }, Colossal: { t: [1, 1, 1], f: 2, w: 10, no: [], fx: [1, 1, 1], note: 'One size larger than it should be.' },
};
export const MAXMUT = 2, MAXPETS = 60, MAXNEST = 3;
export const MOODS = { Curious: 'Looks into every bag you carry.', Bold: 'Walks ahead of you, never behind.', Gentle: 'Rests its head on your hand.', Playful: 'Thinks your shoelaces are a game.', Proud: 'Waits to be admired, then allows it.', Shy: 'Hides behind you when strangers wave.', Lazy: 'Has found the warmest tile on every floor.', Loyal: 'Knows your footsteps from the lift.' };
const FROM = ['a rooftop nest above the old harbour', 'a warm crate with no return address', 'a mountain glasshouse', 'a lighthouse keeper’s kitchen', 'a travelling menagerie that closed for good', 'the hollow of a very old tree'];
export const GAPS = ['Baby', 'Young', 'Adult'];
const pick = (r, L) => { let t = r() * L.reduce((a, x) => a + x[1], 0); for (const x of L) if ((t -= x[1]) < 0) return x[0]; return L[L.length - 1][0]; };
// ---------- what is possible, and how likely. The odds shown to players come from these same functions.
/** Species of an egg that can have this rarity */
export const eligible = (egg, tier) => Object.entries(EGGS[egg].pool).filter(([sp]) => SPECIES[sp].t[0] <= tier && SPECIES[sp].t[1] >= tier);
/** Exact chance of each species in an egg, in percent */
export function speciesOdds(egg) { const o = {}; EGGS[egg].rar.forEach((p, t) => { const L = eligible(egg, t), n = L.reduce((a, x) => a + x[1], 0); for (const [sp, w] of L) o[sp] = (o[sp] || 0) + p * w / n; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); }
/** Sizes of a species as [index, percent], within its own limits. big leans toward the larger ones. */
export function sizeOdds(sp, big = 0) { const [a, b] = SPECIES[sp].z, L = ZW.map((w, i) => [i, i < a || i > b ? 0 : w * (1 + big * Math.max(0, i - 2) * 1.6)]).filter((x) => x[1]), n = L.reduce((s, x) => s + x[1], 0); return L.map(([i, w]) => [i, w / n * 100]); }
export const canMutate = (sp, m, size) => { const S = SPECIES[sp]; return !(S.hot && m === 'Frost') && !(m === 'Colossal' && (size < 2 || S.z[1] < 3)); };
export const mutOdds = (egg, sp, size) => { const L = Object.keys(MUT).filter((m) => canMutate(sp, m, size)).map((m) => [m, MUT[m].w * (EGGS[egg].mw[m] || 1)]), n = L.reduce((a, x) => a + x[1], 0); return L.map(([m, w]) => [m, w / n * 100]); };
/** Percent chance of 0, 1, 2 and 3 abilities. Three stay uncommon at every rarity. */
export const abilityOdds = (tier, plus = 0) => { const k = Math.min(1, tier / 7) + plus * 0.15, three = 3 + 12 * k, two = 20 + 24 * k, none = Math.max(4, 26 - 22 * k); return [none, 100 - none - two - three, two, three]; };
// ---------- generation
export const seedOf = (egg, seed) => `n1.${egg}.${seed}`.slice(0, 60);
/** The animal inside an egg. Order: rarity, species, size, mutations, ability count, abilities, looks. */
export function generate(egg, seed) {
  seed = String(seed).slice(0, 56 - egg.length); const r = rng('n1' + egg + seed), E = EGGS[egg], tier = pick(r, E.rar.map((p, i) => [i, p])), sp = pick(r, eligible(egg, tier)), S = SPECIES[sp]; let sz = pick(r, sizeOdds(sp, E.big)); const muts = [];
  if (r() * 100 < E.mut) { muts.push(pick(r, mutOdds(egg, sp, sz))); if (r() < 0.14) { const L = mutOdds(egg, sp, sz).filter(([m]) => m !== muts[0] && !MUT[muts[0]].no.includes(m)); if (L.length) muts.push(pick(r, L)); } } if (muts.includes('Colossal')) sz = Math.min(5, sz + 1);
  const n = pick(r, abilityOdds(tier, E.ab).map((p, i) => [i, p])), ab = abilitiesOf(r, sp, n);
  return { sp, seed: seedOf(egg, seed), egg, tier, sz, muts, mut: muts[0] || '', ab, mood: r.pick(Object.keys(MOODS)), size: Math.round(ZSCALE[sz] * r.range(0.96, 1.04) * 1000) / 1000, hue: Math.round(r.range(-6, 6)) / 100, from: S.from };
}
/** n different abilities from the species' own pool. Its three signature abilities come first in line. */
function abilitiesOf(r, sp, n) { const L = SPECIES[sp].pool.map((a, i) => [a, i < 3 ? 3 : a === 'trans' ? 0.6 : 1]), out = []; while (out.length < n && L.length) { const a = pick(r, L); out.push(a); L.splice(L.findIndex((x) => x[0] === a), 1); } return out; }
// ---------- animals and eggs from before version 3.2 keep their species, colours, size, rarity and price
const OLD = { eggrabbit: [0, 620], eggfox: [1, 1050], eggbird: [2, 1300], eggwolf: [2, 2600], eggdeer: [3, 5200], egglynx: [3, 6100], eggphoenix: [4, 15500], eggfrost: [5, 14500], eggancient: [6, 22000], eggceleste: [7, 26000] };
function legacy(sp, seed) { const r = rng('pet' + seed), T = OLD[sp][0]; const mood = r.pick(Object.keys(MOODS)), mk = Object.keys(MUT), mut = r() < 0.13 ? r.pick(mk) : '', size = r.range(0.86, 1.16) * (mut === 'Colossal' ? 1.35 : 1), from = r.pick(FROM), tier = Math.min(8, T + (mut === 'Ancient' && T >= 6 ? 8 : mut ? 1 : 0)), q = rng('ab' + seed); return { sp, seed, egg: '', old: true, mood, mut, muts: mut ? [mut] : [], size, sz: size > 1.25 ? 5 : size > 1.06 ? 3 : size < 0.94 ? 1 : 2, from, tier, hue: 0, ab: abilitiesOf(q, sp, pick(q, abilityOdds(Math.min(7, tier)).map((p, i) => [i, p]))) }; }
export const OLDEGG = Object.keys(OLD);
/** An egg on a shelf or in a nest. Eggs bought before 3.2 were sold with a known species, and still hatch exactly that. */
export const inside = (egg, seed) => String(seed).startsWith('old:') ? legacy(egg, seed.slice(4)) : generate(egg, seed);
/** Everything about an animal, read back from its seed. A save or a trade can name a species, but only the seed decides. Null if there is no such animal. */
export function petOf(sp, seed) { seed = String(seed); if (seed.startsWith('n1.')) { const [, egg, ...rest] = seed.split('.'); if (!EGGS[egg] || !rest.length) return null; const p = generate(egg, rest.join('.')); return p.sp === sp ? p : null; } return OLD[sp] ? legacy(sp, seed) : null; }
// ---------- describing
/** What the hatchery's scanner can tell before hatching: useful, never complete, and never false */
export function scanEgg(egg, seed) {
  const p = inside(egg, seed), r = rng('scan' + seed), S = SPECIES[p.sp]; const sign = p.mut ? r() < 0.75 : r() < 0.12, lo = Math.max(0, p.tier - (r() < 0.5 ? 1 : 2)), hi = Math.min(8, Math.max(lo + 2, p.tier));
  return { old: !!p.old, size: p.sz >= 3 ? 'Larger than usual' : p.sz <= 1 ? 'Smaller than usual' : 'Average size', sign: sign ? 'Unusual colour traces in the shell. It may be nothing.' : 'No unusual traces found.', group: p.old ? `A ${S.name}, as sold` : `Heartbeat of a ${CATN[S.cat].toLowerCase()} species`, rare: `Between ${TIERS[lo]} and ${TIERS[hi]}`, spark: p.ab.length > 1 ? 'Strong inner spark' : p.ab.length ? 'Faint inner spark' : r() < 0.3 ? 'Faint inner spark' : 'No inner spark felt', mood: 'Species and personality stay unknown until it hatches.' };
}
/** Nights in the hotel until it hatches */
export const nightsOf = (id) => EGGS[id]?.nights || 1;
export const age = (p, day) => Math.max(0, day - p.born), stage = (p, day) => age(p, day) < 2 ? 0 : age(p, day) < 6 ? 1 : 2;
/** Mutations go in front of the name, unless the species is already called that */
export const petName = (p) => { const n = SPECIES[p.sp].name, L = p.muts || (p.mut ? [p.mut] : []), a = L.filter((m) => !n.includes(m)), b = L.filter((m) => n.includes(m)); return `${a.length ? a.join(' ') + ' ' : ''}${n}${b.length ? `, ${b[0]} mutation` : ''}`; };
/** How strong its abilities are, 0 to 1 of what their limits allow */
export const abilityPower = (p) => p.ab.length ? p.ab.reduce((a, id) => a + strength(p, id).v / ABILITIES[id].cap, 0) / p.ab.length : 0;
const mutVal = (p) => p.muts.reduce((a, m, i) => a * (i ? Math.sqrt(MUT[m].f) : MUT[m].f), 1);
/** Species, rarity, size, mutations, abilities and care, in that order of weight */
export const petValue = (p) => { const care = 0.82 + (p.bond || 0) * 0.0012, ab = 1 + p.ab.length * 0.05 + abilityPower(p) * 0.12; return Math.round(p.old ? OLD[p.sp][1] * (MUT[p.mut]?.f || 1) * care : SPECIES[p.sp].v * TVAL[p.tier] * ZVAL[p.sz] * mutVal(p) * ab * care); };
/** What goes into the estimate, for the profile screen */
export const priceParts = (p) => p.old ? [['Species, first series', OLD[p.sp][1]], ['Mutation', MUT[p.mut]?.f || 1], ['Care', 0.82 + p.bond * 0.0012]] : [['Species', SPECIES[p.sp].v], ['Rarity', TVAL[p.tier]], ['Size', ZVAL[p.sz]], ['Mutations', Math.round(mutVal(p) * 100) / 100], ['Abilities', Math.round((1 + p.ab.length * 0.05 + abilityPower(p) * 0.12) * 100) / 100], ['Care', Math.round((0.82 + p.bond * 0.0012) * 100) / 100]];
export const CARE = { pet: ['Pet it', 4], play: ['Play', 6], treat: ['Give a treat', 9] };
/** Average value of what an egg holds, used to price the eggs */
export function eggWorth(egg, n = 4000) { let v = 0; for (let i = 0; i < n; i++) v += petValue({ ...generate(egg, 'w' + i), bond: 5 }); return v / n; }

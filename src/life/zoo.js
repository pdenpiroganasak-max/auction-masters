// Animal market and Animal Championship. Pure rules over the save, no graphics.
// Everything is paid in VC earned in the game. Prices are estimates; nothing here pays an animal for existing.
import { rng } from '../core/math.js';
import { SPECIES, CATN, EGGID, EGGS, TIERS, SIZES, MUT, generate, petValue, petOf, seedOf, abilityPower, petName, MAXPETS } from './animals.js';
import { ABILITIES, strength } from './abilities.js';
export const FEE = 0.05;
const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** What the house pays above or below the estimate for a group of species on one day, 0.88 to 1.14. Public, the same for everyone. */
export const wanted = (cat, t) => 0.88 + rng('zoo' + cat + dayKey(t))() * 0.26;
// ---------- championship. Every judge's sheet adds up to 100 and is shown before entering.
const spec = (p) => SPECIES[p.sp], pts = (x, max) => Math.round(Math.max(0, Math.min(1, x)) * max);
const calls = (q) => q.length ? q.reduce((a, b) => a + b, 0) / q.length : 0;
export const FORMATS = {
  look: { name: 'Appearance', note: 'Coat, colour and calm. The original show.', need: () => '', sheet: [['Presentation', 60, (p, q) => calls(q)], ['Grooming', 20, (p) => p.groom ? 1 : 0.3], ['Bond', 20, (p) => p.bond / 100]] },
  rarity: { name: 'Rarity Showcase', note: 'How seldom an animal like this is seen.', need: () => '', sheet: [['Rarity', 45, (p) => (Math.min(7, p.tier) + 1) / 8], ['Presentation', 40, (p, q) => calls(q)], ['Bond', 15, (p) => p.bond / 100]] },
  size: { name: 'Size Showcase', note: 'Largest or smallest for its species. The middle scores least.', need: () => '', sheet: [['Extreme for its species', 45, (p) => { const [a, b] = spec(p).z, m = (a + b) / 2; return 0.25 + 0.75 * Math.min(1, Math.abs(p.sz - m) / Math.max(0.5, b - m)); }], ['Presentation', 40, (p, q) => calls(q)], ['Grooming', 15, (p) => p.groom ? 1 : 0.3]] },
  mutation: { name: 'Mutation Showcase', note: 'For animals with at least one mutation.', need: (p) => p.muts.length ? '' : 'Needs a mutation', sheet: [['Mutation', 45, (p) => Math.min(1, p.muts.reduce((a, m) => a + 0.45 + (16 - MUT[m].w) / 16 * 0.4, 0))], ['Presentation', 40, (p, q) => calls(q)], ['Bond', 15, (p) => p.bond / 100]] },
  ability: { name: 'Ability Demonstration', note: 'For animals with an ability. Control counts for more than power.', need: (p) => p.ab.length ? '' : 'Needs an ability', sheet: [['Control', 60, (p, q) => calls(q)], ['Strength of the ability', 25, (p) => abilityPower(p)], ['Bond', 15, (p) => p.bond / 100]] },
  perform: { name: 'Companion Performance', note: 'Trust and timing. Rarity counts for nothing.', need: (p) => p.bond >= 20 ? '' : 'Needs a bond of 20', sheet: [['Timing', 55, (p, q) => calls(q)], ['Bond', 35, (p) => p.bond / 100], ['Grooming', 10, (p) => p.groom ? 1 : 0.3]] },
  cup: { name: 'Tournament', note: 'Three rounds, one rival at a time. Lose once and you are out.', need: () => '', sheet: [['Presentation', 60, (p, q) => calls(q)], ['Grooming', 20, (p) => p.groom ? 1 : 0.3], ['Bond', 20, (p) => p.bond / 100]] },
};
/** Animals meet rivals of their own class, so a Common animal never faces a Divine one */
export const CLASSES = [['Open class', 'Common to Rare'], ['Master class', 'Epic and Legendary'], ['Grand class', 'Mythical and above']];
export const classOf = (p) => p.tier < 3 ? 0 : p.tier < 5 ? 1 : 2;
const FOES = [['Lucky Lou', 'Pancake'], ['Madame Curio', 'Duchess'], ['Penny Wise', 'Receipt'], ['The Showman', 'Encore'], ['Collector Zero', 'Unit One']];
export class Zoo {
  constructor(house) { this.h = house; }
  get s() { return this.h.s; }
  get day() { return dayKey(this.h.now()); }
  // ---------- animal dealer
  /** Four animals a day. Each one came from a real egg with a fixed seed, like any other. */
  stock() { const d = this.day; if (this.key !== d) { this.key = d; this.list = [0, 1, 2, 3].map((i) => { const r = rng('dl' + d + i), egg = r.pick(EGGID.filter((e) => i < 3 ? EGGS[e].rar[0] + EGGS[e].rar[1] > 15 : EGGS[e].rar[0] === 0 && EGGS[e].rar[4] < 45)), seed = `dl${d}${i}`, p = { ...generate(egg, seed), bond: 5 }; return { i, egg, p, ask: Math.round(petValue(p) * r.range(1.18, 1.34) / 10) * 10 }; }); } const got = this.s.zoo.d === d ? this.s.zoo.got : []; return this.list.map((x) => ({ ...x, sold: got.includes(x.i) })); }
  buy(i) { const s = this.s, x = this.stock()[i]; if (!x || x.sold) return { err: 'That one has already found a home' }; if (s.pets.length >= MAXPETS) return { err: `You already care for ${MAXPETS} animals` }; if (s.pets.some((p) => p.seed === x.p.seed)) return { err: 'You already have this animal' }; if (!this.h.pay(x.ask, `Animal dealer: ${petName(x.p)}`)) return { err: 'You cannot cover that' }; if (s.zoo.d !== this.day) { s.zoo.d = this.day; s.zoo.got = []; } s.zoo.got.push(i); const p = this.add(x.p, x.ask, `Bought from the Animal Dealer, ${this.when()}`); this.h.st.save(); return { p }; }
  when() { return `day ${this.s.cal.day}`; }
  /** The one place where a new animal enters a collection */
  add(p, paid, how) { const s = this.s, a = { ...petOf(p.sp, p.seed), u: s.uid++, name: SPECIES[p.sp].name.slice(0, 16), born: s.cal.day, bond: 5, groom: false, did: [], paid, best: 0, fav: false, lock: false, hist: [how] }; s.pets.unshift(a); if (!s.zoo.seen.includes(a.sp)) s.zoo.seen.push(a.sp); return a; }
  /** The dealer always buys, for less than a collector would pay */
  quote(p) { const v = petValue(p), w = wanted(SPECIES[p.sp].cat, this.h.now()), gross = Math.round(v * 0.72 * w), fee = Math.round(gross * FEE); return { v, w, gross, fee, net: gross - fee }; }
  sell(u) { const s = this.s, p = s.pets.find((x) => x.u === u); if (!p) return { err: 'It is not here' }; if (p.lock) return { err: 'It is locked. Unlock it first' }; const q = this.quote(p); s.pets = s.pets.filter((x) => x !== p); if (s.buddy === u) s.buddy = 0; s.tag = `${p.name} sold to the Animal Dealer`; s.wallet += q.net; this.note(p, q.net, 'Dealer'); this.h.st.save(); return { ...q, p }; }
  note(p, vc, who) { const s = this.s; s.zoo.log.unshift({ sp: p.sp, t: p.tier, m: p.muts.join(' '), v: vc, w: String(who).slice(0, 24), d: Math.round(this.h.now()) }); s.zoo.log.length = Math.min(40, s.zoo.log.length); }
  /** House demand for one group over the last days: calculated, not recorded sales */
  trend(cat, n = 14) { const t = this.h.now(); return Array.from({ length: n }, (_, i) => wanted(cat, t - (n - 1 - i) * 864e5)); }
  // ---------- championship
  week() { return Math.floor((this.h.now() / 864e5 + 3) / 7); }
  sync() { const c = this.s.zoo.cup, w = this.week(); if (c.w !== w) { c.w = w; c.pts = 0; c.by = {}; } return c; }
  score(f, p, q) { const L = FORMATS[f].sheet.map(([n, max, fn]) => [n, max, pts(fn(p, q), max)]), b = f !== 'cup' && p.ab.includes('blessing') ? Math.round(strength(p, 'blessing').v) : 0; if (b) L.push(['Champion’s Blessing', b, b]); return { L, sum: Math.min(100, L.reduce((a, x) => a + x[2], 0)) }; }
  /** The other entrants. Fixed for the day, the format and the class; they are computer players and named as such on screen. */
  field(f, cls) { const r = rng('show' + this.day + f + cls), k = [0, 4, 7][cls]; return FOES.map(([who, pet]) => ({ who, pet, pts: Math.min(97, Math.round(r.range(46, 86) + k)) })).sort((a, b) => b.pts - a.pts); }
  enter(f, u, q) {
    const s = this.s, p = s.pets.find((x) => x.u === u), F = FORMATS[f]; if (!p || !F) return { err: 'It is not here' }; const e = F.need(p); if (e) return { err: e }; const c = this.sync(), S = this.score(f, p, q), G = this.field(f, classOf(p)), first = s.showDay !== this.day; let place, rounds = null;
    if (f === 'cup') { rounds = []; const foes = [G[4], G[2], G[0]]; place = 1; for (let i = 0; i < 3; i++) { const mine = Math.min(100, Math.round(S.sum * (0.9 + 0.1 * (q[i] || 0)))), win = mine >= foes[i].pts; rounds.push({ foe: foes[i], mine, win }); if (!win) { place = [5, 3, 2][i]; break; } } } else place = G.filter((x) => x.pts > S.sum).length + 1; // a tie goes to the player's animal only when nobody scored more
    const vc = first ? [0, 260, 140, 80][place] || 0 : 0, up = [0, 10, 6, 4, 2, 1, 1][place] || 1, better = up > (c.by[f] || 0); if (better) { c.pts += up - (c.by[f] || 0); c.by[f] = up; } s.showDay = this.day; s.tag = `Animal Championship: ${F.name}`; s.wallet += vc; if (place === 1) { if (!s.badges.includes('show')) s.badges.push('show'); if (!s.zoo.won.includes(f)) s.zoo.won.push(f); } p.groom = false; p.bond = Math.min(100, p.bond + 3); p.best = Math.max(p.best || 0, S.sum); s.zoo.shows.unshift({ f, n: p.name.slice(0, 16), sp: p.sp, p: S.sum, pl: place, d: s.cal.day }); s.zoo.shows.length = Math.min(30, s.zoo.shows.length); this.h.st.save(); return { ...S, place, vc, first, field: G, rounds, up: better ? up : 0 };
  }
  /** Weekly table. The six others are computer players with scores fixed for the week. */
  table() { const c = this.sync(), r = rng('zt' + c.w); return [...FOES.map(([w]) => ({ n: w, v: r.int(8, 52) })), { n: this.s.name, v: c.pts, you: true }].sort((a, b) => b.v - a.v); }
}
// ---------- collection goals: badges and one look, nothing that pays
export const ZGOALS = [['First Friend', 'Care for 1 animal', (s) => [s.zoo.seen.length, 1]], ['Forest Ranger', 'Meet all 10 forest species', (s) => cat(s, 'forest')], ['Birdwatcher', 'Meet all 8 birds', (s) => cat(s, 'bird')], ['Tide Keeper', 'Meet all 8 aquatic species', (s) => cat(s, 'aqua')], ['Mythkeeper', 'Meet all 8 mythological species', (s) => cat(s, 'myth')], ['Naturalist', 'Meet 25 species', (s) => [s.zoo.seen.length, 25]], ['Curator of Life', 'Meet all 50 species', (s) => [s.zoo.seen.length, 50]], ['Seven Ribbons', 'Win every championship format', (s) => [s.zoo.won.length, 7]]];
const cat = (s, c) => [s.zoo.seen.filter((x) => SPECIES[x]?.cat === c).length, Object.values(SPECIES).filter((x) => x.cat === c).length];
export { CATN, TIERS, SIZES, ABILITIES, seedOf };

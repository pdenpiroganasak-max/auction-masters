// Collection rules: hidden traits, hands-on inspection, restoration, title hearings, item uses, gallery and exhibitions.
// Pure logic. Everything random comes from the item's own seed, which is fixed when the lot is written, before any bid.
import { FLDECOR } from '../live/rewards.js';
import { rng } from '../core/math.js';
import { BY, ITEMS, SETS, CATS, SELLERS, STATES } from './items.js';
import { investigate, nudge } from './evidence.js';
/** Hidden properties. Copies can carry them too, so finding one is never proof on its own. */
export const TRAITS = {
  mark: { name: 'Maker’s mark', f: 1.12, text: 'Tucked away where only a restorer would look.' }, ink: { name: 'Private dedication', f: 1.08, text: 'Faint ink reads “for the one who waited”.' },
  cavity: { name: 'Hidden compartment', f: 1.15, text: 'A seam opens. The space behind it is empty, and beautifully made.' }, brand: { name: 'Collector’s brand', f: 1.10, text: 'Tiny, and known to every archivist in the tower.' }, pair: { name: 'Pair number', f: 1.07, text: 'Numbered “1 of 2”. Somewhere there is a twin.' },
};
const PLAIN = ['An old shelf number from someone’s cabinet. Charming, worth nothing extra.', 'A thumbprint in the finish, centuries old. A nice story and nothing more.', 'A tiny repair, honestly done and recorded.', 'A customs stamp from a port that no longer exists.'];
export const traitOf = (seed) => { const r = rng('trait' + String(seed).replace(/^old:/, '')); return r() < 0.38 ? r.pick(Object.keys(TRAITS)) : ''; };
/** What a confirmed item is worth today, before demand */
export const worth = (it) => Math.round(it.value * (it.known && TRAITS[it.trait] ? TRAITS[it.trait].f : 1));
export const mid = (it) => (it.est[0] + it.est[1]) / 2;
// ---------- hands-on inspection: four places on every item, each visible under one tool
export const TOOLS = [{ id: 'lamp', name: 'Raking lamp', note: 'Low light shows wear and tool marks' }, { id: 'uv', name: 'UV lamp', note: 'Makes new varnish and glue glow' }, { id: 'loupe', name: 'Loupe', note: 'Close-up on edges and marks' }];
export const spotsOf = (it) => { const r = rng('spots' + it.seed), t = ['lamp', 'uv', 'loupe', r.pick(['lamp', 'uv', 'loupe'])]; return t.map((tool, i) => ({ i, tool, slot: Math.floor(r() * 1e6), done: !!(it.bench & 1 << i) })); };
export const benchCount = (it) => [0, 1, 2, 3].filter((i) => it.bench & 1 << i).length;
/** Record what spot i shows. Evidence shifts the belief; it never settles it. */
export function examine(it, i) {
  if (it.bench & 1 << i) return null; it.bench |= 1 << i; const t = spotsOf(it)[i].tool; let f;
  if (i < 3) { f = investigate({ truth: { state: it.state, craft: it.craft } }, t, rng('bench' + it.seed + t)); if (!it.verified) it.belief = nudge(it.belief, t, f.lean); }
  else if (it.trait) { it.known = true; f = { method: t, lean: 0, text: TRAITS[it.trait].text, trait: it.trait }; } else f = { method: t, lean: 0, text: rng('plain' + it.seed).pick(PLAIN) };
  it.notes.push({ m: f.method, l: f.lean, t: f.text }); if (it.notes.length > 14) it.notes.shift(); return f;
}
// ---------- restoration: three hand-timed steps, once per item
export const RSTEPS = [['Clean', 'Lift the grime without touching the patina'], ['Stabilise', 'Close the hairline cracks'], ['Finish', 'Bring the surface back to an even glow']];
export const condName = (c) => c > 0.92 ? 'Excellent' : c > 0.8 ? 'Good' : c > 0.7 ? 'Fair' : 'Worn';
export const restoreFee = (it) => Math.max(25, Math.round(worth(it) * 0.045));
export const canRestore = (it) => !it.verified ? 'The lab only restores verified pieces' : it.state !== 'authentic' && it.state !== 'disputed' ? 'Copies are not restored' : it.rest ? 'Already restored' : it.cond > 0.94 ? 'Already in excellent condition' : '';
export function applyRestore(it, q) { const a = q.reduce((x, y) => x + Math.min(1, Math.max(0, y)), 0) / 3, was = it.cond, v0 = worth(it); it.cond = was + (0.985 - was) * 0.88 * a; it.value = Math.max(1, Math.round(it.value * (0.55 + 0.45 * it.cond) / (0.55 + 0.45 * was))); it.rest = 1 + Math.round(a * 99); it.prov.push(`Restored: ${condName(was)} to ${condName(it.cond)}`); return { was, now: it.cond, gain: worth(it) - v0, q: a }; }
// ---------- a hearing can settle a disputed title, once
export const hearingFee = (it) => Math.max(30, Math.round(worth(it) * 0.06));
export const hearing = (it) => { const x = rng('hear' + it.seed)(); return x < 0.35 ? 'cleared' : x < 0.75 ? 'open' : 'lost'; };
// ---------- item uses
export const STUDY = { scroll: ['relic', 'myth'], folio: ['mystery', 'art'], ledger: ['gear', 'tech', 'doc', 'weapon', 'divine'] };
export const owns = (s, id) => (s.inv || []).some((i) => i.itemId === id && i.verified && i.state === 'authentic');
/** Advantages from equipment and research. Owned items help you check faster; they never reveal hidden data. */
export const perks = (s) => ({ scan: owns(s, 'scanner') ? 0.6 : 1, token: owns(s, 'paddle') ? 1 : 0, know: s.know || [] });
export function boxContents(it) { const r = rng('box' + it.seed); if (it.state === 'replica' || it.state === 'forged') return { vc: 15, text: 'A folded note: “Better luck next time.” And a few coins.' }; if (r() < 0.45) return { vc: r.int(12, 38) * 10, text: 'A purse of old tower tokens, still accepted at the desk.' }; const p = ITEMS.filter((i) => i.r < 2 && i.cat !== 'egg' && i.id !== 'strongbox'), I = r.pick(p), cond = r.range(0.62, 0.95), st = r() < 0.8 ? 'authentic' : 'replica', g = I.value * (0.55 + 0.45 * cond); return { itemId: I.id, cond, state: st, value: Math.max(10, Math.round(g * STATES[st].f)), est: [Math.round(g * 0.82 / 10) * 10, Math.round(g * 1.18 / 10) * 10], text: 'Wrapped in a tower newspaper from opening night.' }; }
/** The one place where an owned item record is created */
export const newItem = (s, o) => ({ uid: s.uid++, cond: 0.8, seller: 'antique', paid: 0, ts: Date.now(), state: 'authentic', value: 100, est: [100, 200], verified: false, protect: false, belief: SELLERS.antique.prior, notes: [], prov: [], craft: 0.5, trait: o.trait ?? traitOf(o.seed), known: false, bench: 0, rest: 0, heard: false, used: false, ...o });
// ---------- gallery
export const THEMES = {
  navy: { name: 'Midnight Navy', price: 0, wall: '#1c3468', rug: '#1c2f5a', glow: '#ffd39a', amb: [1, 1, 1], light: [1, 1, 1] }, ivory: { name: 'Ivory Salon', price: 1200, wall: '#cdc9c2', rug: '#8d8a86', glow: '#fff0cf', amb: [1.35, 1.35, 1.36], light: [1.08, 1.06, 1.04] },
  crimson: { name: 'Crimson Court', price: 1600, wall: '#7c1f34', rug: '#66172b', glow: '#ffb27a', amb: [1.12, 0.96, 0.94], light: [1.1, 0.94, 0.86] }, emerald: { name: 'Emerald Conservatory', price: 1600, wall: '#1c5a47', rug: '#174b41', glow: '#a9ffd8', amb: [0.95, 1.12, 1.02], light: [0.96, 1.06, 0.96] },
  gilded: { name: 'Gilded Hall', set: 'golden', wall: '#a5762c', rug: '#5a3a18', glow: '#ffd27a', amb: [1.3, 1.16, 0.9], light: [1.16, 1.04, 0.8] }, rift: { name: 'Rift Observatory', set: 'dimension', wall: '#35206b', rug: '#28195a', glow: '#7ce9ff', amb: [0.95, 0.92, 1.3], light: [0.86, 0.94, 1.22] },
};
export const DECOR = {
  palm: { name: 'Indoor palm', price: 200 }, corner: { name: 'Reading corner', price: 450 }, urn: { name: 'Jade urn', price: 600 }, crystal: { name: 'Amethyst cluster', price: 700 }, orbit: { name: 'Orbit sculpture', price: 750 }, column: { name: 'Marble column', price: 900 }, bust: { name: 'Unknown Collector', price: 820 }, ribbon: { name: 'Steel Ribbon', price: 980 }, falls: { name: 'Wall of Water', price: 1400 }, arch: { name: 'Ruined Arch', price: 1100 }, beaconlet: { name: 'Little Beacon', pass: true }, fountain: { name: 'Desk fountain', pass: true }, tr_aren: { name: 'The Small Lamp', pass: true }, tr_rowan: { name: 'The Fence Post', pass: true }, tr_edda: { name: 'The Model Boat', pass: true }, tr_alex: { name: 'The Cracked Bell', pass: true },
  ...Object.fromEntries([['royal', 'diadem', 'The Great Diadem'], ['lost', 'chrono', 'The Tall Engine'], ['dimension', 'star', 'The Folded Giant'], ['golden', 'gavel', 'The Last Word'], ['creature', 'eggfrost', 'The Sleeping Egg'], ['mystery', 'lantern', 'Lantern No. 10'], ['myth', 'mjolnir', 'The Storm Monument']].map(([set, item, name]) => ['m_' + set, { name, set, item }])),
  ...FLDECOR,
};
export const EXHIBITS = {
  open: { name: 'Open House', note: 'Any 4 confirmed pieces', n: 4, f: () => true }, masters: { name: 'Masterpieces', note: '3 epic or legendary pieces', n: 3, f: (I) => I.r >= 3 }, relic: { name: 'Voices of the Past', note: '3 ancient relics or documents', n: 3, f: (I) => I.cat === 'relic' || I.cat === 'doc' }, tech: { name: 'The Lost Workshop', note: '3 pieces of lost technology', n: 3, f: (I) => I.cat === 'tech' },
  mystery: { name: 'Questions Without Answers', note: '3 mystery items', n: 3, f: (I) => I.cat === 'mystery' }, art: { name: 'Quiet Colours', note: '3 artworks', n: 3, f: (I) => I.cat === 'art' }, gear: { name: 'Going Twice', note: '3 pieces of auction equipment', n: 3, f: (I) => I.cat === 'gear' }, egg: { name: 'Before the Wings', note: '3 creature eggs', n: 3, f: (I) => I.cat === 'egg' }, myth: { name: 'Age of Myth', note: '3 mythic, legendary or divine pieces', n: 3, f: (I) => ['myth', 'weapon', 'divine'].includes(I.cat) },
};
export const shown = (s) => s.cases.map((u) => s.inv.find((i) => i.uid === u)).filter(Boolean);
const proven = (i) => i.verified && i.state === 'authentic';
export const fits = (s, id) => new Set(shown(s).filter((i) => proven(i) && EXHIBITS[id].f(BY[i.itemId])).map((i) => i.itemId)).size;
export const unlocked = (s, o) => o.pass ? false : o.set ? s.sets.includes(o.set) : !o.price;
/** Stars come from what is on show, how it is curated and how the room is dressed */
export function rating(s) { const L = shown(s), set = SETS.find((q) => q.items.every((i) => L.some((x) => x.itemId === i && proven(x)))); let p = 0; for (const i of L) p += proven(i) ? [6, 10, 16, 24, 34][BY[i.itemId].r] + (i.known ? 3 : 0) : i.verified ? 0 : 3; if (s.exhibit) p += 20; if (set) p += 25; p += s.slots.filter(Boolean).length * 5 + (s.theme !== 'navy' ? 5 : 0); const at = [12, 40, 75, 120, 180]; return { p, stars: at.filter((v) => p >= v).length, next: at.find((v) => p < v) || 0, set }; }
export const catNo = (id) => 'AM-' + String(ITEMS.findIndex((i) => i.id === id) + 1).padStart(3, '0');
export { CATS };

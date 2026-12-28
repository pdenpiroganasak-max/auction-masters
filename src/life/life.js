// Tower Life services: the in-game calendar, hotel, food, fashion, animals, arcade rewards and visitor memory. Pure logic over the save.
import { MORE } from './arcade2.js';
import { rng } from '../core/math.js';
import { BY } from '../auction/items.js';
import { worth, newItem } from '../auction/collection.js';
import { SPECIES, EGGS, MAXPETS, MAXNEST, inside, petValue, petName, nightsOf, stage, CARE } from './animals.js';
import { WEAR, earned, inSeason, SWATCH } from './fashion.js';
import { DISH, GOODS, FOLK, period } from './people.js';
import { RBY } from '../auction/rivals.js';
import { stamp } from './resort.js';
export const ROOMS = [{ name: 'Standard Room', price: 80, note: 'A good bed, a quiet corner.' }, { name: 'Deluxe Room', price: 220, note: 'Wider bed, softer light, better view of the ceiling.' }, { name: 'Presidential Suite', price: 600, note: 'Two bedrooms, an office and a dining room.' }, { name: 'Executive Suite', price: 360, note: 'A living room of your own and a corner of windows.' }, { name: 'Royal Penthouse', price: 1200, note: 'The top of the house, with a pool, a cinema and a terrace.' }];
export const STYLE = { bed: [['Teal', '#2b7f83'], ['Navy', '#1c3468'], ['Burgundy', '#6d2436'], ['Sand', '#c9b48c'], ['Forest', '#2f5d43'], ['Lilac', '#8a78b8']], mood: [['Warm', [1, 1, 1]], ['Soft gold', [1.25, 1.0, 0.65]], ['Moonlight', [0.6, 0.78, 1.35]], ['Rose', [1.25, 0.78, 0.9]]], piece: [['Nothing', ''], ['Lilies', 'lily'], ['Little orrery', 'orbit'], ['Stack of books', 'books'], ['Crystal', 'crystal']] };
export const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const calendar = (s) => ({ day: s.cal.day, name: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][(s.cal.day - 1) % 7], season: SEASONS[Math.floor((s.cal.day - 1) / 28) % 4], part: period(s.cal.min) });
export const GAMES = { hockey: { name: 'Air Hockey', note: 'First to 5 against a rival', badge: 'Table Captain' }, hoops: { name: 'Arcade Basketball', note: '40 seconds, keep the streak', badge: 'Sharp Shooter' }, rhythm: { name: 'Rhythm Challenge', note: 'Hit the notes on the line', badge: 'Perfect Pulse' }, racing: { name: 'Mini Racing', note: 'Overtake, do not touch', badge: 'Night Driver' }, claw: { name: 'Prize Claw', note: 'Three tries. Watch the shadow', badge: 'Steady Claw' }, party: { name: 'Party Mix', note: 'Six tiny games in a row', badge: 'Life of the Party' } };
export const GOLD = { hockey: 80, hoops: 80, rhythm: 85, racing: 80, claw: 80, party: 80 };
export const CAP = 300;
const MASTER = { hockey: ['sora', 'oskar'], x: 0 };
export class Life {
  constructor(house) { this.h = house; }
  get s() { return this.h.s; }
  save() { this.h.st.save(); }
  today() { const d = new Date(this.h.now()); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  week() { return Math.floor((this.h.now() / 864e5 + 3) / 7); }
  // ---------- two clocks: device time runs the auctions, this calendar only moves when the player sleeps
  rent(i, n = 1) { const r = ROOMS[i], s = this.s; n = Math.max(1, Math.min(7, n | 0)); if (!r) return 'No such room'; if (s.room.nights && s.room.type !== i) return 'You already have a room. Check out first'; if (s.room.nights + n > 14) return 'Two weeks is the longest stay'; if (!this.h.pay(r.price * n, `Hotel: ${r.name}`)) return 'You cannot cover that'; s.room.type = i; s.room.nights += n; if (s.stay.res) s.stay.res = null; this.save(); return null; }
  checkout() { const s = this.s, back = Math.round(ROOMS[s.room.type]?.price * s.room.nights * 0.5) || 0; s.tag = 'Hotel: unused nights'; s.wallet += back; s.room.nights = 0; s.room.type = -1; this.save(); return back; }
  style(k, i) { const s = this.s; if (!STYLE[k]?.[i]) return; s.room.style[k] = i; this.save(); }
  /** wake: minute of the day. Always moves forward; the device clock and the auctions are untouched. */
  sleep(wake) { const s = this.s; if (!s.room.nights) return { err: 'You need a room first' }; wake = Math.max(0, Math.min(1439, wake | 0)); const from = s.cal.min; let len = (wake - from + 1440) % 1440; if (len < 30) len += 1440; const next = from + len >= 1440; if (next) { s.cal.day++; this.h.debt.pass(1); } s.cal.min = wake; s.room.nights--; if (!s.room.nights) s.room.type = -1; s.slept++; stamp(s, 'sleep'); for (const e of s.nest) e.nights++; for (const p of s.pets) p.did = []; this.save(); return { hours: Math.round(len / 6) / 10, day: s.cal.day, next }; }
  // ---------- food and small goods
  order(id) { const d = DISH[id]; if (!d) return 'That is not on the menu'; if (!this.h.pay(d.price, 'Food and drink')) return 'You cannot cover that'; this.save(); return null; }
  ate(id, friend) { const s = this.s, first = !s.food.includes(id); if (first) s.food.push(id); if (friend) this.bond(friend, FOLK[friend]?.likes === id ? 14 : 8); this.save(); return first; }
  goods(id) { const g = GOODS[id]; if (!g) return 'Not sold here'; if (!this.h.pay(g.price, `Corner Market: ${g.name}`)) return 'You cannot cover that'; this.s.bag[id] = Math.min(30, (this.s.bag[id] || 0) + g.n); this.save(); return null; }
  // ---------- visitors remember
  folk(n) { return this.s.folk[n] ||= { b: 0, met: 0, d: 0, g: 0 }; }
  bond(n, v) { const f = this.folk(n); f.b = Math.max(0, Math.min(100, f.b + v)); return f.b; }
  meet(n) { const f = this.folk(n), was = { ...f }; if (f.d !== this.s.cal.day || !f.met) { this.bond(n, 3); f.d = this.s.cal.day; } f.met++; return was; }
  gift(n) { const f = this.folk(n), s = this.s; if (!s.bag.gift) return 'You have no gifts. The Corner Market sells them'; if (f.g === s.cal.day && f.b) return 'One gift a day is plenty'; s.bag.gift--; f.g = s.cal.day; this.bond(n, 16); this.save(); return null; }
  // ---------- fashion: cosmetic only
  has(id) { const o = WEAR[id]; return !!o && (o.need === 'pass' || o.need === 'gct' || o.need === 'may' ? this.s.closet.includes(id) : o.need ? earned(this.s, o.need) : this.s.closet.includes(id)); }
  buyWear(id) { const o = WEAR[id], s = this.s; if (!o || o.need) return 'That one has to be earned'; if (this.has(id)) return null; if (!inSeason(o, new Date(this.h.now()).getMonth())) return 'This collection is not on sale right now'; if (!this.h.pay(o.price, `Atelier: ${o.name}`)) return 'You cannot afford that yet'; s.closet.push(id); this.save(); return null; }
  put(id) { const o = WEAR[id], w = this.s.wear; if (!this.has(id)) return 'You do not own that yet'; w[o.slot] = w[o.slot] === id ? '' : id; if (o.slot === 'outfit' && w.outfit) for (const k of ['top', 'bottom', 'shoes']) w[k] = ''; else if (['top', 'bottom', 'shoes'].includes(o.slot)) w.outfit = ''; this.save(); return null; }
  dye(id, i) { const s = this.s; if (!this.has(id) || !SWATCH[i]) return; if (s.dye[id] === i) delete s.dye[id]; else s.dye[id] = i; this.save(); }
  preset(k, save) { const s = this.s; if (save) s.presets[k] = { n: s.presets[k]?.n || '', wear: { ...s.wear }, dye: { ...s.dye } }; else { const p = s.presets[k]; if (!p) return 'That preset is empty'; for (const q in s.wear) s.wear[q] = this.has(p.wear[q]) ? p.wear[q] : ''; s.dye = { ...p.dye }; } this.save(); return null; }
  // ---------- animals: collect, care, take along, show, trade. No breeding and no income.
  nestEgg(uid) { const s = this.s, it = this.h.find(uid); if (!it || !EGGS[it.itemId]) return 'That is not an egg'; if (!it.verified) return 'Verify the egg first. The hatchery will not warm a painted stone'; if (it.state === 'replica' || it.state === 'forged') return 'This is not a living egg'; if (s.nest.length >= MAXNEST) return 'All three nests are in use'; this.h.remove(uid); s.nest.push({ id: it.itemId, seed: it.seed, nights: 0, ts: this.h.now(), paid: it.paid }); this.save(); return null; }
  /** Ready after enough nights in the hotel, or 8 real minutes for each night */
  left(e) { const n = nightsOf(e.id), real = Math.floor((this.h.now() - e.ts) / 480e3); return Math.max(0, n - Math.max(e.nights, real)); }
  wait(e) { return Math.max(0, nightsOf(e.id) * 480 - (this.h.now() - e.ts) / 1000); }
  hatch(i) { const s = this.s, e = s.nest[i]; if (!e) return { err: 'That nest is empty' }; if (this.left(e)) return { err: 'It needs more time' }; if (s.pets.length >= MAXPETS) return { err: `You already care for ${MAXPETS} animals. The egg stays safe in its nest until there is room` }; const a = inside(e.id, e.seed); if (s.pets.some((q) => q.seed === a.seed)) return { err: 'This animal has already hatched' }; s.nest.splice(i, 1); const p = this.h.zoo.add(a, e.paid, `Hatched from a ${EGGS[e.id].name}, day ${s.cal.day}`); s.zoo.hat.unshift({ sp: p.sp, e: e.id, t: p.tier, m: p.muts.join(' '), d: s.cal.day }); s.zoo.hat.length = Math.min(40, s.zoo.hat.length); if (!s.buddy) s.buddy = p.u; this.save(); return { p }; }
  pet(u) { return this.s.pets.find((p) => p.u === u); }
  care(u, k) { const p = this.pet(u), s = this.s; if (!p || !CARE[k]) return 'It is not here'; if (p.did.includes(k)) return 'It has had enough of that until you sleep'; if (k === 'treat') { if (!s.bag.treat) return 'No treats left. The Corner Market sells them'; s.bag.treat--; } p.did.push(k); p.bond = Math.min(100, p.bond + CARE[k][1]); this.save(); return null; }
  groom(u) { const p = this.pet(u), s = this.s; if (!p) return 'It is not here'; if (p.groom) return 'Already brushed'; if (!s.bag.brush) return 'You need a grooming brush from the Corner Market'; s.bag.brush--; p.groom = true; this.save(); return null; }
  follow(u) { const s = this.s; s.buddy = s.buddy === u ? 0 : u; s.zoo.stay = false; this.save(); }
  mark(u, k) { const p = this.pet(u); if (p && (k === 'fav' || k === 'lock')) { p[k] = !p[k]; this.save(); } }
  /** Two collectors make an offer each day: one in VC, one a swap for an item */
  offers(u) { const p = this.pet(u); if (!p) return []; const r = rng('po' + this.today() + p.seed), v = petValue(p), who = r.shuffle(['lou', 'mystery', 'zero', 'penny', 'showman']), out = [{ who: who[0], vc: Math.round(v * r.range(0.74, 0.96)) }]; const S = this.h.floor.stock(who[1]).filter((i) => i.verified && i.state === 'authentic' && worth(i) < v * 1.15 && worth(i) > v * 0.6); if (S.length) out.push({ who: who[1], it: S[0] }); return out; }
  sellPet(u, k) { const o = this.offers(u)[k], s = this.s, p = this.pet(u); if (!o || !p) return { err: 'That offer is gone' }; if (p.lock) return { err: 'It is locked. Unlock it first' }; if (o.vc) this.h.zoo.note(p, o.vc, RBY[o.who].name); s.pets = s.pets.filter((x) => x !== p); if (s.buddy === u) s.buddy = 0; if (o.vc) { s.tag = `${p.name} found a new home`; s.wallet += o.vc; } else { const it = newItem(s, { ...o.it, uid: s.uid, notes: [...o.it.notes], prov: [...o.it.prov, `Swapped with ${RBY[o.who].name} for ${p.name}`].slice(-6), paid: p.paid || 0, protect: false }); s.uid = Math.max(s.uid, it.uid + 1); s.inv.unshift(it); s.tgone.unshift(o.it.uid); s.rown[o.who] = (s.rown[o.who] || []).filter((i) => i.uid !== o.it.uid); this.h.saw(it.itemId); o.got = it; } this.save(); return o; }
  // ---------- arcade: skill only, small capped rewards
  arcade() { const s = this.s, a = s.arc, d = this.today(), w = this.week(); if (a.d !== d) { a.d = d; a.vc = 0; a.day = {}; } if (a.w !== w) { a.w = w; a.wk = {}; } return a; }
  score(g, pts, soft) { if (!GAMES[g] && !MORE[g]) return null; pts = Math.max(0, Math.min(100, Math.round(pts))); const s = this.s, a = this.arcade(), vc = Math.min(CAP - a.vc, Math.round(this.lucky ? this.lucky(pts * 0.6) : pts * 0.6)); a.vc += vc; s.tag = 'Arcade winnings'; s.wallet += vc; const best = pts > (a.best[g] || 0); a.best[g] = Math.max(a.best[g] || 0, pts); a.day[g] = Math.max(a.day[g] || 0, pts); a.wk[g] = Math.max(a.wk[g] || 0, pts); a.n++; const badge = !soft && GAMES[g] && pts >= GOLD[g] && !s.badges.includes(g) ? GAMES[g].badge : ''; if (badge) s.badges.push(g); const champ = Object.keys(GAMES).every((k) => s.badges.includes(k)) && !s.badges.includes('arcade'); if (champ) { s.badges.push('arcade'); s.title = 'Arcade Champion'; } this.save(); return { pts, vc, best, badge, champ, capped: a.vc >= CAP, rank: this.board(g).findIndex((x) => x.you) + 1 }; }
  /** Weekly table: the house regulars' scores are fixed for the week and shown as computer players */
  board(g) { const a = this.arcade(), r = rng('wk' + this.week() + g); const L = ['Sora', 'Oskar', 'Mina', 'Rex Voltage', 'Lucky Lou', 'Penny Wise', 'Felix'].map((n) => ({ n, v: Math.round(r.range(28, 92)) })); L.push({ n: this.s.name, v: a.wk[g] || 0, you: true }); return L.sort((x, y) => y.v - x.v); }
}
export { BY, stage, MASTER };

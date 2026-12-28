// Trading. `Trade` is the neutral two-party contract: any change cancels both confirmations, each side confirms an exact revision,
// and nothing moves until both have. Phase 7 multiplayer can run the same class on a server. `Floor` plays the eight rivals offline.
import { inSafe } from '../life/resort.js';
import { rng } from '../core/math.js';
import { BY, ITEMS, STATES, SELLERS } from './items.js';
import { investigate, belief } from './evidence.js';
import { RIVALS, RBY } from './rivals.js';
import { makeSession } from './engine.js';
import { worth, mid, newItem, traitOf } from './collection.js';
export const MAXI = 4;
export class Trade {
  /** a, b: { id, has(uid) -> item | undefined, vc() -> spendable } */
  constructor(a, b) { this.p = { a, b }; this.o = { a: { items: [], vc: 0 }, b: { items: [], vc: 0 } }; this.ok = { a: 0, b: 0 }; this.rev = 1; this.done = false; }
  touch() { this.rev++; this.ok.a = this.ok.b = 0; return null; }
  put(k, uid) { const o = this.o[k]; if (this.done) return 'This trade is closed'; if (o.items.includes(uid)) return null; if (o.items.length >= MAXI) return `Up to ${MAXI} items a side`; if (!this.p[k].has(uid)) return 'That item is not available'; o.items.push(uid); return this.touch(); }
  take(k, uid) { const o = this.o[k]; if (this.done || !o.items.includes(uid)) return null; o.items = o.items.filter((x) => x !== uid); return this.touch(); }
  vc(k, n) { if (this.done) return 'This trade is closed'; if (!Number.isFinite(n) || n < 0) return 'Enter an amount of VC'; n = Math.floor(n); if (n > this.p[k].vc()) return k === 'a' ? 'That is more VC than you have' : 'They will not spend that much today'; if (n === this.o[k].vc) return null; this.o[k].vc = n; return this.touch(); }
  valid() { for (const k of ['a', 'b']) { const o = this.o[k]; if (!o.items.length && !o.vc) return 'Both sides must offer something'; if (o.vc > this.p[k].vc()) return 'The VC on the table is no longer available'; for (const u of o.items) if (!this.p[k].has(u)) return 'An item on the table is no longer available'; } if (!this.o.a.items.length && !this.o.b.items.length) return 'A trade needs at least one item'; return null; }
  /** Confirm exactly the revision you were shown. Returns null or a reason. */
  confirm(k, rev) { if (this.done) return 'This trade is closed'; if (rev !== this.rev) return 'The offer changed. Check it again'; const e = this.valid(); if (e) return e; this.ok[k] = rev; return null; }
  get agreed() { return !this.done && this.ok.a === this.rev && this.ok.b === this.rev && !this.valid(); }
}
export const PERDAY = 3; const clip = (v) => 1 + ((v || 0.95) - 1) * 0.6;
export class Floor {
  constructor(house) { this.h = house; this.cache = {}; this.t = null; }
  get s() { return this.h.s; }
  day() { const d = new Date(this.h.now()); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  log(rid) { const s = this.s, d = this.day(); if (s.tday.d !== d) s.tday = { d, n: {}, vc: {} }; return { n: s.tday.n[rid] || 0, vc: s.tday.vc[rid] || 0 }; }
  left(rid) { return Math.max(0, PERDAY - this.log(rid).n); }
  purse(rid) { return Math.max(0, Math.floor(RBY[rid].budget * 0.25) - this.log(rid).vc); }
  /** What a rival brings: three pieces a day to their taste, lots they recently won, and anything you traded to them. */
  stock(rid) {
    const s = this.s, d = this.day(), v = RBY[rid], C = this.cache[rid + d] ||= [0, 1, 2].reduce((a, i) => [...a, this.piece(rid, d, i, a.map((x) => x.itemId))], []); const won = []; for (const h of s.hist) { if (won.length >= 2 || !(h.slot > 0)) continue; h.lots.forEach((l, i) => { if (l.winner !== rid || won.length >= 2) return; const k = `w${h.slot}:${i}`, L = this.cache[k] ||= this.lot(k, h.slot, i, v, l.price); if (L && L.itemId === l.itemId) won.push(L); }); }
    const seen = new Set(); return [...won, ...(s.rown[rid] || []), ...C].filter((x) => !s.tgone.includes(x.uid) && !seen.has(x.uid) && seen.add(x.uid));
  }
  raw(o) { return { uid: o.uid, trait: traitOf(o.seed), craft: 0.5, known: false, bench: 0, rest: 0, heard: false, used: false, notes: [], protect: false, ts: this.h.now(), ...o }; }
  piece(rid, d, i, skip = []) { const v = RBY[rid], seed = `ts${d}:${rid}:${i}`, r = rng(seed), P = ITEMS.filter((x) => x.value < v.budget * 0.62 && x.cat !== 'weapon' && x.cat !== 'divine' && !skip.includes(x.id)); const w = (x) => [6, 6, 5, 3, 0.8][x.r] * Math.pow(v.likes[x.cat] || 0.9, 4); let t = r() * P.reduce((a, x) => a + w(x), 0), I = P[0]; for (const x of P) { t -= w(x); if (t <= 0) { I = x; break; } } const q = r(), good = 0.72 + v.eye * 0.06, state = q < good ? 'authentic' : q < good + 0.06 ? 'disputed' : q < good + 0.15 ? 'replica' : 'forged', cond = r.range(0.62, 1), g = I.value * (0.55 + 0.45 * cond) * r.range(0.92, 1.1), m = g * r.range(0.9, 1.1), n = (x) => Math.round(x / 25) * 25 || 25; return this.raw({ uid: 'd' + d + rid + i, seed, itemId: I.id, cond, state, craft: r(), value: Math.max(10, Math.round(g * STATES[state].f)), est: [n(m * 0.82), n(m * 1.18)], verified: r() < 0.55, belief: SELLERS.antique.prior, seller: 'antique', paid: Math.round(g * 0.9), prov: [`From the collection of ${v.name}`] }); }
  lot(k, slot, i, v, price) { const l = makeSession(slot).lots[i]; return l && this.raw({ uid: k, seed: l.seed, itemId: l.itemId, cond: l.cond, state: l.truth.state, craft: l.truth.craft, trait: l.truth.trait, value: l.truth.value, est: [l.low, l.high], verified: v.eye > 1, belief: SELLERS[l.seller].prior, seller: l.seller, paid: price, prov: [`Consigned by ${SELLERS[l.seller].name}`, `Won by ${v.name} for ${price.toLocaleString('en-US')} VC`] }); }
  /** What a rival thinks a piece is worth. They see its certificate if it has one, otherwise only their own checks. */
  eyes(rid, it) { const v = RBY[rid]; if (it.verified) return worth(it) * clip(v.likes[BY[it.itemId].cat]); const r = rng('look' + it.uid + rid), ev = r.shuffle(['visual', 'cert', 'prov', 'hist', 'mat', 'expert']).slice(0, v.eye + 1).map((c) => investigate({ truth: { state: it.state, craft: it.craft } }, c, r)), b = belief(SELLERS[it.seller]?.prior ?? 0.8, ev); return mid(it) * (b + (1 - b) * 0.14) * 0.86 * clip(v.likes[BY[it.itemId].cat]); }
  margin(rid) { return 1.06 + 0.02 * Math.min(4, this.s.rivals[rid]?.grudge || 0); }
  open(rid) { if (this.s.block.includes(rid)) return 'You are not trading with them'; if (!this.left(rid)) return `${RBY[rid].name} has done enough trading for one day`; this.rid = rid; const S = this.stock(rid); this.items = S; this.t = new Trade({ id: 'you', has: (u) => inSafe(this.s, u) ? undefined : this.s.inv.find((i) => i.uid === u), vc: () => this.s.wallet }, { id: rid, has: (u) => S.find((i) => i.uid === u), vc: () => this.purse(rid) }); return null; }
  sums() { const t = this.t, r = this.rid; const give = t.o.a.items.reduce((a, u) => a + this.eyes(r, t.p.a.has(u)), 0) + t.o.a.vc * 0.98, ask = t.o.b.items.reduce((a, u) => a + this.eyes(r, t.p.b.has(u)), 0) * this.margin(r) + t.o.b.vc * 1.08; return { give, ask, gap: Math.ceil(ask - give) }; }
  /** The rival answers the current offer. Agreeing confirms their side of this exact revision. */
  answer() { const t = this.t, e = t.valid(); if (e) return { no: e }; const { give, ask, gap } = this.sums(); if (gap > 0) return { gap, near: gap < ask * 0.12 }; t.confirm('b', t.rev); return { yes: true, rich: give > ask * 1.3 }; }
  /** Settle the difference in VC, whoever owes it */
  even() { const t = this.t, { gap } = this.sums(); if (gap > 0) { const back = Math.min(t.o.b.vc, Math.ceil(gap / 1.08)); if (back) t.vc('b', t.o.b.vc - back); const g2 = this.sums().gap; if (g2 > 0) { const n = t.o.a.vc + Math.ceil(g2 / 0.98); if (n > this.s.wallet) return `That would take ${n.toLocaleString('en-US')} VC`; t.vc('a', n); } } else { const less = Math.min(t.o.a.vc, Math.floor(-gap / 0.98)); if (less) t.vc('a', t.o.a.vc - less); const g2 = -this.sums().gap; if (g2 > 5) t.vc('b', Math.min(this.purse(this.rid), t.o.b.vc + Math.floor(g2 / 1.08))); } return null; }
  /** Player's final confirmation. Moves everything at once, or nothing. */
  finish(rev) {
    const t = this.t, s = this.s, r = this.rid, e = t.confirm('a', rev); if (e) return { err: e }; if (!t.agreed) return { err: `${RBY[r].name} has not agreed to this offer` }; const A = t.o.a, B = t.o.b, gave = A.items.map((u) => t.p.a.has(u)), got = B.items.map((u) => t.p.b.has(u)), value = gave.reduce((a, i) => a + i.paid, 0) + A.vc - B.vc, tot = got.reduce((a, i) => a + this.eyes(r, i), 0) || 1; t.done = true;
    const now = this.h.now(), new_ = got.map((i) => newItem(s, { ...i, uid: s.uid, notes: [...i.notes], prov: [...i.prov, `Traded from ${RBY[r].name}`].slice(-6), paid: Math.max(0, Math.round(value * this.eyes(r, i) / tot)), ts: now, protect: false })); s.uid = Math.max(s.uid, ...new_.map((i) => i.uid + 1), 1);
    s.inv = [...new_, ...s.inv.filter((i) => !gave.includes(i))]; s.cases = s.cases.map((c) => gave.some((i) => i.uid === c) ? null : c); s.tag = `Trade with ${RBY[r].name}`; s.wallet += B.vc - A.vc; const mine = new Set(B.items); s.rown[r] = [...gave.map((i) => ({ ...i, uid: 'y' + i.uid, protect: false, prov: [...i.prov, `Traded to ${RBY[r].name}`].slice(-6) })), ...(s.rown[r] || []).filter((i) => !mine.has(i.uid))].slice(0, 6); s.tgone = [...B.items.filter((u) => !u.startsWith('y')), ...s.tgone].slice(0, 120);
    this.log(r); s.tday.n[r] = (s.tday.n[r] || 0) + 1; s.tday.vc[r] = (s.tday.vc[r] || 0) + B.vc; const m = this.h.mem(r); m.grudge = Math.max(0, m.grudge - 1); const line = (i) => ({ id: i.itemId, st: i.verified ? i.state : 'unknown' }); s.trades.unshift({ id: 'T' + (s.tradeNo = (s.tradeNo || 0) + 1), ts: now, who: r, gave: gave.map(line), got: got.map(line), pay: A.vc, take: B.vc, rep: '' }); s.trades.length = Math.min(s.trades.length, 40); for (const i of new_) this.h.saw(i.itemId); this.h.st.save(); this.h.sets(); return { got: new_, id: s.trades[0].id };
  }
  report(id, why) { const s = this.s, t = s.trades.find((x) => x.id === id); if (!t || t.rep || !REASONS[why]) return false; t.rep = why; if (!s.block.includes(t.who)) s.block.push(t.who); this.h.st.save(); return true; }
  unblock(rid) { this.s.block = this.s.block.filter((x) => x !== rid); this.h.st.save(); }
}
export const REASONS = { wrong: 'Item was not as described', pushy: 'Unfair or pushy trading', other: 'Something else' };
export { RIVALS };

// The Weapon Auction of the Battle Stage: its own clock, lots, bidders, records and rules, apart from the Main Auction and the Marketplace.
// There is no server. Lots and times follow from the clock, so every device sees the same sale. Bids are shown to everybody in the room; the player with the
// smallest id speaks for the computer bidders. Each device decides for itself and only ever takes its own money and gives itself its own weapon.
import { rng, clamp } from '../core/math.js';
import { ARMS, EXCL, SHOPARMS, KIND } from '../combat/arms.js';
import { has, grantArm, canAuction } from '../combat/armory.js';
import { season } from '../live/season.js';
export const STEP = 15 * 60e3, PRE = 4 * 60e3, LOT = 60e3, GAP = 14e3, LATE = 10e3, MAXLATE = 60e3;
export const TYPES = { regular: ['Regular Weapon Auction', 'Good shop weapons below the shop price, and sometimes something better.'], rare: ['Rare Weapon Auction', 'Auction-exclusive pieces have a good chance to appear.'], legend: ['Legendary Weapon Auction', 'A chance for one legendary weapon.'], divine: ['Divine Weapon Auction', 'A small chance for a divine weapon. Often it does not come.'], seasonal: ['Seasonal Weapon Auction', 'Limited edition pieces of this season.'], event: ['Event Weapon Auction', 'One class of weapon only, chosen by the week.'] };
const PLAN = ['regular', 'rare', 'regular', 'seasonal', 'rare', 'regular', 'legend', 'regular', 'rare', 'event', 'regular', 'divine'];
export const BOTS = [['Marta Quill', 'a fencing teacher'], ['Osric Dane', 'a museum buyer'], ['The Quiet Bidder', 'never explains'], ['Lin Haruka', 'collects bows'], ['Bram Tolliver', 'restores old steel'], ['Ines Calloway', 'buys for a client']];
const EST = { uncommon: 900, rare: 2500, epic: 5000, legendary: 9000, divine: 13500 };
export const AUTH = { ok: ['Verified', 'Maker, metal and history agree.'], rest: ['Verified, restored', 'Original, with a grip or fitting replaced.'], open: ['Attribution open', 'The house could not finish the check. If it proves to be a copy after the sale, the full price is returned.'] };
/** The sale of a time slot. Preview first, then the lots, one after another. */
export function sale(k) {
  const t0 = k * STEP, type = PLAN[((k % PLAN.length) + PLAN.length) % PLAN.length], R = rng('wauc' + k), pick = (L) => L[Math.floor(R() * L.length)], col = (c) => EXCL.filter((i) => ARMS[i].col === c), used = new Set(), add = (id) => { if (id && !used.has(id)) { used.add(id); return id; } return null; }, shop = () => { const L = SHOPARMS.filter((i) => !used.has(i)); return add(pick(L)); }, ids = [], wk = Math.floor(t0 / 6048e5), n = 4;
  if (type === 'regular') { if (R() < 0.18) ids.push(add(pick(col('exclusive')))); } if (type === 'rare') { if (R() < 0.75) ids.push(add(pick(col('exclusive')))); if (R() < 0.35) ids.push(add(pick([...col('exclusive'), ...col('limited')]))); } if (type === 'legend') { if (R() < 0.6) ids.push(add(pick(col('legend')))); if (R() < 0.4) ids.push(add(pick(col('exclusive')))); } if (type === 'divine') { if (R() < 0.3) ids.push(add(pick(col('divine')))); if (R() < 0.5) ids.push(add(pick(col('legend')))); } if (type === 'seasonal') { const S = season(t0).id, L = col('limited'); if (R() < 0.7) ids.push(add(L[(S + Math.floor(R() * 2)) % L.length])); }
  const cls = Object.keys(KIND)[wk % 8]; if (type === 'event') { for (const i of SHOPARMS.filter((x) => ARMS[x].cls === cls)) ids.push(add(i)); if (R() < 0.6) ids.push(add(EXCL.find((x) => ARMS[x].cls === cls))); }
  const L = ids.filter(Boolean); while (L.length < n) { const x = shop(); if (!x) break; L.unshift(x); } L.sort((a, b) => EST[ARMS[a].rar] - EST[ARMS[b].rar]);
  const lots = L.slice(-n).map((id, i) => { const w = ARMS[id], base = EST[w.rar], v = Math.round(base * (0.85 + R() * 0.3) / 50) * 50, a = R() < 0.72 ? 'ok' : R() < 0.6 ? 'rest' : 'open', copy = a === 'open' && R() < 0.3, start = Math.round(v * 0.35 / 50) * 50; return { i, id, key: `${k}.${i}`, est: [Math.round(v * 0.8 / 50) * 50, Math.round(v * 1.25 / 50) * 50], v, start, auth: a, copy, step: v < 2000 ? 50 : v < 6000 ? 100 : 250, bots: R.shuffle(BOTS.map((_, q) => q)).slice(0, 3).map((q) => ({ q, max: Math.round(v * (0.62 + R() * 0.52) / 50) * 50, e: 0.25 + R() * 0.5 })) }; });
  return { k, type, t0, cls: type === 'event' ? cls : '', open: t0 + PRE, lots, end: t0 + PRE + lots.length * (LOT + GAP) + 4 * MAXLATE };
}
export const slot = (now) => Math.floor(now / STEP);
export function schedule(now, n = 8) { const k = slot(now); return Array.from({ length: n }, (_, i) => sale(k + i)); }
/** One device's view of the running sale */
export class WAuc {
  /** io: { now(), s(), me(): gid, name(), here(): bool, others(): [{gid, name, wb}], set(wb), say(kind, data), save() } */
  constructor(io) { this.io = io; this.k = -1; this.bids = []; this.i = 0; this.ph = 'wait'; this.paid = new Set(); this.auto = 0; }
  get s() { return this.io.s(); }
  /** Where the sale is: { ph: 'preview'|'live'|'gap'|'done', lot, left } */
  tick() {
    const now = this.io.now(), k = slot(now); if (k !== this.k) { this.k = k; this.sale = sale(k); this.bids = []; this.i = 0; this.start = this.sale.open; this.res = []; this.ph = 'preview'; this.quiet = now - this.sale.open > 3000; this.reg = this.s.arms.au.reg === k; if (now > this.sale.open) { const d = now - this.sale.open, step = LOT + GAP; this.i = Math.min(this.sale.lots.length, Math.floor(d / step)); this.start = this.sale.open + this.i * step; } const L = this.s.arms.au.live; if (L && !L.key.startsWith(k + '.')) this.s.arms.au.live = null; else if (L && this.sale.lots[this.i]?.key === L.key) this.bids.push({ g: this.io.me(), n: this.io.name(), v: L.hold, t: now, lot: this.i }); }
    const S = this.sale; if (this.i >= S.lots.length) { this.ph = 'done'; return this; } if (now < this.start) { this.ph = this.i ? 'gap' : 'preview'; this.left = this.start - now; return this; }
    const lot = S.lots[this.i]; if (this.ph !== 'live') { this.ph = 'live'; this.closed = false; const seen = this.s.arms.au.seen, w = this.io.here(); if (w && this.seenK !== lot.key) { this.seenK = lot.key; seen[lot.id] = (seen[lot.id] || 0) + 1; } if (w) this.io.say('open', { lot }); }
    this.hear(); const top = this.top(), last = top ? top.t : 0; let end = this.start + LOT; if (last > end - LATE) end = Math.min(this.start + LOT + MAXLATE, last + LATE); this.end = end; this.left = end - now;
    if (now < end) { if (this.host()) this.bots(lot, now); const n = Math.ceil(this.left / 1000); if (n <= 3 && n > 0 && this.cd !== n && this.io.here()) { this.cd = n; this.io.say('count', { n }); } } else if (!this.closed && now > end + 700) this.close(lot, top); return this;
  }
  host() { const L = this.io.others().filter((q) => q.wb).map((q) => q.gid); return !L.some((g) => g < this.io.me()); }
  top() { let b = null; for (const q of this.bids) if (q.lot === this.i && (!b || q.v > b.v || q.v === b.v && (q.t < b.t || q.t === b.t && q.g < b.g))) b = q; return b; }
  next() { const l = this.sale.lots[this.i], t = this.top(); return t ? t.v + l.step : l.start; }
  /** Take in what other players show. Impossible bids are ignored. */
  hear() { const now = this.io.now(), l = this.sale.lots[this.i]; for (const q of this.io.others()) { const W = q.wb; if (!W || !Array.isArray(W.b)) continue; for (const e of W.b.slice(-8)) { if (!Array.isArray(e) || e[0] !== l.key) continue; const [, v, t, bot] = e, g = Number.isInteger(bot) && bot >= 0 ? 'bot' + bot : q.gid; if (!Number.isFinite(v) || !Number.isFinite(t) || v < l.start || v > l.v * 6 || t > now + 5000 || t < this.start - 5000 || v % 50) continue; if (!this.bids.some((x) => x.g === g && x.v === v && x.lot === this.i)) { this.bids.push({ g, n: g.startsWith('bot') ? BOTS[bot]?.[0] : q.name, v, t, lot: this.i }); if (this.io.here()) this.io.say('bid', { n: this.bids.at(-1).n, v }); this.held(); } } } }
  bots(l, now) { const f = (now - this.start) / LOT, sec = Math.floor(now / 1000); if (sec === this.bs) return; this.bs = sec; const t = this.top(), nx = this.next(), R = rng(`${l.key}.${sec}`); if (this.left < 1500) return; for (const b of l.bots) { const g = 'bot' + b.q; if (t?.g === g || nx > b.max) continue; const p = (t && !t.g.startsWith('bot') ? 0.24 : 0.12) * (0.5 + b.e) * (f > 0.6 ? 1.3 : 1); if (R() < p) { this.bids.push({ g, n: BOTS[b.q][0], v: nx, t: now, lot: this.i, mine: 1, bot: b.q }); if (this.io.here()) this.io.say('bid', { n: BOTS[b.q][0], v: nx }); this.held(); this.pub(); return; } } }
  /** Money is only held while you lead. Being outbid frees it at once. */
  held() { const t = this.top(), H = this.s.arms.au; if (H.live && t && t.g !== this.io.me()) { H.live = null; if (this.io.here()) this.io.say('out', { v: t.v }); this.io.save(); } }
  pub() { const l = this.sale?.lots[this.i]; if (!l) return this.io.set({ b: [] }); this.io.set({ b: this.bids.filter((q) => q.lot === this.i && (q.g === this.io.me() || q.mine)).slice(-6).map((q) => [l.key, q.v, Math.round(q.t), q.bot ?? -1]) }); }
  register() { if (!canAuction(this.s)) return 'The Weapon Auction is still closed for you'; this.reg = true; this.s.arms.au.reg = this.k; this.s.arms.au.n++; this.io.save(); this.pub(); return null; }
  unregister() { if (this.s.arms.au.live) return 'You are leading. A bid cannot be taken back'; this.reg = false; this.s.arms.au.reg = 0; this.io.save(); return null; }
  check(v) { const l = this.sale.lots[this.i], s = this.s; if (!canAuction(s)) return 'The Weapon Auction is still closed for you'; if (!this.reg) return 'Register at the desk first'; if (this.ph !== 'live' || !l || this.left <= 0) return 'No lot is open now'; if (has(s, l.id)) return 'You already own this weapon'; if (this.top()?.g === this.io.me()) return 'You are already leading'; if (v < this.next()) return 'Somebody was faster. The price has gone up'; if (v > l.v * 5) return 'That is far more than this lot can be worth'; if ((v - l.start) % l.step) return 'Bids go up in fixed steps'; if (s.wallet < v) return 'You cannot cover that'; return null; }
  bid(v) { const e = this.check(v); if (e) return e; const now = this.io.now(), l = this.sale.lots[this.i]; this.bids.push({ g: this.io.me(), n: this.io.name(), v, t: now, lot: this.i }); this.s.arms.au.live = { id: l.id, key: l.key, hold: v }; this.io.save(); this.pub(); return null; }
  close(l, top) {
    this.closed = true; const s = this.s, me = top?.g === this.io.me(), A = s.arms.au; let out = 'none'; if (top) { this.res.push({ id: l.id, v: top.v, n: top.n, me }); A.log.unshift([this.io.now(), l.id, top.v, top.n, me ? 1 : 0]); A.log = A.log.slice(0, 60); out = me ? 'won' : 'lost'; } else this.res.push({ id: l.id, v: 0, n: '', me: false });
    if (me && !this.paid.has(l.key) && A.done !== l.key) { this.paid.add(l.key); A.done = l.key; A.live = null; if (s.wallet < top.v) out = 'poor'; else if (has(s, l.id)) out = 'dup'; else if (l.copy) { out = 'copy'; } else { s.tag = `Weapon Auction: ${ARMS[l.id].name}`; s.wallet -= top.v; if (!grantArm(s, l.id, top.v, 'auction', l.key)) { s.tag = 'Weapon Auction: price returned'; s.wallet += top.v; out = 'dup'; } } }
    A.live = null; this.io.save(); if (this.io.here()) this.io.say('close', { lot: l, top, out }); this.i++; this.start = Math.max(this.io.now() + GAP, this.sale.open + this.i * (LOT + GAP)); this.ph = 'gap'; this.cd = 0; this.pub();
  }
}
void clamp;

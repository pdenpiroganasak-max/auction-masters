// Live auction matches between players. Pure rules: no network, no screen.
// Fairness: every player seals a secret for every lot before bidding starts. The clues come from the public part. What the item really is
// depends on all the secrets together, and they are opened only after the hammer falls. So it is fixed before the first bid, and nobody,
// not even the device running the match, can know it early. Every client recomputes and checks each result.
import { rng } from '../core/math.js';
import { SELLERS, STATES, BY } from '../auction/items.js';
import { makeLot, inc, nice } from '../auction/engine.js';
import { investigate, belief, MBY } from '../auction/evidence.js';
import { sha, nonce } from './sha.js';
export const TOOLS = [['visual', 1], ['cert', 1], ['prov', 1], ['hist', 1], ['mat', 2], ['expert', 2], ['scan', 3]], POINTS = 3;
export const MODES = { rank: { name: 'Ranked Auction', lots: 5, bud: 12000 }, prac: { name: 'Practice Match', lots: 5, bud: 12000 }, circle: { name: 'Circle Auction', lots: 5, bud: 12000 }, team: { name: 'Team Auction', lots: 5, bud: 18000, team: 1 }, champ: { name: 'Championship', lots: 5, bud: 14000 }, priv: { name: 'Private Auction', real: 1 } };
export const T = { commit: 7, open: 15, clock: 7, reset: 5, cap: 45, seal: 4, sold: 5.5 };
export const seal = (id, i, n) => sha(`${id}:${i}:${n}`).slice(0, 14);
export const pub = (id, C) => sha(id + JSON.stringify(C)).slice(0, 20);
const STATE = ['authentic', 'disputed', 'replica', 'forged'];
/** Public side of a lot: item, condition, seller and estimate */
export function lotOf(seed, i, mode, skip = []) { const L = makeLot('m' + seed, i === 4 || mode === 'champ' && i > 2 ? 'rare' : 'ordinary', i, false, skip); delete L.truth; L.twists = []; return L; }
export function lotsOf(seed, n, mode) { const L = []; for (let i = 0; i < n; i++) L.push(lotOf(seed, i, mode, L.map((l) => l.itemId))); return L; }
/** What one check shows. Drawn from the public seed, so everybody who runs it sees the same thing. */
export function clue(seed, lot, id) { const S = SELLERS[lot.seller]; let x = rng('ghost' + seed + lot.idx)(), k = 0; while (k < 3 && x > S.p[k]) { x -= S.p[k]; k++; } return investigate({ truth: { state: STATE[k], craft: 0.5 } }, id, rng('clue' + seed + lot.idx + id)); }
const like = (id, st, lean) => { const m = MBY[id]; if (st === 0) return lean > 0 ? m.rel : lean === 0 ? (1 - m.rel) * 0.62 : (1 - m.rel) * 0.38; if (st === 1) return lean > 0 ? 0.34 : lean === 0 ? 0.34 : 0.32; const d = m.rel * (1 - 0.5 * 0.45); return lean < 0 ? d : lean === 0 ? (1 - d) * 0.55 : (1 - d) * 0.45; };
/** Settle the lot: consistent with every check that anyone made, and otherwise decided only by the opened secrets */
export function truth(seed, lot, mask, secrets) { const p = SELLERS[lot.seller].p.slice(0, 3); p.push(1 - p[0] - p[1] - p[2]); TOOLS.forEach(([id], b) => { if (mask & 1 << b) { const l = clue(seed, lot, id).lean; for (let s = 0; s < 4; s++) p[s] *= like(id, s, l); } }); const h = sha(seed + lot.idx + secrets.join('|')), u = parseInt(h.slice(0, 12), 16) / 2 ** 48 * p.reduce((a, b) => a + b, 0); let k = 0, a = p[0]; while (k < 3 && u > a) a += p[++k]; const v = parseInt(h.slice(12, 24), 16) / 2 ** 48, mid = (lot.low + lot.high) / 2; return { state: STATE[k], value: Math.max(10, Math.round(mid * (0.9 + v * 0.2) * STATES[STATE[k]].f)) }; }
export const openAt = (lot) => nice(lot.low * 0.42);
export const nextBid = (pr, led) => led ? pr + inc(pr) : pr;
/** Scores after every settled lot. A lot is worth what it really was, minus what was paid. */
export function scores(cfg, R) { const s = cfg.P.map(() => ({ pts: 0, spent: 0, n: 0 })); for (const r of R) if (r.w >= 0 && r.t) { s[r.w].pts += r.t.value - r.p; s[r.w].spent += r.p; s[r.w].n++; } return s; }
export const purse = (cfg, S, k) => { const M = MODES[cfg.m]; return M.team ? cfg.b - cfg.P.reduce((a, p, i) => a + (p[3] === cfg.P[k][3] ? S[i].spent : 0), 0) : cfg.b - S[k].spent; };
export function ranking(cfg, R) { const S = scores(cfg, R); if (MODES[cfg.m].team) { const t = [0, 1].map((k) => ({ k, pts: cfg.P.reduce((a, p, i) => a + (p[3] === k ? S[i].pts : 0), 0) })).sort((a, b) => b.pts - a.pts); return cfg.P.map((p, i) => ({ i, pts: S[i].pts, n: S[i].n, place: t[0].pts === t[1].pts ? 1 : p[3] === t[0].k ? 1 : 2, team: t.find((x) => x.k === p[3]).pts })).sort((a, b) => a.place - b.place || b.pts - a.pts); } const L = S.map((s, i) => ({ i, ...s })).sort((a, b) => b.pts - a.pts || a.spent - b.spent); L.forEach((l, k) => { l.place = k && l.pts === L[k - 1].pts ? L[k - 1].place : k + 1; }); return L; }
/** Pairwise Elo. Only real people count. */
export function elo(cfg, rank, me) { const P = cfg.P, mine = P[me][4], a = rank.find((r) => r.i === me), o = rank.filter((r) => r.i !== me && !P[r.i][5] && !(MODES[cfg.m].team && P[r.i][3] === P[me][3])); if (!o.length) return 0; let d = 0; for (const r of o) d += (a.place < r.place ? 1 : a.place > r.place ? 0 : 0.5) - 1 / (1 + 10 ** ((P[r.i][4] - mine) / 400)); return Math.round(32 * d / o.length); }
export const RANKS = [[0, 'Bronze Paddle'], [950, 'Silver Paddle'], [1100, 'Gold Paddle'], [1250, 'Master Bidder'], [1400, 'Grand Collector']];
export const rankOf = (m) => RANKS.filter((r) => m >= r[0]).at(-1)[1];
/** Host side. Feed it each player's input; read `view()` to broadcast. */
export class Host {
  /** cfg: { id, m, b, P: [[pid, peer, name, team, mmr, bot]], items? } */
  constructor(cfg, lots) { this.cfg = cfg; this.n = MODES[cfg.m].real ? lots.length : MODES[cfg.m].lots; this.st = 'commit'; this.t = 0; this.C = cfg.P.map(() => null); this.R = []; this.i = 0; this.lots = lots || null; this.seen = {}; this.gone = cfg.P.map(() => false); this.bots = cfg.P.map((p, i) => p[5] ? { i, n: Array.from({ length: this.n }, nonce), r: rng(cfg.id + p[0]), cool: 0 } : null); this.bots.forEach((b) => { if (b) this.C[b.i] = b.n.map((v, i) => seal(cfg.id, i, v)); }); this.rn = cfg.P.map(() => ''); }
  go(st) { this.st = st; this.t = 0; if (st === 'open') { const l = this.lots[this.i]; this.pr = l.start || openAt(l); this.ld = -1; this.mask = 0; this.rn = this.cfg.P.map(() => ''); this.out = this.cfg.P.map((_, k) => this.gone[k]); this.log = []; for (const b of this.bots) if (b) this.think(b); } if (st === 'bid') { this.clk = T.clock + 2; this.age = 0; } }
  /** m: { c: seals, k: [lot, mask], b: [lot, amount], o: lot withdrawn from, r: opened secrets } */
  input(k, m) {
    if (!m || m.id !== this.cfg.id || this.gone[k]) return; const real = MODES[this.cfg.m].real; if (this.st === 'commit' && !this.C[k] && Array.isArray(m.c) && (real || m.c.length === this.n)) this.C[k] = real ? [] : m.c.map((x) => String(x).slice(0, 14)); if ((this.st === 'open' || this.st === 'bid') && m.k?.[0] === this.i && !real) { let v = m.k[1] & 127, c = 0; TOOLS.forEach(([, p], b) => { if (v & 1 << b) c += p; }); if (c <= POINTS) this.mask |= v; }
    if (this.st === 'bid') { if (m.o === this.i && this.ld !== k) this.out[k] = true; if (m.b?.[0] === this.i) this.bid(k, m.b[1]); } if (this.st === 'seal' && !real && !this.rn[k] && m.r?.[this.i] && seal(this.cfg.id, this.i, m.r[this.i]) === this.C[k]?.[this.i]) this.rn[k] = String(m.r[this.i]);
  }
  bid(k, amt) { const n = nextBid(this.pr, this.ld >= 0); if (this.st !== 'bid' || this.ld === k || this.out[k] || amt !== n || this.gone[k]) return false; const real = MODES[this.cfg.m].real; if (real ? this.lots[this.i].own === k : MODES[this.cfg.m].team && this.ld >= 0 && this.cfg.P[this.ld][3] === this.cfg.P[k][3]) return false; if (!real && n > purse(this.cfg, scores(this.cfg, this.R), k)) return false; this.pr = n; this.ld = k; this.clk = Math.max(T.reset, this.clk > T.clock ? T.clock : T.reset); this.log.push([k, n]); return true; }
  leave(k) { if (this.gone[k]) return; this.gone[k] = true; if (this.out) this.out[k] = true; if (this.st === 'commit' && !this.C[k]) this.C[k] = []; }
  think(b) { const l = this.lots[this.i], r = b.r; let pts = POINTS, mask = 0; const ev = []; for (const [id, c] of r.shuffle(TOOLS.slice())) if (c <= pts && ev.length < 3) { pts -= c; mask |= 1 << TOOLS.findIndex((t) => t[0] === id); if (this.seed) ev.push(clue(this.seed, l, id)); } b.mask = mask; const q = belief(SELLERS[l.seller].prior, ev), mid = (l.low + l.high) / 2; b.max = mid * (q + (1 - q) * 0.2) * r.range(0.74, 0.97); b.cool = r.range(0.8, 3); }
  tick(dt) {
    this.t += dt; const cfg = this.cfg, real = MODES[cfg.m].real; if (this.st === 'over') return; if (this.st === 'commit') { const all = this.C.every((c, k) => c || this.gone[k]); if (all || this.t > (['rank', 'champ', 'prac'].includes(cfg.m) ? T.commit : 16)) { this.C.forEach((c, k) => { if (!c) { this.gone[k] = true; this.C[k] = []; } }); if (this.gone.filter((g, k) => !g && !cfg.P[k][5]).length < 1) { this.st = 'over'; return; } if (!real) { this.seed = pub(cfg.id, this.C); this.lots = lotsOf(this.seed, this.n, cfg.m); } this.go('open'); } return; }
    if (this.st === 'open') { if (this.t > 2) for (const b of this.bots) if (b) this.mask |= b.mask; const L = real ? 6 : T.open; if (this.t >= L) this.go('bid'); return; }
    if (this.st === 'bid') { this.clk -= dt; this.age += dt; for (const b of this.bots) if (b && !this.out[b.i] && this.ld !== b.i && (b.cool -= dt) <= 0) { const n = nextBid(this.pr, this.ld >= 0), mate = MODES[cfg.m].team && this.ld >= 0 && cfg.P[this.ld][3] === cfg.P[b.i][3]; if (mate) { b.cool = 1; continue; } if (n > b.max) { this.out[b.i] = true; continue; } this.bid(b.i, n); b.cool = b.r.range(1.2, 3.8); } const left = this.out.filter((o, k) => !o && k !== this.ld && !(real && this.lots[this.i].own === k)).length; if (!left && this.clk > 1.6) this.clk = 1.6; if (this.clk <= 0 || this.age > T.cap) this.go(real ? 'sold' : 'seal'); if (this.st === 'sold') this.R.push({ w: this.ld, p: this.ld < 0 ? 0 : this.pr, m: 0, s: [] }); return; }
    if (this.st === 'seal') { for (const b of this.bots) if (b) this.rn[b.i] = b.n[this.i]; if (cfg.P.every((_, k) => this.rn[k] || this.gone[k]) || this.t > T.seal) { this.R.push({ w: this.ld, p: this.ld < 0 ? 0 : this.pr, m: this.mask, s: this.rn.slice(), t: truth(this.seed, this.lots[this.i], this.mask, this.rn) }); this.go('sold'); } return; }
    if (this.st === 'sold' && this.t >= T.sold) { this.i++; if (this.i >= this.n) this.st = 'over'; else this.go('open'); }
  }
  /** Small enough to broadcast several times a second */
  view() { const v = { cfg: this.cfg, st: this.st, i: this.i, R: this.R.map((r) => [r.w, r.p, r.m, ...(r.s.length ? [r.s.join(',')] : [])]) }; if (this.st !== 'commit') { v.C = this.C; v.pr = this.pr; v.ld = this.ld; v.o = this.out?.map((x) => x ? 1 : 0).join(''); v.g = this.gone.map((x) => x ? 1 : 0).join(''); v.k = this.st === 'bid' || this.st === 'open' ? 0 : this.mask; v.cl = Math.max(0, Math.round((this.st === 'open' ? (MODES[this.cfg.m].real ? 6 : T.open) - this.t : this.st === 'bid' ? this.clk : 0) * 10) / 10); } return v; }
}
/** Client side: rebuild everything from the host's broadcast and check it */
export function rebuild(v) {
  const cfg = v.cfg, real = MODES[cfg.m]?.real, seed = v.C && !real ? pub(cfg.id, v.C) : '', lots = real ? cfg.items || [] : seed ? lotsOf(seed, MODES[cfg.m].lots, cfg.m) : [], bad = []; const R = (v.R || []).map(([w, p, m, s], i) => { if (real) return { w, p, m: 0, s: [] }; const S = String(s || '').split(','); S.forEach((x, k) => { if (x && seal(cfg.id, i, x) !== v.C[k]?.[i]) bad.push([i, k]); }); return { w, p, m, s: S, t: truth(seed, lots[i], m, S) }; }); return { cfg, seed, lots, R, bad };
}
export { BY };

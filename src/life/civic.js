// The house's own paperwork: a daily bounty board and appeals against fines. Pure rules over the save.
// Both are additions made for AUCTION MASTERS from the phase list ("Bounty System", "Appeal System"). They are proposals, not LOST FRONTIER canon.
import { rng } from '../core/math.js';
import { CATS } from '../auction/items.js';
import { CONTRA } from './market.js';
export const PICKS = 3;
/** Things the house pays to have done. ev: the event that counts, ok: which ones count, n: how many. Nothing here takes an item away from you. */
export const JOBS = {
  copy: { t: 'Expose a copy', x: 'Have any piece verified as a replica or a forgery.', ev: 'verify', ok: (d) => d.state === 'replica' || d.state === 'forged', vc: 220, by: 'Authentication Center' },
  real: { t: 'Wanted: genuine {c}', x: 'Have a piece from this category verified as authentic. You keep it.', ev: 'verify', ok: (d, b) => d.state === 'authentic' && d.cat === b.c, vc: 200, by: 'Appraisal Lab', cat: true },
  seal: { t: 'Three clean certificates', x: 'Have three pieces verified, whatever the answer.', ev: 'verify', ok: () => true, n: 3, vc: 180, by: 'Authentication Center' },
  hand: { t: 'Off the street', x: 'Hand in a banned item at the amnesty point on B1.', ev: 'amnesty', ok: () => true, vc: 260, by: 'Tower Security' },
  title: { t: 'Settle a title', x: 'Take a disputed piece to its hearing.', ev: 'hearing', ok: () => true, vc: 240, by: 'Registry' },
  mend: { t: 'Steady hands', x: 'Restore a piece in the Authentication Center.', ev: 'restore', ok: () => true, vc: 140, by: 'Restoration bench' },
  ring: { t: 'Test the locks', x: 'Win any arena trial.', ev: 'arena', ok: () => true, vc: 160, by: 'Arena Gate' },
  swap: { t: 'Keep things moving', x: 'Complete a trade with a rival or another player.', ev: 'trade', ok: () => true, vc: 150, by: 'Trading Table' },
};
export class Civic {
  constructor(house) { this.h = house; }
  get s() { return this.h.s; }
  day() { const d = new Date(this.h.now()); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  // ---------- bounties
  /** Three jobs a day, the same three however often you look. One of each at most. */
  board() { const s = this.s, d = this.day(); if (s.bty.d !== d) Object.assign(s.bty, { d, n: {}, got: [] }); if (this.key !== d) { this.key = d; const r = rng('bounty' + d), K = Object.keys(JOBS), cats = Object.keys(CATS).filter((c) => !['weapon', 'divine', 'egg'].includes(c)); this.list = r.shuffle(K).slice(0, PICKS).map((k) => { const J = JOBS[k], c = J.cat ? r.pick(cats) : ''; return { k, c, t: J.t.replace('{c}', c ? CATS[c].toLowerCase() : ''), x: J.x, by: J.by, n: J.n || 1, vc: J.vc }; }); } return this.list.map((b) => ({ ...b, at: Math.min(b.n, s.bty.n[b.k] || 0), got: s.bty.got.includes(b.k) })); }
  /** Something happened in the game. Returns the bounties that just became ready. */
  tell(ev, d = {}) { const s = this.s, out = []; for (const b of this.board()) { const J = JOBS[b.k]; if (J.ev !== ev || b.got || b.at >= b.n || !J.ok(d, b)) continue; s.bty.n[b.k] = b.at + 1; if (b.at + 1 >= b.n) out.push(b); } return out; }
  claim(k) { const s = this.s, b = this.board().find((x) => x.k === k); if (!b || b.got || b.at < b.n) return 0; s.bty.got.push(k); s.bty.all = (s.bty.all || 0) + 1; s.tag = `Bounty: ${b.t}`; s.wallet += b.vc; this.h.st.save(); return b.vc; }
  // ---------- appeals
  /** A fine opens a file. What is wrong with it, if anything, is decided by the search itself, before the player reads a word. */
  open(goods, fine, owed) { const s = this.s; s.law.file = { seed: `f${s.law.found}${this.day()}${s.name}${goods.join('')}`, goods: goods.slice(0, 12), fine, owed, d: s.cal.day, first: s.law.found <= 1, done: '' }; }
  /** Four papers. A flawed file contradicts itself in exactly one place. */
  file() {
    const F = this.s.law.file; if (!F) return null; const r = rng('case' + F.seed), flaw = r() < 0.45 ? r.pick(['time', 'count', 'place', 'seal']) : '', n = F.goods.length, m0 = 60 * r.int(10, 20) + r.int(0, 59), hm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, seal = r.int(1000, 9999), off = r.pick(['Officer Tan', 'Officer Reyes', 'Officer Lind']), names = F.goods.map((g) => CONTRA[g]?.name || 'Banned item').join(', ');
    return { ...F, flaw, papers: [['Search report', `${off}. Search at ${hm(m0)}, lift hall of floor ${flaw === 'place' ? '4' : 'B1'}. ${flaw === 'count' ? n + 1 : n} banned item${(flaw === 'count' ? n + 1 : n) === 1 ? '' : 's'} taken. Evidence seal ${seal}.`], ['Evidence bag', `Seal ${flaw === 'seal' ? seal + r.pick([9, 18, -27, 90]) : seal}. Contents: ${names}. Count: ${n}.`], ['Lift log', `${this.s.name}: called on B1 at ${hm(m0 - 2)}. Lift held for a search on B1.`], ['Fine notice', `Signed by ${off} at ${hm(flaw === 'time' ? m0 - r.int(18, 45) : m0 + r.int(6, 19))}, after the search. Amount ${F.fine.toLocaleString('en-US')} VC.`]] };
  }
  /** what: 'time' | 'count' | 'place' | 'seal' to challenge the file, or 'mercy' to accept it and ask for leniency. One answer per fine. */
  appeal(what) {
    const s = this.s, L = s.law, C = this.file(); if (!C || C.done) return null; let back = 0, res; if (what === 'mercy') { back = Math.round(C.fine * (C.first ? 0.3 : 0.1)); res = 'mercy'; } else if (C.flaw && what === C.flaw) { back = C.fine; res = 'won'; } else res = 'lost';
    L.file.done = res; const D = this.h.debt, i = L.src.findIndex((x) => x.k === 'fine'), off = i >= 0 ? Math.min(back, L.debt, L.src[i].v) : 0; if (off) { L.src[i].v -= off; if (L.src[i].v <= 0) L.src.splice(i, 1); D.less(off, 'evidence'); } if (back > off) { s.tag = res === 'won' ? 'Appeal upheld: fine returned' : 'Appeal: fine reduced'; s.wallet += back - off; } this.h.st.save(); return { res, back, off, paid: back - off, flaw: C.flaw };
  }
}
export const cleanCivic = (B, F) => { const O = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, n = (v, b) => Number.isFinite(v) ? Math.max(0, Math.min(b, Math.floor(v))) : 0; B = O(B); const bty = { d: String(B.d || '').slice(0, 12), n: Object.fromEntries(Object.entries(O(B.n)).filter(([k]) => JOBS[k]).map(([k, v]) => [k, n(v, 9)])), got: (Array.isArray(B.got) ? B.got : []).filter((k) => JOBS[k]).slice(0, 8), all: n(B.all, 1e6) }; const f = F && typeof F === 'object' && Array.isArray(F.goods) ? { seed: String(F.seed || '').slice(0, 200), goods: F.goods.filter((g) => CONTRA[g]).slice(0, 12), fine: n(F.fine, 1e8), owed: n(F.owed, 1e8), d: n(F.d, 1e6), first: !!F.first, done: ['won', 'lost', 'mercy'].includes(F.done) ? F.done : '' } : null; return [bty, f && f.goods.length && f.fine ? f : null]; };

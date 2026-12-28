// Debt, enforcement and detention (design bible, Part 16). Pure logic over the save.
// Rules the player can rely on:
//  1. Debt only comes from a loan you asked for or a fine for goods that were really found on you. Each entry keeps its evidence.
//  2. Paying in full, at any moment before capture, cancels everything.
//  3. Time here moves only while you play (20 minutes) or when you sleep (a night). Never while you are away.
//  4. Detention ends when any one of its conditions is met. It is only Game Over if ten days pass with none met.
export const LOANS = [500, 1000, 2000, 3000], FEE = 0.08, UNIT = 1200, SEARCH = 600, DAYS = 10, SHARE = 0.10, SHIFTS = 2;
export const STAGE = ['No debt', 'Payment due', 'Debt warning', 'Final notice', 'Enforcement search'];
export const fresh = () => ({ debt: 0, due: 0, found: 0, clean: 0, orig: 0, left: 0, stage: 0, t: 0, acc: 0, src: [], jail: null, times: 0, seen: [], broke: false, file: null });
export class Debt {
  constructor(house) { this.h = house; }
  get s() { return this.h.s; }
  get L() { return this.s.law; }
  save() { this.h.st.save(); }
  add(v, k, what) { const L = this.L; v = Math.round(v); if (v <= 0) return; L.debt += v; L.orig = L.debt; if (!L.stage) { L.stage = 1; L.left = 0; L.acc = 0; } L.left = Math.max(L.left, L.stage === 1 ? (k === 'loan' ? 8 : 5) : L.left); L.src.unshift({ k, v, d: this.s.cal.day, w: String(what).slice(0, 120) }); L.src.length = Math.min(L.src.length, 12); this.save(); }
  borrow(n) { const L = this.L; if (!LOANS.includes(n)) return 'That amount is not offered'; if (L.debt) return 'Settle what you owe first'; if (L.jail) return 'Not from in here'; this.s.tag = 'House credit'; this.s.wallet += n; this.add(n * (1 + FEE), 'loan', `House credit of ${n.toLocaleString('en-US')} VC, signed by ${this.s.name}, 8% fee`); return null; }
  pay(n = this.L.debt) { const L = this.L, v = Math.min(Math.floor(n), this.s.wallet, L.debt); if (!(v > 0)) return 0; this.s.tag = 'Debt payment'; this.s.wallet -= v; this.less(v, 'paid'); return v; }
  less(v, how) { const L = this.L; L.debt = Math.max(0, L.debt - Math.round(v)); if (!L.debt) { const j = L.jail; Object.assign(L, { orig: 0, left: 0, stage: 0, t: 0, src: [], jail: null }); if (j) this.freed = how; } this.save(); }
  /** One unit of time: a night, or twenty minutes of play. Returns the new stage when it changes. */
  pass(n = 1) { const L = this.L; if (!L.debt || L.jail) return 0; let r = 0; while (n-- > 0 && L.stage < 4) { L.left--; if (L.left > 0) continue; L.stage++; L.left = 2; r = L.stage; if (L.stage === 4) { L.t = SEARCH; L.left = 0; } } this.save(); return r; }
  /** Called with real play time. Returns 'capture' when the repayment window closes. */
  tick(dt) { const L = this.L; if (!L.debt || L.jail) return 0; if (L.stage === 4) { L.t -= dt; return L.t <= 0 ? 'capture' : 0; } L.acc += dt; if (L.acc >= UNIT) { L.acc = 0; return this.pass(1); } return 0; }
  capture() { const L = this.L; if (!L.debt || L.jail) return false; L.jail = { day: 1, good: 0, duty: false, shifts: 0, plan: false, friend: '', from: L.debt, over: false }; L.orig = L.debt; L.stage = 0; L.t = 0; L.times++; this.save(); return true; }
  get jail() { return this.L.jail; }
  get share() { return Math.max(1, Math.ceil(this.L.orig * SHARE)); }
  // ---------- ways out
  /** q: 0 to 1, how well the shift went */
  work(q) { const j = this.jail; if (!j || j.shifts >= SHIFTS) return 0; j.shifts++; j.duty = true; const v = Math.min(this.L.debt, Math.round(this.share * (0.4 + 0.6 * Math.max(0, Math.min(1, q))))); this.less(v, 'worked'); this.save(); return v; }
  read() { const j = this.jail; if (!j || j.duty) return false; j.duty = true; this.save(); return true; }
  /** Sleep in the cell. A day with a duty done counts, and takes a tenth off. */
  night() { const j = this.jail; if (!j || j.over) return null; const good = j.duty; j.duty = false; j.shifts = 0; j.day++; let off = 0; if (good) { j.good++; off = Math.min(this.L.debt, this.share); this.less(off, 'served'); } if (this.L.jail && j.day > DAYS) j.over = true; this.save(); return { good, off, over: !!this.L.jail?.over, free: !this.L.jail }; }
  /** Someone you have been kind to speaks for you. Once. */
  friends() { return Object.entries(this.s.folk).filter(([, f]) => f.b >= 40).sort((a, b) => b[1].b - a[1].b).map(([n]) => n); }
  vouch(n) { const j = this.jail; if (!j || j.friend || !this.friends().includes(n)) return 0; j.friend = n; const v = Math.min(this.L.debt, Math.round(this.L.orig * 0.15)); this.less(v, 'vouched'); this.save(); return v; }
  /** Pay three tenths now, leave, and owe the rest. Once per detention. */
  planCost() { return Math.ceil(this.L.debt * 0.3); }
  plan() { const L = this.L, j = this.jail; if (!j) return 'You are not detained'; if (j.plan || L.times > 1 && L.broke) return 'A plan was already used'; const v = this.planCost(); if (this.s.wallet < v) return 'You cannot cover the first payment'; this.s.tag = 'First instalment of a payment plan'; this.s.wallet -= v; L.debt -= v; L.orig = L.debt; L.jail = null; L.stage = 1; L.left = 6; L.acc = 0; L.broke = true; this.freed = 'plan'; this.save(); return null; }
  /** Every debt must have its evidence on file. If there is none, nobody can be held. */
  review() { const L = this.L; if (L.jail && !L.src.length) { this.less(L.debt, 'evidence'); return []; } return L.src; }
  /** After Game Over: back to the morning of the capture, with the same debt */
  retry() { const L = this.L, j = L.jail; if (!j) return; L.debt = L.orig = j.from; Object.assign(j, { day: 1, good: 0, duty: false, shifts: 0, over: false, friend: '' }); this.save(); }
}
/** Read a law record from an untrusted or older save */
export function cleanLaw(W, day) { const n = (v, d = 0, b = 1e8) => Number.isFinite(v) ? Math.max(0, Math.min(b, Math.floor(v))) : d, L = fresh(); W = W && typeof W === 'object' ? W : {}; for (const k of ['debt', 'due', 'found', 'clean', 'orig', 'left', 'times']) L[k] = n(W[k]); L.stage = n(W.stage, 0, 4); L.t = n(W.t, 0, SEARCH); L.acc = n(W.acc, 0, UNIT); L.broke = !!W.broke; L.src = (Array.isArray(W.src) ? W.src : []).filter((x) => x && Number.isFinite(x.v)).slice(0, 12).map((x) => ({ k: x.k === 'loan' ? 'loan' : 'fine', v: n(x.v), d: n(x.d, 1), w: String(x.w || '').slice(0, 120) })); L.seen = (Array.isArray(W.seen) ? W.seen : []).filter((x) => Number.isInteger(x)).slice(0, 4); if (L.debt && !L.src.length) L.src = [{ k: 'fine', v: L.debt, d: day, w: 'Unpaid part of a fine for banned goods found in your bag' }]; if (L.debt && !L.orig) L.orig = L.debt; const j = W.jail; if (j && typeof j === 'object' && L.debt) L.jail = { day: Math.max(1, n(j.day, 1, 99)), good: n(j.good, 0, 99), duty: !!j.duty, shifts: n(j.shifts, 0, 9), plan: !!j.plan, friend: String(j.friend || '').slice(0, 20), from: n(j.from, L.debt), over: !!j.over }; if (!L.debt) Object.assign(L, { orig: 0, left: 0, stage: 0, t: 0, src: [] }); else if (!L.jail && !L.stage) { L.stage = 1; L.left = 5; } return L; }

// FRONTIER LIVE and the outside world: one clock for everybody, the shared total, votes, and claims that a server has checked. Three ways to run:
//   api   the backend of this game (backend/): it keeps the rotation, checks missions and stages, and is the only one that hands out rewards
//   art   the page as an artifact: the rotation follows the shared rule and the server's clock; totals come from everybody's own small entry; rewards are checked on this device
//   none  a plain web host, or a file opened from disk: the shared rule, with the web server's clock if there is one
import { BASE, prize, turn, world, atOf, COMMIN, GOAL } from './frontier.js';
const Z = (e) => { throw e; };
export class LiveNet {
  constructor(g) { this.g = g; this.kind = 'none'; this.base = document.querySelector('meta[name="lf-api"]')?.content || globalThis.LF_API || ''; this.t = 1; this.role = null; this.ok = false; this.wait = 20; this.busy = false; this.V = {}; this.sent = {}; }
  get s() { return this.g.s; } get S() { return this.s.fl; } get F() { return this.g.fl; }
  /** Does a backend decide about rewards? */
  get on() { return this.kind === 'api'; }
  async call(path, body, o = {}) {
    const h = { 'x-lf': '1' }; if (body !== undefined) h['content-type'] = 'application/json'; if (this.S.pid && this.S.key && !o.anon) h.authorization = `Bearer ${this.S.pid}.${this.S.key}`; const c = new AbortController(), id = setTimeout(() => c.abort(), 12e3); let r; try { r = await fetch(this.base + path, { method: body === undefined ? 'GET' : 'POST', headers: h, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'same-origin', signal: c.signal, cache: 'no-store' }); } catch { throw new Error('The live service cannot be reached right now'); } finally { clearTimeout(id); } let j = null; try { j = await r.json(); } catch { /* no text */ } if (!r.ok) { const e = new Error(j?.err || 'The live service cannot be reached right now'); e.code = r.status; throw e; } return j;
  }
  tick(dt) { if ((this.t -= dt) > 0 || this.now) return; this.now = true; this.sync().catch(() => { this.ok = false; this.wait = Math.min(300, this.wait * 2); this.t = this.wait; }).finally(() => { this.now = false; }); }
  soon() { this.t = Math.min(this.t, 0.5); }
  changed() { this.V = {}; this.total = null; this.soon(); }
  /** The clock of the web server that delivered this page, from the header every server sends. Good to about a second. */
  async clock() { if (!/^https?:$/.test(location.protocol)) return null; const t0 = Date.now(), r = await fetch('version.json?t=' + t0, { cache: 'no-store' }), t1 = Date.now(), d = Date.parse(r.headers.get('date') || ''), age = Number(r.headers.get('age')) || 0; if (!Number.isFinite(d)) return null; return d + age * 1000 + 500 - (t0 + t1) / 2; }
  /** The clock of the artifact's database: a short lease says when it ends, and that time comes from the server. For people who may write there. */
  async lease() { const N = this.g.net; if (!N.uid) return null; const t0 = Date.now(), r = await N.db.doc(['live', N.uid, 'clock', 'c'].join('/')).acquire({ holder: 'c' + Math.random().toString(36).slice(2), ttlMs: 1000 }), t1 = Date.now(), d = Date.parse(r?.expiresAt || ''); return r?.acquired && Number.isFinite(d) ? d - 1000 - (t0 + t1) / 2 : null; }
  async sync() {
    const F = this.F, g = this.g, tick = Date.now() - performance.now(); if (this.beat !== undefined && Math.abs(tick - this.beat) > 5000) this.dated = this.leased = false; this.beat = tick; // somebody moved the clock of the device: ask the server again
    if (this.base) { this.kind = 'api'; const t0 = Date.now(), j = await this.call('/state', undefined, { anon: true }), t1 = Date.now(); this.ok = true; this.wait = 20; this.t = 36 + Math.random() * 10; F.set({ epoch: j.epoch, day: j.day, held: j.held, halt: j.halt, flags: j.flags || {} }, j.now - g.house.now() + (t1 - t0) / 2, 'service'); this.total = j.total ? { n: j.n, p: j.total.p, who: j.total.who } : null; if (j.votes) this.V = j.votes; if (g.mode === 'play') await this.me(); return; }
    if (!this.dated) { this.dated = true; try { const d = await this.clock(); if (d !== null) { this.date = d - (g.house.now() - Date.now()); this.redo = 0; } } catch { this.dated = false; this.redo = (this.redo || 0) + 1; if (this.redo > 3) this.dated = true; } } if (this.date !== undefined && this.date !== null) { F.off = this.date; F.src = 'server'; } this.lastDate = Date.now();
    if (g.net.db) { if (!this.leased) { this.leased = true; try { const d = await this.lease(); if (d !== null) { this.date = d - (g.house.now() - Date.now()); F.off = this.date; F.src = 'server'; } } catch { /* people who may only look: the clock of the web server has to do */ } } this.kind = 'art'; this.role = g.net.owner ? 'owner' : null; let st = {}; try { const d = await g.net.db.doc('news/frontier').get(); if (d.exists) st = d.data(); } catch { /* the plan is optional */ } this.ok = true; this.t = 40; F.set({ ...BASE, held: Number(st.held) || 0, halt: st.halt?.t ? { t: Number(st.halt.t) } : null, flags: st.flags || {} }, undefined, F.src); this.st = st; await this.share(); return; }
    this.kind = 'none'; this.t = 90; F.set({ ...BASE }, undefined, F.src);
  }
  // ---------- the shared total in the artifact: every player owns one small entry with their points
  async share() {
    const N = this.g.net, F = this.F, w = world(F.st, F.now()), n = w.n; if (!N.uid) return; const a = atOf(this.S, n, F.now()), p = Math.floor(Math.min(a.pts, 5000)), v = a.votes || {}; if (p > 0 && this.sent.p !== p + JSON.stringify(v) && !F.local) { try { await N.db.doc('live/' + N.uid).set({ n, p, v, t: Math.round(F.now()) }); this.sent.p = p + JSON.stringify(v); } catch { /* people who may only look cannot write */ } }
    const q = await N.db.collection('live').limit(500).get(); let P = 0, who = 0; const V = {}; for (const d of q.docs) { const x = d.data(); if (!x || x.n !== n || !Number.isFinite(x.p)) continue; P += Math.max(0, Math.min(5000, x.p)); who++; if (x.v && typeof x.v === 'object') for (const [k, c] of Object.entries(x.v)) if (/^\d$/.test(k) && (c === 0 || c === 1)) (V[k] ||= [0, 0])[c]++; } this.total = { n, p: P, who }; this.V = V; this.community();
  }
  /** The reward for everybody who helped, once the shared goal is reached */
  community() { const F = this.F, n = F.W?.n, a = n === undefined ? null : this.S.at[n]; if (!a || a.com || !this.total || this.total.n !== n || this.total.p < GOAL || a.pts < COMMIN || F.local) return; a.com = 1; if (this.on) { this.S.due.push(`${n}-c`); this.flush(); } else F.pay(n, 'c', [{ k: 'vc', n: 80 }]); }
  vote(k, pick) { const F = this.F; if (F.local) return; const a = F.a; (a.votes ||= {})[k] = pick; if (this.on) this.call('/vote', { n: F.W.n, k, v: pick }).then((j) => { this.V = j.votes; }).catch(() => {}); else this.soon(); (this.V[k] ||= [0, 0])[pick]++; }
  votes(k) { return this.kind === 'none' ? null : this.V[k] || null; }
  // ---------- the backend
  async me() {
    const S = this.S, F = this.F, A = this.g.acct; if (A.api.out || A.api.clash) return; if (!S.pid || !A.me) await A.api.hello(true); if (!S.pid || A.api.out) return; try { if (!this.all) { const j = await this.call('/mine'); for (const x of j.tx) this.give(x, true); this.all = true; } const n = F.W?.n; if (n !== undefined && !F.st.halt && !F.local) { const a = atOf(S, n, F.now()); if (this.joined !== n) { await this.call('/join', { n }); this.joined = n; } const j = await this.call('/points', { n, p: Math.floor(a.pts) }); this.total = { n, p: j.p, who: j.who }; this.community(); } } catch (e) { if (e.code === 401) { this.all = false; this.joined = undefined; await A.api.hello(true); } Z(e); } await this.flush();
  }
  /** Puts a delivery of the service into the save, once for each delivery number */
  give(x, old) { const m = /^e(\d+)-(t[0-3]|c)$/.exec(x.id); if (!m) return; const n = +m[1], t = m[2] === 'c' ? 'c' : +m[2][1], L = t === 'c' ? [{ k: 'vc', n: 80 }] : prize(this.F.evOf(turn(n).no), t); const got = this.F.pay(n, t, L, x.id); void old; return got; }
  /** Finished missions and stages wait here until the service has seen them. Nothing is lost when the connection is gone for a while. */
  async flush() {
    if (!this.on || !this.ok || this.busy || !this.S.pid || !this.S.due.length) return; if (this.hold > Date.now()) return; this.busy = true; const S = this.S; try { while (S.due.length) { const d = S.due[0], m = /^(\d+)-([mtc])(\d*)$/.exec(d), n = +m[1]; try { if (this.joined !== n && n === this.F.W.n) { await this.call('/join', { n }); this.joined = n; } if (m[2] === 'm') await this.call('/mission', { n, i: +m[3] }); else { const j = await this.call('/claim', { n, t: m[2] === 'c' ? 'c' : +m[3] }); this.give(j.tx); } } catch (e) { if (!e.code || e.code >= 500 || e.code === 429 || e.code === 425) { if (e.code === 425) { S.due.push(S.due.shift()); } this.hold = Date.now() + (e.code === 425 ? 6000 : 20000); this.last = e.message; break; } this.last = e.message; } S.due.shift(); } this.g.store.save(); } finally { this.busy = false; }
  }
  async recover(code) { const [pid, key] = String(code).trim().split('.'); if (!pid || !key) throw new Error('That is not a player code'); const S = this.S, old = [S.pid, S.key]; [S.pid, S.key] = [pid, key]; try { const j = await this.call('/mine'); for (const x of j.tx) this.give(x, true); } catch (e) { [S.pid, S.key] = old; throw e.code === 401 ? new Error('That is not a player code') : e; } this.joined = undefined; this.all = true; this.g.store.save(); }
  code() { return this.S.pid && this.S.key ? `${this.S.pid}.${this.S.key}` : ''; }
  // ---------- developer tools. The backend checks every one of them again; in the artifact only its owner can write the plan.
  async dev(what, body = {}) {
    if (this.kind === 'api') return this.call('/dev/' + what, body); if (this.kind !== 'art' || this.role !== 'owner') throw new Error('Only the developer of this copy can do that'); const now = this.F.now(), by = this.s.name, D = this.g.net.db.doc('news/frontier'), x = await D.get(), st = { held: 0, halt: null, flags: {}, log: [], ...(x.exists ? x.data() : {}) }, log = (d) => { st.log = [...st.log, { t: Math.round(now), by, a: what, d }].slice(-60); };
    if (what === 'panel') { const w = world({ ...BASE, ...st }, now); return { role: 'owner', name: by, now, w, st: { ...BASE, ...st }, log: st.log.slice().reverse(), turns: Array.from({ length: Math.min(12, w.n + 1) }, (_, i) => ({ ...turn(w.n - i), who: null })), staff: [] }; } if (what === 'halt') { if (!st.halt) st.halt = { t: Math.round(now) }; log(''); } else if (what === 'resume') { if (st.halt) { st.held = (Number(st.held) || 0) + Math.max(0, Math.round(now) - st.halt.t); st.halt = null; } log(''); } else if (what === 'content') { const k = String(body.no | 0); if (body.plain) st.flags[k] = 1; else delete st.flags[k]; log(`${k} ${body.plain ? 'simple' : 'full'}`); } else throw new Error('This needs the backend'); await D.set(st); this.soon(); return { ok: 1 };
  }
  /** May this player open the developer tools at all? */
  get devs() { return this.kind === 'art' ? this.role === 'owner' : this.kind === 'api' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); }
}

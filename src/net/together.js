// Playing together outside Claude. The game speaks to the platform through three services (room, db, user); this file offers the same three on top of Supabase, so rooms, matches, trades and leaderboards run unchanged.
// Every open game sends its own state to the database and gets the states of the others back (supabase/migrations, lf.sync). The database knows from the verified session whose state it is.
const FAST = ['H', 'M', 'D', 'B', 'T'], tabId = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return [...a].map((v) => (v % 36).toString(36)).join(''); };
export class Together {
  /** rpc(name, body): the one database function. keep(name, body): the same while the page closes */
  constructor(rpc, keep) {
    this.rpc = rpc; this.keep = keep; this.k = tabId(); this.me = {}; this.dirty = true; this.K = new Map(); this.hs = []; this.cs = []; this.id = ''; this.on = false; this.up = null; this.bad = 0; this.quiet = 0; this.run = 0; this.off = 0; this.ms = 0;
    const T = this; this.room = { presence: async (p) => { const m = { ...T.me }; for (const k in p) if (p[k] === null || p[k] === undefined) delete m[k]; else m[k] = JSON.parse(JSON.stringify(p[k])); if (JSON.stringify(m).length > 8000) throw Object.assign(new Error('too large'), { code: 'invalid_argument' }); T.me = m; T.dirty = true; T.quiet = 0; T.wake(); }, peers: () => T.list(), onPeers: (h) => { T.hs.push(h); setTimeout(() => h({ peers: T.list() }), 0); return () => { T.hs = T.hs.filter((x) => x !== h); }; }, connected: () => !!T.up, onConnection: (h) => { T.cs.push(h); setTimeout(() => h(!!T.up), 0); return () => {}; }, emit: async () => {}, on: () => () => {} };
    const snap = (id, d) => ({ id, exists: d !== null && d !== undefined, data: () => d ?? undefined }), mine = () => T.rpc('time').then((r) => r.t);
    const doc = (path) => { const [c, ...r] = path.split('/'), id = r.join('/'), q = { c, id }; return { get: async () => snap(id, (await T.rpc('dget', q)).d), set: (d) => T.rpc('dset', { ...q, d }), delete: () => T.rpc('ddel', q), acquire: async (o) => ({ acquired: true, expiresAt: new Date(await mine() + Math.max(1000, o?.ttlMs || 0)).toISOString() }) }; };
    const col = (c, o = {}) => ({ orderBy: () => col(c, o), limit: (n) => col(c, { ...o, n }), get: async () => ({ docs: (await T.rpc('dlist', { c, n: o.n || 100 })).l.map(([i, d]) => snap(i, d)) }), add: async () => { throw new Error('read only'); } }); this.db = { doc, collection: col };
  }
  list() { const L = [...this.K].filter(([, q]) => q.o).map(([, q]) => q.o); if (this.id) L.push(Object.freeze({ peer: `${this.id}.${this.k}`, by: this.id, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: this.me })); return L; }
  tell() { const L = this.list(); for (const h of this.hs) h({ peers: L }); }
  link(v) { if (this.up === v) return; this.up = v; for (const h of this.cs) h(v); }
  start() { if (this.on) return; this.on = true; this.dirty = true; this.bad = 0; this.loop(++this.run); }
  /** Leaving: the others see it at once */
  stop() { if (!this.on) return; this.on = false; this.run++; clearTimeout(this.tm); this.go = null; this.keep('sync', { k: this.k, x: 1 }); this.K.clear(); this.link(false); this.tell(); }
  wake() { if (this.go && this.wait > 60 && performance.now() - this.last > this.gap()) { const f = this.go; this.go = null; clearTimeout(this.tm); f(); } }
  /** The shortest pause between two questions. A fight, a match or a trade is quick; walking about is calmer; a full tower is calmer still. */
  gap() { return FAST.some((k) => this.me[k]) ? 90 : 230 + 12 * this.K.size; }
  pause() { if (this.bad) return Math.min(8000, 500 * 2 ** this.bad); if (FAST.some((k) => this.me[k])) return this.gap(); if (!this.K.size) return 2500; return this.quiet > 40 ? 900 : this.gap(); }
  async loop(run) {
    while (this.on && this.run === run) {
      this.last = performance.now(); const p = this.dirty ? this.me : undefined; this.dirty = false; let j; try { const h = {}; for (const [k, q] of this.K) h[k] = q.v; j = await this.rpc('sync', { k: this.k, h, ...(p ? { p: JSON.stringify(p) } : {}) }); } catch (e) { if (this.run !== run) return; if (p) this.dirty = true; if (e.code === 401 || e.code === 403) { this.on = false; this.K.clear(); this.link(false); this.tell(); this.out?.(e); return; } this.bad = Math.min(4, this.bad + 1); this.link(false); }
      if (this.run !== run) return; if (j) { this.ms = performance.now() - this.last; this.bad = 0; if (j.slow) { if (p) this.dirty = true; } else { this.id = j.id; if (j.again) this.dirty = true; this.take(j.l); this.link(true); } }
      this.wait = this.dirty && j ? this.gap() : this.pause(); await new Promise((r) => { this.go = r; this.tm = setTimeout(() => { this.go = null; r(); }, this.wait); });
    }
  }
  take(l) { let ch = !this.told; const S = new Set(); for (const [k, v, g, p] of l) { S.add(k); const q = this.K.get(k); if (q && q.v === v && !p) continue; if (!p) continue; const by = k.split('.')[0]; let o; try { o = JSON.parse(p); } catch { continue; } if (!o || typeof o !== 'object') continue; this.K.set(k, { v, o: Object.freeze({ peer: k, by, isMe: by === this.id, sameTab: false, kind: 'viewer', guest: !!g, presence: Object.freeze(o) }) }); ch = true; } for (const k of [...this.K.keys()]) if (!S.has(k)) { this.K.delete(k); ch = true; } this.told = true; this.quiet = ch ? 0 : this.quiet + 1; if (ch) this.tell(); }
}

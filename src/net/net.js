// Connection to everyone who has the game open right now. All live play travels as "presence": each player publishes their own current state,
// and everyone reads it. Nothing here is needed to play alone: if the connection is missing, the tower simply stays single-player.
import { clamp } from '../core/math.js';
import { TRIES, derive, isId } from './ids.js';
import { Together } from './together.js';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const code = (n = 5) => { const a = new Uint32Array(n); crypto.getRandomValues(a); return [...a].map((v) => LETTERS[v % LETTERS.length]).join(''); };
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').slice(0, n);
export class Net {
  constructor(g) { this.g = g; this.state = 'wait'; this.me = {}; this.list = []; this.t = 0; this.first = new Map(); this.uid = null; this.owner = false; this.edit = false; this.link = false; this.lost = 0; this.size = 0; }
  get s() { return this.g.s; }
  get on() { return this.state === 'on' && this.s.net.on; }
  /** Runs in the background; can take a minute to answer when the page is opened somewhere without these services */
  async open() {
    const s = this.s, C = globalThis.claude; if (!C?.use) { this.state = 'none'; if (this.g.acct?.sb) this.outside(); return; } const get = (n) => Promise.resolve(C.use(n)).catch(() => null); get('user').then(async (u) => { this.user = u; if (!u) { this.asked = true; return; } try { this.uid = await u.id(); this.owner = !!(await u.isOwner()); this.edit = !!(await u.canEdit()); } catch { /* unknown viewer */ } this.asked = true; this.ready?.(); }); get('db').then((d) => { this.db = d; this.ready?.(); });
    const r = await get('room'); if (!r) { this.state = 'none'; this.g.online?.changed(); return; } this.room = r; const bad = () => { this.state = 'none'; this.list = []; this.g.online?.changed(); }; r.onPeers((c) => { this.read(c.peers); }, bad); r.onConnection((v) => { this.link = v; if (v) this.lost = 0; }, bad); this.state = 'on'; if (s.net.on) this.hello(); this.g.online?.changed();
  }
  /** Outside Claude, with Supabase: signed in or as a guest, the player has the same services as in the artifact */
  outside() {
    const R = this.g.acct.sb.R, uid = R.s?.uid || ''; if (this.sid === uid) return; this.sid = uid; this.T?.stop(); this.T = null; this.list = []; this.first.clear(); this.db = this.room = null; this.uid = null; this.peer = null; this.me = {}; this.link = false;
    if (!uid) { this.state = 'need'; this.g.online?.changed(); return; } const T = this.T = new Together((p, b) => R.rpc(p, b), (p, b) => R.bye(p, b)); T.out = () => { this.sid = null; }; this.db = T.db; this.state = 'on'; this.asked = true; const me = () => { if (T.id && this.uid !== T.id) { this.uid = T.id; this.ready?.(); this.g.lnet?.soon(); } }; this.room = T.room; T.room.onPeers((c) => { if (this.T === T) { me(); this.read(c.peers); } }); T.room.onConnection((v) => { if (this.T !== T) return; this.link = v; if (v) this.lost = 0; }); if (this.s.net.on) { this.hello(); T.start(); } else R.rpc('time').then((r) => { T.id ||= r.id; me(); }).catch(() => {}); addEventListener('pagehide', () => T.stop()); addEventListener('pageshow', () => { if (this.T === T && this.s.net.on) { T.start(); } }); this.g.online?.changed();
  }
  go(on) { this.s.net.on = on; this.g.store.save(); if (on) { this.hello(); this.T?.start(); } else { const p = {}; for (const k in this.me) p[k] = null; this.me = {}; this.room?.presence(p).catch(() => {}); this.T?.stop(); } this.g.online?.changed(); }
  /** Who I am: only things the player chose to show */
  hello() { const s = this.s; if (!s.net.gid) { s.net.gid = code(12); this.g.store.save(); } this.set({ v: 1, g: s.net.gid, n: s.name, k: [s.look.skin, s.look.hair, s.look.coat], w: Object.fromEntries(Object.entries(s.wear).filter(([, v]) => v)), y: Object.fromEntries(Object.entries(s.dye).filter(([k]) => Object.values(s.wear).includes(k))), f: s.pass.frame || null, tt: s.title || null, mm: s.net.rank.mmr, px: this.g.acct?.art.doc?.x || 0, ho: this.g.acct?.set.ho || null, ha: this.g.acct?.set.ha || null }); }
  /** Merge into my published state. null removes a field. */
  set(p) { if (!this.on) return; const d = {}; let n = 0; for (const k in p) { const a = JSON.stringify(p[k] ?? null); if (a === JSON.stringify(this.me[k] ?? null)) continue; d[k] = p[k] ?? null; if (p[k] === null || p[k] === undefined) delete this.me[k]; else this.me[k] = JSON.parse(a); n++; } if (!n) return; this.size = JSON.stringify(this.me).length; this.room?.presence(d).catch((e) => { if (e?.code === 'invalid_argument') console.warn('presence refused', this.size); }); }
  /** Everything heard is checked before use: wrong types are dropped, text is trimmed */
  read(peers) { const now = performance.now(), L = []; for (const q of peers) { const p = q.presence; if (q.kind === 'agent' || !p || p.v !== 1 || typeof p.g !== 'string') continue; const F = this.s.net.friends[txt(p.g, 24)], g = txt(p.g, 23) + (F?.by && q.by && F.by !== q.by ? '~' : txt(p.g, 24).slice(23)); if (!this.first.has(q.peer)) this.first.set(q.peer, now); if (q.sameTab) { this.peer = q.peer; continue; } const N = (v, d) => Number.isFinite(v) ? v : d; L.push({ peer: q.peer, by: q.by, id: this.idOf(q.by, p.px), guest: !!q.guest, mine: g === this.s.net.gid, gid: g, name: txt(p.n, 18) || 'Collector', look: { skin: clamp(N(p.k?.[0], 1), 0, 4) | 0, hair: clamp(N(p.k?.[1], 0), 0, 5) | 0, coat: clamp(N(p.k?.[2], 0), 0, 6) | 0 }, wear: p.w && typeof p.w === 'object' ? p.w : {}, dye: p.y && typeof p.y === 'object' ? p.y : {}, frame: txt(p.f, 16), title: txt(p.tt, 40), mmr: clamp(N(p.mm, 1000), 100, 3000), p, since: this.first.get(q.peer) }); } const ids = new Set(peers.map((q) => q.peer)); for (const k of this.first.keys()) if (!ids.has(k)) this.first.delete(k); this.list = L; this.peer ||= peers.find((q) => q.sameTab)?.peer; this.g.union?.hear(); this.g.online?.heard(); { const k = L.map((q) => `${q.by}${q.p.fn || ''}`).join(); if (k !== this.fk) { this.fk = k; this.g.acct?.S.fc && this.g.acct.soon(); } } this.g.bazaar?.m.hear(); }
  /** The Player ID of somebody I see. It is worked out from the account the platform has verified, not from what they say. */
  idOf(by, x) { if (!by) return ''; if (this.T) return isId(by) ? by : ''; const n = Number.isInteger(x) && x >= 0 && x < TRIES ? x : 0, k = `${by}|${n}`; this.ids ||= new Map(); if (!this.ids.has(k)) this.ids.set(k, derive(by, n)); return this.ids.get(k); }
  /** People I can see: not muted and not blocked */
  get others() { return this.on ? this.list.filter((q) => !this.s.net.mute[q.gid] && !this.g.acct?.hides(q)) : []; }
  at(peer) { return this.list.find((q) => q.peer === peer); }
  by(gid) { return this.list.find((q) => q.gid === gid); }
  tick(dt) { if (this.sid !== undefined && (this.sT = (this.sT || 0) - dt) < 0) { this.sT = 0.5; this.outside(); } if (!this.on) return; if (!this.link) this.lost += dt; else this.lost = 0; }
  // ---------- cloud data (optional): own save, leaderboard row, reports
  async doc(path) { return this.db && this.uid ? this.db.doc(path) : null; }
}

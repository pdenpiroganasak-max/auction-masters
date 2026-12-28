// The player's account, Player ID and friends, on whatever the game runs on. The screens (ui/accountUI.js) ask only this file.
//   api   the live service (backend/lib/accounts.mjs): it draws the ID, keeps accounts, friends and progress, and decides everything
//   art   the page as an artifact: Claude has signed the player in. The ID follows from that account, every player writes only their own entries, and who is friends with whom can be read only by the two
//   sb    Supabase (net/supabase.js, supabase/migrations): the player signs in with e-mail and password or stays a guest; the database draws the ID and decides everything
//   none  a file on a PC or a plain web host: nobody there could promise that an ID is unique, so there is none
import { MAXF, SET0, TRIES, WEAK, cardOf, cleanCard, cleanSet, derive, isId, norm, passBad, shown } from './ids.js';
import { sha } from './sha.js';
import { pack, unpack } from '../core/state.js';
import CONFIG from './supabase.config.js';
import { Supa, checkConfig } from './supabase.js';
const KEPT = 'LF_AM_KEPT', EMPTY = () => ({ friends: [], inc: [], sent: [], blk: [], inv: [] }), oops = (m, code) => Object.assign(new Error(m), { code }), NONE = 'No player has this ID', lsg = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, lss = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };
export class Account {
  constructor(g) { this.g = g; this.L = EMPTY(); this.me = null; this.set = { ...SET0 }; this.t = 1; this.wait = 0; this.on0 = null; this.art = new Art(this); this.api0 = new Api(this); const c = checkConfig(globalThis.LF_SUPABASE ?? CONFIG); if (c.bad) console.warn('Supabase is off:', c.bad); this.sb = c.url ? new Sb(this, c) : null; this.fast = false; this.when = 0; this.err = ''; }
  get s() { return this.g.s; } get S() { return this.s.acct; }
  get kind() { const N = this.g.net; if (this.g.lnet?.base) return 'api'; if (!globalThis.claude?.use) return this.sb ? 'sb' : 'none'; if (N.uid && N.db !== undefined) return 'art'; return N.asked && !N.uid ? 'none' : 'wait'; }
  /** Accounts on a server: the live service or Supabase. Both know the same requests. */
  get srv() { const k = this.kind; return k === 'api' || k === 'sb'; } get api() { return this.kind === 'sb' ? this.sb : this.api0; }
  get at() { return this.srv ? this.api : this.kind === 'art' ? this.art : null; }
  /** The ID to show. It is always the one the server or the platform stands for; the copy in the save is only for the moments without a connection. */
  get id() { return this.me?.id || this.S.id; }
  get ready() { return !!this.me; }
  save() { this.g.store.save(); }
  changed() { this.g.acctUI?.changed(); }
  // ---------- in the background
  tick(dt) { if ((this.t -= dt) > 0 || this.busy) return; const A = this.at; if (!A) { this.t = 2; return; } this.busy = true; this.poll().catch((e) => { this.err = e.message; this.wait = Math.min(240, (this.wait || 15) * 2); if (e.code === 401 && A === this.api) this.api.lost(); }).finally(() => { this.busy = false; this.t = this.wait || (this.fast ? 7 : 40); this.changed(); }); }
  soon() { this.wait = 0; this.t = Math.min(this.t, 0.4); }
  async poll() { const A = this.at; if (this.api.clash) return; if (!this.me) await A.hello(); if (!this.me) return; if (this.S.fc) { const L = await A.social(); this.news(L); this.L = L; this.when = Date.now(); } this.err = ''; this.wait = 0; await A.beat(); }
  took(me) { this.me = me; if (me.set) this.set = cleanSet(me.set); const S = this.S; if (S.id !== me.id || S.u !== (me.u || '') || me.fc && !S.fc) { if (me.fc) S.fc = 1; S.id = me.id; S.u = me.u || ''; S.t = me.t || 0; this.save(); } this.changed(); }
  /** Tells the player what is new, once, and only what they want to hear */
  news(L) {
    if (this.g.mode !== 'play') return; const S = this.S, T = S.tell, U = this.g.ui, seen = new Set(S.seen), note = (k, on, o) => { if (seen.has(k)) return; seen.add(k); S.seen = [k, ...S.seen].slice(0, 80); this.dirty = true; if (on && !(U.pan === 'frd' && k[0] === 'r')) U.note({ icon: 'people', ...o }); };
    for (const q of L.inc) note(`r${q.id}${q.t}`, T.req, { title: `${q.c.n} would like to be friends`, big: true, go: ['Look', 'ac-req'] }); for (const q of L.friends) if (S.ask.includes(q.id)) { S.ask = S.ask.filter((x) => x !== q.id); note(`a${q.id}${q.t}`, T.acc, { title: `${q.c.n} is now your friend` }); }
    for (const v of L.inv) if (v.k === 'event') note(`i${v.id}${v.t}`, T.inv, { title: `${v.n} invites you to the event`, big: true, t: 9, go: ['Go there', 'fl-there'] }); const on = new Set(L.friends.filter((q) => q.on).map((q) => q.id)); if (this.on0) for (const q of L.friends) if (q.on && !this.on0.has(q.id) && T.on && this.g.mode === 'play') U.note({ icon: 'people', title: `${q.c.n} is here now` }); this.on0 = on; if (this.dirty) { this.dirty = false; this.save(); }
  }
  /** Friends first who are here, then who was here last, then by name */
  get friends() { return this.L.friends.slice().sort((a, b) => (b.on ? 1 : 0) - (a.on ? 1 : 0) || (b.last || 0) - (a.last || 0) || a.c.n.localeCompare(b.c.n)); }
  // ---------- what the screens call
  card() { return cardOf(this.s, this.g.online.score()); }
  async open() { if (!this.at) throw oops('Friends and Player IDs need the online connection'); this.S.fc = 1; this.save(); if (!this.me) await this.at.hello(true); await this.at.show(); this.soon(); }
  need() { if (!this.at || !this.me) throw oops(this.api.out || this.kind === 'sb' && !this.sb.R.s ? 'Please sign in' : 'Friends and Player IDs need the online connection'); return this.at; }
  async find(v) { const id = norm(v); if (!id) throw oops('A Player ID looks like LF-314-K7M2QX'); const A = this.need(); if (id === this.me.id) return { id, c: shown(this.card(), this.set), st: 'me', mut: 0 }; return A.find(id); }
  async friend(what, id) { const A = this.need(); if (id === this.me.id) throw oops('That is your own Player ID'); const r = await A.friend(what, id); if (what === 'add' && r.st === 'sent' && !this.S.ask.includes(id)) { this.S.ask = [id, ...this.S.ask].slice(0, 60); this.save(); } await this.now(); return r; }
  async now() { const L = await this.at.social(); this.news(L); this.L = L; this.changed(); }
  async setting(k, v) { const n = cleanSet({ ...this.set, [k]: v }); await this.need().setts(n); this.set = n; this.g.net.hello(); this.soon(); }
  async report(id, why) { await this.need().report(id, why); await this.now(); }
  async invite(id, k) { await this.need().invite(id, k); }
  /** The Player ID behind the number that rooms, trades and the market use, if it is certain */
  idFor(gid) { const N = this.g.net, by = N.by(gid)?.by || this.s.net.friends[gid]?.by; return by ? N.by(gid)?.id || this.art.A.get(by)?.id || N.idOf(by, 0) : ''; }
  /** Asks somebody I see through the account, if they use the friend centre; otherwise the tower asks them face to face */
  /** An invitation to a friend who is here now, over the live connection */
  async lead(q, k) { if (!q || q.p.ho) throw oops('They are not here right now'); if (!this.g.net.on) throw oops('Go online first'); const g = this.g, O = g.online; if (k === 'event') O.ask(q, 'event', String(g.fl.e.no)); if (k === 'circle') { if (!O.circle) { const r = await g.union.quick(); if (r?.err) throw oops(r.err); } g.union.party.invite(q.gid); O.ask(q, 'circle'); } if (k === 'stage') { if (!g.battle.room) g.battle.make(); if (!g.battle.room) throw oops('Finish your match first'); O.ask(q, 'stage', g.battle.room.c); } if (k === 'game') { O.pick.who = q.peer; O.arcPick('1'); } if (k === 'duel') { O.pick.who = q.peer; O.duelPick(); } }
  /** Can friends be invited to rooms and matches from here? */
  get rooms() { return this.kind === 'art' || this.kind === 'sb'; }
  direct(q) { if (this.kind === 'sb') { if (!this.S.fc || !this.ready || !q.id) return false; this.friend('add', q.id).then((r) => this.g.ui.note({ icon: 'people', title: r.st === 'friend' ? `${q.name} is now your friend` : `Friend request sent to ${q.name}` }), (e) => this.g.ui.deny(e.message)); return true; } if (this.kind !== 'art' || this.art.ro || !this.S.fc || !q.by || !this.art.A.get(q.by)?.c) return false; this.friend('add', q.id).then((r) => this.g.ui.note({ icon: 'people', title: r.st === 'friend' ? `${q.name} is now your friend` : `Friend request sent to ${q.name}` }), (e) => this.g.ui.deny(e.message)); return true; }
  met(by) { if (this.kind === 'art') this.art.met(by); else if (this.kind === 'sb' && this.S.fc && isId(by)) this.friend('add', by).catch(() => {}); }
  /** Is this visible player somebody I have blocked? */
  hides(q) { return !!q.by && this.kind === 'art' && !!this.art.priv?.b[q.by]; }
}
// ---------- the live service
const CODE = { tower: 'In the tower', auction: 'In a live auction', arena: 'In the arena', game: 'In the Game Center', stage: 'On the Battle Stage', event: 'At the event', gallery: 'In a gallery', story: 'In the story', menu: 'Title screen' };
class Api {
  constructor(a) { this.a = a; this.out = false; this.clash = null; this.up = 60; }
  get g() { return this.a.g; } get N() { return this.g.lnet; } get F() { return this.g.s.fl; }
  /** Nothing is ever sent anywhere unless this page belongs to a live service */
  call(p, b = {}) { if (!this.N.base) return Promise.reject(oops('The live service cannot be reached right now')); return this.N.call('/' + p, b); }
  /** A request that must not carry the key of the guest on this device */
  ask(p, b) { return this.N.call('/' + p, b, { anon: true }); }
  /** Does the progress on this device belong to this player? */
  own(m) { const F = this.F; return F.pid === m.pid || !F.pid && this.a.S.id === m.id; }
  dev() { const u = navigator.userAgent, d = /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1 ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows PC' : /Mac/.test(u) ? 'Mac' : 'Browser'; return d; }
  /** Who am I here? The session cookie or the guest key says it. make: become a guest if I am nobody yet. */
  hello(make) { return this.hp ||= this.hi(make).finally(() => { this.hp = null; }); }
  async hi(make) { const F = this.F; try { const m = await this.call('account'); this.is(m); await this.newer(); } catch (e) { if (e.code !== 401) throw e; if (this.a.S.u) return this.lost(); if (F.pid && F.key && e.message !== 'Please sign in') { F.pid = F.key = ''; } else if (F.pid) return this.lost(); if (!make && this.g.mode !== 'play') return; const j = await this.N.call('/player', {}, { anon: true }); F.pid = j.pid; F.key = j.key; this.a.save(); this.N.all = false; this.is(await this.call('account')); } }
  is(m) { const F = this.F; if (F.pid !== m.pid) { F.pid = m.pid; F.key = ''; this.N.all = false; this.N.joined = undefined; } if (!m.guest) F.key = ''; this.out = false; this.a.took(m); }
  /** The session is over. Nothing on this device is touched; the player signs in again. */
  lost() { const was = this.out; this.out = true; this.a.me = null; this.a.L = EMPTY(); if (!was && this.g.mode === 'play') this.g.ui.note({ icon: 'people', title: 'Please sign in again', text: 'Your progress on this device is safe.', big: true, go: ['Sign in', 'ac-login'] }); this.a.changed(); }
  doing() { const g = this.g; return g.mode !== 'play' ? 'menu' : g.battle?.on ? 'stage' : g.fight.on ? 'arena' : g.arcade.on ? 'game' : g.online.on || g.auc.on ? 'auction' : g.saga?.busy || g.story.on ? 'story' : g.guestS ? 'gallery' : g.fl?.here && !g.wing?.on && g.P.level === 1 && Math.hypot(g.P.x - 13, g.P.z - 21) < 8 ? 'event' : 'tower'; }
  async social() { const j = await this.call('social', { act: this.doing() }); this.a.took(j.me); for (const q of j.friends) if (q.act) q.act = CODE[q.act] || CODE.tower; return { friends: j.friends, inc: j.inc, sent: j.sent, blk: j.blk, inv: j.inv }; }
  async show() { const c = this.a.card(), k = JSON.stringify(c); if (k === this.ck) return; await this.call('card', { c }); this.ck = k; }
  setts(set) { return this.call('card', { set }); } find(id) { return this.call('find', { id }); } friend(d, id) { return this.call('friend', { do: d, id }); } report(id, why) { return this.call('report', { id, why }); } invite(id, k) { return this.call('invite', { id, k, d: String(this.g.fl.e.no) }); }
  async beat() { if (this.a.S.fc) await this.show(); if ((this.up -= 40) <= 0) { this.up = 120; await this.upload().catch(() => {}); } }
  // ---------- registration and sign-in. Passwords go straight from the field to the service; nothing here keeps them.
  async register(u, pass) { if (!this.a.me) await this.hello(true); const m = await this.call('register', { u, pass, dev: this.dev() }); this.is(m); this.a.S.rev = 0; await this.upload(true).catch(() => {}); return m.code; }
  async login(u, pass) { const m = await this.N.call('/login', { u, pass, dev: this.dev() }, { anon: true }); await this.entered(m); }
  async recover(u, code, pass) { const m = await this.N.call('/recover', { u, code, pass, dev: this.dev() }, { anon: true }); await this.entered(m); return m.code; }
  /** Signed in. Now there may be two games: the one in the account and the one on this device. Neither is overwritten without asking. */
  async entered(m) {
    const g = this.g, st = g.store, mine = this.own(m), r = await this.ask('load', { only: 1 }); this.a.L = EMPTY(); this.a.on0 = null;
    if (st.exists && mine && this.a.S.rev === r.rev || !r.rev && (mine || !st.exists)) { this.is(m); this.clash = null; if (!r.rev && st.exists) await this.upload(true); return; } if (st.exists && mine && r.rev && this.a.S.sg && this.a.S.sg === this.sign()) return this.take(m); if (!st.exists) { await this.take(m); return; }
    this.m = m; this.out = false; this.clash = { rev: r.rev, a: r.rev ? r : null, d: { n: g.s.name, w: g.s.wallet, i: g.s.inv.length } }; if (mine) this.is(m); else { this.a.me = m; } this.a.changed();
  }
  /** The account's progress comes to this device. What was here is put aside first and can be brought back. */
  async take(m = this.m || this.a.me) { const g = this.g, r = await this.ask('load', {}); if (r.rev) { const s = unpack(r.d); if (g.store.exists) lss(KEPT, JSON.stringify({ t: Date.now(), n: g.s.name, d: pack(g.s) })); const { lang, subs, slang } = g.s.settings; Object.assign(s.settings, { lang, subs, slang }); s.acct.rev = r.rev; if (g.s.acct.fc && g.s.acct.id === m.id) s.acct.fc = 1; g.store.s = s; g.store.begun = true; } this.is(m); this.a.S.rev = r.rev; g.store.save(); this.clash = null; this.a.S.sg = this.sign(); g.store.save(); if (r.rev) g.reloadSave(); this.a.soon(); }
  /** The progress of this device goes into the account. The service keeps the earlier one as an older revision. */
  async give() { const c = this.clash; this.is(this.m || this.a.me); this.a.S.rev = c.rev; this.a.S.seen = []; this.a.S.ask = []; this.clash = null; try { await this.upload(true); } catch (e) { this.clash = c; throw e; } }
  /** What counts as progress. Where somebody stands or what time it is in the tower does not. */
  sign() { const s = this.g.s; return sha(JSON.stringify([s.name, s.wallet, s.inv, s.stats, s.closet, s.bought, s.cases, s.slots, s.pets, s.badges, s.sets, s.story, s.saga, s.arms, s.fight, ['beacon', 'season', 'fight', 'vip', 'emo', 'frames', 'trails', 'titles', 'frame', 'comp'].map((k) => s.pass[k]), s.mall, s.exp, s.arc, s.arc2, s.net.rank, s.net.pvp, s.fl.hist])).slice(0, 32); }
  /** Another device went on in the meantime: if nothing happened here since, its progress simply comes over. Otherwise the player decides. */
  async newer() { if (!this.a.me || this.a.me.guest || !this.g.store.exists || this.clash) return; const r = await this.call('load', { only: 1 }), S = this.a.S; if (r.rev === S.rev) return; if (r.rev && S.sg && S.sg === this.sign()) return this.take(this.a.me); this.m = this.a.me; this.clash = { rev: r.rev, a: r.rev ? r : null, d: { n: this.g.s.name, w: this.g.s.wallet, i: this.g.s.inv.length } }; this.tell(); }
  tell() { if (this.g.mode === 'play') this.g.ui.note({ icon: 'save', title: 'Newer progress from another device', text: 'Choose which one to go on with. Nothing has been overwritten.', big: true, t: 9, go: ['Choose', 'ac-home'] }); this.a.changed(); }
  /** Newer progress goes up by itself. If another device was faster, both are kept and the player decides. */
  async upload(force) { const a = this.a, s = this.g.s; if (a.at !== this || this.clash || this.out || !a.me || a.me.guest || !this.g.store.exists && !this.g.store.begun || this.upping) return; const g = this.sign(); if (!force && g === s.acct.sg) return; this.upping = true; const rev = s.acct.rev; try { s.acct.rev = rev + 1; const r = await this.call('save', { rev, d: pack(s), n: s.name, w: s.wallet, i: s.inv.length }); s.acct.rev = r.rev; s.acct.sg = g; this.savedAt = r.t; a.save(); } catch (e) { s.acct.rev = rev; if (e.code === 409) await this.newer(); throw e; } finally { this.upping = false; } }
  logoutCall() { return this.call('logout'); } devices() { return this.call('sessions'); } others() { return this.call('revoke', { sid: 'others' }); }
  kept() { try { return JSON.parse(lsg(KEPT) || 'null'); } catch { return null; } }
  /** Sign out: the progress is safely in the account first, then it leaves this device */
  async logout() { const g = this.g; if (this.clash) throw oops('Choose first which progress to keep'); try { await this.upload(true); } catch { throw oops('Your progress could not be saved to your account, so you are still signed in. Try again when you are online'); } await this.logoutCall(); this.a.me = null; this.a.L = EMPTY(); this.ck = ''; this.N.all = false; this.N.joined = undefined; g.menu(); const k = this.kept(); g.store.reset(); g.store.begun = false; if (k) { try { g.store.s = unpack(k.d); g.store.begun = true; g.store.save(); g.store.begun = false; lss(KEPT, null); } catch { /* unreadable: start fresh */ } } g.reloadSave(); }
}
// ---------- Supabase. The same requests go to the database function; who somebody is comes from Supabase Auth.
class Sb extends Api {
  constructor(a, cfg) { super(a); this.R = new Supa(cfg); this.link = Supa.link(); }
  call(p, b = {}) { return this.R.rpc(p, b); } ask(p, b) { return this.call(p, b); }
  own(m) { return this.a.S.id === m.id || !!this.fresh && !this.a.S.id; }
  dev(u = navigator.userAgent) { return /iPad/.test(u) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows PC' : /Macintosh/.test(u) ? 'Mac or iPad' : 'Browser'; }
  is(m) { const S = this.a.S; if (S.id && S.id !== m.id) { S.rev = 0; S.sg = ''; S.seen = []; S.ask = []; } this.out = false; this.a.took(m); }
  /** Nobody is signed in by surprise and nothing is sent before the player asks for an account or for friends */
  async hi() { if (!this.R.s) { if (this.a.S.u) this.lost(); return; } try { const m = await this.call('account'); if (this.clash) return; this.is(m); await this.newer(); } catch (e) { if (e.code !== 401) throw e; if (this.a.S.u) this.lost(); else this.a.me = null; } }
  /** Rooms and matches need both to be here; the event can wait three minutes for an answer */
  async invite(id, k) { const n = this.g.net, q = n.list.find((x) => x.id === id && !x.mine); if (q && n.on || k !== 'event') return this.a.lead(q, k); return super.invite(id, k); }
  async social() { const j = await super.social(); for (const L of [j.friends, j.inc, j.sent]) for (const q of L) q.c = seen(q.c); return j; }
  async find(id) { const r = await super.find(id); return { ...r, c: seen(r.c) }; }
  mail(v) { const m = String(v || '').trim(); if (m.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) throw oops('This e-mail address does not work'); return m; }
  pw(p, m = '') { const b = passBad(p, m.split('@')[0].length > 3 ? m.split('@')[0] : ''); if (b) throw oops(b === WEAK ? 'Too easy to guess. Do not use your address or a row of keys' : b); return p; }
  /** An account that began as a guest and has no password yet */
  get bare() { return !!this.R.box.np && !!this.a.me && !this.a.me.guest; }
  /** Signed in with Supabase; now the game's own record: ID, friends, progress */
  async go(j, fresh) { this.R.enter(j); this.a.me = null; this.ck = ''; const m = await this.call('account'); this.fresh = fresh; try { await this.entered(m); } finally { this.fresh = false; } this.a.soon(); return m; }
  /** Without an account, but with an ID. It lives on this device only. */
  async guest() { if (!this.R.s) await this.go(await this.R.auth('signup', { data: {} }), true); }
  /** '' signed in, 'mail' a link has been sent, 'pass' the guest has an address now and chooses a password */
  async register(m, pass) {
    m = this.mail(m); const R = this.R; if (R.s?.anon) { const u = await R.mine((t) => R.auth('user', { email: m }, { m: 'PUT', t, back: true })); this.to = { m, k: 'change' }; R.put({ np: 1 }); if ((u?.email || '').toLowerCase() !== m.toLowerCase()) return 'mail'; await R.token(true); this.is(await this.call('account')); return 'pass'; }
    this.pw(pass, m); const j = await R.auth('signup', { email: m, password: pass }, { back: true }); if (j?.access_token) { await this.go(j, true); return ''; } this.to = { m, k: 'signup' }; return 'mail';
  }
  async again() { const { m, k } = this.to; if (k === 'signup') await this.R.auth('resend', { type: 'signup', email: m }, { back: true }); else if (k === 'recovery') await this.forgot(m); else await this.R.mine((t) => this.R.auth('user', { email: m }, { m: 'PUT', t, back: true })); }
  async login(m, pass) { const j = await this.R.auth('token?grant_type=password', { email: this.mail(m), password: String(pass || '') }); this.R.put({ np: 0 }); await this.go(j); }
  async forgot(m) { m = this.mail(m); await this.R.auth('recover', { email: m }, { back: true }); this.to = { m, k: 'recovery' }; }
  /** Sets a password for whoever is signed in. Other devices are signed out when it replaces an old one. */
  async setpass(pass, old) { this.pw(pass, this.a.me?.mail || ''); await this.R.mine((t) => this.R.auth('user', { password: pass, ...(old ? { current_password: old } : {}) }, { m: 'PUT', t })); this.R.put({ np: 0 }); if (old) await this.others(); }
  async change(old, pass) { const R = this.R, m = this.a.me?.mail || R.s?.mail; this.pw(pass, m); let j; try { j = await R.auth('token?grant_type=password', { email: m, password: old }); } catch (e) { throw e.why === 'invalid_credentials' ? oops('The old password is wrong') : e; } R.enter(j); await this.setpass(pass, old); }
  others() { return this.R.mine((t) => this.R.auth('logout?scope=others', undefined, { t })); }
  async devices() { const r = await this.call('sessions'); return { l: r.l.map((x) => ({ t: x.t, seen: x.seen, dev: this.dev(x.ua), me: x.me, sid: '' })) }; }
  /** Whose link was opened? Asked before anything happens, so nobody ends up in an account that is not theirs. */
  async whose() { const L = this.link; if (!L?.j || L.mail) return; const u = await this.R.ask('/auth/v1/user', { m: 'GET', t: L.j.access_token }); L.j.user = u; L.mail = u.email || ''; }
  /** The player says yes to the link */
  async follow(pass) { const L = this.link, R = this.R, t = L.j.access_token; if (['recovery', 'email_change'].includes(L.type) && !L.done) { this.pw(pass, L.mail); await R.auth('user', { password: pass }, { m: 'PUT', t }); L.done = true; R.put({ np: 0 }); } const same = R.s?.uid === L.j.user.id; await this.go(L.j, L.type === 'signup' || same); this.link = null; if (L.type === 'recovery') await this.others().catch(() => {}); }
  logoutCall() { return this.R.mine((t) => this.R.auth('logout?scope=local', undefined, { t })).catch(() => {}).then(() => this.R.leave()); }
}
/** Cards from outside are cut to size here as well */
const seen = (c) => { const o = cleanCard(c); if (c?.b === null) o.b = null; if (c?.s === null) o.s = null; return o; };
// ---------- the artifact
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join(''), EC = { name: 'ECDH', namedCurve: 'P-256' }, live = (x, o) => Array.isArray(x) && x[0] === 1 && x[1] > (Array.isArray(o) ? o[2] || 0 : 0); // an entry is [1 yes or 0 no, when, when I last said no]: a yes counts only if it is newer than the last no of the other
class Art {
  constructor(a) { this.a = a; this.ro = false; this.A = new Map(); this.K = new Map(); this.q = Promise.resolve(); }
  get g() { return this.a.g; } get N() { return this.g.net; } get uid() { return this.N.uid; }
  /** Server time; it orders what happened between two players */
  now() { return Math.round(this.g.fl.now()); }
  async all(c) { const q = await this.N.db.collection(c).limit(1000).get(); return new Map(q.docs.map((d) => [d.id, d.data()]).filter(([, x]) => x && typeof x === 'object')); }
  /** My private page: my key, whom I asked or removed and when, whom I blocked. Nobody else can read it, the owner of the page neither. */
  async mine() { const d = await this.N.db.doc(`data/users/${this.uid}/social`).get(), x = d.exists ? d.data() : {}; return { k: x.k?.d ? x.k : null, m: { ...(x.m || {}) }, b: { ...(x.b || {}) }, s: cleanSet(x.s) }; }
  put(p) { return this.N.db.doc(`data/users/${this.uid}/social`).set({ ...(p.k ? { k: p.k } : {}), m: p.m, b: p.b, s: p.s }); }
  valid(uid, x) { return isId(x.id) && Number.isInteger(x.x) && x.x >= 0 && x.x < TRIES && derive(uid, x.x) === x.id; }
  async hello() {
    if (!this.N.db) { this.ro = true; return this.a.took({ id: derive(this.uid, 0), t: 0, guest: false }); } const D = await this.all('acct'); this.see(D); let me = D.get(this.uid); if (!me || !this.valid(this.uid, me)) { let x = 0; const used = new Set([...this.A.values()].map((q) => q.id)); while (x < TRIES - 1 && used.has(derive(this.uid, x))) x++; me = { id: derive(this.uid, x), x, t: this.now() }; }
    this.priv = await this.mine(); try { if (!this.priv.k && globalThis.crypto?.subtle) { const k = await crypto.subtle.generateKey(EC, true, ['deriveBits']), j = await crypto.subtle.exportKey('jwk', k.privateKey); this.priv.k = { d: j.d, x: j.x, y: j.y }; await this.put(this.priv); } const pk = this.priv.k ? `${this.priv.k.x}.${this.priv.k.y}` : ''; if (me.pk !== pk || !D.has(this.uid)) { me = { ...me, pk }; await this.N.db.doc(`acct/${this.uid}`).set(me); } this.ro = !this.priv.k; } catch { this.ro = true; }
    this.doc = me; this.a.took({ id: me.id, t: me.t, guest: false, set: this.priv.s }); this.N.hello();
  }
  see(D) { this.A = new Map(); for (const [u, x] of D) if (u !== this.uid && this.valid(u, x)) this.A.set(u, { id: x.id, x: x.x, pk: typeof x.pk === 'string' && x.pk.length < 100 ? x.pk : '', c: x.c && typeof x.c === 'object' ? cleanCard(x.c) : null, hb: x.c?.b === null, hs: x.c?.s === null, rq: [0, 1, 2].includes(x.rq) ? x.rq : 0, ls: Number.isFinite(x.ls) ? x.ls : 0 }); }
  /** A secret that only the two players can work out: my private key with their public one */
  async key(pk) { if (this.K.has(pk)) return this.K.get(pk); let v = ''; try { const [x, y] = pk.split('.'), o = { kty: 'EC', crv: 'P-256', ext: true }, a = await (this.pk1 ||= crypto.subtle.importKey('jwk', { ...o, ...this.priv.k }, EC, false, ['deriveBits'])), b = await crypto.subtle.importKey('jwk', { ...o, x, y }, EC, false, []); v = hex(await crypto.subtle.deriveBits({ name: 'ECDH', public: b }, a, 256)); } catch { /* not a key */ } this.K.set(pk, v); return v; }
  tag(k, from, to) { return sha(`${k}|${from}>${to}`).slice(0, 24); }
  card(u) { const q = this.A.get(u), c = cleanCard(q?.c || {}); if (q?.hb) c.b = null; if (q?.hs) c.s = null; return c; }
  peer(u) { return this.N.list.find((q) => q.by === u && !q.mine); }
  face(u, x = {}) { const q = this.peer(u), p = q?.p, on = !!q && !p.ho; return { id: this.A.get(u)?.id || q?.id || '', uid: u, c: this.A.get(u)?.c ? this.card(u) : cleanCard({ ...this.card(u), n: q?.name || x.n || '', k: q ? [q.look.skin, q.look.hair, q.look.coat] : [] }), on, ...(on ? { peer: q.peer, act: p.ha ? '' : this.g.online.where(q) } : this.A.get(u)?.ls ? { last: this.A.get(u).ls } : {}) }; }
  /** Reads everybody's own entries and works out who is what to me. Two people are friends when both have said so and neither has taken it back. */
  async social() {
    const out = EMPTY(), n = this.N, F0 = n.s.net.friends; if (this.ro) { for (const [, f] of Object.entries(F0)) if (f.by) { const q = this.face(f.by, f); if (q.id) out.friends.push({ ...q, t: f.t, mut: 0 }); } return out; }
    const [D, R, P] = [await this.all('acct'), await this.all('fr'), await this.mine()]; this.see(D); if (!P.k) P.k = this.priv.k; this.priv = P; let dirty = false; const rel = []; this.hers = {}; for (const [u, q] of this.A) { if (!q.pk) continue; const k = await this.key(q.pk); if (!k) continue; let m = P.m[u]; const h = R.get(u)?.l?.[this.tag(k, u, this.uid)], th = Array.isArray(h) && Number.isFinite(h[1]) && h[1] < this.now() + 864e5 ? h : null; if (th) this.hers[u] = th[1]; if (!m && !P.b[u] && Object.values(F0).some((f) => f.by === u)) { m = P.m[u] = [1, Math.max(1, Math.min(this.now(), Object.values(F0).find((f) => f.by === u).t || 1)), 0]; dirty = true; } if (m || th) rel.push([u, q, k, m, th]); }
    const mates = rel.filter(([u, , , m, h]) => live(m, h) && live(h, m) && !P.b[u]).map(([u]) => u); for (const [u, , k, m, h] of rel) { if (P.b[u]) continue; const a = live(m, h), b = live(h, m), mut = b && Array.isArray(h[3]) ? h[3].filter((x) => mates.some((v) => v !== u && sha(`${k}|${v}`).slice(0, 10) === x)).length : 0; if (a && b) { out.friends.push({ ...this.face(u), t: Math.max(m[1], h[1]), mut }); this.old(u); } else if (b) { if (P.s.rq === 2 || P.s.rq === 1 && !mut) continue; out.inc.push({ ...this.face(u), t: h[1], mut }); } else if (a && !h && Object.values(F0).some((f) => f.by === u)) out.friends.push({ ...this.face(u), t: m[1], mut: 0 }); else if (a) out.sent.push({ ...this.face(u), t: m[1] }); if (!(a && b) && (h?.[0] === 0 || m?.[0] === 0)) for (const [g, f] of Object.entries(F0)) if (f.by === u) { delete F0[g]; this.a.dirty = true; } }
    for (const [u, x] of Object.entries(P.b)) out.blk.push({ id: x.id, n: x.n, uid: u }); if (dirty) await this.put(P); await this.tell(rel, mates); return out;
  }
  /** Friends in the save (duels, rooms, trades know them by another number) and friends of the account are the same people */
  old(u) { const q = this.peer(u), F = this.N.s.net.friends; if (q && !F[q.gid]) { const was = Object.entries(F).find(([, f]) => f.by === u); F[q.gid] = was ? was[1] : { n: q.name, t: Date.now(), w: 0, l: 0, by: u }; if (was) delete F[was[0]]; this.a.dirty = true; } }
  /** My own entry for everybody: marks that only the other person can recognise, never names */
  async tell(rel, mates) { const l = {}; for (const [u, , k, m] of rel) if (m) l[this.tag(k, this.uid, u)] = m[0] === 1 ? [1, m[1], m[2] || 0, mates.filter((v) => v !== u).slice(0, 60).map((v) => sha(`${k}|${v}`).slice(0, 10)).sort()] : [0, m[1], m[1]]; const j = JSON.stringify(Object.entries(l).sort()); if (j === this.sent) return; await this.N.db.doc(`fr/${this.uid}`).set({ l }); this.sent = j; this.N.set({ fn: (this.fn = (this.fn || 0) + 1) }); }
  async show() { if (this.ro || !this.doc) return; const s = this.a.set, c = shown(this.a.card(), s), d = { id: this.doc.id, x: this.doc.x, pk: this.doc.pk, t: this.doc.t, c, rq: s.rq, ...(!s.hl && !s.ho ? { ls: Math.floor(this.now() / 6e5) * 6e5 } : {}) }, j = JSON.stringify(d); if (j === this.cj) return; await this.N.db.doc(`acct/${this.uid}`).set(d); this.cj = j; }
  async beat() { if (this.a.S.fc) await this.show(); }
  async setts(n) { if (this.ro) throw oops('You may only look at this page, so nothing can be saved here'); this.priv = { ...(await this.mine()), s: n }; await this.put(this.priv); this.a.set = n; await this.show(); }
  /** The one account with this ID. If two entries ever claimed it, the older rule decides the same way for everybody. */
  async who(id) { if (this.N.db) this.see(await this.all('acct')); const L = [...this.A].filter(([, q]) => q.id === id).sort((a, b) => a[1].x - b[1].x || (a[0] < b[0] ? -1 : 1)); if (L.length) return L[0][0]; return this.N.list.find((q) => q.id === id)?.by || null; }
  st(u) { const h = (L) => L.some((q) => q.uid === u), L = this.a.L; return this.priv?.b[u] ? 'blocked' : h(L.friends) ? 'friend' : h(L.sent) ? 'sent' : h(L.inc) ? 'incoming' : 'none'; }
  async find(id) { const u = await this.who(id); if (!u) throw oops(NONE); const q = this.face(u), st = this.st(u), f = st === 'friend'; return { ...q, st, rq: this.A.get(u)?.rq || 0, mut: this.a.L.friends.find((x) => x.uid === u)?.mut || 0, ...(f ? {} : { on: undefined, act: undefined, last: undefined }) }; }
  friend(d, id) { return this.q = this.q.catch(() => {}).then(() => this.step(d, id)); }
  async step(d, id) {
    const u = this.a.L.blk.find((q) => q.id === id)?.uid || await this.who(id); if (!u) throw oops(NONE); if (u === this.uid) throw oops('That is your own Player ID'); if (this.ro) { const q = this.peer(u); if (d === 'add') { if (!q || !this.N.on) throw oops('You may only look at this page, so your requests reach only people who are here now'); this.g.online.ask(q, 'friend'); return { st: 'none' }; } if (d === 'remove' || d === 'block') { for (const [g, f] of Object.entries(this.N.s.net.friends)) if (f.by === u) { delete this.N.s.net.friends[g]; if (d === 'block') this.N.s.net.mute[g] = f.n; } if (d === 'block' && q) this.N.s.net.mute[q.gid] = q.name; this.a.save(); return { st: 'none' }; } throw oops('You may only look at this page, so nothing can be saved here'); }
    this.a.L = await this.social(); const st = this.st(u), P = this.priv, q = this.A.get(u), t = this.now(), last = Math.max(t, (P.m[u]?.[1] || 0) + 1, (this.hers?.[u] || 0) + 1);
    if (d === 'add' || d === 'accept') { if (st === 'blocked') throw oops('Unblock this player first'); if (st === 'friend') throw oops('You are friends already'); if (st === 'sent') throw oops('You have asked this player already'); if (d === 'accept' && st !== 'incoming') throw oops('This request is not open any more'); if (!q?.pk) throw oops('This player has not opened the friend centre yet'); if (d === 'add' && st !== 'incoming') { if (q.rq === 2) throw oops('This player does not take friend requests'); if (this.a.L.friends.length + this.a.L.sent.length >= MAXF) throw oops('Your friend list is full'); const H = (this.asked ||= []).filter((x) => x > t - 36e5); if (H.length >= 30) throw oops('Too many tries. Please wait a little'); this.asked = [...H, t]; } P.m[u] = [1, last, P.m[u]?.[2] || 0]; }
    else if (d === 'decline') { if (st !== 'incoming') throw oops('This request is not open any more'); P.m[u] = [0, last, last]; } else if (d === 'cancel') { if (st !== 'sent') throw oops('This request is not open any more'); P.m[u] = [0, last, last]; } else if (d === 'remove') { if (st !== 'friend') throw oops('You are not friends'); P.m[u] = [0, last, last]; }
    else if (d === 'block') { const f = this.face(u); P.b[u] = { id, n: f.c.n, t }; P.m[u] = [0, last, last]; const p = this.peer(u); if (p) this.N.s.net.mute[p.gid] = p.name; for (const [g, x] of Object.entries(this.N.s.net.friends)) if (x.by === u) { delete this.N.s.net.friends[g]; this.N.s.net.mute[g] = x.n; } } else if (d === 'unblock') { delete P.b[u]; for (const [g, v] of Object.entries(this.N.s.net.mute)) if (this.peer(u)?.gid === g || v === this.a.L.blk.find((x) => x.uid === u)?.n) delete this.N.s.net.mute[g]; } else throw oops('Unknown');
    await this.put(P); this.a.save(); this.a.L = await this.social(); return { st: this.st(u) };
  }
  /** Two people who said yes to each other face to face in the tower */
  async met(by) { if (this.ro || !this.a.S.fc || !this.A.get(by)?.pk) return; try { await this.friend('add', this.A.get(by).id); } catch { /* friends already */ } this.a.soon(); }
  async report(id, why) { const u = await this.who(id); if (!u) throw oops(NONE); const f = this.face(u), d = await this.N.doc(`reports/${this.uid}`); if (!d || this.ro) throw oops('The report could not be sent from here'); const was = (await d.get()).data()?.l || []; await d.set({ l: [{ g: this.peer(u)?.gid || '', id, by: u, n: f.c.n, w: why, t: Date.now() }, ...was].slice(0, 40) }); await this.friend('block', id); }
  async invite(id, k) { return this.a.lead(this.peer(this.a.L.friends.find((x) => x.id === id)?.uid), k); }
}

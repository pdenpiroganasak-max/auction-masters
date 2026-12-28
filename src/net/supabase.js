// The way to Supabase: sign-in (Auth) and the one database function of the game. No library, no secret. Accounts, friends and saves are in net/account.js; the rules are in supabase/migrations.
const KEY = 'LF_AM_SB', DOWN = 'The live service cannot be reached right now', oops = (m, code) => Object.assign(new Error(m), { code });
/** What the browser may know, or why not. A key that belongs on a server is refused, whoever put it here. */
export function checkConfig(c) {
  const url = String(c?.url || '').trim().replace(/\/+$/, ''), key = String(c?.key || '').trim(); if (!url && !key) return { off: true };
  if (/^sb_secret_/i.test(key)) return { bad: 'This is a secret key. It must never be in the game. Use the publishable key, and replace the secret one in Supabase now' }; if (/^eyJ/.test(key)) { let r = ''; try { r = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { /* no key at all */ } if (r !== 'anon') return { bad: 'This key has more rights than a player may have. Use the publishable key' }; } else if (!/^sb_publishable_[\w-]{8,}$/.test(key)) return { bad: 'The key must start with sb_publishable_' };
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url)) return { bad: 'The address must look like https://yourproject.supabase.co' }; return { url, key };
}
/** What Supabase Auth says, in words a player can use */
const SAY = {
  invalid_credentials: 'E-mail or password is wrong', email_not_confirmed: 'Please open the link in our mail first. It confirms your address', user_already_exists: 'This address has an account already. Please sign in', email_exists: 'This address has an account already. Please sign in', weak_password: 'This password is too easy to guess', same_password: 'That is the password you have now. Choose another one',
  over_email_send_rate_limit: 'Too many mails for the moment. Please wait a little and try again', over_request_rate_limit: 'Too many tries. Please wait a little', email_address_invalid: 'This e-mail address does not work', validation_failed: 'This e-mail address does not work', email_address_not_authorized: 'This game cannot send mail to that address yet. The people who run it have to set up their mail sender', anonymous_provider_disabled: 'Guests need an account here. Please create one', signup_disabled: 'New accounts are closed at the moment', email_provider_disabled: 'New accounts are closed at the moment', user_banned: 'This account is closed. Please ask the people who run this game', otp_expired: 'This link has been used or is too old. Ask for a new one', reauthentication_needed: 'Please sign in again first',
};
export const say = (c) => SAY[c] || '';
export class Supa {
  constructor(cfg) { this.url = cfg.url; this.key = cfg.key; this.mem = null; }
  // ---------- the session. It has its own place on the device, apart from the save, so no transfer code or cloud save can ever contain it.
  get box() { try { const t = localStorage.getItem(KEY); if (t === null) return this.mem || {}; const o = JSON.parse(t); return o && typeof o === 'object' ? o : {}; } catch { return this.mem || {}; } }
  set box(o) { this.mem = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* only until the page is closed */ } }
  get s() { const s = this.box.s; return s?.rt ? s : null; }
  put(patch) { this.box = { ...this.box, ...patch }; }
  made(j) { return { at: j.access_token, rt: j.refresh_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000, uid: j.user?.id || '', mail: j.user?.email || '', anon: !!j.user?.is_anonymous }; }
  /** A guest who signs in to an account can come back as the same guest after signing out */
  enter(j) { const b = this.box, n = this.made(j); this.put({ s: n, g: b.s?.anon && b.s.uid !== n.uid ? b.s : b.g?.uid === n.uid ? null : b.g }); return n; }
  leave() { this.put({ s: this.box.g || null, g: null }); }
  // ---------- requests
  async ask(path, { m = 'POST', b, t, back } = {}) {
    const u = new URL(this.url + path); if (back && /^https?:$/.test(location.protocol)) u.searchParams.set('redirect_to', location.origin + location.pathname); const c = new AbortController(), id = setTimeout(() => c.abort(), 15e3); let r;
    try { r = await fetch(u, { method: m, headers: { apikey: this.key, ...(b === undefined ? {} : { 'content-type': 'application/json' }), ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: b === undefined ? undefined : JSON.stringify(b), signal: c.signal, cache: 'no-store', credentials: 'omit' }); } catch { throw oops(DOWN); } finally { clearTimeout(id); }
    let j = null; try { j = await r.json(); } catch { /* no text */ } if (r.ok) return j; const k = typeof j?.error_code === 'string' ? j.error_code : typeof j?.code === 'string' ? j.code : ''; throw Object.assign(oops(say(k) || (r.status === 429 ? SAY.over_request_rate_limit : DOWN), r.status), { why: k });
  }
  auth(path, b, o = {}) { return this.ask('/auth/v1/' + path, { b, ...o }); }
  /** A valid token for the player. Renewed a minute before its end, by one tab at a time. */
  async token(force) { const s = this.s; if (!s) throw oops('Please sign in', 401); if (!force && s.exp - Date.now() > 6e4) return s.at; return this.rp ||= this.renew(s.at).finally(() => { this.rp = null; }); }
  async renew(was) {
    const f = async () => { const s = this.s; if (!s) throw oops('Please sign in', 401); if (s.at !== was && s.exp - Date.now() > 6e4) return s.at; try { const j = await this.auth('token?grant_type=refresh_token', { refresh_token: s.rt }); const now = this.s; if (!now) throw oops('Please sign in', 401); if (now.rt !== s.rt) return now.at; this.put({ s: { ...this.made(j), uid: j.user?.id || s.uid } }); return j.access_token; } catch (e) { if (![400, 401, 403, 404].includes(e.code)) throw e; const now = this.s; if (now && now.rt !== s.rt) return now.at; if (now) this.put({ s: null }); throw oops('Please sign in', 401); } };
    return navigator.locks?.request ? navigator.locks.request('lf-am-sb', f) : f();
  }
  /** Something for the signed-in player; if the token ran out in the meantime, it is renewed once */
  async mine(f) { const t = await this.token(); try { return await f(t); } catch (e) { if (e.code !== 401 && !(e.code === 403 && e.why === 'bad_jwt')) throw e; return f(await this.token(true)); } }
  /** The database function. It answers {err, code} when it refuses something. */
  async rpc(p, b = {}) { let j; try { j = await this.mine((t) => this.ask('/rest/v1/rpc/lf_call', { b: { p, b }, t })); } catch (e) { if (/^PGRST(202|106|205)$/.test(e.why)) throw oops('The database of this game is not set up yet'); throw e; } if (j?.err) throw oops(j.err, j.code); return j; }
  /** The last word while the page closes. Nobody waits for the answer. */
  bye(p, b) { const s = this.s; if (!s || s.exp < Date.now()) return; try { fetch(this.url + '/rest/v1/rpc/lf_call', { method: 'POST', keepalive: true, headers: { apikey: this.key, 'content-type': 'application/json', authorization: `Bearer ${s.at}` }, body: JSON.stringify({ p, b }), credentials: 'omit' }).catch(() => {}); } catch { /* the others notice after a few seconds */ } }
  // ---------- what comes back from a link in a mail
  /** Reads the answer in the address of the page and removes it there at once, so it cannot be shared or bookmarked */
  static link() { const h = location.hash; if (!/[#&](access_token|error_code|error)=/.test(h)) return null; const q = new URLSearchParams(h.slice(1)), v = (k) => q.get(k) || ''; try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; } if (v('access_token') && v('refresh_token')) return { type: v('type'), j: { access_token: v('access_token'), refresh_token: v('refresh_token'), expires_in: Number(v('expires_in')) || 3600 } }; return { type: 'error', err: say(v('error_code')) || 'This link did not work. Ask for a new one' }; }
}

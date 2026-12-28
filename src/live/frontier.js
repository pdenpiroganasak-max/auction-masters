// FRONTIER LIVE: the rules of the fifty events. The game and the backend use this same file.
// One world clock for everybody. The number of the event is worked out from it, so an update, a restart or a missed hour can neither skip nor repeat one.
import { LIST } from './frontierData.js';
export const EVENTS = LIST, COUNT = LIST.length, ev = (no) => LIST[no - 1] || null, SPAN = 7, HOUR = 36e5, REALDAY = 864e5;
/** The first day of the world. One day of the world lasts two hours, so an event lasts fourteen hours and all fifty about a month. The backend keeps both numbers and an update cannot change them. */
export const EPOCH = Date.UTC(2026, 11, 27, 12), DAY = 2 * HOUR;
export const BASE = { epoch: EPOCH, day: DAY, held: 0, halt: null };
/** st: { epoch, day, held: milliseconds of all past pauses, halt: { t } while paused } */
export function world(st, now) {
  const d = st.day || DAY, t = Math.max(0, (st.halt ? st.halt.t : now) - st.epoch - (st.held || 0)), days = t / d, n = Math.floor(days / SPAN), at = (k) => st.epoch + (st.held || 0) + k * SPAN * d;
  return { days, day: Math.floor(days) + 1, min: Math.floor(days % 1 * 1440), n, no: n % COUNT + 1, cycle: Math.floor(n / COUNT) + 1, start: at(n), end: at(n + 1), left: (n + 1) * SPAN * d - t, of: Math.floor(days) - n * SPAN + 1, paused: !!st.halt };
}
export const turn = (n) => ({ n, no: n % COUNT + 1, cycle: Math.floor(n / COUNT) + 1 });
export const STAGE = ['Participation', 'Event challenges', 'Mastery'], VC = [60, 100, 200], ALLVC = 100, COMVC = 80;
export const group = (no) => ['The tower celebrates', 'Stories and discoveries', 'Champions', 'Friends and festivals', 'Beyond the frontier'][Math.floor((no - 1) / 10)];
/** How much of a mission is needed */
export const need = (m) => { const a = m.a; switch (m.k) { case 'find': case 'use': case 'see': case 'ap': case 'quiz': case 'emote': return a[1]; case 'run': return a[2]; case 'arc': return a[2]; case 'fight': return a[0] === 'dmg' ? a[1] : a[1]; case 'go': return a[0].split(',').length; default: return typeof a[0] === 'number' && !['drun'].includes(m.k) ? a[0] : 1; } };
/** Shown as time and not as a count */
export const timed = (m) => ['dance', 'hold', 'buddy'].includes(m.k);
/** The shortest time in seconds a mission can honestly take. The backend refuses anything faster. */
export const least = (m) => { const n = need(m); switch (m.k) { case 'find': case 'shard': case 'order': return n * 1.2; case 'use': case 'mark': case 'trail': return n * 1.5; case 'dance': case 'hold': case 'buddy': return n * 0.9; case 'talk': case 'see': case 'pets': case 'rare': return n; case 'quiz': case 'ap': case 'theme': return n * 1.2; case 'seq': case 'dseq': return n * 2; case 'run': return 12 * n; case 'runs': return 12 * n; case 'fight': return m.a[0] === 'dmg' ? n / 120 : m.a[0] === 'wave' ? 6 * n : 5 * n; case 'arc': return 8 * n; case 'win': case 'obs': case 'bid': return 4 * n; default: return 1; } };
/** The places an event asks for, so the screen can say where to go */
export const PTS = { talk: 2, find: 2, use: 3, see: 2, quiz: 3, ap: 3, bid: 6, obs: 3, win: 20, pic: 4, run: 15, dance: 3, hold: 3, buddy: 3, fight: 20, arc: 10, trail: 4, seq: 8, dseq: 10, ball: 10, vote: 3, walk: 12, theme: 3, seek: 6, room: 15, dim: 5, shard: 2, mark: 4, drun: 15, pets: 3, rare: 6, order: 3, pvp: 25, emote: 3, carry: 6, folk: 4, eat: 6, runs: 5, give: 8, wear: 5, gal: 5, decor: 10, room9: 10, go: 3 };
/** Points that everybody together should reach in one event. Small on purpose: a quiet week must be able to do it. */
export const GOAL = 1200, COMMIN = 20;

// ---------- the player's part of the save
export const freshLive = () => ({ at: {}, hist: {}, tx: {}, due: [], calm: 0, pid: '', key: '', old: {}, saw: -1 });
const O = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, num = (v, a, b, d = 0) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
/** o: the saved part. may: the part of version 6.0, when it was called something else: badges, received things and the player number come along. */
export function cleanLive(o, may) {
  const f = freshLive(), q = O(o), m = O(may); for (const src of [O(m.tx), O(q.tx)]) for (const [k, v] of Object.entries(src).slice(-4000)) if (/^[\w-]{3,60}$/.test(k) && v) f.tx[k] = 1; for (const [k, v] of Object.entries({ ...O(m.al), ...O(q.old) })) if (/^\d{1,2}$/.test(k) && +k >= 1 && +k <= 50 && Number.isFinite(v)) f.old[+k] = v;
  const c = q.calm ?? m.calm; f.calm = [0, 1, 2].includes(c) ? c : 0; const pid = q.pid || m.pid, key = q.key || m.key; if (/^[A-Z0-9]{8,16}$/.test(pid) && /^[\w-]{20,80}$/.test(key)) { f.pid = pid; f.key = key; } f.saw = num(q.saw, -1, 1e6, -1);
  for (const [k, v] of Object.entries(O(q.hist))) if (ev(+k)) f.hist[+k] = { s: num(O(v).s, 0, 7) | 0, n: num(O(v).n, 0, 1e5) | 0, t: num(O(v).t, 0, 1e15), l: num(O(v).l, -1, 1e6, -1) };
  for (const [k, v] of Object.entries(O(q.at)).slice(-6)) if (/^\d{1,6}$/.test(k)) { const e = ev(+k % COUNT + 1), a = f.at[+k] = { j: num(O(v).j, 0, 1e15), v: {}, got: {}, ok: [], done: [], pts: num(O(v).pts, 0, 1e5), com: O(v).com ? 1 : 0 }; for (const [i, x] of Object.entries(O(O(v).v))) if (e.m[i] && Number.isFinite(x)) a.v[i] = num(x, 0, need(e.m[i])); for (const [i, L] of Object.entries(O(O(v).got))) if (/^\w{1,20}$/.test(i) && Array.isArray(L)) a.got[i] = L.filter((x) => typeof x === 'string' && x.length < 60 || Number.isInteger(x)).slice(0, 80); for (const n of ['ok', 'done']) a[n] = Array.isArray(O(v)[n]) ? [...new Set(v[n].filter((x) => Number.isInteger(x) && x >= 0 && x < 20))] : []; }
  f.due = (Array.isArray(q.due) ? q.due : []).filter((x) => typeof x === 'string' && /^\d{1,6}-(m\d{1,2}|t[0-3]|c)$/.test(x)).slice(-60); return f;
}
export const atOf = (S, n, now = 0) => { const a = S.at[n] ||= { j: now, v: {}, got: {}, ok: [], done: [], pts: 0, com: 0 }; for (const k of Object.keys(S.at).map(Number).sort((x, y) => x - y).slice(0, -5)) if (k !== n) delete S.at[k]; return a; };
export const val = (a, i) => a?.v[i] || 0, isDone = (e, a, i) => val(a, i) >= need(e.m[i]) || !!a?.ok.includes(i), stageDone = (e, a, t) => e.m.every((m, i) => m.t !== t || isDone(e, a, i));
/** What a finished stage gives. Stage 3 stands for everything together. */
export function prize(e, t) { if (t === 3) return [{ k: 'vc', n: ALLVC }]; const L = [{ k: 'vc', n: VC[t] }], R = e.r[t]; if (R) L.push(R); if (t === 2) for (const r of e.r.slice(3)) L.push(r); return L; }
const KIND = { o: 'wear', w: 'wear', b: 'wear', t: 'decor', d: 'decor', e: 'emo', k: 'skin', l: 'trail', f: 'frame' };
export const kindOf = (r) => KIND[r.k] || r.k, KINDNAME = { o: 'Outfit', w: 'Accessory', b: 'Badge to wear', t: 'Trophy', d: 'Gallery decoration', e: 'Emote', k: 'Weapon skin', l: 'Weapon trail', f: 'Name frame', vc: 'VC' };
/** Hands things out. Each number works once, whatever happens. A thing you already own is not given twice. */
export function deliver(s, tx, items, put) { const m = s.fl; if (!tx || m.tx[tx]) return []; m.tx[tx] = 1; const out = []; for (const q of items) { if (q.k === 'vc') { const n = Math.max(0, Math.min(20000, Math.round(q.n) || 0)); if (n) { s.tag = 'FRONTIER LIVE'; s.wallet += n; out.push({ k: 'vc', n }); } } else if (put(q)) out.push(q); } return out; }

// ---------- who may use the developer tools. Players never can.
export const ROLES = { owner: { name: 'Owner', rank: 4 }, dev: { name: 'Developer', rank: 3 }, watch: { name: 'Viewer', rank: 1 } };
/** view: rotation, log and content check. halt: emergency pause and resume. content: roll an event back to its simple form. staff: invite and switch off. */
export const CAN = { view: 1, halt: 3, content: 3, people: 3, staff: 4 };
export const can = (role, what) => !!ROLES[role] && ROLES[role].rank >= (CAN[what] ?? 9);

// Player IDs, and what a player may show to others. The game and the live service use this same file.
// An ID looks like LF-314-K7M2QX. The six signs never contain O, 0, I or 1, so nobody misreads them. It is a name tag, never a key: knowing an ID gives no access to anything.
import { sha } from './sha.js';
export const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PRE = 'LF-314-', LEN = 6;
const O = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, I = (v, d, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d;
export const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n);
export const isId = (v) => typeof v === 'string' && /^LF-314-[A-HJ-NP-Z2-9]{6}$/.test(v);
/** Six bytes from a secure random source become an ID. 32 signs fit a byte evenly, so all IDs are equally likely. */
export const fromBytes = (b) => PRE + Array.from(b.slice(0, LEN), (x) => ABC[x % 32]).join('');
/** What somebody typed or pasted: small letters, spaces, missing dashes, or only the last six signs. Returns the ID or an empty text. */
export function norm(v) { const t = String(v ?? '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, ''), s = t.startsWith('LF314') && t.length > LEN ? t.slice(5) : t, id = PRE + s; return isId(id) ? id : ''; }
/** The artifact has no server of its own that could draw a number. There an ID is worked out from the account that the platform has verified, so nobody can take the ID of somebody else, and the same account gets the same ID on every device. n goes up only if two accounts ever meet on one ID. */
export const derive = (uid, n = 0) => { const h = sha(`LF314|${uid}|${n}`); return fromBytes(Uint8Array.from({ length: LEN }, (_, i) => parseInt(h.slice(i * 4 + 2, i * 4 + 4), 16))); };
export const TRIES = 24;
// ---------- privacy
/** rq: who may ask to be friends (0 everybody, 1 friends of friends, 2 nobody). ho, ha, hl: hide being online, what I do, when I was last here. ba, st: show achievements and numbers on my profile. */
export const SET0 = { rq: 0, ho: 0, ha: 0, hl: 0, ba: 1, st: 1 };
export const cleanSet = (o) => { o = O(o); return { rq: I(o.rq, 0, 0, 2), ...Object.fromEntries(['ho', 'ha', 'hl', 'ba', 'st'].map((k) => [k, o[k] === undefined ? SET0[k] : o[k] ? 1 : 0])) }; };
/** What I want to be told about */
export const TELL0 = { req: 1, acc: 1, inv: 1, on: 0 };
export const cleanTell = (o) => { o = O(o); return Object.fromEntries(Object.keys(TELL0).map((k) => [k, o[k] === undefined ? TELL0[k] : o[k] ? 1 : 0])); };
// ---------- the public card. Only what is listed here can ever leave a save, and everything that comes in is cut to size again.
export const STATS = [['won', 'Auction lots won'], ['col', 'Collection score'], ['duw', 'Duels won'], ['dul', 'Duels lost'], ['mmr', 'Rank points'], ['ev', 'Events finished']];
const ids = (L, n) => (Array.isArray(L) ? L : []).filter((x) => typeof x === 'string' && /^[\w-]{1,24}$/.test(x)).slice(0, n), map = (o, n) => Object.fromEntries(Object.entries(O(o)).filter(([k, v]) => /^\w{1,12}$/.test(k) && typeof v === 'string' && /^[\w#-]{1,24}$/.test(v)).slice(0, n));
export function cleanCard(o) { o = O(o); const k = Array.isArray(o.k) ? o.k : []; return { n: text(o.n, 18) || 'Collector', lv: I(o.lv, 1, 1, 100), tt: text(o.tt, 40), f: /^\w{1,16}$/.test(o.f) ? o.f : '', k: [I(k[0], 1, 0, 4), I(k[1], 0, 0, 5), I(k[2], 0, 0, 6)], w: map(o.w, 20), y: map(o.y, 20), b: ids(o.b, 60), s: Object.fromEntries(STATS.map(([q]) => [q, I(O(o.s)[q], 0, 0, 1e9)])) }; }
/** The card as other players may see it */
export const shown = (card, set) => { const c = cleanCard(card), s = cleanSet(set); if (!s.ba) c.b = null; if (!s.st) c.s = null; return c; };
/** Level 1 to 100 from what somebody has done in the whole game. It opens nothing and makes nobody stronger. */
export function points(s) { const n = (v) => Math.max(0, Number(v) || 0), ch = n(s.saga?.ch) + n(s.story?.ch); return n(s.stats?.won) * 10 + ch * 60 + (s.badges?.length || 0) * 25 + (s.sets?.length || 0) * 40 + n(s.fight?.wins) * 6 + n(s.net?.pvp?.w) * 10 + n(s.net?.rank?.w) * 12 + Object.values(s.fl?.hist || {}).reduce((a, h) => a + [1, 2, 4].filter((b) => h?.s & b).length * 20, 0) + Object.keys(s.exp?.seen || {}).length * 6; }
export const level = (s) => Math.min(100, 1 + Math.floor(Math.sqrt(points(s) / 25)));
export function cardOf(s, score = 0) { return cleanCard({ n: s.name, lv: level(s), tt: s.title, f: s.pass?.frame || '', k: [s.look?.skin, s.look?.hair, s.look?.coat], w: Object.fromEntries(Object.entries(s.wear || {}).filter(([, v]) => v)), y: Object.fromEntries(Object.entries(s.dye || {}).filter(([k]) => Object.values(s.wear || {}).includes(k))), b: s.badges, s: { won: s.stats?.won, col: score, duw: s.net?.pvp?.w, dul: s.net?.pvp?.l, mmr: s.net?.rank?.mmr, ev: Object.values(s.fl?.hist || {}).filter((h) => h?.s === 7).length } }); }
// ---------- accounts
export const USER = /^[a-z0-9][a-z0-9._-]{1,18}[a-z0-9]$/i, PASSMIN = 10, PASSMAX = 100;
const NOT = /^(admin|administrator|owner|moderator|mod|staff|support|system|official|developer|dev|claude|anthropic|lost-?_?\.?frontier.*|alexander[._-]?vale|aren[._-]?vale|frontier[._-]?live|guest|null|undefined)$/i;
export const userOk = (u) => typeof u === 'string' && USER.test(u) && !NOT.test(u) && !/[._-]{2}/.test(u);
/** '' when the password is good enough, otherwise what is wrong with it */
export function passBad(p, u = '') { if (typeof p !== 'string' || p.length < PASSMIN) return 'Ten characters or more'; if (p.length > PASSMAX) return 'That is too long'; const l = p.toLowerCase(); if (new Set(l).size < 4 || /^(password|1234567890|0123456789|qwertyuiop)/.test(l) || u && l.includes(u.toLowerCase())) return WEAK; if (norm(p) || /LF.?314/i.test(p)) return 'Do not use a Player ID as a password. Everybody can see it'; return ''; }
/** What passBad says about a weak one */
export const WEAK = 'Too easy to guess. Do not use your username or a row of keys';
export const WHY = { name: 'Offensive name', cheat: 'Suspected cheating', trade: 'Unfair trading', abuse: 'Harassment', other: 'Something else' }, MAXF = 200;

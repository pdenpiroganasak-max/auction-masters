// Language and localization. English source text is the reference; every text also has a key such as `ui.create_a_room`.
//   t('ui.create_a_room')          text by key, with {values} from the second argument
//   tr('Create a room')            text by its English wording; values inside it are recognised by the {} patterns
//   say(element, 'English')        put a text on the screen without rewriting it when nothing changed
// Texts that reach the page in any other way are translated by a watcher before the browser paints them.
// Names of players, rooms and animals are registered with keep() and are never translated.
import { compose, atLevel } from './meme.js';
/** Special Thai languages: each has its own file in lang/ and speaks with the complete Thai texts behind it. A new one needs its file, a line here and nothing else. */
export const PACKS = { 'th-pirate': 'ไทย (โจรสลัด)', 'th-gen-alpha': 'ไทย (Gen Alpha Brainrot)' };
/** Languages that older versions had. Whoever used one gets the newest Gen Alpha language and keeps everything else. */
const GONE = /^th-(meme-\w+|genalpha)$/; export const known = (id, other = 'th') => LANGS[id] ? id : GONE.test(id) ? 'th-gen-alpha' : other;
export const LANGS = {
  th: { name: 'ไทย', en: 'Thai', tag: 'th-TH', font: 'Noto+Sans+Thai:wght@400;500;600;700', fam: '"Noto Sans Thai","Leelawadee UI",Leelawadee,Thonburi,"Sukhumvit Set",Tahoma' },
  en: { name: 'English', en: 'English', tag: 'en-GB', font: '', fam: '' },
  ja: { name: '日本語', en: 'Japanese', tag: 'ja-JP', font: 'Noto+Sans+JP:wght@400;500;600;700', fam: '"Noto Sans JP","Hiragino Sans","Yu Gothic UI",Meiryo' },
  'zh-CN': { name: '简体中文', en: 'Simplified Chinese', tag: 'zh-CN', font: 'Noto+Sans+SC:wght@400;500;600;700', fam: '"Noto Sans SC","PingFang SC","Microsoft YaHei"' },
  ko: { name: '한국어', en: 'Korean', tag: 'ko-KR', font: 'Noto+Sans+KR:wght@400;500;600;700', fam: '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic"' },
};
export const DEFAULT = 'th', LANG_IDS = Object.keys(LANGS), PACK_IDS = Object.keys(PACKS); for (const id of PACK_IDS) LANGS[id] = { ...LANGS.th, name: PACKS[id], en: 'Thai', base: 'th' };
/** The ordinary language behind a language: Thai for every special Thai language */
export const root = (id = cur) => LANGS[id]?.base || id;
export const packs = {}; export const pack = () => packs[cur] || null;
const ATTR = ['aria-label', 'placeholder', 'title', 'alt'], SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT']);
let EN = {}, cur = 'en', TEXT = {}, exact = new Map(), low = new Map(), tpl = [], cache = new Map(), sets = {}, done = new WeakMap(), attrs = new WeakMap(), kept = new Set(), watch = null;
const books = { en: null }; export const missing = new Map(), unnamed = new Map(); let log = false; export const logMissing = (v) => { log = v; missing.clear(); cache.clear(); };
export const lang = () => cur, tag = () => LANGS[cur].tag;
const norm = (s) => s.replace(/\s+/g, ' ').trim(), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), letters = (s) => (s.match(/[A-Za-z]/g) || []).length;
/** Never translate these: names people gave to themselves, their rooms and their animals */
export const keep = (...L) => { for (const n of L) if (typeof n === 'string' && n.trim() && !kept.has(n.trim())) { if (kept.size > 600) kept.delete(kept.values().next().value); kept.add(n.trim()); cache.delete(n.trim()); } };
/** Work in another language for a moment, for example for subtitles that differ from the screen language */
export function trIn(id, s) { if (id === cur || !sets[id]) return tr(s); const old = [cur, TEXT, exact, low, tpl, cache]; [cur, TEXT, exact, low, tpl, cache] = sets[id]; try { return tr(s); } finally { [cur, TEXT, exact, low, tpl, cache] = old; } }
export async function prepare(id) { if (sets[id] || !LANGS[id]) return; const T = await book(id), old = [cur, TEXT, exact, low, tpl, cache]; cur = id; TEXT = T; index(); [cur, TEXT, exact, low, tpl, cache] = old; }
function index() {
  exact = new Map(); low = new Map(); tpl = []; cache = new Map(); if (cur === 'en') { sets.en = [cur, TEXT, exact, low, tpl, cache]; return; }
  for (const k in EN) { const e = norm(EN[k]), v = TEXT[k]; if (v === undefined) continue; if (!/\{\w*\}/.test(e)) { exact.set(e, v); if (!low.has(e.toLowerCase())) low.set(e.toLowerCase(), v); continue; }
    const lit = e.split(/\{\w*\}/), names = [...e.matchAll(/\{(\w*)\}/g)].map((m) => m[1]), n = letters(lit.join('')); if (n < 2) continue; const plural = names.map((_, i) => /[a-z]$/.test(lit[i]) && !/^\w/.test(lit[i + 1] || ' ')); let re = '^'; lit.forEach((p, i) => { re += esc(p); if (i < names.length) re += plural[i] ? '(e?s|y|ies|)' : '([\\s\\S]*?)'; });
    let long = ''; for (const p of lit) if (p.length > long.length) long = p; tpl.push({ e, lit, re: new RegExp(re + '$'), long, n, names, plural, v }); }
  tpl.sort((a, b) => b.n - a.n); sets[cur] = [cur, TEXT, exact, low, tpl, cache];
}
const NAME = /^[A-Z][\w.’'-]*( [A-Z\d][\w.’'-]*){0,3}$/, sure = (c) => !c || resolve(c).ok || NAME.test(c);
// Thai, Japanese and Chinese are written without spaces between words, so a space around a value is only kept next to Latin letters and digits
const TIGHT = { th: '\u0e00-\u0e7f', ja: '\u3040-\u30ff\u3400-\u9fff', 'zh-CN': '\u3400-\u9fff' }, near = {}; for (const k in TIGHT) near[k] = new RegExp(`([${TIGHT[k]}]) ?\u0001 ?(?=[${TIGHT[k]}])`, 'g');
const fill = (x, m) => { let i = 0; const v = x.v.replace(/( ?)\{(\w*)\}( ?)/g, (_, a, nm, z) => { const at = nm ? x.names.indexOf(nm) : i++, c = m[at + 1] ?? '', L = /[A-Za-z]\s*$/.test(x.lit[at] || ''), R = /^\s*[A-Za-z]/.test(x.lit[at + 1] || ''); return x.plural[at] || !c ? a + z : a + (L ? '\u0001' : '') + resolve(c).t + (R ? '\u0001' : '') + z; }); return (near[root()] ? v.replace(/ \u0001/g, '\u0001 ').replace(near[root()], '$1').replace(/\u0001 /g, ' ').replace(/\u0001/g, '') : v.replace(/\u0001/g, '')).replace(/ {2,}/g, ' '); };
const ends = /(?<!\bMr)[.!?…”][)”’]?\s+/, SPLIT = [[/(?<=(?<!\bMr)[.!?…”:])\s+/, ' '], [/\s*·\s*/, ' · '], [/,\s+/, ', '], [/\s+(?=\()/, ' ']];
/** A text that is in the book as it stands */
function plain(s) { const v = exact.get(s) ?? low.get(s.toLowerCase()); if (v !== undefined) return v; const q = /[.:]$/.test(s) ? s.slice(0, -1) : s + '.', w = exact.get(q) ?? low.get(q.toLowerCase()); return w === undefined ? null : s.endsWith(':') ? w + ':' : w; }
/** A text that fits a pattern with values. Returns [text, are all its values known too] */
function pattern(s, loose, pre) {
  let first = null; for (const x of tpl) { if (pre && !x.e.startsWith(pre)) continue; if (!s.includes(x.long.trimEnd())) continue; const dot = /[^.]\.$/.test(s), m = dot && !/[.}]$/.test(x.e.replace(/\{\w*\}$/, '')) ? s.slice(0, -1).match(x.re) : s.match(x.re) || (dot ? s.slice(0, -1).match(x.re) : (s + '.').match(x.re)); if (!m) continue; const C = m.slice(1).filter((c, i) => !x.plural[i]); if (C.some((c) => c === s || (!loose && (ends.test(c) || (x.n < 6 && c.length > 34))) || (x.n < 6 && !c))) continue; const good = C.every(sure); if (x.n < 4 && !C.every((c) => /^[+-]?\d/.test(c) || plain(c) !== null)) continue; if (good) return [fill(x, m), true]; first ??= [fill(x, m), false]; } return first;
}
const deep = { n: 0 }, UNIT = { th: { s: 'วิ.', m: 'ม.' }, ja: { s: '秒' }, 'zh-CN': { s: '秒', m: '米' }, ko: { s: '초' } };
function resolve(src) {
  const a = src.match(/^\s*/)[0], z = src.length > a.length ? src.match(/\s*$/)[0] : '', s = norm(src), u = UNIT[root()]?.[s.slice(-1)]; if (u && /^\d[\d.,]* [sm]$/.test(s)) return { t: a + s.slice(0, -1) + u + z, ok: true }; if (!s || cur === 'en' || letters(s) < 2 || kept.has(s) || /^[\d\s,.+×x−–-]*VC$/.test(s)) return { t: src, ok: true }; const hit = cache.get(s); if (hit) return { t: a + hit.t + z, ok: hit.ok };
  if (deep.n > 8) return { t: src, ok: false }; deep.n++; try {
    let v = plain(s), ok = v !== null, half = null; const yes = (x) => { v = x; ok = true; };
    if (!ok) { const p = pattern(s); if (p?.[1]) yes(p[0]); else half = p?.[0] ?? null; }
    if (!ok) for (const pre of ['. ', ', ']) { const w = plain(pre + s) ?? pattern(pre + s, false, pre)?.[0]; if (w) { yes(w.replace(/^[,.]?\s*/, '')); break; } }
    if (!ok) { const m = s.match(/^([,.;:·(“"+×–-]+\s*|\(\d+\)\s*|\d[\d,.]*\s+)(.+)$/); if (m) { const r = resolve(m[2]); if (r.ok) yes((m[1].trim() === '.' ? '' : m[1]) + r.t); } }
    if (!ok) { const m = s.match(/^(.+?)([)”"]+|\s*[,;·–:]|\s*\(\d+\)|\s[\d,.]+%?|\s?[+×][\d,.]+|\s[\d,.]+ VC)\.?$/); if (m) { const r = resolve(m[1]); if (r.ok) yes(r.t + m[2]); } }
    if (!ok) { const p = pattern(s, true); if (p?.[1]) yes(p[0]); }
    let part = null; if (!ok) for (const [by, glue] of SPLIT) { const P = s.split(by); if (P.length < 2 || P.length > 24) continue; const O = []; let good = 0, i = 0; while (i < P.length) { let r = null, j = Math.min(P.length, i + 6); for (; j > i; j--) { const q = P.slice(i, j).join(glue); if (q === s) continue; const w = pattern(q), y = plain(q) ?? (w?.[1] ? w[0] : null); if (y !== null) { r = y; good += j - i; break; } } if (r === null) { j = i + 1; const y = resolve(P[i]); r = y.t; if (y.ok || (glue !== ' ' && NAME.test(P[i]) && P.length < 4)) good++; } O.push(r); i = j; } if (good === P.length) { yes(O.join(glue)); break; } if (good && !part) part = O.join(glue); }
    if (!ok) { v = half ?? part ?? s; if (log && deep.n === 1) { const m = NAME.test(s) ? unnamed : missing; m.set(s, (m.get(s) || 0) + 1); } }
    if (cache.size > 6000) cache.clear(); cache.set(s, { t: v, ok }); return { t: a + v + z, ok };
  } finally { deep.n--; }
}
export const tr = (s) => cur === 'en' || typeof s !== 'string' ? s : resolve(s).t;
export const t = (k, v = {}) => { let i = 0; const L = Array.isArray(v) ? v : Object.values(v); return (TEXT[k] ?? EN[k] ?? k).replace(/\{(\w*)\}/g, (m, n) => String((n && v[n]) ?? L[i++] ?? m)); };
export const say = (e, s) => { if (!e) return; const v = tr(s); if (e.textContent !== v) { e.textContent = v; if (e.firstChild) done.set(e.firstChild, [s, v]); } };
// ---- locale formats
const F = {}; const fmt = (k, f) => (F[cur + k] ||= f());
export const num = (n) => fmt('n', () => new Intl.NumberFormat(tag())).format(n);
export const date = (t0, o = { day: 'numeric', month: 'short' }) => fmt('d' + JSON.stringify(o), () => new Intl.DateTimeFormat(root() === 'th' ? 'th-TH-u-ca-gregory' : tag(), o)).format(t0);
export const time = (t0, o = { hour: 'numeric', minute: '2-digit' }) => date(t0, o);
export const zone = () => fmt('z', () => new Intl.DateTimeFormat(tag(), { timeZoneName: 'short' })).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value || '';
/** plural(3, { one: '{} lot', other: '{} lots' }) */
export const plural = (n, f) => (f[fmt('p', () => new Intl.PluralRules(tag())).select(n)] || f.other).replace('{}', num(n));
// ---- the page
const off = (e) => { for (let p = e; p; p = p.parentElement) if (SKIP.has(p.tagName) || p.translate === false || p.getAttribute?.('translate') === 'no') return true; return false; };
function node(n) { const v = n.nodeValue, d = done.get(n); if (d && d[1] === v) return; if (!v || letters(v) < 1) { if (d) done.delete(n); return; } const o = tr(v); done.set(n, [v, o]); if (o !== v) n.nodeValue = o; }
function attr(e) { let d = attrs.get(e); for (const a of ATTR) { const v = e.getAttribute(a); if (v === null || (d && d[a]?.[1] === v)) continue; if (!d) attrs.set(e, d = {}); const o = tr(v); d[a] = [v, o]; if (o !== v) e.setAttribute(a, o); } }
function sweep(r) { if (r.nodeType === 3) { if (r.parentElement && !off(r.parentElement)) node(r); return; } if (r.nodeType !== 1 || off(r)) return; const W = document.createTreeWalker(r, 5, { acceptNode: (n) => n.nodeType === 1 && (SKIP.has(n.tagName) || n.getAttribute('translate') === 'no') ? 2 : 1 }); for (let n = W.currentNode; n; n = W.nextNode()) n.nodeType === 3 ? node(n) : attr(n); }
function again(r) { const W = document.createTreeWalker(r, 5); for (let n = W.currentNode; n; n = W.nextNode()) { if (n.nodeType === 3) { const d = done.get(n); if (d && d[1] === n.nodeValue) { done.delete(n); n.nodeValue = d[0]; } } else { const d = attrs.get(n); if (d) { for (const a in d) if (n.getAttribute(a) === d[a][1]) n.setAttribute(a, d[a][0]); attrs.delete(n); } } } }
function start() {
  if (watch || typeof MutationObserver === 'undefined') return; watch = new MutationObserver((L) => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(sweep); else if (m.type === 'characterData') { if (m.target.parentElement && !off(m.target.parentElement)) node(m.target); } else if (!off(m.target)) attr(m.target); } watch.takeRecords(); }); observe();
  const P = CanvasRenderingContext2D.prototype, f = P.fillText, w = P.measureText, spaced = (c, s, go) => { if (cur === 'en') return go(s); const v = tr(s), sp = c.letterSpacing; if (root() === 'th' && v !== s && sp && sp !== '0px') { c.letterSpacing = '0px'; const r = go(v); c.letterSpacing = sp; return r; } return go(v); };
  P.fillText = function (s, ...a) { return spaced(this, String(s), (v) => f.call(this, v, ...a)); }; P.measureText = function (s) { return spaced(this, String(s), (v) => w.call(this, v)); };
}
const observe = () => watch.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
const file = async (id) => globalThis.LF_BOOKS?.[id] || (await import(`../../lang/${id}.js`)).default;
let strong = 2;
/** How strong a special language with levels speaks: 1, 2 or 3. Takes effect with the next setLang. */
export function strength(n) { n = [1, 2, 3].includes(n) ? n : 2; if (n === strong) return false; strong = n; for (const id in books) if (packs[id]?.levels) { delete books[id]; delete sets[id]; } return true; }
async function book(id) { if (!books[id]) { if (LANGS[id]?.base) { const [P, E, T, V] = await Promise.all([file(id), book('en'), book(LANGS[id].base), file('voices')]); packs[id] = P; books[id] = compose(atLevel(P, strong), E, T, V); } else books[id] = await file(id); } return books[id]; }
/** A pack’s own file, for the language screen */
export const packFile = async (id) => packs[id] || await file(id);
/** Load a language and change everything on the screen to it. Progress is never touched. */
export async function setLang(id) {
  if (!LANGS[id]) id = DEFAULT; try { EN = await book('en'); TEXT = id === 'en' ? EN : await book(id); } catch (e) { if (id === cur) throw e; return false; } if (typeof document === 'undefined') { cur = id; index(); return true; }
  if (watch) { watch.disconnect(); again(document.body); } cur = id; index(); const L = LANGS[id], R = document.documentElement; R.lang = L.tag; R.style.setProperty('--loc', L.fam || 'system-ui'); if (L.font && !document.getElementById('font-' + root(id))) { const l = document.createElement('link'); l.id = 'font-' + root(id); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${L.font}&display=swap`; document.head.append(l); }
  start(); if (watch) { watch.disconnect(); sweep(document.body); observe(); } dispatchEvent(new Event('langchange')); return true;
}
/** Share of all texts that a language has: 0 to 1 */
export async function coverage(id) { const E = await book('en'), T = await book(id); let n = 0, k = 0; for (const x in E) { n++; if (T[x] !== undefined) k++; } return n ? k / n : 0; }

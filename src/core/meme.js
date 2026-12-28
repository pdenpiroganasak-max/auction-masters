// Special Thai languages. A pack does not copy the game's texts: it is a hand-written part (T) and a manner of speaking, applied to the complete Thai file.
// So a new text of the game is covered by every pack as soon as it exists in Thai. tools/lang.mjs checks this on every build.
//   voices.js says for each text who speaks and what kind of text it is; the pack has a manner for each of them.
//   G (the ending, Alexander Vale, the last chapter) and e (technical texts) are never changed.
const T_ = '\u0e00-\u0e7f', hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; return (Math.imul(h, 1540483477) ^ (h >>> 15)) >>> 0; };
const YOU = /(?<!ขอบ|การุ|พระ)คุณ(?!ภาพ|สมบัติ|ค่า|ธรรม|หญิง|ชาย|หนู|วุฒิ|ลักษณะ|ประโยชน์|นาย|ครู|ย่า|ตา|ยาย)/g, ME = /ดิฉัน|(?<![ก-ฮ]ิ)ฉัน(?!ท์)/g, I_M = /(?<!ทรง|สี|เส้น|ตัด|แต่ง|ย้อม|ไว้|เซ็ต|ปอย|ทำ|หวี|คาด|สระ)ผม(?!ยาว|สั้น|หยิก|ลอน|ทอง|ดำ|หงอก)/g, POL = new RegExp(`\\s?(?:นะ)?(?:ครับ|ค่ะ|คะ)(?![${T_}])`, 'g'), END = /[!?…”)\]:"ๆ]\s*$/;
const FEM = new RegExp(`(ค่ะ|คะ)(?![${T_}])|ดิฉัน`), MAS = new RegExp(`ครับ(?![${T_}])`);
/** The words a pack changes everywhere: how it says “you” and “I”, and a few of its own */
function words(P, v, en, keepMe) {
  if (P.polite === false) v = v.replace(/ขอบคุณ(?:มาก)?/g, 'ขอบใจ').replace(POL, '').replace(/กรุณา/g, ''); if (P.you) v = v.replace(YOU, P.you); if (P.me && !keepMe) { v = v.replace(ME, P.me); if (/\b(I|me|my|I’\w+|we|We)\b/.test(en)) v = v.replace(I_M, P.me); }
  for (const [a, b] of P.words || []) v = v.replace(new RegExp(a, 'g'), b); return v;
}
const pick = (L, h) => L[h % L.length];
/** One text in the manner of a pack */
export function restyle(P, en, v, c) {
  if (c === 'G' || c === 'e' || !v) return v; const h = hash(en), roll = (h % 997) / 997, g = h >>> 9;
  if (c === 'n' || c === 'p') return words(P, v, en);
  if (c === 'b') { const w = words(P, v, en), o = P.b; if (roll < o.rate && w.length <= 20 && !END.test(w) && !/[A-Za-z\d}]$/.test(w) && !/^(การ|ความ)/.test(w) && !/(เลย|ไหม|ก่อน|แล้ว|ต่อ|ที)$/.test(w)) { const t = pick(o.post, g); return w + t; } return w; }
  const R = P.role[c]; if (R) {
    const swap = R.swap !== false, fem = FEM.test(v), mas = MAS.test(v), mine = /ผม/.test(v) || mas || (c === 'A' && !fem); let w = swap ? words(P, v, en) : v; if (roll >= R.rate || v.length > 210) return w; const a = R.pre || [], b = R.post || [], i = g % (a.length + b.length), fix = (t) => { t = t.replace(/%/g, fem ? 'ค่ะ' : mas ? 'ครับ' : '').replace(/&/g, fem ? 'คะ' : mas ? 'ครับ' : ''); if (!mine) t = t.replace(I_M, P.me || (fem ? 'ดิฉัน' : 'ฉัน')); return swap && P.you ? t.replace(YOU, P.you) : t; };
    const more = P.twice && c !== 'Y' && a.length && b.length && v.length < 120 && (h >>> 3) % 100 < P.twice * 100; if (more) return `${fix(a[g % a.length])}${w} ${fix(b[(g >>> 4) % b.length])}`; return i < a.length ? fix(a[i]) + w : `${w} ${fix(b[i - a.length])}`;
  }
  const O = P[c] || P.s, w = words(P, v, en); if (roll >= O.rate || w.length > 170 || /^\{\}|\{\}$/.test(w)) return w; const a = O.pre || [], b = O.post || [], i = g % (a.length + b.length); return i < a.length ? a[i] + w : `${w} ${b[i - a.length]}`;
}
/** The same pack, weaker or stronger. A pack without levels has only one strength. n: 1, 2 or 3 */
export function atLevel(P, n = 2) {
  const L = P.levels?.[n - 1]; if (!L) return P; const k = (o) => o && { ...o, rate: Math.min(1, o.rate * L.rate) }, Q = { ...P, b: k(P.b), s: k(P.s), q: k(P.q), role: Object.fromEntries(Object.entries(P.role).map(([a, r]) => [a, k(r)])), twice: L.twice || 0 }; if (L.you) Q.you = L.you; if (!L.words) Object.assign(Q, { you: '', me: '', polite: true, words: [] }); return Q;
}
/** The whole book of a pack. EN, TH: the two files; V: the letters of voices.js. count, when given, is filled with how each text was made. */
export function compose(P, EN, TH, V, count) {
  const O = {}; let i = 0; for (const k in EN) { const e = EN[k], v = TH[k], c = V[i++] || 'n'; if (v === undefined) continue; const own = P.T[e], x = own ?? restyle(P, e, v, c); O[k] = x; if (count) { const how = own !== undefined ? 'hand' : c === 'G' || c === 'e' ? 'kept' : x !== v ? 'manner' : 'same'; count[how] = (count[how] || 0) + 1; (count.by ||= {})[c] ||= { all: 0, changed: 0 }; count.by[c].all++; if (x !== v) count.by[c].changed++; } } return O;
}

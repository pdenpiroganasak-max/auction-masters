// Collection Rooms: three arrangements of the Personal Gallery. The room you stand in lives in the save's own fields; the others wait here.
import { THEMES, DECOR, EXHIBITS } from './collection.js';
export const HALLS = [{ name: 'Main Hall', price: 0, note: 'Where visitors come first.' }, { name: 'North Room', price: 1500, note: 'Twelve more cases, with its own theme, decorations and exhibition.' }, { name: 'Quiet Room', price: 4000, note: 'For the pieces you do not explain to everyone.' }];
const N = 12, KEYS = ['cases', 'pose', 'slots', 'theme', 'exhibit'];
export const blank = () => ({ cases: Array(N).fill(null), pose: Array(N).fill(0), slots: Array(4).fill(null), theme: 'navy', exhibit: '' });
const copy = (o) => Object.fromEntries(KEYS.map((k) => [k, Array.isArray(o[k]) ? [...o[k]] : o[k]]));
/** On show in any room */
export const onShow = (s, uid) => s.cases.includes(uid) || s.halls.some((h, i) => h && i !== s.hall && h.cases.includes(uid));
export const roomOf = (s, uid) => s.cases.includes(uid) ? s.hall : s.halls.findIndex((h, i) => h && i !== s.hall && h.cases.includes(uid));
/** A piece can stand in one place only */
export function clear(s, uid) { s.cases = s.cases.map((c) => c === uid ? null : c); s.halls.forEach((h, i) => { if (h && i !== s.hall) h.cases = h.cases.map((c) => c === uid ? null : c); }); }
export function buy(house, i) { const s = house.s, H = HALLS[i]; if (!H) return 'There is no such room'; if (s.halls[i]) return null; if (!house.pay(H.price, `Exhibition hall: ${H.name}`)) return 'You cannot afford that yet'; s.halls[i] = blank(); house.st.save(); return null; }
export function enter(s, i) { if (!s.halls[i]) return 'That room is still closed'; if (i === s.hall) return null; s.halls[s.hall] = copy(s); Object.assign(s, copy(s.halls[i])); s.hall = i; const own = new Set(s.inv.map((x) => x.uid)); s.cases = s.cases.map((c) => own.has(c) ? c : null); return null; }
/** Rebuild from an untrusted save. ids: item numbers that exist. */
export function clean(s, o, ids) { s.hall = Number.isInteger(o.hall) && o.hall >= 0 && o.hall < 3 ? o.hall : 0; const used = new Set(s.cases.filter(Boolean)); s.halls = [0, 1, 2].map((i) => { const h = o.halls?.[i]; if (!h || typeof h !== 'object') return i && i !== s.hall ? null : blank(); return { cases: Array.from({ length: N }, (_, k) => { const u = h.cases?.[k]; if (i === s.hall || !ids.has(u) || used.has(u)) return null; used.add(u); return u; }), pose: Array.from({ length: N }, (_, k) => Number.isInteger(h.pose?.[k]) && h.pose[k] >= 0 && h.pose[k] < 9 ? h.pose[k] : 0), slots: [0, 1, 2, 3].map((k) => DECOR[h.slots?.[k]] ? h.slots[k] : null), theme: THEMES[h.theme] ? h.theme : 'navy', exhibit: EXHIBITS[h.exhibit] ? h.exhibit : '' }; }); }

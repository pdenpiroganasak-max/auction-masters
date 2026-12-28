// What the fifty events can give, made from the event list: clothes, decorations, trophies, gestures, weapon looks, trails and frames. Looks only, never a number that helps to win.
import { LIST } from './frontierData.js';
const each = (ks, f) => Object.fromEntries(LIST.flatMap((e) => e.r.filter((r) => ks.includes(r.k)).map((r) => [r.id, f(r, e)])));
/** W: the wardrobe so far, for the slot of the piece a new colour is based on */
export const flWear = (W) => each('owb', (r, e) => r.k === 'o' ? { slot: 'outfit', name: r.x, style: e.no % 2 ? 'collector' : 'formal', price: 0, need: 'fl', fl: e.no, rar: 5, pal: Object.fromEntries([2, 3, 4, 5, 10].map((k, i) => [k, r.c[i]])), add: r.add } : r.k === 'b' ? { slot: W.c_pin.slot, name: r.x, style: 'collector', price: 0, need: 'fl', fl: e.no, rar: 4, part: 1, tint: r.c } : { ...(r.of === 'fl_gog' ? { slot: 'hat', part: 1 } : W[r.of]), name: r.x, price: 0, need: 'fl', fl: e.no, rar: 4, shop: undefined, months: undefined, until: undefined, note: undefined, set: undefined, ...(/^s_/.test(r.of) ? { pal: { 5: r.c }, main: 5 } : r.of === 'g_auction' ? { tint: r.c } : { part: 1, tint: r.c }) });
/** The shape each piece borrows */
export const flShape = () => each('wb', (r) => r.k === 'b' ? 'c_pin' : r.of);
export const FLDECOR = each('td', (r, e) => ({ name: r.x, live: e.no }));
export const FLEMO = each('e', (r) => r.x), FLFRAME = each('f', (r) => [r.x, r.c]), FLTRAIL = each('l', (r) => [r.x, r.c]);
export const FLSKIN = (K) => each('k', (r, e) => K(r.of, r.x, 'epic', 'live', 0, { m: r.c[0], g: r.c[1], glow: r.c[2], v: 3 }, [1, 3, 5].map((i) => parseInt(r.c[2].slice(i, i + 2), 16) / 255), 'A cosmetic look. It adds no strength.'));
/** Event and reward behind an id */
export const flOf = (id) => { for (const e of LIST) { const r = e.r.find((q) => q.id === id); if (r) return [e, r]; } return null; };

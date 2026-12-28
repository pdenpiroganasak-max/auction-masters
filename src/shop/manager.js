// CosmeticInventory, PurchaseManager, OutfitManager and CosmeticSaveSystem of the shopping district.
// There is no game server: each purchase is checked here against the save and written to the ledger and to the purchase history.
import { PRODUCTS, BUNDLES, EXTRA, price, live, earned, CHARMCAT } from './db.js';
import { DECOR } from '../auction/collection.js';
import { FRAMES, EMOTES } from '../live/season.js';
import { VIC } from '../live/fightpass.js';
export const ROOMSLOT = ['rug', 'lamp', 'wall', 'seat', 'plant'];
export const freshMall = () => ({ own: {}, wish: [], hist: [], gad: '', case: '', room: { rug: '', lamp: '', wall: '', seat: '', plant: '', shelf: [] }, bd: '', pf: '', seen: [], bun: [], set: 0 });
/** Repair a save. Only known products survive, and nothing can be marked as worn without being owned. */
export function cleanMall(o) {
  const s = freshMall(), O = (x) => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, q = O(o); for (const [k, t] of Object.entries(O(q.own))) if (EXTRA[k] && Number.isFinite(t)) s.own[k] = t; const L = (v, f, n) => Array.isArray(v) ? [...new Set(v.filter(f))].slice(0, n) : []; s.wish = L(q.wish, (k) => PRODUCTS[k], 60); s.seen = L(q.seen, (k) => typeof k === 'string' && k.length < 12, 20); s.bun = L(q.bun, (k) => BUNDLES[k], 40); s.hist = (Array.isArray(q.hist) ? q.hist : []).filter((e) => Array.isArray(e) && Number.isFinite(e[0]) && (PRODUCTS[e[1]] || BUNDLES[e[1]]) && Number.isFinite(e[2])).slice(0, 120).map((e) => [e[0], e[1], e[2]]); s.set = q.set ? 1 : 0;
  const one = (k, c) => s.own[k] && EXTRA[k]?.kind === c ? k : ''; s.gad = one(q.gad, 'gad'); s.case = one(q.case, 'case'); s.bd = one(q.bd, 'bd'); s.pf = one(q.pf, 'pf'); for (const c of ROOMSLOT) s.room[c] = one(O(q.room)[c], c); s.room.shelf = L(O(q.room).shelf, (k) => one(k, 'shelf'), 3); return s;
}
export class Mall {
  constructor(g) { this.g = g; }
  get s() { return this.g.s; }
  now() { return this.g.live?.now?.() || Date.now(); }
  p(id) { return PRODUCTS[id]; }
  has(id) { const p = PRODUCTS[id], s = this.s; if (!p) return false; switch (p.kind) { case 'wear': return p.need ? earned(s, p.need) : s.closet.includes(id); case 'dance': case 'social': case 'group': return s.pass.emo.includes(p.ref); case 'vic': return s.arms.fp.vics.includes(p.ref); case 'frame': return s.pass.frames.includes(p.ref); case 'title': return s.pass.titles.includes(p.ref); case 'decor': return s.bought.includes(p.ref); case 'goods': return false; default: return !!s.mall.own[id]; } }
  /** Is it in use right now? */
  on(id) { const p = PRODUCTS[id], s = this.s, m = s.mall; if (!p || !this.has(id)) return false; switch (p.kind) { case 'wear': return s.wear[p.slot] === id; case 'vic': return s.arms.fp.vic === p.ref; case 'frame': return s.pass.frame === p.ref; case 'title': return s.title === p.ref; case 'decor': return s.slots.includes(p.ref); case 'shelf': return m.room.shelf.includes(id); case 'gad': case 'case': case 'bd': case 'pf': return m[p.kind] === id; default: return m.room[p.kind] === id; } }
  /** null: can be bought. Otherwise the reason. */
  why(id) { const p = PRODUCTS[id]; if (!p) return 'Not sold here'; if (this.has(id)) return 'Already yours'; if (p.need) return 'This one has to be earned'; if (!live(p, this.now())) return p.until ? 'No longer sold' : 'Not on sale this season'; if (p.kind === 'goods' && (this.s.bag[p.ref] || 0) >= 30) return 'Your bag is full of those'; if (this.s.wallet < price(p, this.now())) return 'You cannot cover that'; return null; }
  grant(id) { const p = PRODUCTS[id], s = this.s, add = (l, v) => { if (!l.includes(v)) l.push(v); }; switch (p.kind) { case 'wear': add(s.closet, id); break; case 'dance': case 'social': case 'group': add(s.pass.emo, p.ref); break; case 'vic': add(s.arms.fp.vics, p.ref); break; case 'frame': add(s.pass.frames, p.ref); break; case 'title': add(s.pass.titles, p.ref); break; case 'decor': add(s.bought, p.ref); break; case 'goods': s.bag[p.ref] = Math.min(30, (s.bag[p.ref] || 0) + (p.ref === 'treat' ? 3 : 1)); break; default: s.mall.own[id] = this.now(); } }
  buy(id) { const e = this.why(id); if (e) return e; const p = PRODUCTS[id], c = price(p, this.now()); if (!this.g.house.pay(c, `Shopping: ${p.name}`)) return 'You cannot cover that'; this.grant(id); this.log(id, c); this.g.store.save(); return null; }
  log(id, c) { const m = this.s.mall; m.hist.unshift([this.now(), id, c]); m.hist.length = Math.min(120, m.hist.length); m.wish = m.wish.filter((k) => k !== id); }
  /** What a bundle costs now: pieces you already own are taken off in proportion. */
  bundle(k) { const [name, shop, ids, c] = BUNDLES[k], all = ids.reduce((a, i) => a + PRODUCTS[i].price, 0), miss = ids.filter((i) => !this.has(i)), v = miss.reduce((a, i) => a + PRODUCTS[i].price, 0); return { name, shop, ids, miss, full: v, cost: Math.round(c * v / all / 5) * 5, off: ids.some((i) => !live(PRODUCTS[i], this.now())) }; }
  buyBundle(k) { if (!BUNDLES[k]) return 'Not sold here'; const b = this.bundle(k); if (!b.miss.length) return 'You own all of it'; if (b.off) return 'Not on sale this season'; if (!this.g.house.pay(b.cost, `Shopping: ${b.name}`)) return 'You cannot cover that'; for (const i of b.miss) { this.grant(i); this.s.mall.wish = this.s.mall.wish.filter((x) => x !== i); } this.s.mall.bun.push(k); this.log(k, b.cost); this.g.store.save(); return null; }
  /** Put on, take off, or place. */
  use(id) {
    const p = PRODUCTS[id], s = this.s, m = s.mall, g = this.g; if (!this.has(id)) return 'You do not own that yet'; const was = this.on(id); if (p.kind === 'wear') { const e = g.life.L.put(id); if (e) return e; g.restyle(true); if (g.net.on) g.net.hello(); } else if (p.kind === 'vic') s.arms.fp.vic = was ? 'cheer' : p.ref; else if (p.kind === 'frame') s.pass.frame = was ? '' : p.ref; else if (p.kind === 'title') s.title = was ? '' : p.ref; else if (p.kind === 'decor') { if (was) s.slots[s.slots.indexOf(p.ref)] = null; else { const k = s.slots.findIndex((x) => !x); if (k < 0) return 'All four places in your gallery are taken. Take something away first'; s.slots[k] = p.ref; } g.gallery?.(); } else if (p.kind === 'shelf') { if (was) m.room.shelf = m.room.shelf.filter((x) => x !== id); else { m.room.shelf.push(id); if (m.room.shelf.length > 3) m.room.shelf.shift(); } } else if (['gad', 'case', 'bd', 'pf'].includes(p.kind)) { m[p.kind] = was ? '' : id; if (p.kind === 'case') g.gallery?.(); } else if (ROOMSLOT.includes(p.kind)) m.room[p.kind] = was ? '' : id; else return 'Use it from the emote wheel'; g.store.save(); return null;
  }
  wish(id) { const m = this.s.mall; if (!PRODUCTS[id]) return; m.wish = m.wish.includes(id) ? m.wish.filter((k) => k !== id) : [id, ...m.wish].slice(0, 60); this.g.store.save(); }
  owned() { return Object.keys(PRODUCTS).filter((k) => this.has(k)); }
  /** Charm collection: how many of each family */
  charms() { return Object.keys(CHARMCAT).map((c) => { const L = Object.values(PRODUCTS).filter((p) => p.shop === 'charm' && p.cat === c); return [c, L.filter((p) => this.has(p.id)).length, L.length]; }); }
}
void DECOR; void FRAMES; void EMOTES; void VIC;

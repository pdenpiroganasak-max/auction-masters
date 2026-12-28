// A room built in its own coordinates. Origin: the middle of the doorway on the floor. +z goes into the room, x runs along the front.
import { M, tint, GOLD, NAVY, props as P } from './place.js';
import { Geo } from '../gfx/geo.js';
import { product, GALLERY } from '../gfx/productModels.js';
const PI = Math.PI, S = Math.sin, C = Math.cos;
export class Bay {
  /** o: { x, z, y, ry (0: the room lies towards +Z), w, d, h, lights: [[lx, y, lz, r, R, G, B]], env } */
  constructor(W, id, o) { Object.assign(this, { W, id, h: 4.6, y: 0, ...o }); const [cx, cz] = this.L(0, this.d / 2); this.Z = W.zone(id, cx, cz, (o.lights || [[0, 4, 0, 10, 5, 4.4, 3.4], [-this.w / 4, 3.6, -this.d / 4, 8, 4, 3.4, 2.6], [this.w / 4, 3.6, this.d / 4, 8, 4, 3.4, 2.6]]).map(([lx, y, lz, ...r]) => { const [a, b] = this.L(lx, lz + this.d / 2); return [a - cx, this.y + y, b - cz, ...r]; }), { y: this.y, env: { ceil: this.y + this.h, ...(o.env || {}) } }); this.a = this.Z.a; }
  /** Local to world */
  L(x, z) { const s = S(this.ry), c = C(this.ry); return [this.x + x * c + z * s, this.z - x * s + z * c]; }
  at(x, y, z, r, f, ...k) { const [a, b] = this.L(x, z); this.a.at(a, this.y + y, b, this.ry + r, (q) => f(q, this.Z.gl), ...k); return this; }
  glass(x, y, z, r, f) { const [a, b] = this.L(x, z); this.Z.gl.at(a, this.y + y, b, this.ry + r, f); return this; }
  /** Solid. w along x, d along z. */
  solid(x, z, w, d, h, o = {}) { const [a, b] = this.L(x, z), k = Math.abs(S(this.ry)) > 0.7; this.W.w.box(a, b, k ? d : w, k ? w : d, h, this.y + (o.y || 0), { stand: h < 0.6, cam: h > 1.6, ...o }); return this; }
  put(x, z, r, f, s, y = 0) { this.at(x, y, z, r, f); if (s) { const k = Math.abs(S(r)) > 0.7; this.solid(x, z, k ? s[1] : s[0], k ? s[0] : s[1], s[2], s[3]); } return this; }
  use(x, z, r, t, f, o = {}) { const [a, b] = this.L(x, z); this.W.use({ x: a, z: b, y: this.y + (o.h || 0), r, t, f, ...o }); return this; }
  seat(x, z, r, h = 0) { const [a, b] = this.L(x, z); this.W.seat(a, b, this.ry + r, this.y + h); return this; }
  person(o) { const [a, b] = this.L(o.x, o.z); this.W.person({ ...o, x: a, z: b, y: this.y + (o.y || 0), yaw: this.ry + (o.yaw || 0), route: o.route?.map(([x, z, w, y]) => [...this.L(x, z), w, y === undefined ? undefined : this.ry + y]) }); return this; }
  /** Floor, ceiling, back and side walls, panels. front: 'glass' | 'wall' | 'open' */
  shell(o = {}) {
    const { w, d, h } = this, a = this, wl = o.wall || M.marbleWall, H = w / 2; this.at(0, 0, 0, 0, (q, gl) => {
      { const L = o.holes || [], xs = [...new Set([-H, H, ...L.flatMap((k) => [k[0], k[2]])])].sort((m, n) => m - n), zs = [...new Set([0, d, ...L.flatMap((k) => [k[1], k[3]])])].sort((m, n) => m - n); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (!L.some((k) => cx > k[0] && cx < k[2] && cz > k[1] && cz < k[3])) q.quad([xs[i], 0.004, zs[j + 1]], [xs[i + 1], 0.004, zs[j + 1]], [xs[i + 1], 0.004, zs[j]], [xs[i], 0.004, zs[j]], o.floor || M.marble); } } if (o.ceil !== null) q.quad([-H, h, 0], [H, h, 0], [H, h, d], [-H, h, d], o.ceil || M.ceil); const pan = o.panel || NAVY, gw = o.glow || M.warmGlow, trim = o.trim || GOLD;
      const side = (L, f, on = true) => { q.quad(f(0, 0), f(L, 0), f(L, h), f(0, h), wl); if (!on) return; const n = Math.max(1, Math.round(L / 2.8)), s = L / n; for (let i = 0; i < n; i++) f((i + 0.5) * s, 0, (k) => { k.box(0, 0.36, 0.02, s - 0.34, h - 1.30, 0.03, pan, 0.01); k.box(0, h - 0.86, 0.035, s - 0.30, 0.035, 0.03, trim); k.box(-s / 2, 0.1, 0.05, 0.12, h - 0.3, 0.10, o.rib || trim, 0.02); }); };
      const wallAt = (px, pz, r, L) => (u, y, fn) => { const cr = C(r), sr = S(r); const X = px + u * cr, Z = pz - u * sr; if (fn) { q.at(X, 0, Z, r, fn); return; } return [X, y, Z]; };
      if (!o.openB) side(w, wallAt(H, d - 0.02, PI, w), o.back !== false); if (!o.openL) side(d, wallAt(-H + 0.02, d, PI / 2, d), o.sides !== false); if (!o.openR) side(d, wallAt(H - 0.02, 0, -PI / 2, d), o.sides !== false);
      for (const s of [-1, 1]) q.box(s * (H - 0.35), h - 0.10, d / 2, 0.06, 0.05, d - 0.8, gw); q.box(0, h - 0.10, d - 0.35, w - 0.7, 0.05, 0.06, gw); q.box(0, 0, d - 0.04, w, 0.14, 0.06, o.skirt || M.navyGloss);
      if (o.front !== 'open') { const D = o.door || 3, dh = 3.2, g2 = (w - D) / 2; if (o.front === 'wall') for (const s of [-1, 1]) { const c = s * (D / 2 + g2 / 2); q.box(c, 0, 0, g2, dh, 0.22, wl); q.box(c, 0.3, -0.13, g2 - 0.5, dh - 0.55, 0.04, pan, 0.01); q.box(c, dh - 0.2, -0.15, g2 - 0.4, 0.04, 0.04, trim); } else for (const s of [-1, 1]) { const c = s * (D / 2 + g2 / 2); q.box(c, 0, 0, g2, 0.35, 0.24, o.sill || M.navyGloss, 0.02); gl.box(c, 0.35, 0, g2 - 0.1, dh - 0.4, 0.05, M.glass); q.box(c, dh - 0.05, 0, g2, 0.06, 0.12, trim); q.box(s * (H - 0.06), 0, 0, 0.14, h, 0.26, trim, 0.02); } q.box(0, dh, 0, w, h - dh, 0.22, o.front === 'wall' ? wl : o.fascia || M.navyGloss, 0.02); for (const s of [-1, 1]) q.box(s * D / 2, 0, 0, 0.14, dh + 0.06, 0.32, trim, 0.02); q.box(0, dh - 0.02, 0, D + 0.2, 0.10, 0.32, trim, 0.02); }
    }); const T = 0.22; this.solid(0, d + T / 2, w, T, h, { stand: false }); this.solid(-H, d / 2, T, d, h, { stand: false }); this.solid(H, d / 2, T, d, h, { stand: false }); if (o.front !== 'open') { const D = o.door || 3, g2 = (w - D) / 2; for (const s of [-1, 1]) this.solid(s * (D / 2 + g2 / 2), 0, g2, T, h, { stand: false, cam: o.front === 'wall' }); } if (this.y > 0.5) this.solid(0, d / 2, w, d + 0.6, 0.4, { y: -0.4, stand: true, cam: true }); void a; return this;
  }
  sign(text, o = {}) { const c = this.W.sign(text, o.w || 512, o.hh || 68, o.s || {}); this.at(o.x || 0, o.yy || (3.2 + (this.h - 3.2) / 2 + 0.02), -0.13, PI, (q) => this.W.board(q, c, o.W || Math.min(this.w - 2, 4.6), 0, 0, 0, { m: o.m })); return this; }
  /** A real product, scaled to stand in a box of the given size, facing +z at r = 0 */
  show(id, x, y, z, size, r = 0, o = {}) {
    const g = this.W.g, G = new Geo(), opt = { ex: g.heroData.ex, dye: {}, decor: (q, ref) => GALLERY[ref] ? GALLERY[ref](q) : g.room.decorGeo(q, ref) }; product(G, id, opt); const a = G.min, b = G.max, sz = o.by === 'h' ? b[1] - a[1] : Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = size / Math.max(0.02, sz), flip = o.flip === false ? 0 : PI, c = [(a[0] + b[0]) / 2, o.mid ? (a[1] + b[1]) / 2 : a[1], (a[2] + b[2]) / 2]; this.at(x, y, z, r + flip, (q) => q.at(-c[0] * k, -c[1] * k, -c[2] * k, 0, (e) => product(e, id, opt), k)); if (o.use !== false) this.use(x + S(r) * (o.fw ?? 0.9), z + C(r) * (o.fw ?? 0.9), o.ur || 1.15, () => `Look at ${g.mall.M.p(id).name}`, () => g.mall.item(id)); return this;
  }
  /** Product on a plinth. k: round | box | glass */
  plinth(id, x, z, o = {}) { const h = o.h ?? 0.95, r = o.r ?? 0.34, m = o.m || M.whiteGloss; this.put(x, z, 0, (q, gl) => { if (o.k === 'box') { q.box(0, 0, 0, r * 2, h, r * 2, m, 0.02); q.box(0, h - 0.04, 0, r * 2 + 0.04, 0.04, r * 2 + 0.04, o.trim || GOLD, 0.01); } else { q.cyl(0, 0, 0, r, h, 32, m, r); q.cyl(0, h - 0.04, 0, r + 0.03, 0.04, 32, o.trim || GOLD, r + 0.03); } if (o.glow) q.torus(0, 0.05, 0, r + 0.02, 0.02, o.glow, 32, 6); }, [r * 2, r * 2, h, { stand: false, cam: false }]); if (o.k === 'glass') this.glass(x, h, z, 0, (q) => q.cyl(0, 0, 0, r * 0.95, 0.75, 24, M.glass)); return this.show(id, x, h, z, o.size || 0.55, o.ry || 0, { flip: o.flip, ur: 1.35, fw: o.fw ?? 0.8, by: o.by }); }
  counter(x, z, r, w, o = {}) { this.put(x, z, r, (q) => { P.counter(q, w, o.m || M.navyGloss, o.top || M.marbleWall, 1.02); q.box(w * 0.3, 1.03, 0, 0.34, 0.24, 0.05, M.black, 0.01); q.box(w * 0.3, 1.02, 0.05, 0.22, 0.02, 0.18, GOLD, 0.005); }, [w, 0.8, 1.05, { stand: false }]); return this; }
}
export { M, tint, GOLD, NAVY, P };

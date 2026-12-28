// World container: chunks (geometry batched per zone), colliders, ramps, lights, navigation graph, seats and interaction points.
import { brace } from './struts.js';
import { Geo, M, tint } from '../gfx/geo.js';
import { m4, clamp } from '../core/math.js';
import { inside, pitRay } from './swim.js';
export const H = 6, FY = (L) => (L - 1) * H; // level index: 0 = B1, 1..4 = floors, 5 = rooftop
export const LEVELS = ['B1', '1', '2', '3', '4', 'R'];
export const LEVEL_NAMES = ['Black Market', 'Grand Lobby & Main Auction', 'Shopping & Entertainment', 'Collector & Competition', 'Hotel & Recreation', 'Sky Lounge'];
export const levelOf = (y) => clamp(Math.floor((y + 0.6) / H) + 1, 0, 5);
export const BOUNDS = { x0: -38, x1: 38, z0: -34, z1: 30 };
/** Subtract rectangle b from every rectangle in list. Rect = [x0,z0,x1,z1] */
export function cut(list, b) { const o = []; for (const a of list) { const x0 = Math.max(a[0], b[0]), z0 = Math.max(a[1], b[1]), x1 = Math.min(a[2], b[2]), z1 = Math.min(a[3], b[3]); if (x0 >= x1 - 1e-6 || z0 >= z1 - 1e-6) { o.push(a); continue; } if (a[1] < z0) o.push([a[0], a[1], a[2], z0]); if (z1 < a[3]) o.push([a[0], z1, a[2], a[3]]); if (a[0] < x0) o.push([a[0], z0, x0, z1]); if (x1 < a[2]) o.push([x1, z0, a[2], z1]); } return o; }
export class World {
  constructor(rd, atlas) { this.rd = rd; this.atlas = atlas; this.chunks = new Map(); this.floors = [[], [], [], [], [], []]; this.boxes = [[], [], [], [], [], []]; this.ramps = []; this.lights = []; this.zones = []; this.nodes = new Map(); this.seats = []; this.points = []; this.spots = []; this.envs = {}; this.inFlight = 0; this.dyn = []; this.NOL = { n: 0 }; }
  geo(L, name, kind = 'prop') { const k = `${L}:${name}:${kind}`; let c = this.chunks.get(k); if (!c) { c = { L, name, kind, geo: new Geo(), env: null }; this.chunks.set(k, c); } return c.geo; }
  /** Draw a prop on a level. */
  put(L, name, x, z, ry, fn, y = 0, s = 1) { const g = this.geo(L, name), gl = this.geo(L, name, 'glass'); const Y = FY(L) + y; g.at(x, Y, z, ry, (q) => { gl.at(x, Y, z, ry, (k) => fn(q, k), s); }, s); return this; }
  shell(L, name, fn) { fn(this.geo(L, name, 'shell'), this.geo(L, name, 'glass'), FY(L)); return this; }
  /** Solid collider in world metres (y relative to the level). cam: also blocks the camera */
  solid(L, x0, z0, x1, z1, y1 = 1, o = {}) { const y = FY(L), b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: y + (o.y0 || 0), y1: y + y1, cam: o.cam ?? y1 > 2.2, stand: !!o.stand, land: !o.stand && !o.y0 && !o.noland && y1 <= 1.3, on: true }; this.boxes[L].push(b); if (o.span) for (const l of o.span) this.boxes[l].push(b); return b; }
  round(L, x, z, r, y1 = 1, o = {}) { const k = r * 0.86; return this.solid(L, x - k, z - k, x + k, z + k, y1, { cam: false, ...o }); }
  light(L, x, y, z, r, c, spot = 0) { this.lights.push({ x, y: FY(L) + y, z, r, c, spot, L }); }
  zone(L, name, x0, z0, x1, z1, env) { this.zones.push({ L, name, x0, z0, x1, z1, env }); }
  zoneAt(x, y, z) { const L = levelOf(y); if (y > 5 && y < 11.4 && x > -24 && x < 24 && z < -12) return this.zones.find((q) => q.name === 'hall'); for (const q of this.zones) if (q.L === L && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return q; return this.zones.find((q) => q.L === L); }
  node(id, L, x, z, ...links) { this.nodes.set(id, { id, L, x, z, to: new Set() }); for (const l of links) this.link(id, l); }
  link(a, b) { const A = this.nodes.get(a), B = this.nodes.get(b); if (!A || !B) throw new Error(`Navigation link ${a} - ${b}`); A.to.add(b); B.to.add(a); }
  path(a, b) { if (a === b) return [a]; const q = [a], from = new Map([[a, null]]), N = this.nodes; const dist = new Map([[a, 0]]); while (q.length) { q.sort((i, j) => dist.get(i) - dist.get(j)); const c = q.shift(); if (c === b) { const p = []; for (let k = b; k; k = from.get(k)) p.unshift(k); return p; } const A = N.get(c); for (const t of A.to) { const B = N.get(t), d = dist.get(c) + (A.L === B.L ? Math.hypot(A.x - B.x, A.z - B.z) : 25); if (!dist.has(t) || d < dist.get(t)) { if (!dist.has(t)) q.push(t); dist.set(t, d); from.set(t, c); } } } return null; }
  seat(L, x, z, yaw, o = {}) { const s = { L, x, z, y: FY(L) + (o.y || 0), yaw, taken: null, ...o, node: o.node }; this.seats.push(s); return s; }
  /** One-of-a-kind objects. A second one with the same id is a mistake and stops the build of the tower. */
  unique(id, o) { this.ids ||= new Map(); if (this.ids.has(id)) throw new Error(`There can only be one ${id}`); this.ids.set(id, { id, ...o }); return id; }
  point(L, x, z, r, label, act, o = {}) { const p = { L, x, z, y: FY(L) + (o.y || 0), r, label, act, ...o }; this.points.push(p); return p; }
  spot(L, node, x, z, yaw, act, o = {}) { this.spots.push({ L, node, x, z, y: FY(L), yaw, act, busy: null, ...o }); }
  lightSet(x, y, z, L, max = 8) { return this.pick(this.lights.filter((l) => Math.abs(l.y - y) < 9 && Math.hypot(l.x - x, l.y - y, l.z - z) < l.r).map((l) => [Math.hypot(l.x - x, l.y - y, l.z - z) / l.r / (0.3 + Math.max(...l.c) / 8), l]), max); }
  pick(list, max) { list.sort((a, b) => a[0] - b[0]); const n = Math.min(max, list.length), p = new Float32Array(32), c = new Float32Array(32); for (let i = 0; i < n; i++) { const l = list[i][1]; p.set([l.x, l.y, l.z, l.r], i * 4); c.set([...l.c, l.spot], i * 4); } return { n, p, c }; }
  /** Upload every batch and give it its light list. Returns { chunks, glass } */
  finish(stream) {
    const solid = [], glass = []; for (const c of [...this.chunks.values()]) if (c.kind === 'prop') brace(c.geo, 'T' + c.L, c.name); for (const c of this.chunks.values()) { if (!c.geo.n) continue; const g = c.geo; c.mesh = null; c.min = [...g.min]; c.max = [...g.max]; c.oi = this.oi = (this.oi || 0) + 1; c.base = c.name.split('.')[0]; c.isHall = c.name.startsWith('hall'); c.isRing = c.name.startsWith('ring'); c.isShaft = c.name.startsWith('ring.shaft'); c.isWall = c.name.endsWith('.w'); c.showsThrough = /ring|\.w|fashion$|game$|gallery$|lab$|relax$|wait$|store$/.test(c.name); if (stream) c.raw = { n: g.n, buf: g.buf.slice(0, g.n * 32), ia: g.n > 65535 ? new Uint32Array(g.idx) : new Uint16Array(g.idx), min: c.min, max: c.max }; else c.mesh = this.rd.mesh(g); const mn = g.min, mx = g.max; const z = this.zones.find((q) => q.L === c.L && q.name === c.name.split('.')[0]); c.env = c.name === 'city' ? this.envs.sky : this.envs[z ? z.env : c.name] || this.envs.lobby; const near = this.lights.filter((l) => l.y > mn[1] - 0.5 && l.y < mx[1] + 6).map((l) => { const dx = Math.max(mn[0] - l.x, 0, l.x - mx[0]), dz = Math.max(mn[2] - l.z, 0, l.z - mx[2]); const cx = (mn[0] + mx[0]) / 2 - l.x, cz = (mn[2] + mx[2]) / 2 - l.z; return [Math.hypot(dx, dz) * 3 + Math.hypot(cx, cz) * 0.25 - Math.max(...l.c) * 0.6, l, Math.hypot(dx, dz)]; }).filter((q) => q[2] < q[1].r); c.lights = this.pick(near, 8); c.cast = c.kind === 'prop'; c.tris = g.idx.length / 3; c.max2 = c.kind === 'prop' ? 62 * 62 : 0; this.tris = (this.tris || 0) + g.idx.length / 3; c.geo = null; (c.kind === 'glass' ? glass : solid).push(c); }
    this.all = [...solid, ...glass]; return { chunks: solid, glass };
  }
  /** Floor streaming. Visible groups load first, then the floors next door; floors left behind give their GPU memory back. to = floor a lift is heading for. */
  stream(eye, L, to = L, budget = 60000, keep = 40) {
    const T = performance.now() / 1000; let best = null, bs = 1e9; for (let left = budget; left > 0;) { best = null; bs = 1e9; for (const c of this.all) { if (c.mesh || c.busy) continue; const p = !c.hidden && c.need !== false ? 0 : c.L === to ? 1 : Math.abs(c.L - L) <= 1 ? 2 : keep ? 9 : 3; if (p > 8) continue; const d = Math.hypot(Math.max(c.min[0] - eye[0], 0, eye[0] - c.max[0]), Math.max(c.min[1] - eye[1], 0, eye[1] - c.max[1]) * 2, Math.max(c.min[2] - eye[2], 0, eye[2] - c.max[2])) + p * 1000; if (d < bs) { bs = d; best = c; } } if (!best) break; if (!best.raw) { this.fetch(best); if (++this.inFlight > 5) break; continue; } this.up(best); left -= best.mesh.count / 3; }
    this.missing = !!best && bs < 1000; if (!keep) return; if ((this.sn = (this.sn || 0) + 1) % 5 === 0) { const c = this.all.find((q) => q.raw && !q.busy && (q.mesh || q.hidden)); if (c) this.pack(c); } if (this.sn % 60 === 0) for (const c of this.all) { if (!c.hidden || Math.abs(c.L - L) <= 1 || c.L === to) c.used = T; else if (c.mesh && c.blob && T - (c.used || 0) > keep) { this.rd.freeMesh(c.mesh); c.mesh = null; c.occ = false; } }
  }
  up(c) { const r = c.raw; c.mesh = this.rd.mesh(r); c.used = performance.now() / 1000; if (c.blob) c.raw = null; }
  /** Hand the numbers to the browser's own storage, so they leave the page's memory */
  pack(c) { const r = c.raw; try { c.blob ||= new Blob([r.buf, r.ia]); c.bn = r.n; c.big = r.ia.BYTES_PER_ELEMENT === 4; c.raw = null; } catch { c.busy = true; } }
  async fetch(c) { c.busy = true; try { const b = await c.blob.arrayBuffer(), k = c.bn * 32; c.raw = { n: c.bn, buf: b.slice(0, k), ia: c.big ? new Uint32Array(b.slice(k)) : new Uint16Array(b.slice(k)), min: c.min, max: c.max }; c.busy = false; } catch (e) { console.warn('Floor data', e); setTimeout(() => { c.busy = false; }, 1000); } this.inFlight--; }
  // ---------- physics queries ----------
  ramp(x, z, y) { for (const r of this.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const h = r.y0 + (r.zb - z) / r.len * r.rise; if (Math.abs(h - y) < 0.75) return { h: clamp(h, r.y0, r.y0 + r.rise), r }; } return null; }
  ground(x, z, y) {
    let g = -999, L = levelOf(y); for (const l of [L, L - 1, L - 2, L - 3]) { if (l < 0) continue; const fy = FY(l); if (fy > y + 0.55 || fy <= g) continue; for (const f of this.floors[l]) if (x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3]) { g = fy; break; } for (const b of this.boxes[l]) if (b.on && (b.stand ? b.y1 <= y + 0.5 : b.land && b.y1 <= y + 0.06) && b.y1 > g && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) g = b.y1; if (g > -999) break; }
    for (const p of this.platforms || []) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && p.y <= y + 0.7 && p.y > g) g = p.y;
    const r = this.ramp(x, z, y); if (r && r.h > g) g = r.h; return g;
  }
  /** The pool at this place, when y is near its water */
  inPit(x, z, y) { return this.pits?.find((p) => y > p.y - 1.2 && y < p.top + 2 && inside(p, x, z)) || null; }
  /** Push a circle out of solid boxes. Returns [x,z] */
  collide(x, z, y, rad) {
    const L = levelOf(y); for (let it = 0; it < 3; it++) { let hit = false; for (const b of this.boxes[L]) { if (!b.on || b.y1 <= y + (b.stand ? 0.5 : b.land ? 0.06 : 0.35) || b.y0 >= y + 1.65) continue; const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz; if (d2 >= rad * rad) continue; hit = true; if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (rad - d) / d; x += dx * k; z += dz * k; } else { const a = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], i = a.indexOf(Math.min(...a)); if (i === 0) x = b.x0 - rad; else if (i === 1) x = b.x1 + rad; else if (i === 2) z = b.z0 - rad; else z = b.z1 + rad; } } if (!hit) break; }
    return [clamp(x, BOUNDS.x0 + 0.5, BOUNDS.x1 - 0.5), clamp(z, BOUNDS.z0 + 0.5, BOUNDS.z1 - 0.5)];
  }
  /** Distance along a ray before a camera-blocking surface */
  ray(o, d, max) {
    { const p = this.inPit(o[0], o[2], o[1]); if (p && o[1] < p.wl) return pitRay(p, o, d, max); }
    let t = max; const L = levelOf(o[1] - 1); for (const l of [L, L + 1]) { if (l > 5) continue; for (const b of this.boxes[l]) { if (!b.cam || !b.on) continue; let t0 = 0, t1 = t; for (const [a, mn, mx] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]]) { if (Math.abs(d[a]) < 1e-7) { if (o[a] < mn || o[a] > mx) { t0 = 1; t1 = 0; break; } continue; } let p = (mn - o[a]) / d[a], q = (mx - o[a]) / d[a]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } if (t0 <= t1 && t0 < t) t = t0; } }
    if (Math.abs(d[1]) > 1e-4) for (const l of [L, L + 1]) { if (l > 5) continue; for (const y of [FY(l), FY(l) - 0.5]) { const k = (y - o[1]) / d[1]; if (k > 0 && k < t) { const x = o[0] + d[0] * k, z = o[2] + d[2] * k; if (this.floors[l].some((f) => x >= f[0] && x <= f[2] && z >= f[1] && z <= f[3])) t = k; } } }
    return t;
  }
}
/** Axis-aligned wall with door openings. axis 'x': runs along x at z = at. holes: [[from,to,height],...] */
export function wall(w, L, name, axis, at, a, b, h, m, o = {}) {
  const g = w.geo(L, name, 'shell'), y = FY(L), t = o.t || 0.3, holes = (o.holes || []).slice().sort((p, q) => p[0] - q[0]); const bx = (p, q, y0, y1) => { if (q - p < 0.01 || y1 - y0 < 0.01) return; axis === 'x' ? g.box((p + q) / 2, y + y0, at, q - p, y1 - y0, t, m) : g.box(at, y + y0, (p + q) / 2, t, y1 - y0, q - p, m); if (y0 < 2) axis === 'x' ? w.solid(L, p, at - t / 2, q, at + t / 2, y1, { cam: true, span: o.span }) : w.solid(L, at - t / 2, p, at + t / 2, q, y1, { cam: true, span: o.span }); else axis === 'x' ? w.solid(L, p, at - t / 2, q, at + t / 2, y1, { cam: true, y0 }) : w.solid(L, at - t / 2, p, at + t / 2, q, y1, { cam: true, y0 }); };
  let p = a; for (const [s, e, dh] of holes) { bx(p, s, 0, h); bx(s, e, dh, h); p = e; } bx(p, b, 0, h);
  const trim = (y0, hh, mm, d) => { let k = a; for (const [s, e] of [...holes, [b, b]]) { if (s - k > 0.05) for (const sd of [-1, 1]) { const c = (k + s) / 2, l = s - k; axis === 'x' ? g.box(c, y + y0, at + sd * (t / 2 + d / 2), l, hh, d, mm) : g.box(at + sd * (t / 2 + d / 2), y + y0, c, d, hh, l, mm); } k = e; } };
  if (o.trim !== false) { trim(0, 0.16, o.base || M.navyGloss, 0.03); trim(0.16, 0.02, M.gold, 0.035); if (o.rail) { trim(1.05, 0.05, M.gold, 0.025); } trim(h - 0.22, 0.22, o.crown || M.white, 0.08); trim(h - 0.26, 0.04, M.gold, 0.06); }
  if (o.panels !== false && h > 5) { let k = a; const inset = o.inset || tint(m, m.c.map((v) => Math.min(255, v * (m.c[0] < 90 ? 1.35 : 0.90)))); for (const [s, e] of [...holes, [b, b]]) { const l = s - k, n = Math.floor(l / 2.6); if (n > 0) for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { const c = k + l * (i + 0.5) / n, W = l / n - 0.5, Y0 = o.rail ? 1.35 : 0.6, HH = h - 0.75 - Y0, d = at + sd * t / 2, B = (u, v, uw, vh, dp, mm) => axis === 'x' ? g.box(c + u, y + v, d + sd * dp / 2, uw, vh, dp, mm) : g.box(d + sd * dp / 2, y + v, c + u, dp, vh, uw, mm); B(0, Y0, W, HH, 0.012, inset); for (const q of [-1, 1]) B(q * W / 2, Y0, 0.035, HH, 0.03, M.gold); B(0, Y0, W, 0.035, 0.03, M.gold); B(0, Y0 + HH - 0.035, W, 0.035, 0.03, M.gold); } k = e; } }
}
/** Glass shopfront: mullions, header with sign, open entrance */
export function storefront(w, L, name, axis, at, a, b, side, o) {
  const y = FY(L), g = w.geo(L, name, 'shell'), gl = w.geo(L, name, 'glass'), hgt = 5.5, dh = 3.3, [d0, d1] = o.door, fr = o.frame || M.gold; const box = (p, q, y0, y1, t, m) => axis === 'x' ? g.box((p + q) / 2, y + y0, at, q - p, y1 - y0, t, m, 0.01) : g.box(at, y + y0, (p + q) / 2, t, y1 - y0, q - p, m, 0.01);
  box(a, b, dh, hgt, 0.36, o.head || M.navyGloss); box(a, b, dh - 0.03, dh + 0.05, 0.42, fr); for (const [p, q] of [[a, d0], [d1, b]]) { if (q - p < 0.2) continue; box(p, q, 0, 0.35, 0.3, M.stoneWall); box(p, q, 0.35, 0.39, 0.32, fr); const n = Math.max(1, Math.round((q - p) / 2.2)); for (let i = 0; i <= n; i++) { const k = p + (q - p) * i / n; box(k - 0.04, k + 0.04, 0.35, dh, 0.16, fr); } const A = axis === 'x' ? [[p, y + 0.39, at], [q, y + 0.39, at], [q, y + dh, at], [p, y + dh, at]] : [[at, y + 0.39, p], [at, y + 0.39, q], [at, y + dh, q], [at, y + dh, p]]; gl.quad(...A, M.glass); axis === 'x' ? w.solid(L, p, at - 0.15, q, at + 0.15, hgt, { cam: true }) : w.solid(L, at - 0.15, p, at + 0.15, q, hgt, { cam: true }); }
  axis === 'x' ? w.solid(L, a, at - 0.2, b, at + 0.2, hgt, { y0: dh, cam: true }) : w.solid(L, at - 0.2, a, at + 0.2, b, hgt, { y0: dh, cam: true });
  if (o.sign) { const W = o.signW || Math.min(9, (b - a) * 0.62), hh = W / 7, uv = w.atlas.text(o.sign, { w: 616, h: 88, fg: o.fg || '#ffe6b5' }); const c = o.signAt ?? (d0 + d1) / 2, ry = axis === 'x' ? (side > 0 ? 0 : Math.PI) : (side > 0 ? Math.PI / 2 : -Math.PI / 2); g.at(axis === 'x' ? c : at + side * 0.2, y + 4.35, axis === 'x' ? at + side * 0.2 : c, ry, (q) => { const m = { c: [255, 255, 255], id: 6, r: 120, m: 0, e: 210 }; q.quad([-W / 2, -hh / 2, 0.012], [W / 2, -hh / 2, 0.012], [W / 2, hh / 2, 0.012], [-W / 2, hh / 2, 0.012], m, uv); }); }
}
export { m4 };

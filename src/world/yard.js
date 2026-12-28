// Collision world for a single open level: boxes, ramps and doors. Offers the same questions as World: ramp, ground, collide, ray.
import { clamp } from '../core/math.js';
export class Yard {
  constructor(x0, z0, x1, z1) { this.b = [x0, z0, x1, z1]; this.boxes = []; this.ramps = []; }
  /** Solid box. The player can walk up onto anything up to half a metre high and jump onto the rest. */
  box(x, z, w, d, h, y = 0, o = {}) { const b = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h, cam: h > 0.9, stand: true, on: true, ...o }; this.boxes.push(b); return b; }
  /** Slope along z, from height h0 at z0 to h1 at z1, solid underneath */
  slope(x, w, z0, h0, z1, h1) { this.ramps.push({ x0: x - w / 2, x1: x + w / 2, z0: Math.min(z0, z1), z1: Math.max(z0, z1), at: z0, len: z1 - z0, h0, h1, dir: 0 }); const n = Math.ceil(Math.abs(z1 - z0) / 0.4); for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, h = Math.min(h0 + (h1 - h0) * i / n, h0 + (h1 - h0) * (i + 1) / n) - 0.02; if (h > 0.05) this.box(x, (a + b) / 2, w, Math.abs(b - a), h); } }
  ramp(x, z, y) { for (const r of this.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const h = r.h0 + (r.h1 - r.h0) * (z - r.at) / r.len; if (Math.abs(h - y) < 0.75) return { h, r }; } return null; }
  ground(x, z, y) { let g = 0; for (const b of this.boxes) if (b.on && b.stand && b.y1 <= y + 0.5 && b.y1 > g && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) g = b.y1; const r = this.ramp(x, z, y); return r && r.h > g ? r.h : g; }
  collide(x, z, y, rad) {
    for (let it = 0; it < 3; it++) { let hit = false; for (const b of this.boxes) { if (!b.on || b.y1 <= y + (b.stand ? 0.5 : 0.35) || b.y0 >= y + 1.65) continue; const cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1), dx = x - cx, dz = z - cz, q = dx * dx + dz * dz; if (q >= rad * rad) continue; hit = true; if (q > 1e-9) { const d = Math.sqrt(q), k = (rad - d) / d; x += dx * k; z += dz * k; } else { const a = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], i = a.indexOf(Math.min(...a)); if (i === 0) x = b.x0 - rad; else if (i === 1) x = b.x1 + rad; else if (i === 2) z = b.z0 - rad; else z = b.z1 + rad; } } if (!hit) break; }
    return [clamp(x, this.b[0] + rad, this.b[2] - rad), clamp(z, this.b[1] + rad, this.b[3] - rad)];
  }
  ray(o, d, max) {
    let t = max; for (const b of this.boxes) { if (!b.on || !b.cam) continue; let a = 0, c = t; for (const [i, mn, mx] of [[0, b.x0, b.x1], [1, b.y0, b.y1], [2, b.z0, b.z1]]) { if (Math.abs(d[i]) < 1e-7) { if (o[i] < mn || o[i] > mx) { a = 1; c = 0; break; } continue; } let p = (mn - o[i]) / d[i], q = (mx - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); c = Math.min(c, q); } if (a <= c && a < t) t = a; }
    if (d[1] < -1e-4) t = Math.min(t, (0.1 - o[1]) / d[1]); for (const [i, v] of [[0, this.b[0]], [0, this.b[2]], [2, this.b[1]], [2, this.b[3]]]) { const k = (v - o[i]) / d[i]; if (k > 0 && k < t) t = k; } return Math.max(0, t);
  }
}

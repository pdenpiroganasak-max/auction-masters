// Swimming, for every pool in the tower. Walk down a beach or fall in, float, swim, dive, come up for air, and climb out over any edge.
// A pit is { x0, x1, z0, z1, y: the bottom, wl: the water line, top: the deck, beach?: { side: n|s|e|w, len }, round?, shallow?, flow? }.
import { clamp, damp, angDiff } from '../core/math.js';
const PI = Math.PI, S = Math.sin, C = Math.cos;
/** Metres, metres per second, seconds */
export const SWIM = { slow: 2.0, fast: 3.2, up: 1.9, down: 1.8, stand: 1.12, float: 1.02, air: 28, climb: 0.62 };
/** How high the ground is at this place of a pool. A beach rises evenly from the bottom to the deck. */
export function bed(p, x, z) { const b = p.beach; if (!b) return p.y; const u = b.side === 'n' ? z - p.z0 : b.side === 's' ? p.z1 - z : b.side === 'w' ? x - p.x0 : p.x1 - x, t = (p.top ?? 0) - 0.02; return u >= b.len ? p.y : t + (p.y - t) * Math.max(0, u) / b.len; }
export const inside = (p, x, z, m = 0) => x > p.x0 + m && x < p.x1 - m && z > p.z0 + m && z < p.z1 - m && (!p.round || Math.hypot((x - (p.x0 + p.x1) / 2) / (p.x1 - p.x0 - m * 2), (z - (p.z0 + p.z1) / 2) / (p.z1 - p.z0 - m * 2)) < 0.5);
/** The camera may look around inside the basin, but not through its walls */
export function pitRay(p, o, d, t) { for (const [i, v] of [[0, p.x0 + 0.1], [0, p.x1 - 0.1], [2, p.z0 + 0.1], [2, p.z1 - 0.1], [1, p.y + 0.1]]) { const k = (v - o[i]) / d[i]; if (k > 0 && k < t) t = k; } return Math.max(0, t); }
const floats = (p) => p.wl - (p.shallow ? 0.7 : SWIM.float);
/** One physics step in or above water. Returns true when it moved the player, false when ordinary walking and falling go on. */
export function swimStep(P, h, m) {
  const w = P.w; P.wade = 0; if (P.rail) return sliding(P, h); if (!w.inPit) return false; if (P.mount) return climbing(P, h); const p = w.inPit(P.x, P.z, P.y);
  if (!p) { if (P.swim) leave(P); return false; }
  const b = bed(p, P.x, P.z), deep = p.wl - b > SWIM.stand, sub = p.wl - P.y; P.pit = p;
  if (!P.swim) {
    if (!(deep && sub > (p.shallow ? 0.5 : 0.7))) { if (sub > 0.04 && !P.air) P.wade = clamp(sub / SWIM.stand, 0, 1); if (P.wade > 0 && !P.wetFeet) { P.wetFeet = true; P.onSplash?.(p, 0.8); } if (!P.wade) P.wetFeet = false; return false; }
    P.swim = true; P.sv = P.air ? Math.max(-4.2, P.vy * 0.62) : -0.2; P.onSplash?.(p, P.air ? Math.min(3, 0.8 - P.vy * 0.3) : 1); P.air = P.jumped = false; P.breath ??= 1; P.strokeT = 0;
  }
  const mag = Math.min(1, Math.hypot(m.x, m.y)), go = mag > 0.05, surf = floats(p), under = P.under = P.y < surf - 0.24; P.buf = 0; P.vy = 0; P.wet = 9;
  // air: half a minute below, then the body goes up by itself until it has breathed
  P.breath = clamp((P.breath ?? 1) + (under ? -h / SWIM.air : h * 0.5)); if (P.breath <= 0 && !P.gasp) { P.gasp = true; P.onBreath?.(); } if (P.gasp && !under && P.breath > 0.45) P.gasp = false;
  const dn = m.down && !P.gasp, a = P.camYaw + Math.atan2(-m.x, -m.y) + PI, top = (m.sprint ? SWIM.fast : SWIM.slow) * mag, tip = P.camPitch > 0.4 ? P.camPitch - 0.4 : Math.min(0, P.camPitch - 0.05), pit = under && go ? clamp(tip * 1.3, -0.9, 0.95) * C(a - P.camYaw - PI) : 0, f = p.flow ? p.flow(P.x, P.z) : [0, 0], k = 1 - Math.exp(-h * 4);
  if (go) { const d = angDiff(P.yaw, a); P.yaw += d * (1 - Math.exp(-h * 5)); P.turn = damp(P.turn, d * 3, 6, h); } else P.turn = damp(P.turn, 0, 6, h);
  P.vx += ((go ? S(a) * top * C(pit) : 0) + f[0] - P.vx) * k; P.vz += ((go ? C(a) * top * C(pit) : 0) + f[1] - P.vz) * k;
  const want = P.gasp || m.up ? SWIM.up : dn ? -SWIM.down : under ? -S(pit) * top + 0.24 : (surf - P.y) * 7; P.sv = damp(P.sv || 0, want, under || dn ? 4.5 : 6, h);
  // sideways, along the walls of the basin and round anything that stands in it
  let nx = P.x + P.vx * h, nz = P.z + P.vz * h; [nx, nz] = w.collide(nx, nz, P.y - 0.2, 0.32); const can = (x, z) => { const q = w.inPit(x, z, P.y); return q && bed(q, x, z) - 0.3 < P.y + 0.4 && w.inPit(x + Math.sign(P.vx) * 0.22, z, P.y) && w.inPit(x, z + Math.sign(P.vz) * 0.22, P.y); };
  if (go && P.y > surf - 0.4 && climb(P, p, a)) return true;
  if (!can(nx, nz)) { if (can(nx, P.z)) { nz = P.z; P.vz = 0; } else if (can(P.x, nz)) { nx = P.x; P.vx = 0; } else { nx = P.x; nz = P.z; P.vx *= 0.5; P.vz *= 0.5; } } P.x = nx; P.z = nz;
  P.y += P.sv * h; const q = w.inPit(P.x, P.z, P.y) || p, lo = bed(q, P.x, P.z) - (under || dn ? 0.22 : 0); if (P.y < lo) { P.y = lo; if (P.sv < 0) P.sv = 0; } if (P.y > surf + 0.05 && P.sv > 0) { P.y = surf + 0.05; P.sv = 0; }
  if (q.wl - bed(q, P.x, P.z) < SWIM.stand - 0.14) { P.y = Math.max(P.y, bed(q, P.x, P.z)); leave(P); return true; }
  P.speed = Math.hypot(P.vx - f[0], P.vz - f[1], under ? P.sv : 0); P.sprinting = false; P.lean = damp(P.lean || 0, under ? clamp(-P.sv * 0.32, -0.7, 0.7) : 0, 5, h); P.strokeT += h * (0.5 + P.speed); if (P.strokeT > 2.2) { P.strokeT = 0; P.onStroke?.(under); } return true;
}
function leave(P) { P.swim = P.under = false; P.sv = 0; P.lean = 0; P.vy = 0; P.landT = 9; P.air = false; P.onLeave?.(); }
/** Is there a deck, a step or an island right in front of the swimmer, low enough to pull up on? */
export function climb(P, p, a, reach = 0.72) {
  const w = P.w, x = P.x + S(a) * reach, z = P.z + C(a) * reach, q = w.inPit(x, z, P.y); let y = null; if (!q) y = w.ground(x, z, (p.top ?? 0) + 0.3); else { const g = w.ground(x, z, p.wl + 0.2); if (g > q.wl - 0.5 && g > bed(q, x, z) + 0.6) y = g; }
  if (y === null || y - p.wl > 0.75 || y < p.wl - 0.6) return false; const [cx, cz] = w.collide(x, z, y, 0.3); if (Math.hypot(cx - x, cz - z) > 0.3) return false; if (w.inPit(cx, cz, y) && !q) return false;
  P.mount = { t: 0, x0: P.x, y0: P.y, z0: P.z, x1: cx, y1: y, z1: cz }; P.yaw = a; P.vx = P.vz = 0; P.onClimb?.(p); return true;
}
function climbing(P, h) {
  const q = P.mount, t = q.t = Math.min(1, q.t + h / SWIM.climb), up = 1 - (1 - Math.min(1, t / 0.72)) ** 2, f = clamp((t - 0.38) / 0.62), e = f * f * (3 - 2 * f); P.y = q.y0 + (q.y1 - q.y0) * up; P.x = q.x0 + (q.x1 - q.x0) * e; P.z = q.z0 + (q.z1 - q.z0) * e; P.speed = 0; P.buf = 0;
  if (t >= 1) { P.mount = null; leave(P); P.y = q.y1; } return true;
}
/** Down a slide: the path pulls, bends push, and the end lets go with all the speed there is */
function sliding(P, h) {
  const r = P.rail, L = r.L, a = L[r.i], b = L[r.i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.01; r.v = Math.min(9.5, Math.max(4.6, r.v + (-(b[1] - a[1]) / d * 24 - 0.28 * r.v) * h)); r.f += r.v * h / d; while (r.f >= 1) { r.f -= 1; r.i++; if (r.i >= L.length - 1) { P.rail = null; const s = r.v * 0.8; P.vx = (b[0] - a[0]) / d * s; P.vz = (b[2] - a[2]) / d * s; P.vy = 0.6; P.air = true; P.jumped = false; P.airT = 0; P.airCap = Math.max(s, 3); P.c.sit = false; return true; } }
  const p = L[r.i], q = L[r.i + 1], f = r.f; P.x = p[0] + (q[0] - p[0]) * f; P.y = p[1] + (q[1] - p[1]) * f - 0.02; P.z = p[2] + (q[2] - p[2]) * f; const t = Math.atan2(q[0] - p[0], q[2] - p[2]); P.yaw += angDiff(P.yaw, t) * (1 - Math.exp(-h * 14)); P.camYaw += angDiff(P.camYaw, t + PI) * (1 - Math.exp(-h * 3)); P.vx = P.vz = P.vy = 0; P.speed = 0; P.buf = 0; P.air = false; P.c.sit = true; return true;
}
/** Ripples on the water, shared with the shader: x, z, age, strength */
export class Ripples {
  constructor() { this.d = new Float32Array(32); this.i = 0; for (let i = 0; i < 8; i++) this.d[i * 4 + 2] = 99; }
  add(x, z, k = 1) { const i = this.i = (this.i + 1) % 8; this.d.set([x, z, 0, k], i * 4); }
  tick(dt) { for (let i = 0; i < 8; i++) this.d[i * 4 + 2] += dt; }
  /** Rings behind a swimmer and around somebody who wades */
  follow(P, dt) { if (!(P.swim && !P.under || P.wade > 0.05)) return; P.ripT = (P.ripT || 0) - dt * (0.6 + P.speed); if (P.ripT < 0) { P.ripT = 0.62; this.add(P.x + S(P.yaw) * 0.3, P.z + C(P.yaw) * 0.3, 0.35 + Math.min(0.6, P.speed * 0.2)); } }
}
/** What the picture needs to know about water: level, on, is the lens below it. Also keeps the lens clear of the surface itself. */
export function waterView(P, cam, near) {
  const p = P.swim || P.wade ? P.pit : near; if (!p) return null; const low = P.under && P.swim, e = cam.eye; P.subK = damp(P.subK || 0, low ? 1 : 0, 9, 0.016);
  if (inside(p, e[0], e[2]) || P.swim) { if (low) { if (e[1] > p.wl - 0.16) e[1] = p.wl - 0.16; } else if (e[1] < p.wl + 0.14 && inside(p, e[0], e[2])) e[1] = p.wl + 0.14; } return [p.wl, 1, e[1] < p.wl && inside(p, e[0], e[2], -0.3) ? 1 : 0, 0];
}
/** The same colour as a tile that knows about water: mosaic, light patterns, a bottom that seems to move */
export const pooled = (m) => ({ ...m, id: 21 });

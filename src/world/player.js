// Player controller: third-person movement. Input lives in core/input.js, the camera in core/camera.js, poses in gfx/heroRig.js.
import { clamp, damp, angDiff } from '../core/math.js';
import { FY, levelOf } from './world.js';
import { FollowCamera } from '../core/camera.js';
import { swimStep } from './swim.js';
export { Input } from '../core/input.js';
/** Movement tuning, metres and seconds */
export const MOVE = { walk: 1.9, run: 4.2, sprint: 6.8, accel: 9, brake: 12, jump: 4.9, gravity: 14, air: 8, airMin: 2.4, buffer: 0.12, step: 1 / 120 };
export class Player {
  constructor(w, ch) { this.w = w; this.c = ch; this.x = 0; this.y = 0; this.z = 25; this.vy = 0; this.yaw = Math.PI; this.air = false; this.speed = 0; this.seat = null; this.camYaw = 0; this.camPitch = 0.16; this.dist = 4.1; this.cd = 4.1; this.stepT = 0; this.onStep = null; this.turn = 0; this.eye = [0, 2, 30]; this.at = [0, 1.5, 25]; this.lift = null; this.cam = new FollowCamera(this); this.boost = { run: 1, sprint: 1, jump: 1, fall: 1 }; this.burst = null; this.breath = 1; this.reset(); }
  reset() { this.vx = this.vz = this.vy = 0; this.speed = 0; this.air = false; this.airT = 9; this.landT = 9; this.landV = 0; this.buf = 0; this.jumped = false; this.airCap = 0; this.lead = 1; this.state = 'idle'; this.camY = this.y; this.sprinting = false; this.kick = 0; this.swim = this.under = false; this.mount = null; if (this.rail) { this.rail = null; this.c.sit = false; } this.sv = 0; this.wade = 0; this.lean = 0; this.pit = null; }
  get level() { return levelOf(this.y); }
  place(x, y, z, yaw = 0) { this.stand(); Object.assign(this, { x, y, z, yaw, camYaw: yaw + Math.PI }); this.reset(); this.sync(0.016); this.snap = true; }
  sitAt(s) { this.stand(); this.seat = s; s.taken = 'you'; this.x = s.x; this.z = s.z; this.y = s.y; this.yaw = s.yaw; this.c.sit = true; this.reset(); }
  stand() { if (!this.seat) return; const s = this.seat; s.taken = null; this.seat = null; this.c.sit = false; for (const [f, r] of [[0.75, 0], [0.75, 0.6], [0.75, -0.6], [-0.8, 0]]) { const x = s.x + Math.sin(s.yaw) * f + Math.cos(s.yaw) * r, z = s.z + Math.cos(s.yaw) * f - Math.sin(s.yaw) * r, [cx, cz] = this.w.collide(x, z, s.y, 0.3); if (Math.hypot(cx - x, cz - z) < 0.25) { this.x = x; this.z = z; break; } } }
  update(dt, inp, set) {
    const L = inp.look, sn = set.sens; this.camYaw -= L[0] * sn; this.camPitch = clamp(this.camPitch + L[1] * sn * (set.invert ? -1 : 1), -0.75, 1.15); this.dist = clamp(this.dist + inp.zoom, 1.4, 7.5);
    if (this.wet > 0 && !this.swim) this.wet -= dt; if (this.seat) { this.speed = 0; this.sync(dt); return; } inp.water?.(this.swim); const m = inp.move(); if (inp.enabled && inp.hit('Space')) this.buf = MOVE.buffer; this.landed = 0;
    // fixed-size sub-steps: the same result at 20, 60 or 144 frames per second
    const n = Math.max(1, Math.ceil(dt / MOVE.step - 1e-6)); for (let i = 0; i < n; i++) this.step(dt / n, m); this.pose(); this.sync(dt); if (this.y < -30) this.place(0, 0, 24, Math.PI);
  }
  /** One physics step. Sprint and Jump are read independently: jumping never touches the sprint state. */
  step(h, m) {
    if (swimStep(this, h, m)) return; const M = MOVE, slow = 1 - 0.55 * this.wade, mag = Math.min(1, Math.hypot(m.x, m.y)), go = mag > 0.05, w = this.w; let dx = 0, dz = 0; this.sprinting = go && m.sprint; if (go) { const a = this.camYaw + Math.atan2(-m.x, -m.y) + Math.PI; dx = Math.sin(a); dz = Math.cos(a); const d = angDiff(this.yaw, a); this.yaw += d * (1 - Math.exp(-h * (this.air ? 4.5 : 11) * (m.turn || 1))); this.turn = damp(this.turn, d * 4, 8, h); } else this.turn = damp(this.turn, 0, 8, h);
    if (!this.air) { const B = this.boost, top = (this.pace || 1) * slow * (m.sprint ? M.sprint * B.sprint : (m.walk ? M.walk * mag : mag < 0.5 ? M.walk * mag * 2 : M.walk + (M.run - M.walk) * (mag - 0.5) * 2) * B.run), k = 1 - Math.exp(-h * (go ? M.accel : M.brake)); this.vx += ((go ? dx * top : 0) - this.vx) * k; this.vz += ((go ? dz * top : 0) - this.vz) * k; }
    else if (go) { this.vx += dx * M.air * mag * h; this.vz += dz * M.air * mag * h; const s = Math.hypot(this.vx, this.vz); if (s > this.airCap) { this.vx *= this.airCap / s; this.vz *= this.airCap / s; } } // momentum is kept; steering bends it but adds no speed
    if (this.buf > 0) { if (!this.air) { this.buf = 0; this.onKick?.(); this.air = this.jumped = true; this.vy = M.jump * Math.sqrt(this.boost.jump) * (1 - this.wade * 0.35); this.airT = 0; this.airCap = Math.max(Math.hypot(this.vx, this.vz), M.airMin); this.kick++; this.onJump?.(); } else this.buf -= h; }
    let nx = this.x + this.vx * h, nz = this.z + this.vz * h, bv = 0; if (this.burst) { bv = this.burst.v; nx += Math.sin(this.yaw) * bv * h; nz += Math.cos(this.yaw) * bv * h; if ((this.burst.t -= h) <= 0) this.burst = null; } if (!this.air) { const r = w.ramp(this.x, this.z, this.y); if (r) nz -= r.r.dir * 1.05 * h; } const [cx, cz] = w.collide(nx, nz, this.y, 0.32), px = cx - nx, pz = cz - nz, pl = Math.hypot(px, pz); if (pl > 1e-6) { const vn = (this.vx * px + this.vz * pz) / pl; if (vn < 0) { this.vx -= vn * px / pl; this.vz -= vn * pz / pl; } } const ox = cx - this.x, oz = cz - this.z, od = Math.hypot(ox, oz), lim = (Math.hypot(this.vx, this.vz) + bv + 3.6) * h, f = od > lim ? lim / od : 1; this.x += ox * f; this.z += oz * f; // slide along walls; ease off furniture instead of being thrown clear
    if (this.air) { const y0 = this.y; this.airT += h; const G = M.gravity * (this.vy < 0 ? this.boost.fall : 1); this.y += this.vy * h - 0.5 * G * h * h; this.vy -= G * h; const g = w.ground(this.x, this.z, y0 - 0.35); if (this.y <= g && (this.vy <= 0 || this.airT > 0.12)) { this.y = g; this.landed = this.landV = -this.vy; this.vy = 0; this.air = false; this.landT = 0; this.stepT = 0; this.onLand?.(this.landV); } }
    else { this.landT += h; const g = w.ground(this.x, this.z, this.y); if (this.y > g + 0.45) { this.air = true; this.jumped = false; this.vy = 0; this.airT = 0; this.airCap = Math.max(Math.hypot(this.vx, this.vz), M.airMin); } else { this.y = g < this.y ? Math.max(g, this.y - h * 6) : Math.min(g, this.y + h * 7); this.vy = 0; } }
    this.speed = Math.hypot(this.vx, this.vz); if (!this.air && this.speed > 0.6) { this.stepT += this.speed * h; if (this.stepT > (this.speed > 5.2 ? 1.6 : this.speed > 2.6 ? 1.35 : 0.8)) { this.stepT = 0; this.onStep?.(); } }
  }
  /** Named state, used by the animation blend and shown by the frame-rate readout */
  pose() { if (this.swim || this.mount) { this.state = this.mount ? 'climbOut' : this.under ? 'dive' : this.speed > 0.3 ? 'swim' : 'float'; return; } if (this.wade > 0.05) { this.state = 'wade'; return; } const fast = (this.air ? this.airCap : this.speed) > 5.2; if (this.air) this.state = (fast ? 'sprintJump' : 'jump') + (this.jumped && this.airT < 0.1 ? 'Start' : this.vy > 0 ? 'Rise' : 'Fall'); else if (this.landT < 0.2) this.state = fast ? 'sprintLand' : 'land'; else this.state = this.speed < 0.15 ? 'idle' : this.speed < 2.6 ? 'walk' : fast ? 'sprint' : 'run'; }
  sync(dt) { const c = this.c; if (this.swim || this.mount) { c.x = this.x; c.y = this.y; c.z = this.z; c.yaw = this.yaw; c.swim(dt, this.speed, this.under, this.lean, this.mount ? this.mount.t : -1, this.pit?.wl); return; } c.dry(dt); c.x = this.x; c.y = this.y; c.z = this.z; c.yaw = this.yaw; c.update(dt, this.tread || this.speed, false, this.turn, { air: this.air, jumped: this.jumped, vy: this.vy, t: this.airT, fast: (this.air ? this.airCap : this.speed) > 5.2, landed: this.landed || 0, act: this.fx }); }
  camera(dt, big) { return this.cam.update(dt, big); }
}
/** Two glass lifts serving every level */
export class Lifts {
  constructor(rd, w, pack, xs) {
    this.w = w; this.rd = rd; const cab = rd.mesh(pack.LF_Glass_Elevator_Cabin.solid), cg = rd.mesh(pack.LF_Glass_Elevator_Cabin.glass); w.platforms = []; this.l = xs.map((x) => { const o = { x, z: -6.5, y: 0, v: 0, L: 1, to: 1, door: 0, hold: 3, open: true, m: new Float32Array(16), doors: [] }; o.solid = { mesh: cab, m: o.m, cast: true }; o.glass = { mesh: cg, m: o.m }; o.plat = { x0: x - 1.4, x1: x + 1.4, z0: -7.98, z1: -5.05, y: 0.16 }; w.platforms.push(o.plat); for (let L = 0; L <= 5; L++) o.doors.push(w.solid(L, x - 1.45, -8.07, x + 1.45, -7.93, 5.9, { cam: false })); return o; });
  }
  leaf(mesh, glass) { this.leafM = mesh; this.leafG = glass; this.leaves = this.l.flatMap((o) => [0, 1, 2, 3, 4, 5].flatMap((L) => [-1, 1].map((s) => ({ o, L, s, m: new Float32Array(16) })))); }
  inside(p) { return this.l.find((o) => p.x > o.x - 1.42 && p.x < o.x + 1.42 && p.z > -7.95 && p.z < -5.0 && Math.abs(p.y - o.y - 0.16) < 1); }
  near(p) { return this.l.find((o) => Math.abs(p.x - o.x) < 1.7 && p.z < -7.9 && p.z > -10.3); }
  call(o, L) { if (o.to !== L || o.L !== L) { o.to = L; o.open = false; } else { o.open = true; o.hold = 5; } }
  update(dt, m4, p) {
    for (const o of this.l) { const ty = FY(o.to), d = ty - o.y; const blocked = p && o.door > 0.02 && Math.abs(p.x - o.x) < 1.5 && Math.abs(p.z + 8) < 0.45 && Math.abs(p.y - o.y) < 1; o.door = clamp(o.door + (o.open || blocked ? dt : -dt) * 1.4); if (Math.abs(d) > 0.002) { o.open = false; if (o.door <= 0) { const s = Math.min(5.2, 0.5 + Math.abs(d) * 1.8); o.v = Math.min(o.v + dt * 4, s); const st = Math.sign(d) * Math.min(Math.abs(d), o.v * dt); o.y += st; if (this.rider === o && p) p.y += st; o.moving = true; } } else { if (o.moving) { o.moving = false; o.v = 0; o.y = ty; o.L = o.to; o.open = true; o.hold = 6; o.ding = true; } if (o.open) { o.hold -= dt; if (o.hold < 0 && !(p && this.inside(p) === o)) o.open = false; } }
      o.plat.y = o.y + 0.16; m4.trs(o.m, o.x, o.y, o.z); o.doors.forEach((b, L) => { b.on = !(L === o.L && !o.moving && o.door > 0.7); }); }
    for (const f of this.leaves) { const k = f.L === f.o.L && !f.o.moving ? f.o.door : 0; m4.trs(f.m, f.o.x + f.s * (0.72 + k * 0.68), FY(f.L), -8.0 - (f.s > 0 ? 0.03 : 0)); }
  }
}

// A door that opens, closes and blocks. Two kinds: 'swing' (one or two leaves, opens away from you) and 'slide'.
import { m4, clamp } from '../core/math.js';
export class Door {
  /** o: { x, z, along: 'x'|'z', w, h, kind, name, leaves }. The doorway runs along the given axis and is centred on x, z. */
  constructor(o) {
    Object.assign(this, { along: 'x', w: 2.2, h: 2.4, kind: 'swing', leaves: 1, hold: 7 }, o); this.want = 0; this.k = 0; this.dir = 1; this.t = 0; const a = this.along === 'x', q = this.w / 2, T = 0.05;
    this.shut = this.wall(this.x, this.z, a ? q : T, a ? T : q); this.leafs = []; const n = this.leaves; for (let i = 0; i < n; i++) this.leafs.push({ side: n === 2 ? (i ? 1 : -1) : -1, len: this.w / n, m: m4.ident(), box: this.wall(0, 0, 0, 0) }); for (const l of this.leafs) l.box.on = false; this.place();
  }
  wall(x, z, hx, hz) { return { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, y0: 0, y1: this.h, cam: true, stand: false, on: true }; }
  get boxes() { return [this.shut, ...this.leafs.map((l) => l.box)]; }
  get open() { return this.want > 0; }
  label() { return `${this.open ? 'Close' : 'Open'} ${this.name || 'the door'}`; }
  toggle(P) { if (this.open) return this.close(P); const s = this.along === 'x' ? P.z - this.z : P.x - this.x; this.dir = s >= 0 ? 1 : -1; this.want = 1; this.t = 0; return true; }
  near(P, d = 1.7) { return this.along === 'x' ? Math.abs(P.x - this.x) < this.w / 2 + 0.5 && Math.abs(P.z - this.z) < d : Math.abs(P.z - this.z) < this.w / 2 + 0.5 && Math.abs(P.x - this.x) < d; }
  close(P) { if (P && this.near(P, 0.55)) return false; this.want = 0; return true; }
  /** Returns 'opened' or 'closed' at the moment it finishes moving */
  update(dt, P) {
    if (this.open && this.k === 1 && (this.t += dt) > this.hold && !this.near(P, 2.4)) this.want = 0; if (this.want < this.k && this.near(P, 0.6)) this.want = 1; const was = this.k, sp = this.kind === 'slide' ? 1.9 : 1.7; this.k = clamp(this.k + (this.want > this.k ? dt : -dt) * sp, 0, 1); if (this.want === was) this.k = was; if (this.k !== was) this.place(); return this.k !== was && (this.k === 1 ? 'opened' : this.k === 0 ? 'closed' : null);
  }
  place() {
    const e = this.k * this.k * (3 - 2 * this.k), a = this.along === 'x', yaw0 = a ? 0 : -Math.PI / 2; this.shut.on = this.k < (this.kind === 'slide' ? 0.72 : 0.5);
    for (const l of this.leafs) { const hx = this.x + (a ? l.side * this.w / 2 : 0), hz = this.z + (a ? 0 : l.side * this.w / 2);
      if (this.kind === 'slide') { const s = l.side * this.w * 0.94 * e; m4.trs(l.m, hx + (a ? s : 0), 0, hz + (a ? 0 : s), yaw0 + (l.side > 0 ? Math.PI : 0), 1); continue; }
      const yaw = yaw0 + (l.side > 0 ? Math.PI : 0) - l.side * this.dir * 1.5 * e * (a ? 1 : -1); m4.trs(l.m, hx, 0, hz, yaw, 1); l.box.on = this.k > 0.5; const ex = hx + Math.cos(yaw) * l.len, ez = hz - Math.sin(yaw) * l.len; l.box.x0 = Math.min(hx, ex) - 0.04; l.box.x1 = Math.max(hx, ex) + 0.04; l.box.z0 = Math.min(hz, ez) - 0.04; l.box.z1 = Math.max(hz, ez) + 0.04; }
  }
}

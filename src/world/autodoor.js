// Glass doors that slide open for anyone who walks up. They never block: by the time somebody arrives they are open.
import { Geo, M } from '../gfx/geo.js';
import { m4, clamp } from '../core/math.js';
export class AutoDoors {
  /** list: { L, y, x, z, w, h, name } with the doorway along x */
  constructor(g, list) {
    this.g = g; this.l = list.map((d) => ({ ...d, k: 0, a: { m: m4.ident() }, b: { m: m4.ident() }, ga: { m: m4.ident() }, gb: { m: m4.ident() } })); this.f = 0;
    for (const d of this.l) { const f = new Geo(), q = new Geo(), W = d.w / 2, H = d.h; for (const [x, w, y, h] of [[0, W, 0.02, 0.12], [0, W, H - 0.09, 0.09], [-W / 2 + 0.03, 0.06, 0.02, H - 0.02], [W / 2 - 0.03, 0.06, 0.02, H - 0.02], [0, W, 1.02, 0.05]]) f.box(x, y, 0, w, h, 0.05, M.gold, 0.008); f.box(W / 2 - 0.16, 0.86, 0.055, 0.03, 0.5, 0.04, M.gold, 0.01); f.box(W / 2 - 0.16, 0.86, -0.055, 0.03, 0.5, 0.04, M.gold, 0.01); q.quad([-W / 2 + 0.05, 0.12, 0], [W / 2 - 0.05, 0.12, 0], [W / 2 - 0.05, H - 0.09, 0], [-W / 2 + 0.05, H - 0.09, 0], M.glass); const mf = g.rd.mesh(f), mq = g.rd.mesh(q), li = g.w.lightSet(d.x, 2, d.z + 1, d.L, 6); for (const o of [d.a, d.b]) Object.assign(o, { mesh: mf, env: g.w.envs.atrium, lights: li, cast: true, bound: 2.6 }); for (const o of [d.ga, d.gb]) Object.assign(o, { mesh: mq, env: g.w.envs.atrium, lights: li, bound: 2.6 }); this.place(d); }
  }
  place(d) { const e = d.k * d.k * (3 - 2 * d.k) * d.w * 0.47; for (const o of [d.a, d.ga]) m4.trs(o.m, d.x - d.w / 4 - e, d.y, d.z, 0, 1); for (const o of [d.b, d.gb]) m4.trs(o.m, d.x + d.w / 4 + e, d.y, d.z, Math.PI, 1); }
  /** Opens for the player and for visitors; adds itself to what is drawn when its floor is near */
  update(dt, P, L, dyn, glass) {
    this.f++; for (const d of this.l) { if (Math.abs(d.L - L) > 1) continue; const at = (p, r) => Math.abs(p.x - d.x) < d.w / 2 + 0.8 && Math.abs(p.z - d.z) < r; if (this.f % 4 === 0 || d.want === undefined) { const me = P && P.level === d.L && at(P, 3.1); const w = me || this.g.crowd.list.some((n) => n.L === d.L && n.mode === 'walk' && at(n, 2.6)); if (w && !d.want && d.k < 0.05 && P && P.level === d.L && Math.hypot(P.x - d.x, P.z - d.z) < 12) this.g.snd.play('slide'); d.want = w; } const k = clamp(d.k + (d.want ? dt : -dt) * (d.want ? 2.6 : 1.3), 0, 1); if (k !== d.k) { d.k = k; this.place(d); } dyn.push(d.a, d.b); glass.push(d.ga, d.gb); }
  }
}

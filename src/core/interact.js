// Interaction manager. Anything the player can use offers itself through a source; the manager picks one, shows its label and runs it.
// A target is { t: label, f: action, anim?: gesture, at?: [x, z], wait?: seconds before the action happens }.
export const NONE = { none: true }; // a source returns this to say "nothing can be used right now"
export class Interactions {
  constructor(g) { this.g = g; this.src = []; this.now = null; this.hold = null; }
  /** Sources are asked in the order they were added. fn(P) returns a target, NONE, or nothing to pass. */
  add(name, fn) { this.src.push({ name, fn }); return this; }
  find(P) { for (const s of this.src) { const t = s.fn(P); if (t === NONE) return null; if (t) { t.from = s.name; return t; } } return null; }
  /** Use the target: the character reaches for it, then it happens. Doors and levers wait for the hand; panels open at once. */
  use(t, hero, P) { if (!t || this.hold) return false; if (t.anim !== '') hero.play(t.anim || 'reach', t.anim === 'push' ? 0.75 : 0.85); if (t.at && P && P.speed < 1) this.face = { t: 0.3, yaw: Math.atan2(t.at[0] - P.x, t.at[1] - P.z) }; if (t.wait) this.hold = { t: this.g?.pals ? this.g.pals.quick(t.wait) : t.wait, f: t.f }; else t.f(); return true; }
  update(dt, P) { if (this.face && P) { const f = this.face; let d = f.yaw - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (P.speed < 0.6) P.yaw += d * (1 - Math.exp(-dt * 14)); if ((f.t -= dt) < 0) this.face = null; } if (this.hold && (this.hold.t -= dt) <= 0) { const f = this.hold.f; this.hold = null; f(); } }
  clear() { this.hold = this.face = null; }
  /** The nearest of a list of points { x, z, r, y? } the player stands beside */
  static nearest(list, P, ok = () => true) { let b = null, bd = 1e9; for (const p of list) { if (!ok(p)) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < p.r && d < bd) { b = p; bd = d; } } return b; }
}

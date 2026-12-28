// Third-person camera controller. Follows a Player, turns and zooms with input, and never ends up inside a wall.
import { clamp, damp } from './math.js';
const NEAR = 0.17; // half the size of the lens, in metres: the five feelers below are this far apart
export class FollowCamera {
  /** p holds the shared state: camYaw, camPitch, dist (wanted distance), cd (current distance), snap */
  constructor(p) { this.p = p; }
  /** How far the camera can go back from o along d before any corner of the lens would touch something */
  reach(o, d, max) {
    const w = this.p.w, rx = Math.cos(this.p.camYaw), rz = -Math.sin(this.p.camYaw); let t = w.ray(o, d, max); // middle first, then the four corners
    for (const [a, b] of [[NEAR, 0], [-NEAR, 0], [0, NEAR], [0, -NEAR]]) { const q = [o[0] + rx * a, o[1] + b, o[2] + rz * a]; t = Math.min(t, w.ray(q, d, t)); } return t;
  }
  update(dt, big) {
    const p = this.p, tall = clamp((0.95 - innerWidth / innerHeight) / 0.4), talk = p.talking ? 0.3 : 0; p.tall = damp(p.tall ?? tall, tall + talk, 6, dt);
    const wet = p.wetK = damp(p.wetK || 0, p.swim ? 1 : 0, 8, dt), h0 = (p.seat ? 1.15 : 1.52) - p.tall * 0.42, h = h0 + ((p.under ? 0.95 : 1.62) - h0) * wet, y = p.camY = p.snap || Math.abs(p.camY - p.y) > 1.6 ? p.y : damp(p.camY, p.y, p.air ? 9 : 16, dt), cp = Math.cos(p.camPitch), d = [Math.sin(p.camYaw) * cp, Math.sin(p.camPitch), Math.cos(p.camYaw) * cp];
    // over-the-shoulder pivot; beside a wall the shoulder moves in first, so the pivot itself is never inside it
    const head = [p.x, y + h, p.z], sh = 0.32 * clamp(p.dist / 4, 0.3, 1), side = [Math.cos(p.camYaw), 0, -Math.sin(p.camYaw)], room = Math.max(0, Math.min(sh, p.w.ray(head, side, sh + NEAR + 0.05) - NEAR - 0.05)); p.shoulder = p.snap || room < (p.shoulder ?? sh) ? room : damp(p.shoulder, room, 6, dt); const o = [head[0] + side[0] * p.shoulder, head[1], head[2] + side[2] * p.shoulder];
    const want = (p.dist + (big ? 1.2 : 0)) * (1 + 0.12 * tall), k = clamp(this.reach(o, d, want + 0.3) - 0.28, 0.05, want); p.cd = p.snap || k < p.cd ? k : damp(p.cd, k, 5, dt); p.snap = false; // in at once, out gently
    p.eye = [o[0] + d[0] * p.cd, o[1] + d[1] * p.cd, o[2] + d[2] * p.cd]; p.at = o; p.c.hidden = p.cd < 0.7; p.fov = damp(p.fov ?? 0.98, 0.98 + (p.speed > 5.2 && !p.calm ? 0.07 : 0), 5, dt); return { eye: p.eye, at: p.at, fov: p.fov + 0.12 * tall };
  }
}

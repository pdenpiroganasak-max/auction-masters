// How the active companion moves: follows your path, runs, jumps, flies, swims, climbs, stays when told, and frees itself when stuck.
import { FY } from './world.js';
/** Put it beside the player, on free ground */
export function beside(b, P, w) { const a = P.yaw + 2.5; [b.x, b.z] = w.collide(P.x + Math.sin(a) * 1.1, P.z + Math.cos(a) * 1.1, P.y, 0.28); const g = w.ground(b.x, b.z, P.y + 0.4); b.y = g > -50 && Math.abs(g - P.y) < 1.5 ? g : P.y; b.yaw = P.yaw; b.with = true; b.trail = []; b.stuck = 0; }
/** o: { stay, swim: water surface height or null, climb, glide, wide: keep further away } */
export function trot(b, P, w, dt, o = {}) {
  const T = b.trail ||= [], last = T[T.length - 1], wing = b.kind === 'bird' || b.kind === 'dragon' || !!b.D.wings, floats = b.kind === 'fish' || !!b.D.float; if (!last || Math.hypot(last[0] - P.x, last[2] - P.z) > 0.4 || Math.abs(last[1] - P.y) > 1) T.push([P.x, P.y, P.z]); if (T.length > 40) T.shift(); b.joy = Math.max(0, (b.joy || 0) - dt);
  let far = Math.hypot(b.x - P.x, b.z - P.z); const off = Math.abs(b.y - P.y), sky = o.glide || P.air && off > 1.4; if (!o.stay && (!b.with || far > 11 || off > 2.6 && !P.air && !o.climb && !o.glide)) { beside(b, P, w); far = 1.1; }
  let v = 0; const near = (o.wide || 1.25) + b.scale * 0.35; b.calm = o.stay || far <= near + (b.v > 0.2 ? 0 : 0.7);
  if (!b.calm) {
    while (T.length > 1 && Math.hypot(T[0][0] - b.x, T[0][2] - b.z) < 0.55) T.shift(); const t = far < 2.2 || !T.length ? [P.x, P.y, P.z] : T[0], dx = t[0] - b.x, dz = t[2] - b.z, l = Math.hypot(dx, dz) || 1; v = Math.min(9.5, Math.max(1.2, (far - near) * 2.6)); const nx = b.x + dx / l * v * dt, nz = b.z + dz / l * v * dt, [cx, cz] = w.collide(nx, nz, b.y, 0.22), went = Math.hypot(cx - b.x, cz - b.z);
    b.stuck = went < v * dt * 0.25 ? (b.stuck || 0) + dt : Math.max(0, (b.stuck || 0) - dt * 2); b.x = cx; b.z = cz; b.face(Math.atan2(dx, dz), dt, b.scale > 1.4 ? 5 : 9); b.idle = 0; if (b.stuck > 0.45 && !b.hop) b.hop = 1; if (b.stuck > 1.6) beside(b, P, w); // hop over it first; if that does not help, come round to the player
  } else { b.stuck = 0; b.idle = (b.idle || 0) + dt; if (!o.stay || far < 6) b.face(Math.atan2(P.x - b.x, P.z - b.z), dt, 2.5); }
  if (P.jumped && P.air && P.airT < 0.06 && far < 4 && !b.hop && !o.stay) b.hop = 0.92; let gy = w.ground(b.x, b.z, b.y + 0.3), swim = false, fly = false, climb = false;
  if (o.swim != null && !o.stay) { swim = true; gy = o.swim - (floats ? 0.62 : wing ? 0.12 : 0.34) * b.scale; } else if (o.climb && !o.stay) { if (wing || floats) fly = true; else climb = true; gy = P.y - 0.5; } else if (sky && !o.stay) { fly = true; gy = P.y - 0.3; }
  if (gy > -50 && (swim || fly || climb || Math.abs(gy - b.y) < 2.6)) b.y += (gy - b.y) * Math.min(1, dt * (fly || climb ? 5 : swim ? 6 : 14)); b.update(dt, v, { sit: (b.idle > 3.5 || !!P.seat) && !swim && !fly, happy: b.joy > 0, fly: fly && !floats, swim: swim && !floats, climb });
}
export { FY };

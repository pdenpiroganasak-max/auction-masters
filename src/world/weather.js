// Weather over the open terraces: the same for everybody, from the clock, and never in the way. Clear most of the time, sometimes a breeze with petals, sometimes a soft shower.
import { rng } from '../core/math.js';
export const SLOT = 12e5;
export function weatherAt(now) { const i = Math.floor(now / SLOT), u = rng('wx' + i)(), into = (now - i * SLOT) / SLOT, k = u < 0.60 ? 'clear' : u < 0.82 ? 'breeze' : 'rain'; return { i, k, n: Math.min(1, into * 12, (1 - into) * 12) }; }
const R = Math.random;
export function weather(W, dt) {
  if ((W.wt = (W.wt || 0) - dt) < 0) { W.wt = 2; const was = W.wx?.k; W.wx = W.wxForce || weatherAt(W.g.resort.now()); if (was && was !== W.wx.k) W.msg({ rain: 'A soft shower begins', breeze: 'A breeze comes up', clear: 'The sky clears' }[W.wx.k]); } const w = W.wx, P = W.P, B = W.parts, lo = W.g.rd.q.pc ? 1 : 0.5; if (!w || w.k === 'clear' || P.under) return;
  if (w.k === 'rain') { const n = Math.round(320 * dt * w.n * lo); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = 1 + R() * 9; B.burst(P.x + Math.cos(a) * r, 5 + R() * 2, P.z + Math.sin(a) * r, 1, [0.55, 0.7, 0.85], { r: 0.1, speed: 0.1, size: 0.032, life: 1.0, up: -8, g: -6, b: 3.4 }); } if (R() < dt * 8 * w.n) { const x = P.x + (R() - 0.5) * 16, z = P.z + (R() - 0.5) * 16; if (W.w.inPit(x, z)) W.rip.add(x, z, 0.28); else B.burst(x, 0.04, z, 3, [0.7, 0.85, 1], { r: 0.1, speed: 0.5, size: 0.025, life: 0.25, up: 0.8, g: -6 }); } if (R() < dt * 6 * w.n) W.g.snd.play('rain'); }
  else if (R() < dt * 9 * w.n * lo) { const a = R() * 6.28; B.burst(P.x - 7 + Math.cos(a) * 4, 1.2 + R() * 3, P.z + Math.sin(a) * 8, 1, [[1, 0.72, 0.8], [1, 0.95, 0.8], [0.7, 0.95, 0.6]][Math.floor(R() * 3)], { r: 0.4, speed: 0.2, size: 0.05, life: 4, up: 0.1, g: -0.25, b: 1.3 }); const p = B.p[B.p.length - 1]; if (p) p.vx = 2.6 + R(); }
}

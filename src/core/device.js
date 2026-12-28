// What this device can do, which graphics profile suits it, and how it is running right now.
/** Order from lightest to heaviest. The keys are what saves store; low, medium and high keep their old meaning. */
export const TIERS = ['low', 'medium', 'mhigh', 'high', 'ultra'];
export const TIER_NAME = { low: 'Mobile Performance', medium: 'Mobile Balanced', mhigh: 'Mobile High', high: 'PC High', ultra: 'PC Ultra' };
const KEY = 'lf-gfx', NOW = () => Date.now();
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } } };
/** Phone and tablet GPUs by the name the browser reports: 0 light, 1 balanced, 2 strong, null unknown */
export function gpuClass(n) {
  let m; if (/swiftshader|llvmpipe|softpipe|basic render/i.test(n)) return 0; if ((m = n.match(/adreno[^0-9]*(\d{3})/i))) { const v = +m[1]; return v >= 730 ? 2 : v >= 640 ? 1 : 0; } if (/xclipse/i.test(n)) return 2; if (/immortalis/i.test(n)) return 2; if ((m = n.match(/mali-g(\d+)/i))) { const v = +m[1]; return v >= 700 ? 2 : v >= 600 || (v >= 76 && v < 100) ? 1 : 0; } if (/mali-(t|4)|powervr|videocore|tegra/i.test(n)) return 0; if (/maleoon/i.test(n)) return 1; return null;
}
const BIG_PC = /rtx|gtx\s?1[06]\d\d|radeon\s?(rx|pro)|rx\s?[5-9]\d{3}|apple m\d|arc\(?t?m?\)?\s?[ab]\d/i;
/** Pick a profile from what was found. Pure, so the choice can be checked for any device. */
export function choose(d) {
  if (d.software) return 'low'; if (d.touch) { let t = d.cls ?? (d.gf >= 900 ? 2 : d.gf >= 350 ? 1 : d.gf > 0 ? 0 : 1); if (d.cls !== null && d.gf > 0) { if (d.gf < 220) t = Math.min(t, 0); else if (d.gf < 500) t = Math.min(t, 1); } if (d.mem && d.mem <= 3) t = 0; else if (d.mem && d.mem <= 4) t = Math.min(t, 1); if (d.maxTex < 4096) t = 0; return ['low', 'medium', 'mhigh'][t]; }
  return BIG_PC.test(d.gpu) && (d.gf === 0 || d.gf >= 2500) && d.cores >= 6 ? 'ultra' : d.cores >= 6 ? 'high' : 'medium';
}
/** A few milliseconds of fixed shader work gives a rough speed figure (billions of operations a second). Rough on purpose: the running game corrects it. */
function bench(gl) {
  try {
    const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 o;void main(){vec4 a=gl_FragCoord*.01;for(int i=0;i<200;i++)a=a.yzwx*a+vec4(.31,.17,.23,.11);o=fract(a);}')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return 0;
    const N = 512, t = gl.createTexture(), f = gl.createFramebuffer(), px = new Uint8Array(4); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, N, N); gl.useProgram(p); const va = gl.createVertexArray(); gl.bindVertexArray(va);
    const run = (n) => { const a = performance.now(); for (let i = 0; i < n; i++) gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - a; }; run(1); let ms = run(1), n = 1; if (ms < 30) { n = 8; ms = Math.min(run(8), run(8)); if (ms < 6) { n = 40; ms = Math.min(run(40), run(40)); } } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); gl.deleteTexture(t); gl.deleteFramebuffer(f); gl.deleteProgram(p); gl.deleteVertexArray(va); return Math.round(n * N * N * 1600 / 1e6 / Math.max(ms, 0.1));
  } catch { return 0; }
}
export const DEV = { touch: false, gpu: '', cls: null, gf: 0, mem: 0, cores: 4, maxTex: 4096, software: false, tier: 'medium', from: 'default' };
/** Look at the device once. Uses a small canvas of its own, thrown away afterwards. */
export function detect() {
  const D = DEV; D.touch = navigator.maxTouchPoints > 1 && matchMedia('(any-pointer:coarse)').matches && !(/Windows|CrOS|Linux x86/.test(navigator.userAgent) && matchMedia('(pointer:fine)').matches); D.mem = navigator.deviceMemory || 0; D.cores = navigator.hardwareConcurrency || 4; const c = document.createElement('canvas'); c.width = c.height = 4; const gl = c.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); D.gpu = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || ''); D.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE); D.software = /swiftshader|llvmpipe|softpipe|basic render/i.test(D.gpu); D.cls = D.touch ? gpuClass(D.gpu) : null; if (!D.software) D.gf = bench(gl); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  D.first = globalThis.LF_TIER || choose(D); D.tier = D.first; D.from = 'device'; D.sig = [D.gpu, screen.width, screen.height, D.touch].join('|'); const s = store.get(); if (s.sig === D.sig && TIERS.indexOf(s.tier) >= 0 && NOW() - s.t < 12096e5 && TIERS.indexOf(s.tier) < TIERS.indexOf(D.tier)) { D.tier = s.tier; D.from = 'last visit'; } return D;
}
/** Remember a lighter profile that this device settled on; forgotten after two weeks so a better one gets another try */
export const settle = (tier) => { DEV.tier = tier; DEV.from = 'measured'; store.set({ sig: DEV.sig, tier, t: NOW() }); };
export const forget = () => { store.set({}); DEV.tier = DEV.first; DEV.from = 'device'; };
export const lighter = (t) => ({ ultra: 'high', high: 'medium', mhigh: 'medium', medium: 'low' })[t] || null;
/** Decides when to draw, how sharp to draw, and when to step down. Fed by every screen frame. */
export class Pace {
  constructor() { this.hz = 60; this.div = 1; this.skip = 0; this.last = 0; this.gaps = []; this.cap = 'auto'; this.reset(); this.scale = 1; this.locked = false; this.retry = 0; this.back = 20; this.hist = new Float32Array(600); this.hn = 0; }
  reset() { this.t = 0; this.n = 0; this.slow = 0; this.good = 0; this.bad = 0; this.sum = 0; }
  /** Called on every display refresh. True when this refresh should draw. */
  due(now, relaxed) { const g = now - this.last; this.last = now; if (g > 2 && g < 60) { this.gaps.push(g); if (this.gaps.length > 90) { const s = this.gaps.sort((a, b) => a - b), q = 1000 / s[Math.floor(s.length * 0.3)]; this.hz = [60, 72, 80, 90, 120, 144, 165, 240].reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a, 60); this.gaps = []; } } const want = this.cap === 'max' ? this.hz : this.locked || this.cap === '30' ? 30 : DEV.touch || this.cap === '60' ? 60 : this.hz; this.div = Math.max(1, Math.round(this.hz / want - 0.01)); if (relaxed && this.hz / this.div > 40) this.div *= 2; this.fps = this.hz / this.div; if (++this.skip < this.div) return false; this.skip = 0; return true; }
  /** One drawn frame took dt seconds. Returns 'down', 'up', 'tier', 'lock', 'unlock' or null once a second. */
  frame(dt, relaxed) {
    if (dt > 0.25 || dt <= 0 || relaxed) { this.t = 0; this.n = 0; this.slow = 0; this.sum = 0; return null; } this.hist[this.hn++ % 600] = dt * 1000; const aim = 1 / this.fps; this.t += dt; this.n++; this.sum += dt; if (dt > aim * 1.4) this.slow++; if (this.t < 1) return null; const share = this.slow / this.n, avg = this.n / this.sum; this.avg = avg; this.t = 0; this.n = 0; this.slow = 0; this.sum = 0; this.age = (this.age || 0) + 1; this.retry--;
    if (share > 0.3 || avg < this.fps * 0.82) { this.good = 0; if (++this.bad < 2) return null; this.bad = 0; if (this.upAt && this.age - this.upAt < 12) { this.back = Math.min(240, this.back * 2); this.upAt = 0; } return this.scale > 0.63 ? 'down' : 'tier'; } this.bad = 0;
    if (share < 0.06) { this.good++; if (this.scale < 0.995 && this.good >= this.back) { this.good = 0; this.upAt = this.age; return 'up'; } if (this.locked && this.good >= this.back * 4) { this.good = 0; this.upAt = this.age; return 'unlock'; } } else this.good = Math.max(0, this.good - 1); return null;
  }
  /** Average and slowest-one-percent frame rate over the last ten seconds */
  report() { const n = Math.min(600, this.hn); if (!n) return { avg: 0, low: 0 }; const a = [...this.hist.subarray(0, n)].sort((p, q) => q - p), k = Math.max(1, Math.round(n / 100)); return { avg: Math.round(1000 / (a.reduce((p, q) => p + q, 0) / n)), low: Math.round(1000 / (a.slice(0, k).reduce((p, q) => p + q, 0) / k)) }; }
}

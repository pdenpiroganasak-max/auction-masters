// Graphics and performance manager: which profile is in use, how it follows the measured frame rate, and what it reports.
import { QUALITY } from '../gfx/renderer.js';
import { DEV, Pace, lighter, settle, forget, TIER_NAME } from './device.js';
import { DETAIL, loadChar } from '../gfx/assets.js';
export class Graphics {
  constructor(g) { this.g = g; this.pace = new Pace(); this.fps = 60; this.ft = 0; this.fn = 0; this.text = ''; }
  get set() { return this.g.s.settings; } get rd() { return this.g.rd; }
  profile() { const q = this.set.quality; return QUALITY[q] ? q : DEV.tier; }
  /** Called once, when the renderer exists */
  start() { this.pace.cap = this.set.cap; DETAIL.hero = this.hero = this.rd.q.hero; this.marks(); }
  marks() { const c = document.body.classList, q = this.rd.q; c.toggle('lite', !q.pc); c.toggle('perf', this.rd.qname === 'low'); }
  scale(v) { this.rd.renderScale = this.pace.scale = v; }
  /** Change profile while playing */
  use(q) { this.rd.setQuality(q); this.scale(1); this.marks(); this.swapHero(); }
  async swapHero() { const want = this.rd.q.hero; if (want === this.hero) return; this.hero = DETAIL.hero = want; const d = await loadChar('hero', 'hi'); if (this.hero === want) { this.g.heroData = d; this.g.heroNew = true; } }
  /** A setting in the graphics group changed */
  changed(k, v) { if (k === 'quality') { if (v === 'auto') forget(); this.pace.locked = false; this.use(this.profile()); } if (k === 'cap') { this.pace.cap = v; this.pace.locked = false; } if (k === 'dyn' && !v) this.scale(1); }
  /** Adaptive resolution, then a lighter profile, then a steady 30, keep the frame rate even on slower devices */
  tick(dt) {
    this.ft += dt; this.fn++; if (this.ft >= 2) { this.fps = this.fn / this.ft; this.ft = this.fn = 0; const f = document.getElementById('fps'); if (f) f.hidden = !this.set.fps; this.text = `${Math.round(this.fps)} fps, ${TIER_NAME[this.rd.qname]}, ${Math.round(this.rd.renderScale * 100)}% resolution`; }
    if (document.hidden || this.g.noTune) return; const p = this.pace, r = this.rd, s = this.set, a = p.frame(this.g.raw ?? dt, this.g.relaxed); if (!a) return; const down = lighter(r.qname);
    if (a === 'down' && s.dyn) this.scale(Math.max(0.62, r.renderScale * 0.88)); else if (a === 'up' && s.dyn) this.scale(Math.min(1, r.renderScale / 0.88)); else if (a === 'unlock') p.locked = false; else if (a === 'down' || a === 'tier') { if (s.quality === 'auto' && down) { settle(down); this.use(down); this.scale(0.88); } else if (!p.locked && p.fps > 40) { p.locked = true; this.scale(Math.min(1, r.renderScale / 0.88)); } }
  }
  /** What was measured on this device, as label and value pairs */
  rows() {
    const g = this.g, r = this.rd, p = this.pace, q = p.report(), c = r.canvas; return [['Graphics', `${TIER_NAME[r.qname]}${this.set.quality === 'auto' ? `, chosen from ${{ device: 'the device', measured: 'measured speed', 'last visit': 'your last visit' }[DEV.from] || 'defaults'}` : ', set by you'}`], ['Last ten seconds of play', q.avg ? `${q.avg} frames a second, slowest moments ${q.low}` : 'Walk around for ten seconds first'], ['Target', `${Math.round(p.fps || 60)} frames a second on a ${p.hz} Hz screen${p.locked ? ', held at a steady 30' : ''}`], ['Picture', `${c.width} × ${c.height} (${Math.round(r.renderScale * 100)}%)`], ['Drawn last frame', `${r.stats.calls} batches, ${Math.round(r.stats.tris / 1000)}k triangles`], ['Picture memory', `about ${Math.round(r.memory())} MB`], ['Floors loaded', `${g.w.all.filter((x) => x.mesh).length} of ${g.w.all.length} room groups`], ['Graphics chip', DEV.gpu || 'Not reported'], ['Speed test', DEV.gf ? `${DEV.gf} (rough)` : 'Not measured'], ['Device', `${DEV.touch ? 'Touch' : 'PC'}, ${innerWidth} × ${innerHeight} at ${+(devicePixelRatio || 1).toFixed(2)}×, ${DEV.cores} cores${DEV.mem ? `, ${DEV.mem} GB or more memory` : ''}`]];
  }
}

// Loads the LOST FRONTIER GLB pack (shipped as .gltf.json) and the rigged characters, and turns both into engine meshes.
import { Geo, ID, mat, M } from './geo.js';
import { HeroRig, palette } from './heroRig.js';
import { m4 } from '../core/math.js';
const COMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, ARR = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
/** Model files: from the page itself in the one-file PC build, otherwise over the network */
const file = async (url) => { const e = document.getElementById('file:' + url); if (e) return JSON.parse(e.textContent); const r = await fetch(url); if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`); return r.json(); };
async function doc(url) { const j = await file(url), s = j.buffers[0].uri, raw = atob(s.slice(s.indexOf(',') + 1)), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i); return [j, b]; }
const acc = (j, b, i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return new ARR[a.componentType](b.buffer, b.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * COMP[a.type]); };
// The pack uses a few flat colours; map each to a finished surface.
function packMat(m) {
  const c = (m.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1]).map((v) => Math.round(v * 255)), k = c.slice(0, 3).join();
  return { '205,164,91': M.gold, '239,205,133': M.goldPale, '19,31,48': M.navyGloss, '35,43,53': M.black, '54,194,170': M.teal, '66,129,210': M.navyVelvet, '180,192,202': M.silver, '100,57,42': M.leather, '235,239,242': M.silver, '75,83,91': M.steel, '105,190,205': M.glass }[k] || mat([c[0], c[1], c[2]], 0, 0.45, m.pbrMetallicRoughness?.metallicFactor > 0.5 ? 1 : 0);
}
/** Load a pack model into a Geo with smoothed normals. opt.map(name|index, mat) can override materials. */
export async function loadPack(name, skip = []) {
  const [j, b] = await doc(`assets/pack/${name}.gltf.json`), solid = new Geo(), glass = new Geo();
  j.nodes.forEach((nd, ni) => { if (nd.mesh === undefined || skip.includes(nd.name)) return; for (const p of j.meshes[nd.mesh].primitives) { const P = acc(j, b, p.attributes.POSITION), I = p.indices !== undefined ? acc(j, b, p.indices) : null, n = I ? I.length : P.length / 3, mt = packMat(j.materials[p.material] || {}), g = mt.id === ID.GLASS ? glass : solid, fn = [], at = new Map(); const key = (v) => `${Math.round(P[v * 3] * 2000)},${Math.round(P[v * 3 + 1] * 2000)},${Math.round(P[v * 3 + 2] * 2000)}`;
    for (let t = 0; t < n; t += 3) { const [a, c, d] = [0, 1, 2].map((k) => I ? I[t + k] : t + k), u = [0, 1, 2].map((k) => P[c * 3 + k] - P[a * 3 + k]), v = [0, 1, 2].map((k) => P[d * 3 + k] - P[a * 3 + k]); const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; fn.push({ N, l: Math.hypot(...N) || 1, v: [a, c, d] }); for (const q of [a, c, d]) { const k = key(q); if (!at.has(k)) at.set(k, []); at.get(k).push(fn.length - 1); } }
    for (const f of fn) { const id = f.v.map((q) => { const s = [0, 0, 0]; for (const o of at.get(key(q))) { const g2 = fn[o]; if ((g2.N[0] * f.N[0] + g2.N[1] * f.N[1] + g2.N[2] * f.N[2]) / (g2.l * f.l) > 0.72) for (let k = 0; k < 3; k++) s[k] += g2.N[k]; } return g.v(P[q * 3], P[q * 3 + 1], P[q * 3 + 2], ...s, mt); }); g.tri(...id); } } });
  return { solid, glass };
}
const charCache = new Map();
/** Which detailed models this device gets: hi on PC, md on phones and tablets */
export const DETAIL = { hero: 'hi' };
const fit = (id, lod) => lod !== 'hi' ? lod : id === 'hero' || DETAIL.hero === 'hi' ? DETAIL.hero : 'md';
/** Load a character once: { pieces, extras } */
/** Rounds the shading of simplified models: each vertex takes the average direction of the faces around it, except across real edges. Same triangles, no extra cost while playing. */
function soften(p) {
  const { pos: P, nor: N } = p, n = P.length / 3, W = new Map(), id = new Int32Array(n); for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 5e3)},${Math.round(P[i * 3 + 1] * 5e3)},${Math.round(P[i * 3 + 2] * 5e3)}`; if (!W.has(k)) W.set(k, W.size); id[i] = W.get(k); }
  const F = [], at = Array.from({ length: W.size }, () => []); for (const q of p.prims) for (let t = 0; t < q.idx.length; t += 3) { const v = [q.idx[t], q.idx[t + 1], q.idx[t + 2]], e = (a, b) => [0, 1, 2].map((c) => P[b * 3 + c] - P[a * 3 + c]), u = e(v[0], v[1]), w = e(v[0], v[2]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c); if (l < 1e-12) continue; for (let k = 0; k < 3; k++) { const x = e(v[k], v[(k + 1) % 3]), y = e(v[k], v[(k + 2) % 3]), d = (x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) / (Math.hypot(...x) * Math.hypot(...y) || 1); at[id[v[k]]].push([c[0] / l, c[1] / l, c[2] / l, Math.acos(Math.max(-1, Math.min(1, d)))]); } }
  for (let i = 0; i < n; i++) { const o = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], r = [0, 0, 0]; for (const f of at[id[i]]) if (f[0] * o[0] + f[1] * o[1] + f[2] * o[2] > 0.2) for (let c = 0; c < 3; c++) r[c] += f[c] * f[3]; const l = Math.hypot(...r); if (l > 1e-6) for (let c = 0; c < 3; c++) N[i * 3 + c] = r[c] / l; } return id;
}
/** One round of smooth subdivision for models seen up close on a PC: every triangle becomes four, bulging along the rounded normals (PN triangles, quadratic edge form). */
function refine(p) {
  soften(p); const { pos: P, nor: N, jo: J, we: E, toon: T } = p, n = P.length / 3, A = { P: [...P], N: [...N], J: [...J], E: [...E], T: [...T], M: new Array(n).fill(-1) }, mid = new Map(), jw = J.length / n, tw = T.length / n, key = (i) => `${Math.round(P[i * 3] * 5e3)},${Math.round(P[i * 3 + 1] * 5e3)},${Math.round(P[i * 3 + 2] * 5e3)}`; let m = n;
  // a new point on the border between two colours takes half of each, so painted details keep their shape
  const cut = (a, b) => { const k = `${a},${b}`; if (mid.has(k)) return mid.get(k); const r = `${b},${a}`; if (mid.has(r)) return mid.get(r); const g = [0, 1, 2], d = g.map((c) => P[b * 3 + c] - P[a * 3 + c]), da = g.reduce((q, c) => q + d[c] * N[a * 3 + c], 0), db = g.reduce((q, c) => q + d[c] * N[b * 3 + c], 0), L = Math.hypot(...d); for (const c of g) { let o = (db * N[b * 3 + c] - da * N[a * 3 + c]) / 8; o = Math.max(-0.14 * L, Math.min(0.14 * L, o)); A.P.push((P[a * 3 + c] + P[b * 3 + c]) / 2 + o); } let v = g.map((c) => N[a * 3 + c] + N[b * 3 + c]); const l = Math.hypot(...v) || 1; A.N.push(...v.map((x) => x / l)); const ka = key(a), kb = key(b), s = ka < kb ? a : b, wa = E[a * jw], wb = E[b * jw]; for (let c = 0; c < jw; c++) { A.J.push(J[s * jw + c]); A.E.push(E[s * jw + c]); } if (J[a * jw] === J[b * jw] && J[a * jw + 1] === J[b * jw + 1]) { A.E[m * jw] = Math.round((wa + wb) / 2); A.E[m * jw + 1] = 255 - A.E[m * jw]; } for (let c = 0; c < tw; c++) A.T.push(c === 1 ? Math.round((T[a * tw + 1] + T[b * tw + 1]) / 2) : T[s * tw + c]); A.M.push(T[a * tw] === T[b * tw] ? -1 : T[(s === a ? b : a) * tw]); mid.set(k, m); return m++; };
  const prims = p.prims.map((q) => { const I = []; for (let t = 0; t < q.idx.length; t += 3) { const [a, b, c] = [q.idx[t], q.idx[t + 1], q.idx[t + 2]], x = cut(a, b), y = cut(b, c), z = cut(c, a); I.push(a, x, z, x, b, y, z, y, c, x, y, z); } return { ...q, idx: I }; }); return { pos: A.P, nor: A.N, jo: A.J, we: A.E, toon: A.T, mix: A.M, prims };
}
const EYES = (p) => p.prims[0].kind === 'toon_eyes';
export function loadChar(id, lod) { const fine = lod === 'lo+', k = `${id}_${fit(id, fine ? 'lo' : lod)}`, key = k + (fine ? '+' : ''); if (!charCache.has(key)) charCache.set(key, (async () => { const [j, b] = await doc(`assets/npc/${k}.json`), d = { ex: j.asset.extras, pieces: j.meshes.map((m) => { const A = m.primitives[0].attributes; return { pos: acc(j, b, A.POSITION), nor: acc(j, b, A.NORMAL), jo: acc(j, b, A.JOINTS_0), we: acc(j, b, A.WEIGHTS_0), toon: acc(j, b, A._TOON), prims: m.primitives.map((p) => ({ idx: acc(j, b, p.indices), kind: j.materials[p.material]?.name || '' })) }; }) }; if (!k.endsWith('_hi')) for (const [i, p] of d.pieces.entries()) if (!EYES(p)) { if (fine) d.pieces[i] = refine(p); else soften(p); } return d; })()); return charCache.get(key); }
export const SKIN_TONES = [[0.98, 0.80, 0.66], [0.90, 0.67, 0.50], [0.76, 0.52, 0.36], [0.55, 0.36, 0.25], [0.40, 0.26, 0.19]];
const damp1 = (a, b, dt) => a + (b - a) * (1 - Math.exp(-Math.min(dt, 0.1) * 9));
export const IDLES = ['i_proud', 'i_folded', 'i_behind', 'i_bounce', 'i_float'];
/** One drawable character. colors: palette slot -> rgb (0 skin 1 hair 2 shirt 3 jacket 4 trousers 5 leather 7 iris 10 trim 11 metal) */
export class Character {
  constructor(rd, data, o = {}) {
    this.mesh = Character.skin(rd, data, o); if (o.xs) this.xs = Character.skin(rd, o.xs, o); this.rig = new HeroRig(data.ex); this.rig.setPersonality(o.personality || data.ex.personality); this.height = o.height || data.ex.height || 1.75; this.scale = this.height / 1.51; this.m = m4.ident(); this.bones = this.rig.skin; this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.sit = false; this.hidden = false; this.look = null; this.raise = false; const pal = palette(data.ex.materials, o.colors || {}); this.skin0 = [pal[0], pal[1], pal[2]]; this.lid = 0; this.blinkT = 1 + Math.random() * 4; this.env = null; this.lights = null; this.hold = null;
  }
  static skin(rd, data, o) {
    const pal = palette(data.ex.materials, o.colors || {}), g = new Geo(), J = [], W = [], glow = (data.ex.glow || [])[0], hands = o.glove ? data.ex.bones.flatMap((b, i) => /^hand/.test(b.name) ? [i] : []) : null, gm = o.glove && { c: o.glove.map((v) => Math.min(255, v * 255)), e: 0, id: ID.FABRIC, r: 200, m: 0 };
    for (const p of data.pieces) { const base = g.n, n = p.pos.length / 3; let ex = 0, ey = 0, en = 0; if (p.prims[0].kind === 'toon_eyes') { for (let i = 0; i < n; i++) if (p.toon[i * 4] === 7) { ex += p.pos[i * 3]; ey += p.pos[i * 3 + 1]; en++; } ex /= en || 1; ey /= en || 1; } for (let i = 0; i < n; i++) { const s = p.toon[i * 4], ao = p.toon[i * 4 + 1] / 255; const eye = p.prims[0].kind === 'toon_eyes', metal = s === 11 || (s === 10 && o.goldTrim); const m = gm && (s === 0 || s === 14) && hands.includes(p.jo[i * 4]) ? gm : eye ? { c: [0, 1, 2].map((c) => Math.min(255, pal[21 + c] * 255 * 1.15)), e: 0, id: ID.EYE, r: 18, m: 0 } : { c: [0, 1, 2].map((c) => Math.min(255, (p.mix && p.mix[i] >= 0 ? (pal[s * 3 + c] + pal[p.mix[i] * 3 + c]) / 2 : pal[s * 3 + c]) * 255)), e: s === glow ? 200 : 0, id: s === 0 || s === 14 ? ID.SKIN : s === 1 ? ID.HAIR : eye || metal ? 0 : s === 5 ? ID.LEATHER : ID.FABRIC, r: eye ? 20 : metal ? 70 : s === 0 || s === 14 ? 135 : s === 1 ? 120 : s === 5 ? 110 : 215, m: metal ? 255 : 0 }; g.v(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2], m, eye ? (p.pos[i * 3] - ex) / 0.031 : 0, eye ? (p.pos[i * 3 + 1] - ey) / 0.035 : 0, Math.round(120 + ao * 135)); J.push(p.jo[i * 4], p.jo[i * 4 + 1], 0, 0); W.push(p.we[i * 4], p.we[i * 4 + 1], 0, 0); } for (const pr of p.prims) for (const k of pr.idx) g.idx.push(base + k); }
    return rd.mesh(g, { joints: J, weights: W });
  }
  /** yaw 0 faces +Z */
  update(dt, speed = 0, air = false, turn = 0, mv = null) {
    { const busy = this.sit || air || mv?.act || mv?.swim; this.riding = damp1(this.riding || 0, this.board && !busy && speed > (this.riding > 0.5 ? 3.6 : 4.4) ? 1 : 0, dt); if (this.riding > 0.5) { speed = 0; mv = { ...(mv || {}), fast: false, act: { n: 'b_ride', w: 1, s: 0, r: 0 } }; } this.up = 0; if (this.idle && !busy && speed < 0.1 && this.riding < 0.1) { this.still = (this.still || 0) + dt; if (this.still > 1.2 && (!this.rig.g || this.rig.g.name === this.idle || IDLES.includes(this.rig.g.name))) { if (this.rig.g?.name !== this.idle) this.rig.play(this.idle, Infinity); this.up = this.idle === 'i_float' ? 0.10 + Math.sin(performance.now() / 700) * 0.03 : 0; } } else { if (this.still > 0 && this.rig.g?.name === this.idle) this.rig.stop(this.idle); this.still = 0; } this.lift = damp1(this.lift || 0, this.up + (this.riding > 0.5 ? 0.10 : 0), dt); }
    let look = null; if (this.look) { const dx = this.look[0] - this.x, dz = this.look[2] - this.z, c = Math.cos(-this.yaw), s = Math.sin(-this.yaw), lx = c * dx + s * dz, lz = -s * dx + c * dz; look = { yaw: Math.atan2(lx, lz), pitch: Math.atan2(this.look[1] - this.y - this.height * 0.9, Math.hypot(dx, dz)) }; }
    { const G = this.rig.g?.name, half = { laugh: 0.55, sad: 0.42, think: 0.18, facepalm: 0.7, stretch: 0.6, bow: 0.5 }[G] || (this.rig.g ? 0 : this.lidRest || 0); this.blinkT -= dt; if (this.blinkT < -0.17) this.blinkT = Math.random() < 0.16 ? 0.12 : 1.8 + Math.random() * 4.2; const b = this.blinkT < 0 ? Math.sin(Math.min(1, -this.blinkT / 0.16) * Math.PI) : 0; this.lid = Math.max(b, half); }
    this.rig.update(Math.min(dt, 0.05), { speed, air, turn: -turn, seat: this.sit, raise: this.raise, look, mv }); this.place();
  }
  /** Forward roll about the body's middle, 0..1 */
  roll(k) { const a = k * Math.PI * 2, h = 0.62 * this.scale / 1.16, R = Character.R ||= m4.ident(), B = Character.B ||= m4.ident(); m4.trs(B, this.x, this.y + h, this.z, this.yaw + Math.PI, this.scale, -a); m4.trs(R, 0, -h / this.scale, 0); m4.mul(this.m, B, R); }
  /** In the water: upright while floating, flat while swimming, nose down while diving. out 0..1: pulling up over an edge. */
  swim(dt, sp = 0, under = false, lean = 0, out = -1, wl = null) {
    const go = out >= 0 ? 0 : Math.min(1, sp / 1.1), k = 1 - Math.exp(-Math.min(dt, 0.1) * 5); this.tilt = (this.tilt || 0) + ((under ? 0.55 + go * 0.95 + lean : go * 1.38) - (this.tilt || 0)) * k; this.lift2 = (this.lift2 || 0) + ((under ? 0 : go * 0.30) - (this.lift2 || 0)) * k; this.riding = 0; this.inWater = 1; void wl;
    this.rig.update(Math.min(dt, 0.05), out >= 0 ? { speed: 0, swim: true, tread: true, out } : { speed: sp, swim: true, under, tread: !under && go < 0.35, turn: 0 }); this.leaned(this.tilt, this.lift2);
  }
  /** Turned forward by a about the middle of the body, and raised by up */
  leaned(a, up = 0) { const h = 0.62 * this.scale / 1.16, R = Character.R ||= m4.ident(), B = Character.B ||= m4.ident(); m4.trs(B, this.x, this.y + h + up, this.z, this.yaw + Math.PI, this.scale, -a); m4.trs(R, 0, -h / this.scale, 0); m4.mul(this.m, B, R); }
  /** Back on land: the lean fades out */
  dry(dt) { if (!this.inWater) return; const k = Math.exp(-Math.min(dt, 1) * 9); this.tilt *= k; this.lift2 *= k; if (this.tilt < 0.02) { this.tilt = this.lift2 = 0; this.inWater = 0; } }
  place() { if (this.inWater && this.tilt > 0.02) return this.leaned(this.tilt, this.lift2); m4.trs(this.m, this.x, this.y + (this.lift || 0) - (this.sit ? 0.194 * this.scale : 0), this.z, this.yaw + Math.PI, this.scale); }
  play(n, d, a) { return this.rig.play(n, d, a); }
}

// Geometry builder: every prop, wall and collectible is assembled from these primitives into one vertex format.
// Vertex (32 bytes): pos f32x3 | normal i8x4 | colour u8x4 (a = emissive) | material u8x4 (id, roughness, metalness, ao) | uv f32x2
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/** Material: colour, surface id (see shaders.js), roughness, metalness, emissive 0..1 */
export const mat = (c, id = 0, r = 0.6, m = 0, e = 0) => ({ c: typeof c === 'string' ? hex(c) : c, id, r: Math.round(r * 255), m: Math.round(m * 255), e: Math.round(e * 255) });
export const ID = { PLAIN: 0, MARBLE: 1, STONE: 2, WOOD: 3, FABRIC: 4, BRUSHED: 5, ATLAS: 6, SCREEN: 7, WATER: 8, LEATHER: 9, FACADE: 10, GLASS: 11, CONCRETE: 12, LEAF: 13, PULSE: 14, CARPET: 15, GEM: 16, SHELL: 17, SKIN: 18, HAIR: 19, EYE: 20, POOL: 21, FUR: 22, HIDE: 23, SCALE: 24 };
export const M = {
  gold: mat('#eebd62', ID.BRUSHED, 0.24, 1), goldDark: mat('#c08d3c', ID.BRUSHED, 0.36, 1), goldPale: mat('#f8dfa4', 0, 0.2, 1), silver: mat('#c3ccd6', ID.BRUSHED, 0.28, 1), steel: mat('#7d8894', ID.BRUSHED, 0.36, 1), black: mat('#14171d', 0, 0.35, 0.3),
  navy: mat('#16294d', 0, 0.42), navyGloss: mat('#122445', 0, 0.16), navyVelvet: mat('#1c3468', ID.FABRIC, 0.95), white: mat('#eef0f1', 0, 0.45), whiteGloss: mat('#f5f6f6', 0, 0.14), cream: mat('#efe4cf', 0, 0.6), wall: mat('#d5d8dc', 0, 0.72), wallWarm: mat('#d9c9b0', 0, 0.75), wallNavy: mat('#1d3358', 0, 0.6), ceil: mat('#dedbd5', 0, 0.85), ceilDark: mat('#1a2233', 0, 0.8),
  marble: mat('#ddd7cc', ID.MARBLE, 0.12), marbleWall: mat('#e2ddd3', ID.MARBLE, 0.28), stone: mat('#22293a', ID.STONE, 0.13), stoneWall: mat('#2a3245', ID.STONE, 0.35), wood: mat('#744c30', ID.WOOD, 0.4), woodDark: mat('#4d2f1d', ID.WOOD, 0.35), woodPale: mat('#b08f66', ID.WOOD, 0.45), concrete: mat('#5a5862', ID.CONCRETE, 0.85), brick: mat('#6b4236', ID.CONCRETE, 0.9),
  carpetNavy: mat('#1c2f5a', ID.CARPET, 0.98), carpetRed: mat('#7a1f33', ID.CARPET, 0.98), carpetTeal: mat('#1d5a5e', ID.CARPET, 0.98), carpetPurple: mat('#38235c', ID.CARPET, 0.98), carpetWarm: mat('#8c6b4c', ID.CARPET, 0.98),
  teal: mat('#2fd4bd', ID.PULSE, 0.3, 0, 0.55), tealFlat: mat('#2a9c90', 0, 0.35), tealGlow: mat('#4ff0da', 0, 0.3, 0, 0.9), warmGlow: mat('#ffd39a', 0, 0.4, 0, 0.8), whiteGlow: mat('#fff4e2', 0, 0.4, 0, 0.75), pinkGlow: mat('#ff5fae', 0, 0.4, 0, 0.8), violetGlow: mat('#9a6bff', 0, 0.4, 0, 0.8), redGlow: mat('#ff4d3d', 0, 0.4, 0, 0.7), blueGlow: mat('#5aa8ff', 0, 0.4, 0, 0.8),
  leather: mat('#6b3d27', ID.LEATHER, 0.45), leatherNavy: mat('#1f355f', ID.LEATHER, 0.42), leatherCream: mat('#e2d5bf', ID.LEATHER, 0.5), leatherRed: mat('#8a2434', ID.LEATHER, 0.45), linen: mat('#f0ece4', ID.FABRIC, 0.95), teal2: mat('#2b7f83', ID.FABRIC, 0.95), blush: mat('#d98f86', ID.FABRIC, 0.95), mustard: mat('#c98f2d', ID.FABRIC, 0.95),
  leaf: mat('#3f8a45', ID.LEAF, 0.6), leafDark: mat('#26633a', ID.LEAF, 0.6), leafLime: mat('#76ab3f', ID.LEAF, 0.6), soil: mat('#3a2a20', 0, 1), grass: mat('#4b8a3d', ID.LEAF, 0.95), water: mat('#1f8fa8', ID.WATER, 0.05), glass: mat('#9fd6dc', ID.GLASS, 0.05), glassDark: mat('#35506b', ID.GLASS, 0.05), rubber: mat('#22252b', 0, 0.9), paper: mat('#ece0c4', 0, 0.9), terracotta: mat('#b8643f', 0, 0.8), porcelain: mat('#f3efe7', 0, 0.12), jade: mat('#4fae85', ID.GEM, 0.15), ruby: mat('#d2243f', ID.GEM, 0.08), sapphire: mat('#2f63e0', ID.GEM, 0.08), amethyst: mat('#8b4fe0', ID.GEM, 0.08), bronze: mat('#8f6237', ID.BRUSHED, 0.4, 1), iron: mat('#4a4d54', ID.CONCRETE, 0.55, 0.8),
};
export const tint = (m, c, o = {}) => ({ ...m, c: typeof c === 'string' ? hex(c) : c, ...o });
const PI2 = Math.PI * 2;
/** Roundness for phones: fewer sides on curves and no hairline bevels. 1 and 0 = the full PC models. */
const DT = { k: 1, bevel: 0 };
export const coarse = () => DT.k < 1;
export const detail = () => DT.k;
export const setDetail = (k = 1, bevel = 0) => { DT.k = k; DT.bevel = bevel; };
const cutSeg = (n, min) => DT.k === 1 || n <= min ? n : Math.max(min, Math.round(n * DT.k / 2) * 2);
export class Geo {
  constructor() { this.n = 0; this.cap = 2048; this.buf = new ArrayBuffer(this.cap * 32); this.f = new Float32Array(this.buf); this.u = new Uint8Array(this.buf); this.s = new Int8Array(this.buf); this.idx = []; this.stack = []; this.m = null; this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; }
  grow() { this.cap *= 2; const b = new ArrayBuffer(this.cap * 32); new Uint8Array(b).set(this.u); this.buf = b; this.f = new Float32Array(b); this.u = new Uint8Array(b); this.s = new Int8Array(b); }
  /** Run fn with a local transform: position, yaw, uniform or per-axis scale, pitch, roll */
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) {
    const old = this.m, S = Array.isArray(s) ? s : [s, s, s]; const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    const a = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx]; // columns
    const L = [a[0] * S[0], a[1] * S[0], a[2] * S[0], a[3] * S[1], a[4] * S[1], a[5] * S[1], a[6] * S[2], a[7] * S[2], a[8] * S[2], x, y, z];
    if (old) { const o = old, r = new Array(12); for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) r[c * 3 + k] = o[k] * L[c * 3] + o[3 + k] * L[c * 3 + 1] + o[6 + k] * L[c * 3 + 2] + (c === 3 ? o[9 + k] : 0); this.m = r; } else this.m = L;
    fn(this); this.m = old; return this;
  }
  v(x, y, z, nx, ny, nz, mt, u = 0, w = 0, ao = 255) {
    if (this.n >= this.cap) this.grow(); const m = this.m;
    if (m) { const X = m[0] * x + m[3] * y + m[6] * z + m[9], Y = m[1] * x + m[4] * y + m[7] * z + m[10], Z = m[2] * x + m[5] * y + m[8] * z + m[11];
      const lx = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], ly = m[3] * m[3] + m[4] * m[4] + m[5] * m[5], lz = m[6] * m[6] + m[7] * m[7] + m[8] * m[8]; const a = nx / lx, b = ny / ly, c = nz / lz;
      nx = m[0] * a + m[3] * b + m[6] * c; ny = m[1] * a + m[4] * b + m[7] * c; nz = m[2] * a + m[5] * b + m[8] * c; x = X; y = Y; z = Z; }
    const l = 127 / (Math.hypot(nx, ny, nz) || 1), i = this.n++, o = i * 8, b = i * 32;
    this.f[o] = x; this.f[o + 1] = y; this.f[o + 2] = z; this.s[b + 12] = nx * l; this.s[b + 13] = ny * l; this.s[b + 14] = nz * l;
    this.u[b + 16] = mt.c[0]; this.u[b + 17] = mt.c[1]; this.u[b + 18] = mt.c[2]; this.u[b + 19] = mt.e; this.u[b + 20] = mt.id; this.u[b + 21] = mt.r; this.u[b + 22] = mt.m; this.u[b + 23] = ao; this.f[o + 6] = u; this.f[o + 7] = w;
    if (x < this.min[0]) this.min[0] = x; if (y < this.min[1]) this.min[1] = y; if (z < this.min[2]) this.min[2] = z; if (x > this.max[0]) this.max[0] = x; if (y > this.max[1]) this.max[1] = y; if (z > this.max[2]) this.max[2] = z;
    return i;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  /** Quad from 4 points counter-clockwise; uv rect [u0,v0,u1,v1] with v0 at the first edge */
  quad(a, b, c, d, mt, uv, ao) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const U = uv || [0, 0, 1, 1];
    const i = this.v(...a, nx, ny, nz, mt, U[0], U[1], ao ? ao[0] : 255); this.v(...b, nx, ny, nz, mt, U[2], U[1], ao ? ao[1] : 255); this.v(...c, nx, ny, nz, mt, U[2], U[3], ao ? ao[2] : 255); this.v(...d, nx, ny, nz, mt, U[0], U[3], ao ? ao[3] : 255);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  /** Axis-aligned box by centre-bottom. b = bevel radius. skip: string of faces to omit (x X y Y z Z; capital = positive side) */
  box(cx, y, cz, w, h, d, mt, b = 0, skip = '') {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = y, y1 = y + h, z0 = cz - d / 2, z1 = cz + d / 2; b = b < DT.bevel ? 0 : Math.min(b, w / 2.01, h / 2.01, d / 2.01);
    const q = (A, B, C, D) => this.quad(A, B, C, D, mt);
    if (!skip.includes('Z')) q([x0 + b, y0 + b, z1], [x1 - b, y0 + b, z1], [x1 - b, y1 - b, z1], [x0 + b, y1 - b, z1]);
    if (!skip.includes('z')) q([x1 - b, y0 + b, z0], [x0 + b, y0 + b, z0], [x0 + b, y1 - b, z0], [x1 - b, y1 - b, z0]);
    if (!skip.includes('X')) q([x1, y0 + b, z1 - b], [x1, y0 + b, z0 + b], [x1, y1 - b, z0 + b], [x1, y1 - b, z1 - b]);
    if (!skip.includes('x')) q([x0, y0 + b, z0 + b], [x0, y0 + b, z1 - b], [x0, y1 - b, z1 - b], [x0, y1 - b, z0 + b]);
    if (!skip.includes('Y')) q([x0 + b, y1, z1 - b], [x1 - b, y1, z1 - b], [x1 - b, y1, z0 + b], [x0 + b, y1, z0 + b]);
    if (!skip.includes('y')) q([x0 + b, y0, z0 + b], [x1 - b, y0, z0 + b], [x1 - b, y0, z1 - b], [x0 + b, y0, z1 - b]);
    if (b > 0) {
      const P = (sx, sy, sz, ax) => [sx > 0 ? x1 - (ax === 0 ? 0 : b) : x0 + (ax === 0 ? 0 : b), sy > 0 ? y1 - (ax === 1 ? 0 : b) : y0 + (ax === 1 ? 0 : b), sz > 0 ? z1 - (ax === 2 ? 0 : b) : z0 + (ax === 2 ? 0 : b)];
      const N = (ax, s) => { const n = [0, 0, 0]; n[ax] = s; return n; }; const S3 = [-1, 1];
      const e = (a, na, b2, nb, c, nc, d2, nd) => { const i = this.v(...a, ...na, mt); this.v(...b2, ...nb, mt); this.v(...c, ...nc, mt); this.v(...d2, ...nd, mt); this.wind(i, i + 1, i + 2, na, nc); this.wind(i, i + 2, i + 3, na, nc); };
      for (const s of S3) for (const t of S3) {
        e(P(-1, s, t, 1), N(1, s), P(1, s, t, 1), N(1, s), P(1, s, t, 2), N(2, t), P(-1, s, t, 2), N(2, t));
        e(P(s, -1, t, 0), N(0, s), P(s, 1, t, 0), N(0, s), P(s, 1, t, 2), N(2, t), P(s, -1, t, 2), N(2, t));
        e(P(s, t, -1, 0), N(0, s), P(s, t, 1, 0), N(0, s), P(s, t, 1, 1), N(1, t), P(s, t, -1, 1), N(1, t));
        for (const r of S3) { const i = this.v(...P(s, t, r, 0), s, 0, 0, mt); this.v(...P(s, t, r, 1), 0, t, 0, mt); this.v(...P(s, t, r, 2), 0, 0, r, mt); this.wind(i, i + 1, i + 2, [s, t, r], [s, t, r]); }
      }
    }
    return this;
  }
  /** add a triangle with winding that agrees with the given normals (in local space, checks the transformed result) */
  wind(a, b, c) {
    const f = this.f, s = this.s, g = (i, k) => f[i * 8 + k]; const ux = g(b, 0) - g(a, 0), uy = g(b, 1) - g(a, 1), uz = g(b, 2) - g(a, 2), vx = g(c, 0) - g(a, 0), vy = g(c, 1) - g(a, 1), vz = g(c, 2) - g(a, 2);
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let d = 0; for (const i of [a, b, c]) d += nx * s[i * 32 + 12] + ny * s[i * 32 + 13] + nz * s[i * 32 + 14];
    if (d >= 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
  /** Surface of revolution around Y. profile: [[r,y],...] bottom to top. sharp corners by repeating a point. */
  lathe(profile, seg, mt, arc = PI2, uv = 1) {
    seg = cutSeg(seg, 8);     const n = profile.length, base = this.n, N = [];
    for (let i = 0; i < n; i++) { const a = profile[Math.max(0, i - 1)], b = profile[Math.min(n - 1, i + 1)], p = profile[i]; let dx = b[0] - a[0], dy = b[1] - a[1]; const pv = profile[i - 1], nx = profile[i + 1];
      if (nx && nx[0] === p[0] && nx[1] === p[1] && pv) { dx = p[0] - pv[0]; dy = p[1] - pv[1]; } else if (pv && pv[0] === p[0] && pv[1] === p[1] && nx) { dx = nx[0] - p[0]; dy = nx[1] - p[1]; } N.push([dy, -dx]); }
    for (let j = 0; j <= seg; j++) { const t = j / seg * arc, c = Math.cos(t), s = Math.sin(t); for (let i = 0; i < n; i++) this.v(profile[i][0] * c, profile[i][1], profile[i][0] * s, N[i][0] * c, N[i][1], N[i][0] * s, mt, j / seg * uv, i / (n - 1)); }
    for (let j = 0; j < seg; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * n + i, b = a + n; this.idx.push(a, a + 1, b, b, a + 1, b + 1); }
    return this;
  }
  cyl(x, y, z, r, h, seg, mt, r2 = r, b = 0) { const p = b ? [[0, 0], [0, 0], [r - b, 0], [r, b], [r2, h - b], [r2 - b, h], [0, h], [0, h]] : [[0, 0], [r, 0], [r, 0], [r2, h], [r2, h], [0, h]]; return this.at(x, y, z, 0, (g) => g.lathe(p, seg, mt)); }
  /** Cushion: a box with round, slightly puffed sides and a seam. Placed like box() */
  soft(cx, y, cz, w, h, d, mt, e = 0.36) { const n = cutSeg(20, 12), k = DT.k < 1 ? 6 : 8, b = this.n, P = (v, q) => Math.sign(v) * Math.abs(v) ** q; for (let j = 0; j <= k; j++) { const f = -Math.PI / 2 + j / k * Math.PI, c = Math.cos(f), s = Math.sin(f); for (let i = 0; i <= n; i++) { const a = i / n * PI2, X = P(c, 0.55) * P(Math.cos(a), e), Z = P(c, 0.55) * P(Math.sin(a), e), Y = P(s, 0.62); this.v(cx + X * w / 2, y + h / 2 + Y * h / 2 * (1 + 0.10 * (1 - X * X) * (1 - Z * Z)), cz + Z * d / 2, P(c, 1.35) * P(Math.cos(a), 1.5) / w, P(s, 1.2) / h, P(c, 1.35) * P(Math.sin(a), 1.5) / d, mt, 0, 0, Math.abs(s) < 0.05 ? 165 : 255); } } for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; this.idx.push(a, c, a + 1, a + 1, c, c + 1); } return this; }
  /** A ball of leaves: dark inside, hundreds of small leaves that follow the round shape */
  leafy(x, y, z, rx, ry, rz, mt) { const R = Math.max(rx, rz), c = mt.c, dk = { ...mt, c: c.map((v) => v * 0.50) }; this.at(x, y, z, 0, (g) => { const p = []; for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI; p.push([Math.max(0, Math.cos(a)), Math.sin(a)]); } g.lathe(p, 9, dk); }, [rx * 0.86, ry * 0.86, rz * 0.86]); const n = Math.round((34 + 120 * Math.min(1, R * 1.1)) * (DT.k < 1 ? DT.k * 0.50 : 0.85)), L = (0.055 + 0.20 * R ** 0.8) * (DT.k < 1 ? 1.50 : 1.06); for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - h * h), a = i * 2.39996 + x * 7, r1 = (Math.sin(i * 91.7 + z * 13) * 43758.5) % 1, r2 = (Math.sin(i * 47.3 + x * 17) * 24634.6) % 1, D = [Math.cos(a) * q, h, Math.sin(a) * q], f = 0.84 + Math.abs(r1) * 0.16, B = [x + D[0] * rx * f, y + D[1] * ry * f, z + D[2] * rz * f]; let T = [-Math.sin(a) * r1 * 1.4 + D[0] * 0.35, -0.55 + r2 * 0.7 + D[1] * 0.25, Math.cos(a) * r1 * 1.4 + D[2] * 0.35]; const t = T[0] * D[0] + T[1] * D[1] + T[2] * D[2]; T = T.map((v, k) => v - D[k] * t * 0.55); const l = Math.hypot(...T) || 1; T = T.map((v) => v / l); const S = [D[1] * T[2] - D[2] * T[1], D[2] * T[0] - D[0] * T[2], D[0] * T[1] - D[1] * T[0]], w = L * 0.34, s = 0.80 + Math.abs(r2) * 0.28 + D[1] * 0.16, m = { ...mt, c: c.map((v, k) => Math.max(0, Math.min(255, v * s + (k === 0 ? 10 * Math.abs(r1) : 0)))) }, N = (k) => [D[0] + S[0] * k, D[1] + 0.25 + S[1] * k, D[2] + S[2] * k], o = L * 0.16; const A = this.v(...B, ...N(0), m, 0, 0, 170), C = this.v(...B.map((v, k) => v + T[k] * L * 0.45 + S[k] * w + D[k] * o), ...N(0.45), m), E = this.v(...B.map((v, k) => v + T[k] * L), ...N(0), m), F = this.v(...B.map((v, k) => v + T[k] * L * 0.45 - S[k] * w + D[k] * o), ...N(-0.45), m); this.wind(A, C, E); this.wind(A, E, F); } return this; }
  sphere(x, y, z, rx, ry, rz, mt, seg = 16, rings = 10) { if (mt.id === ID.LEAF && Math.max(rx, rz) >= 0.11 && Math.min(rx, ry, rz) >= 0.055) return this.leafy(x, y, z, rx, ry, rz, mt); const p = []; for (let i = 0; i <= rings; i++) { const a = -Math.PI / 2 + i / rings * Math.PI; p.push([Math.max(0, Math.cos(a)), Math.sin(a)]); } return this.at(x, y, z, 0, (g) => g.lathe(p, seg, mt), [rx, ry, rz]); }
  /** Torus lying flat (axis Y) */
  torus(x, y, z, R, r, mt, seg = 32, sides = 10, arc = PI2, rx = 0, rz = 0, ry = 0) {
    seg = cutSeg(seg, 12); sides = cutSeg(sides, 5);
    return this.at(x, y, z, ry, (g) => { const b = g.n; for (let j = 0; j <= seg; j++) { const t = j / seg * arc, c = Math.cos(t), s = Math.sin(t); for (let i = 0; i <= sides; i++) { const a = i / sides * PI2, k = R + r * Math.cos(a); g.v(k * c, r * Math.sin(a), k * s, Math.cos(a) * c, Math.sin(a), Math.cos(a) * s, mt, j / seg, i / sides); } }
      const n = sides + 1; for (let j = 0; j < seg; j++) for (let i = 0; i < sides; i++) { const a = b + j * n + i, d = a + n; g.idx.push(a, a + 1, d, d, a + 1, d + 1); } }, 1, rx, rz);
  }
  /** Tube along points; r number or function(t) */
  tube(pts, r, sides, mt, caps = true) {
    sides = cutSeg(sides, 5);
    const n = pts.length, b = this.n; let up = [0, 1, 0]; const R = typeof r === 'function' ? r : () => r;
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)]; let d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map((v) => v / l); if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95) up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const sl = Math.hypot(...s) || 1; s = s.map((v) => v / sl); const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]; up = t; const rr = R(i / (n - 1));
      for (let k = 0; k <= sides; k++) { const q = k / sides * PI2, x = Math.cos(q), y = Math.sin(q), nx = s[0] * x + t[0] * y, ny = s[1] * x + t[1] * y, nz = s[2] * x + t[2] * y; this.v(pts[i][0] + nx * rr, pts[i][1] + ny * rr, pts[i][2] + nz * rr, nx, ny, nz, mt, k / sides, i / (n - 1)); } }
    const m = sides + 1; for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const a = b + i * m + k, c = a + m; this.wind(a, a + 1, c + 1); this.wind(a, c + 1, c); }
    if (caps) for (const e of [0, n - 1]) { const o = pts[e], q = pts[e ? e - 1 : 1], d = [o[0] - q[0], o[1] - q[1], o[2] - q[2]], ci = this.v(...o, ...d, mt); const st = this.n; for (let k = 0; k <= sides; k++) { const j = b + e * m + k, f = this.f; const keep = this.m; this.m = null; this.v(f[j * 8], f[j * 8 + 1], f[j * 8 + 2], this.s[ci * 32 + 12], this.s[ci * 32 + 13], this.s[ci * 32 + 14], mt); this.m = keep; } for (let k = 0; k < sides; k++) this.wind(ci, st + k, st + k + 1); }
    return this;
  }
  /** Extrude a convex-ish polygon [[x,y],...] (CCW) along Z, centred; with bevel edge */
  extrude(poly, d, mt, b = 0, edge = mt) {
    const n = poly.length, z = d / 2; let cx = 0, cy = 0; for (const p of poly) { cx += p[0] / n; cy += p[1] / n; }
    const ins = b ? poly.map((p, i) => { const a = poly[(i + n - 1) % n], c = poly[(i + 1) % n]; let e1 = [p[0] - a[0], p[1] - a[1]], e2 = [c[0] - p[0], c[1] - p[1]]; const l1 = Math.hypot(...e1) || 1, l2 = Math.hypot(...e2) || 1; const nx = -(e1[1] / l1 + e2[1] / l2), ny = e1[0] / l1 + e2[0] / l2, l = Math.hypot(nx, ny) || 1; return [p[0] + nx / l * b, p[1] + ny / l * b]; }) : poly;
    for (const s of [1, -1]) { const c = this.v(cx, cy, s * z, 0, 0, s, mt, 0.5, 0.5), st = this.n; for (const p of ins) this.v(p[0], p[1], s * z, 0, 0, s, mt, p[0], p[1]); for (let i = 0; i < n; i++) this.wind(c, st + i, st + (i + 1) % n); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = poly[i], c = poly[j], nx = c[1] - a[1], ny = a[0] - c[0]; const zz = b ? z - b : z; let k = this.v(a[0], a[1], -zz, nx, ny, 0, edge); this.v(c[0], c[1], -zz, nx, ny, 0, edge); this.v(c[0], c[1], zz, nx, ny, 0, edge); this.v(a[0], a[1], zz, nx, ny, 0, edge); this.wind(k, k + 1, k + 2); this.wind(k, k + 2, k + 3);
      if (b) for (const s of [1, -1]) { const A = ins[i], C = ins[j], l = Math.hypot(nx, ny) || 1; k = this.v(a[0], a[1], s * zz, nx / l, ny / l, s, edge); this.v(c[0], c[1], s * zz, nx / l, ny / l, s, edge); this.v(C[0], C[1], s * z, nx / l, ny / l, s, edge); this.v(A[0], A[1], s * z, nx / l, ny / l, s, edge); this.wind(k, k + 1, k + 2); this.wind(k, k + 2, k + 3); } }
    return this;
  }
  /** Append another geometry (e.g. a loaded pack model) through the current transform */
  add(g, over) { const b = this.n, f = g.f, s = g.s, u = g.u; for (let i = 0; i < g.n; i++) { const o = i * 8, q = i * 32; this.v(f[o], f[o + 1], f[o + 2], s[q + 12], s[q + 13], s[q + 14], over || { c: [u[q + 16], u[q + 17], u[q + 18]], e: u[q + 19], id: u[q + 20], r: u[q + 21], m: u[q + 22] }, f[o + 6], f[o + 7], u[q + 23]); } for (const k of g.idx) this.idx.push(b + k); return this; }
}

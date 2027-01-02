// Shared with LAZY LAKE (same rig + procedural animation). Hero rig: 18-bone skeleton from Hero.gltf.json, forward kinematics and blended procedural animation.
// Conventions (model space): Y up, character faces -Z, right hand on +X.
// Rotation signs: +X on a limb swings it forward; -X on a shin bends the knee; +X on a forearm bends the elbow;
// -X on hips/spine leans the body forward; Z on an upper arm raises it sideways (L negative, R positive).
const NB = 18;
const KEYS = ['hipsX', 'hipsY', 'hipsZ', 'hipsTy', 'spineX', 'spineY', 'chestX', 'chestY', 'chestZ', 'neckX', 'headX', 'headY', 'headZ',
  'uaLX', 'uaLY', 'uaLZ', 'faLX', 'hLX', 'hLZ', 'uaRX', 'uaRY', 'uaRZ', 'faRX', 'hRX', 'hRZ',
  'thLX', 'thLZ', 'shLX', 'ftLX', 'thRX', 'thRZ', 'shRX', 'ftRX'];

function rotM(o, x, y, z) { // R = Ry * Rx * Rz, written into the upper 3x3 of a column-major 4x4
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  // Rx*Rz
  const a00 = cz, a01 = -sz, a02 = 0, a10 = cx * sz, a11 = cx * cz, a12 = -sx, a20 = sx * sz, a21 = sx * cz, a22 = cx;
  // Ry * (Rx*Rz)
  const r00 = cy * a00 + sy * a20, r01 = cy * a01 + sy * a21, r02 = cy * a02 + sy * a22;
  const r10 = a10, r11 = a11, r12 = a12;
  const r20 = -sy * a00 + cy * a20, r21 = -sy * a01 + cy * a21, r22 = -sy * a02 + cy * a22;
  o[0] = r00; o[1] = r10; o[2] = r20; o[3] = 0; o[4] = r01; o[5] = r11; o[6] = r21; o[7] = 0; o[8] = r02; o[9] = r12; o[10] = r22; o[11] = 0;
  return o;
}
function mul(o, a, b) { // o = a * b (column-major)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
// ---- gesture library: each returns target angles (or '+key' additive offsets). t = seconds, p = 0..1 progress,
// a = personality amplitude, sit = seated, sd = per-character seed (so crowds never move in sync).
const S = Math.sin, bump = (p, a = .15, b = .85) => Math.max(0, Math.min(1, p / a, (1 - p) / (1 - b)));
export const GESTURES = {
  wave: (t, p, a) => ({ uaRX: .35, uaRZ: 2.35 + S(t * 11) * .28 * a, faRX: .55 + S(t * 11 + 1) * .2, headZ: -.08, headX: .05 }),
  talk: (t, p, a, sit, sd) => ({ uaRX: .45 + S(t * 3.1 + sd) * .25 * a, uaRZ: .2 + S(t * 2.3) * .1 * a, faRX: 1.1 + S(t * 4.3 + sd) * .35 * a, hRX: -.3,
    uaLX: .3 + S(t * 2.7 + 2 + sd) * .2 * a, uaLZ: -.15, faLX: .9 + S(t * 3.9 + 1) * .3 * a, '+headX': S(t * 5.2 + sd) * .05, '+headY': S(t * 1.3 + sd) * .12, '+chestY': S(t * 1.7) * .1 * a }),
  point: (t, p, a) => ({ uaRX: 1.5, uaRZ: .12, faRX: .08, hRX: .1, '+chestY': .18, '+headX': .05 }),
  present: (t, p, a) => ({ uaLX: 1.05, uaLZ: -.75, faLX: .35, hLZ: -.5, uaRX: 1.05, uaRZ: .75, faRX: .35, hRZ: .5, '+chestX': .1, '+headX': .08 }),
  announce: (t, p, a) => ({ uaRX: 2.3 + S(t * 2) * .1, uaRZ: .45, faRX: .25, hRX: -.3, uaLX: .7, uaLZ: -.35, faLX: 1.2, '+chestX': .12, '+headX': .12 }),
  gavel: (t, p) => { const up = p < .45 ? p / .45 : Math.max(0, 1 - (p - .45) / .12); return { uaRX: .7 + up * 1.4, uaRZ: .15, faRX: 1.3 - up * .6, '+chestX': -.08 * (1 - up), '+headX': -.12 }; },
  clap: (t, p, a, sit, sd) => { const k = S(t * 15 + sd) * .5 + .5; return { uaLX: .95, uaRX: .95, uaLZ: .32 + k * .14, uaRZ: -.32 - k * .14, faLX: 1.25, faRX: 1.25, hLZ: .4, hRZ: -.4, '+headX': .06 }; },
  cheer: (t, p, a, sit, sd) => ({ uaLX: 2.65, uaRX: 2.65, uaLZ: -.4 + S(t * 9 + sd) * .2 * a, uaRZ: .4 - S(t * 9 + sd) * .2 * a, faLX: .25, faRX: .25, '+headX': .2, '+chestX': .12, ...(sit ? {} : { '+hipsTy': Math.abs(S(t * 8.5)) * .05 * a }) }),
  sad: (t, p) => ({ headX: -.5, '+spineX': -.12, '+chestX': -.1, uaLZ: .05, uaRZ: -.05, uaLX: .12, uaRX: .12, faLX: .3, faRX: .3, '+headY': S(t * 1.5) * .15 }),
  facepalm: (t, p) => ({ uaRX: 1.35, uaRZ: -.15, faRX: 2.35, hRX: -.4, headX: -.35, '+spineX': -.08 }),
  surprised: (t, p, a) => ({ '+chestX': .16 * a, headX: .14, uaLX: .9, uaLZ: -.55, faLX: 1.7, uaRX: .9, uaRZ: .55, faRX: 1.7, '+hipsTy': sitFree(p) }),
  hesitate: (t, p) => { const r = p < .35 ? p / .35 : p < .7 ? 1 : Math.max(0, 1 - (p - .7) / .3); return { uaRX: .35 + r * 1.0 + S(t * 13) * .04 * r, uaRZ: .1, faRX: .9, headX: -.05, '+headZ': .1 * r, '+chestY': -.08 * r }; },
  bid: (t, p) => ({ uaRX: 2.75, uaRZ: .18, faRX: .3, hRX: -.2, '+chestY': .08, '+headX': .08 }),
  raiseHand: (t, p) => ({ uaRX: 2.9, uaRZ: .1, faRX: .15, hRX: -.3, '+headX': .06 }),
  reach: (t, p) => { const b = bump(p, .35, .6); return { uaRX: 1.15 * b, uaRZ: .08, faRX: .3 + .45 * (1 - b), hRX: -.15 * b, '+chestY': .16 * b, '+spineX': -.07 * b, '+headX': -.05 * b }; },
  press: (t, p) => { const b = bump(p, .3, .55); return { uaRX: 1.35 * b, uaRZ: -.02, faRX: .12 + .75 * (1 - b), hRX: -.55 * b, '+chestY': .2 * b, '+headX': -.04 * b }; },
  push: (t, p) => { const b = bump(p, .28, .6); return { uaLX: 1.3 * b, uaRX: 1.3 * b, uaLZ: .1, uaRZ: -.1, faLX: .3 + .8 * (1 - b), faRX: .3 + .8 * (1 - b), hLZ: 0, hRX: -.6 * b, hLX: -.6 * b, '+spineX': -.16 * b, '+chestX': -.06 * b, '+headX': .1 * b }; },
  // stances worn while standing still, and moves from the Emote & Animation Studio
  i_proud: (t, p, a, sit, sd) => ({ uaLX: .12, uaRX: .12, uaLY: -1.15, uaRY: 1.15, uaLZ: -.62, uaRZ: .62, faLX: 1.25, faRX: 1.25, '+chestX': .10, '+headX': .05, '+chestY': S(t * .5 + sd) * .06 }),
  i_folded: (t, p, a, sit, sd) => ({ uaLX: .62, uaRX: .56, uaLY: -.95, uaRY: .95, uaLZ: -.05, uaRZ: .05, faLX: 1.62, faRX: 1.70, '+chestX': .05, '+headZ': S(t * .6 + sd) * .05 }),
  i_behind: (t, p, a, sit, sd) => ({ uaLX: -.62, uaRX: -.62, uaLZ: .18, uaRZ: -.18, faLX: .75, faRX: .75, '+chestX': .10, '+headY': S(t * .45 + sd) * .30 }),
  i_bounce: (t, p, a, sit, sd) => { const k = S(t * 4.4 + sd); return { uaLX: .35 + k * .1, uaRX: .35 - k * .1, uaLY: -.3, uaRY: .3, uaLZ: -.12, uaRZ: .12, faLX: 1.5, faRX: 1.5, '+hipsZ': k * .06, '+hipsTy': Math.abs(k) * .022, thLX: Math.max(0, k) * .28, shLX: -Math.max(0, k) * .5, thRX: Math.max(0, -k) * .28, shRX: -Math.max(0, -k) * .5 }; },
  i_float: (t, p, a, sit, sd) => ({ uaLX: .25 + S(t * 1.1) * .06, uaRX: .25 - S(t * 1.1) * .06, uaLZ: -.62, uaRZ: .62, faLX: .35, faRX: .35, thLX: .10, shLX: -.30, thRX: .42, shRX: -.95, '+chestX': .06, '+headX': .06 }),
  curtsy: (t, p) => { const b = bump(p, .35, .7); return { uaLX: .25 * b, uaRX: .25 * b, uaLZ: -.75 * b, uaRZ: .75 * b, faLX: .3 * b, faRX: .3 * b, '+spineX': -.22 * b, '+headX': -.2 * b, '+hipsTy': -.075 * b, thLX: .75 * b, shLX: -1.1 * b, thRX: -.15 * b, shRX: -.75 * b }; },
  blow: (t, p) => { const k = Math.min(1, p / .35), o = p > .45 ? Math.min(1, (p - .45) / .25) : 0; return { uaRX: 1.05 * k + .35 * o, uaRY: .75 * k * (1 - o), uaRZ: .1, faRX: 2.25 * k * (1 - o) + .25 * o, hRX: -.4 * o, '+headX': .08 * k, '+chestY': .12 * o }; },
  fistup: (t, p) => { const b = bump(p, .25, .75), k = S(t * 9) * .05; return { uaRX: 2.95 * b, uaRZ: .12, faRX: .15 + k, uaLX: .2, faLX: 1.6 * b, uaLZ: -.4 * b, '+headX': .14 * b, '+chestX': .10 * b, '+hipsTy': Math.max(0, S(t * 9)) * .02 }; },
  highfive: (t, p) => { const b = bump(p, .3, .62); return { uaRX: 2.35 * b, uaRZ: .05, faRX: .55 * (1 - b) + .22, hRX: -.35 * b, '+chestY': .24 * b, '+spineX': -.05 * b }; },
  meditate: (t, p, a, sit) => ({ uaLX: .55, uaRX: .55, uaLZ: -.42, uaRZ: .42, faLX: 1.0, faRX: 1.0, '+headX': -.08, '+chestX': .04 + S(t * 1.2) * .02, ...(sit ? {} : { hipsTy: -.36, thLX: 1.55, thRX: 1.55, thLZ: -.75, thRZ: .75, shLX: -2.25, shRX: -2.25 }) }),
  facepalm: (t, p) => { const b = bump(p, .25, .8); return { uaRX: 1.55 * b, uaRY: .70 * b, uaRZ: .05, faRX: 2.15 * b, '+headX': -.34 * b, '+headY': S(t * 5) * .10 * b, '+chestX': -.08 * b }; },
  comehere: (t, p) => ({ uaRX: 1.45, uaRZ: .10, faRX: .65 + Math.max(0, S(t * 6)) * 1.1, hRX: .3, '+chestY': -.08, '+headX': .04 }),
  shh: (t, p) => ({ uaRX: 1.10, uaRY: .72, uaRZ: .05, faRX: 2.20, hRX: .1, '+headX': -.05, '+chestX': -.08, uaLX: .3, uaLZ: -.25, faLX: .9 }),
  d_wave: (t, p, a, sit, sd) => { const k = (f) => S(t * 5.2 - f); return { uaLZ: -1.45 + k(0) * .28, uaRZ: 1.45 + k(2.6) * .28, uaLX: .1, uaRX: .1, faLX: .35 + k(.8) * .45, faRX: .35 + k(1.8) * .45, '+chestZ': k(1.3) * .12, '+headZ': k(1.3) * -.12, ...(sit ? {} : { '+hipsZ': k(1.6) * .09, thLX: .12, thRX: .12, shLX: -.24, shRX: -.24 }) }; },
  d_robot: (t, p, a, sit, sd) => { const st = Math.floor(t * 3.2), h = (n) => ((S((st + n) * 12.9898) * 43758.5) % 1 + 1) % 1, e = Math.min(1, (t * 3.2 % 1) * 5), m = (n, l, q) => { const x = l + h(n) * q, y = l + (((S((st - 1 + n) * 12.9898) * 43758.5) % 1 + 1) % 1) * q; return y + (x - y) * e; }; return { uaLX: m(1, .1, 1.3), uaRX: m(2, .1, 1.3), uaLZ: -.15, uaRZ: .15, faLX: m(3, .4, 1.2), faRX: m(4, .4, 1.2), chestY: m(5, -.4, .8), headY: m(6, -.5, 1.0), ...(sit ? {} : { thLX: .1, thRX: .1, shLX: -.2, shRX: -.2 }) }; },
  d_hop: (t, p, a, sit) => { const k = t * 6.4, u = Math.abs(S(k)), s = S(k * .5) > 0 ? 1 : 0; return { uaLX: 2.5 - u * .7, uaRX: 2.5 - u * .7, uaLZ: -.3, uaRZ: .3, faLX: .7, faRX: .7, '+chestY': S(k * .5) * .18, ...(sit ? {} : { '+hipsTy': u * .10 - .03, thLX: s * u * .95 + .1, shLX: -s * u * 1.4 - .2, thRX: (1 - s) * u * .95 + .1, shRX: -(1 - s) * u * 1.4 - .2 }) }; },
  d_glide: (t, p, a, sit) => { const k = S(t * 4), q = Math.cos(t * 4); return { uaLX: .5 + k * .9, uaRX: .5 - k * .9, uaLZ: -.3, uaRZ: .3, faLX: .9, faRX: .9, '+chestY': k * .28, '+spineX': -.10, '+headY': -k * .28, ...(sit ? {} : { thLX: k * .55, thRX: -k * .55, shLX: -.35 - Math.max(0, -q) * .4, shRX: -.35 - Math.max(0, q) * .4, '+hipsTy': -.03 }) }; },
  d_twirl: (t, p, a, sit) => { const b = S(t * 3.2); return { uaLX: 2.7, uaRX: .5, uaLZ: .18, uaRZ: .95, faLX: .45, faRX: .5, '+chestZ': b * .14, '+headZ': -b * .12, ...(sit ? {} : { '+hipsZ': b * .13, thLX: .15 + Math.max(0, b) * .35, shLX: -.3 - Math.max(0, b) * .5, thRX: .15 + Math.max(0, -b) * .35, shRX: -.3 - Math.max(0, -b) * .5 }) }; },
  // gestures from FRONTIER LIVE
  fe_fest: (t, p, a, sit) => { const k = S(t * 5); return { uaLZ: -1.9 + k * .25, uaRZ: 1.9 - k * .25, faLX: .5, faRX: .5, '+chestY': S(t * 2.5) * .5, '+headZ': k * .1, ...(sit ? {} : { '+hipsY': S(t * 2.5) * .7, '+hipsTy': Math.abs(k) * .05, thLX: .15, shLX: -.3, thRX: .15, shRX: -.3 }) }; },
  fe_gavelup: (t) => { const k = Math.min(1, t * 3); return { uaRX: 2.95 * k, uaRZ: .12, faRX: .12 + S(t * 9) * .06, uaLX: .25, uaLZ: -.4, faLX: 1.5, '+chestX': -.08 * k, '+headX': -.1 * k }; },
  fe_combo: (t, p, a, sit) => { const q = (f) => Math.max(0, S(t * 14 + f)); return { uaLX: .95, uaRX: .95, uaLY: -.35, uaRY: .35, faLX: 1.1 + q(0) * .3, faRX: 1.1 + q(2.1) * .3, '+headX': .16, '+chestX': .10, '+headZ': S(t * 3) * .05, ...(sit ? {} : { thLX: .3, shLX: -.5, thRX: .3, shRX: -.5, '+hipsTy': -.05 }) }; },
  fe_splash: (t, p, a, sit) => { const u = Math.max(0, S(t * 2.8)), c = t % 2.24 > 1.12 ? 1 : 0; return { uaLX: .9 + u * 1.7, uaRX: .9 + u * 1.7, faLX: 1.6 - u * 1.2, faRX: 1.6 - u * 1.2, uaLZ: -.2 - u * .7, uaRZ: .2 + u * .7, ...(sit ? {} : { '+hipsTy': u * .16 - .08, thLX: 1.2 * u + .3 * c, thRX: 1.2 * u + .3 * c, shLX: -1.7 * u - .5 * c, shRX: -1.7 * u - .5 * c }) }; },
  fe_runway: (t, p, a, sit) => { const k = S(t * 1.5); return { uaRZ: .75, uaRX: .12, faRX: 1.85, uaLX: .1 + k * .15, uaLZ: -.12, '+chestY': k * .55, '+headY': k * .5, '+headX': -.12, '+hipsZ': .09, ...(sit ? {} : { '+hipsY': k * .25, thLX: .05, thRX: .22, shRX: -.42 }) }; },
  fe_vanish: (t, p, a, sit) => { const k = Math.min(1, t * 1.6) * Math.min(1, Math.max(0, 4.2 - t) * 1.6), d = Math.max(0, S((t - 1.6) * 2)); return { '+spineX': .55 * k, '+headX': .3 * k, uaRX: .5 * k, uaRZ: .3 + .9 * k, faRX: 1.2 * k, uaLX: -.5 * k, uaLZ: -.5 * k, ...(sit ? {} : { '+hipsTy': -.18 * d * k, thLX: .5 * d * k, shLX: -.9 * d * k, thRX: .1, shRX: -.3 * k }) }; },
  fe_parade: (t, p, a, sit) => { const k = S(t * 6), u = Math.max(0, k), v = Math.max(0, -k); return { uaLX: v * 1.3 - .2, uaRX: u * 1.3 - .2, faLX: .4 + v * .8, faRX: .4 + u * .8, '+headX': -.1, ...(sit ? {} : { thLX: u * 1.25, shLX: -u * 1.35, thRX: v * 1.25, shRX: -v * 1.35, '+hipsTy': .02 }) }; },
  fe_victory: (t, p, a, sit) => { const k = Math.min(1, t * 2.6), b = S(t * 8) * .06; return { uaLX: 2.2 * k, uaRX: 2.2 * k, uaLZ: -.55, uaRZ: .55, faLX: 1.15 * k + b, faRX: 1.15 * k - b, '+chestX': -.2 * k, '+headX': -.28 * k, ...(sit ? {} : { thLX: .22, shLX: -.36, thRX: .22, shRX: -.36, thLZ: -.14, thRZ: .14, '+hipsTy': -.04 }) }; },
  fe_duelwin: (t, p, a, sit) => { const k = Math.min(1, t * 2.4), b = Math.max(0, Math.min(1, (t - 1.7) * 2)) * Math.max(0, Math.min(1, (4.0 - t) * 2)); return { uaRX: 1.9 * k * (1 - b), uaRY: .5, faRX: 1.3 * k, uaLX: .3, uaLZ: -.3, faLX: 1.6 * b + .3, '+spineX': .42 * b, '+headX': .2 * b, ...(sit ? {} : { thRX: -.1 * b, thLX: .12, shLX: -.2 }) }; },
  fe_hug: (t) => { const k = Math.min(1, t * 2), c = Math.max(0, S((t - 1.2) * 1.9)); return { uaLX: 1.05 * k, uaRX: 1.05 * k, uaLZ: (-1.0 + c * .95) * k, uaRZ: (1.0 - c * .95) * k, faLX: .35 + c * .9, faRX: .35 + c * .9, '+chestX': c * .12, '+headZ': c * .16 }; },
  fe_chef: (t) => { const k = Math.min(1, t * 2.6), o = Math.max(0, Math.min(1, (t - 1.3) * 3)); return { uaRX: (1.25 + o * .35) * k, uaRY: .55 - o * .8, uaRZ: .1 + o * .5, faRX: (2.05 - o * 1.35) * k, uaLX: .2, uaLZ: -.55, faLX: 1.7, '+headX': -.08 - o * .12, '+chestX': -o * .1 }; },
  fe_guitar: (t, p, a, sit) => { const k = S(t * 13), s = S(t * 2.2); return { uaRX: .45, uaRY: .5, uaRZ: .15, faRX: 1.35 + k * .22, uaLX: .75 + s * .1, uaLZ: -.75, faLX: 1.5 + s * .25, '+headX': S(t * 6.5) * .22, '+chestZ': s * .16, ...(sit ? {} : { thRX: .45, shRX: -.8, thLX: -.12, shLX: -.12, '+hipsTy': -.06 + S(t * 6.5) * .02, '+hipsZ': s * .07 }) }; },
  fe_globe: (t) => { const k = Math.min(1, t * 1.8), w = t * 1.6; return { uaLX: (1.9 + Math.cos(w) * .5) * k, uaRX: (1.9 + Math.cos(w) * .5) * k, uaLZ: -.35 - S(w) * .35, uaRZ: .35 + S(w) * .35, faLX: .7, faRX: .7, '+headX': -.18 * k, '+chestY': S(w * .5) * .2 }; },
  fe_verdict: (t, p, a, sit) => { const r = Math.min(1, t * 1.3), d = Math.max(0, Math.min(1, (t - 2.1) * 7)); return { uaRX: 2.8 * r - 1.35 * d, uaRZ: .1, faRX: .25, uaLX: .15, uaLZ: -.12, '+chestX': -.12 * r + .22 * d, '+headX': -.14 * r + .2 * d, ...(sit ? {} : { thLX: .04, thRX: .04 }) }; },
  // group moves follow the clock on the wall, so everybody who joins is in step
  g_line: (t0, p, a, sit) => { const t = Date.now() / 1000 % 3600, k = t * 5, b = Math.floor(k / 6.28319) % 4, s = S(k); return { uaLX: b < 2 ? 1.2 + s * .5 : 2.6, uaRX: b < 2 ? 1.2 - s * .5 : 2.6, uaLZ: b === 3 ? -.6 + s * .4 : -.2, uaRZ: b === 3 ? .6 + s * .4 : .2, faLX: b < 2 ? 1.2 : .4, faRX: b < 2 ? 1.2 : .4, '+chestY': b % 2 ? s * .35 : 0, ...(sit ? {} : { thLX: Math.max(0, s) * .7, shLX: -.2 - Math.max(0, s) * .9, thRX: Math.max(0, -s) * .7, shRX: -.2 - Math.max(0, -s) * .9, '+hipsTy': Math.abs(s) * .04 }) }; },
  g_crowd: (t0, p, a, sit) => { const k = Math.max(0, S(Date.now() / 1000 * 2.2)); return { uaLX: 2.9 * k + .2, uaRX: 2.9 * k + .2, uaLZ: -.2, uaRZ: .2, faLX: .3, faRX: .3, '+headX': .12 * k, ...(sit ? {} : { '+hipsTy': k * .05 - (1 - k) * .06, thLX: (1 - k) * .4, thRX: (1 - k) * .4, shLX: -(1 - k) * .8, shRX: -(1 - k) * .8 }) }; },
  g_clap: (t0, p, a, sit) => { const k = Date.now() / 1000 * 4.4, c = Math.abs(S(k)); return { uaLX: 1.05, uaRX: 1.05, uaLY: -.75 + c * .55, uaRY: .75 - c * .55, faLX: 1.05, faRX: 1.05, '+headZ': S(k * .5) * .10, ...(sit ? {} : { '+hipsZ': S(k * .5) * .08, thLX: Math.max(0, S(k * .5)) * .4, shLX: -Math.max(0, S(k * .5)) * .7, thRX: Math.max(0, -S(k * .5)) * .4, shRX: -Math.max(0, -S(k * .5)) * .7 }) }; },
  // hands on a machine
  a_play: (t, p, a, sit, sd) => ({ uaLX: .75, uaRX: .75, uaLY: -.25, uaRY: .25, faLX: 1.05 + S(t * 9 + sd) * .10, faRX: 1.05 + S(t * 13 + sd) * .16, hRX: -.3, hLX: -.3, '+chestX': -.10, '+headX': -.12 + S(t * 2.1 + sd) * .04, '+hipsZ': S(t * 1.4 + sd) * .03 }),
  a_drive: (t, p, a, sit, sd) => { const k = S(t * 1.7 + sd) * .5 + S(t * 3.1) * .2; return { uaLX: 1.05 + k * .22, uaRX: 1.05 - k * .22, uaLY: -.15, uaRY: .15, faLX: .62, faRX: .62, '+chestZ': k * .12, '+headZ': k * .10, '+headX': -.05, ...(sit ? {} : { hipsTy: -.30, thLX: 1.35, thRX: 1.35, shLX: -1.35, shRX: -1.35 }) }; },
  think: (t, p) => ({ uaRX: .95, uaRZ: -.15, faRX: 2.15, hRX: -.2, '+headX': -.06, '+headZ': .1, uaLX: .5, uaLZ: .4, faLX: 1.5 }),
  dance: (t, p, a, sit, sd) => { const k = S(t * 7 + sd), q = S(t * 3.5 + sd); return { uaLX: 1.5 + k * .8, uaRX: 1.5 - k * .8, uaLZ: -.5, uaRZ: .5, faLX: 1.1, faRX: 1.1, '+chestY': q * .3, '+headZ': k * .1, ...(sit ? {} : { '+hipsZ': q * .16, '+hipsTy': Math.abs(k) * .035, thLX: .2 + Math.max(0, k) * .5, shLX: -.4 - Math.max(0, k) * .6, thRX: .2 + Math.max(0, -k) * .5, shRX: -.4 - Math.max(0, -k) * .6 }) }; },
  salute: (t, p) => ({ uaRX: 1.35, uaRZ: .75, faRX: 2.25, hRX: 0, '+chestX': .08, '+headX': .06 }),
  laugh: (t, p, a, sit, sd) => ({ uaLX: .75, uaRX: .75, uaLZ: .35, uaRZ: -.35, faLX: 1.7, faRX: 1.7, '+headX': .16 + S(t * 13 + sd) * .06, '+chestX': .1 + S(t * 13 + sd) * .05 }),
  heart: (t, p) => ({ uaLX: 2.45, uaRX: 2.45, uaLZ: -.12, uaRZ: .12, faLX: 1.35, faRX: 1.35, hLZ: .5, hRZ: -.5, '+headX': .06 }),
  nod: (t) => ({ '+headX': S(t * 7) * .12 }),
  shake: (t) => ({ '+headY': S(t * 9) * .25 }),
  shrug: (t, p) => ({ uaLX: .3, uaLZ: -.25, faLX: 1.5, hLZ: -.6, uaRX: .3, uaRZ: .25, faRX: 1.5, hRZ: .6, '+headZ': .14 }),
  bow: (t, p) => { const b = bump(p, .3, .7); return { '+spineX': -.55 * b, '+chestX': -.15 * b, '+headX': -.2 * b, uaRX: .9 * b, uaRZ: -.3 * b, faRX: 1.4 * b }; },
  lookItem: (t, p, a, sit, sd) => ({ '+headX': .1 + S(t * .7 + sd) * .04, '+chestX': -.04 }),
  chat: (t, p, a, sit, sd) => ({ uaRX: (sit ? .45 : .4) + S(t * 2.9 + sd) * .2 * a, faRX: 1.2 + S(t * 4 + sd) * .3 * a, uaRZ: .15, '+headX': S(t * 4.6 + sd) * .05, '+headZ': S(t * .9) * .06 }),
  // small habits of people who are standing around
behind: (t, p, a, sit, sd) => ({ uaLX: -.66, uaRX: -.66, uaLZ: .16, uaRZ: -.16, faLX: .62, faRX: .62, '+chestX': .07, '+chestY': S(t * .7 + sd) * .12 }),
  watch: (t, p) => { const b = bump(p, .2, .75); return { uaLX: .95 * b, uaLZ: .16 * b, faLX: 1.45 * b, hLX: .2 * b, headX: -.34 * b, headY: -.22 * b }; },
  scratch: (t, p, a) => ({ uaRX: 2.0, uaRZ: .5, faRX: 2.35, hRX: S(t * 16) * .18 * a, '+headZ': -.10, headX: -.10 }),
  phone: (t, p, a, sit, sd) => ({ uaRX: .72, uaRZ: -.14, faRX: 1.55, hRX: .15 + S(t * 5 + sd) * .05, headX: -.36, '+chestX': -.04 }),
  inspect: (t, p, a) => { const b = bump(p, .25, .75); return { '+hipsX': -.16 * b, '+chestX': -.14 * b, headX: .06 * b + S(t * 1.3) * .04, headY: S(t * .9) * .22 * b, uaRX: .9 * b, uaRZ: -.12 * b, faRX: 2.1 * b, uaLX: .2 * b, uaLZ: .2, faLX: 1.3 * b }; },
  stretch: (t, p) => { const b = bump(p, .3, .7); return { uaLX: 2.9 * b, uaRX: 2.9 * b, faLX: .2, faRX: .2, '+chestX': .15 * b }; },
};
function sitFree(p) { return 0; }
/** Attack poses: [wind-up, strike] */
export const ACTS = {
  light1: [{ uaRX: 1.55, uaRZ: 1.25, faRX: 1.15, hRX: -.2, chestY: -.62, spineY: -.25, uaLX: .7, uaLZ: -.35, faLX: .9, thLX: .35, shLX: -.35, thRX: -.25 }, { uaRX: 1.35, uaRZ: -.55, faRX: .18, hRX: -1.05, chestY: .55, spineY: .3, spineX: -.16, uaLX: -.35, uaLZ: -.5, faLX: .7, thLX: .55, shLX: -.55, thRX: -.45 }],
  light2: [{ uaRX: 1.35, uaRZ: -.85, faRX: 1.5, hRX: -.3, chestY: .55, spineY: .25, uaLX: .2, uaLZ: -.4, thRX: .3, thLX: -.2 }, { uaRX: 1.45, uaRZ: 1.05, faRX: .2, hRX: -1.0, chestY: -.4, spineY: -.25, spineX: -.12, uaLX: .7, uaLZ: -.4, faLX: .6, thRX: .5, shRX: -.5, thLX: -.4 }],
  light3: [{ uaRX: 2.75, uaRZ: .25, faRX: 1.35, hRX: .1, uaLX: 1.9, uaLZ: -.2, faLX: 1.2, spineX: .18, chestX: .15, headX: .1 }, { uaRX: .75, uaRZ: -.1, faRX: .1, hRX: -.95, uaLX: .45, uaLZ: -.3, spineX: -.42, chestX: -.2, headX: .25, hipsTy: -.07, thLX: .75, shLX: -.8, thRX: -.35, shRX: -.3 }],
  heavy: [{ uaRX: 2.95, uaRZ: -.05, faRX: 1.7, hRX: .3, uaLX: 2.7, uaLZ: .25, faLX: 1.7, spineX: .28, chestX: .22, headX: .05, thLX: .5, shLX: -.7 }, { uaRX: .55, uaRZ: -.15, faRX: .05, hRX: -.9, uaLX: .6, uaLZ: .2, faLX: .1, spineX: -.55, chestX: -.25, headX: .4, hipsTy: -.12, thLX: .95, shLX: -1.05, thRX: -.45, shRX: -.45 }],
  skill: [{ uaRX: 2.9, uaRZ: .5, faRX: .4, hRX: -.1, uaLX: .5, uaLZ: -.9, chestX: .2, headX: .2 }, { uaRX: 1.5, uaRZ: .1, faRX: .05, hRX: -1.1, uaLX: -.5, uaLZ: -.6, spineX: -.25, thLX: .6, shLX: -.6, thRX: -.4 }],
  bash: [{ uaLX: .5, uaLZ: .35, faLX: 2.1, hLZ: .2, chestY: .5, spineY: .2, uaRX: .3, uaRZ: .4, faRX: .9, thRX: .3 }, { uaLX: 1.5, uaLZ: .15, faLX: .35, chestY: -.55, spineY: -.25, spineX: -.2, uaRX: -.4, uaRZ: .4, thLX: .65, shLX: -.6, thRX: -.4 }],
  guard: [{ uaLX: 1.15, uaLZ: .42, faLX: 1.15, chestY: -.22, spineX: -.14, uaRX: .35, uaRZ: .35, faRX: 1.2, hipsTy: -.06, thLX: .45, shLX: -.7, thRX: -.05, shRX: -.45, headX: .1 }],
  draw: [{ uaLX: 1.52, uaLY: .95, uaLZ: 0, faLX: .04, chestY: -.75, spineY: -.2, headY: .8, uaRX: 1.35, uaRY: -.35, uaRZ: .75, faRX: 2.2, thLX: .3, thRX: -.25 }, { uaLX: 1.55, uaLY: 1.0, uaLZ: 0, faLX: .02, chestY: -.8, spineY: -.2, headY: .85, uaRX: 1.05, uaRY: -.6, uaRZ: 1.25, faRX: 1.55, thLX: .3, thRX: -.25 }],
  // two hands on the grip: the left arm follows the right
  gs1: [{ uaRX: 1.15, uaRZ: 1.45, faRX: .95, hRX: -.35, uaLX: 1.25, uaLZ: .95, faLX: 1.1, chestY: -1.0, spineY: -.5, hipsY: -.25, thLX: .3, shLX: -.35, thRX: -.35, shRX: -.35, hipsTy: -.05 }, { uaRX: 1.2, uaRZ: -.8, faRX: .3, hRX: -1.1, uaLX: 1.0, uaLZ: -.55, faLX: .5, chestY: .9, spineY: .5, hipsY: .2, spineX: -.22, thLX: .8, shLX: -.8, thRX: -.55, hipsTy: -.09 }],
  gs2: [{ uaRX: 1.2, uaRZ: -.95, faRX: 1.3, hRX: -.4, uaLX: 1.0, uaLZ: -.8, faLX: .9, chestY: .95, spineY: .45, thLX: -.35, shLX: -.35, thRX: .35, shRX: -.4, hipsTy: -.05 }, { uaRX: 1.35, uaRZ: 1.2, faRX: .25, hRX: -1.05, uaLX: 1.2, uaLZ: .75, faLX: .5, chestY: -.75, spineY: -.4, spineX: -.15, thLX: -.5, thRX: .75, shRX: -.7, hipsTy: -.08 }],
  gs3: [{ uaRX: 3.0, uaRZ: -.12, faRX: 1.45, hRX: .35, uaLX: 2.95, uaLZ: .22, faLX: 1.5, spineX: .34, chestX: .28, headX: .05, thLX: .35, shLX: -.5, thRX: -.2 }, { uaRX: .45, uaRZ: -.2, faRX: .1, hRX: -.75, uaLX: .5, uaLZ: .25, faLX: .15, spineX: -.75, chestX: -.38, headX: .6, hipsTy: -.2, thLX: 1.15, shLX: -1.35, thRX: -.35, shRX: -.75 }],
  gsguard: [{ uaRX: 1.55, uaRZ: .35, faRX: 1.35, hRX: .2, uaLX: 1.5, uaLZ: .35, faLX: 1.3, chestY: -.25, spineX: -.12, hipsTy: -.1, thLX: .55, shLX: -.85, thRX: -.2, shRX: -.55, headX: .1 }],
  rise: [{ uaRX: -.35, uaRZ: .45, faRX: .35, hRX: -.5, uaLX: .3, uaLZ: .3, faLX: .8, spineX: -.45, chestY: -.55, hipsTy: -.16, thLX: .9, shLX: -1.2, thRX: .1, shRX: -.9, headX: .3 }, { uaRX: 2.75, uaRZ: -.1, faRX: .1, hRX: -.75, uaLX: .7, uaLZ: -.8, faLX: .4, spineX: .28, chestX: .2, chestY: .3, thLX: .15, shLX: -.2, thRX: -.35 }],
  thrust: [{ uaRX: .55, uaRZ: .35, faRX: 2.0, hRX: -.75, uaLX: 1.2, uaLZ: 0, faLX: .3, chestY: -.7, spineY: -.3, thLX: .3, shLX: -.4, thRX: -.2 }, { uaRX: 1.55, uaRZ: 0, faRX: .02, hRX: -1.5, uaLX: -.5, uaLZ: -.55, faLX: .5, chestY: .5, spineY: .3, spineX: -.22, hipsTy: -.12, thLX: 1.1, shLX: -1.0, thRX: -.7, shRX: -.15 }],
  spin: [{ uaRX: 1.2, uaRZ: 1.3, faRX: .6, hRX: -.6, uaLX: .8, uaLZ: -.5, faLX: .8, chestY: -.8, spineY: -.4, hipsTy: -.12, thLX: .6, shLX: -.9, thRX: .3, shRX: -.9 }, { uaRX: 1.45, uaRZ: 1.0, faRX: .1, hRX: -1.1, uaLX: 1.2, uaLZ: -1.1, faLX: .2, chestY: .2, spineX: -.1, hipsTy: -.14, thLX: .5, shLX: -.8, thRX: -.4, shRX: -.6 }],
  sp1: [{ uaRX: .25, uaRZ: .45, faRX: 1.75, hRX: -.5, uaLX: 1.25, uaLZ: .35, faLX: .75, chestY: -.85, spineY: -.35, thLX: .4, shLX: -.5, thRX: -.35, shRX: -.3 }, { uaRX: 1.45, uaRZ: -.1, faRX: .1, hRX: -1.5, uaLX: 1.35, uaLZ: .2, faLX: .15, chestY: .45, spineY: .25, spineX: -.22, hipsTy: -.12, thLX: 1.05, shLX: -.95, thRX: -.7, shRX: -.1 }],
  sp2: [{ uaRX: 1.0, uaRZ: .6, faRX: 2.1, hRX: -1.05, uaLX: 1.5, uaLZ: .3, faLX: .6, chestY: -.7, spineY: -.3, spineX: .08, thLX: .3, thRX: -.3 }, { uaRX: 1.7, uaRZ: 0, faRX: .05, hRX: -1.65, uaLX: 1.2, uaLZ: .25, faLX: .3, chestY: .55, spineY: .3, spineX: -.15, thLX: .85, shLX: -.75, thRX: -.65 }],
  sp3: [{ uaRX: 1.1, uaRZ: 1.35, faRX: .8, hRX: -.9, uaLX: 1.2, uaLZ: .9, faLX: .9, chestY: -.95, spineY: -.4, hipsTy: -.06, thLX: .3, thRX: -.4 }, { uaRX: 1.25, uaRZ: -.55, faRX: .2, hRX: -1.35, uaLX: .9, uaLZ: -.5, faLX: .6, chestY: .85, spineY: .4, spineX: -.12, hipsTy: -.1, thLX: .75, shLX: -.7, thRX: -.55 }],
  vault: [{ uaRX: 1.9, uaRZ: .1, faRX: .3, hRX: -2.2, uaLX: 1.8, uaLZ: .3, faLX: .4, spineX: -.3, thLX: 1.3, shLX: -1.6, thRX: 1.1, shRX: -1.5 }, { uaRX: 2.7, uaRZ: .1, faRX: .5, hRX: -.5, uaLX: 2.4, uaLZ: .3, faLX: .6, spineX: .2, thLX: 1.0, shLX: -1.3, thRX: .3, shRX: -.8 }],
  plunge: [{ uaRX: 2.7, uaRZ: .1, faRX: 1.2, hRX: -2.2, uaLX: 2.6, uaLZ: .25, faLX: 1.2, spineX: .2, thLX: .9, shLX: -1.3, thRX: .5, shRX: -1.2 }, { uaRX: .7, uaRZ: -.05, faRX: .15, hRX: -.2, uaLX: .75, uaLZ: .2, faLX: .2, spineX: -.55, headX: .4, hipsTy: -.2, thLX: 1.2, shLX: -1.5, thRX: -.2, shRX: -.9 }],
  leap: [{ uaRX: 2.9, uaRZ: 0, faRX: 1.3, hRX: .3, uaLX: 2.8, uaLZ: .25, faLX: 1.4, spineX: .3, chestX: .2, thLX: 1.2, shLX: -1.6, thRX: .5, shRX: -1.3 }, { uaRX: .5, uaRZ: -.15, faRX: .05, hRX: -.8, uaLX: .55, uaLZ: .2, faLX: .1, spineX: -.65, headX: .5, hipsTy: -.18, thLX: 1.1, shLX: -1.4, thRX: -.3, shRX: -.8 }],
  du1: [{ uaRX: 1.6, uaRZ: 1.0, faRX: 1.4, hRX: -.2, uaLX: .5, uaLZ: -.5, faLX: 1.5, chestY: -.6, spineY: -.2, hipsTy: -.05, thLX: .4, shLX: -.6 }, { uaRX: 1.2, uaRZ: -.6, faRX: .3, hRX: -1.1, uaLX: .3, uaLZ: -.9, faLX: 1.3, chestY: .55, spineY: .25, spineX: -.2, thLX: .75, shLX: -.75, thRX: -.45 }],
  du2: [{ uaLX: 1.6, uaLZ: -1.0, faLX: 1.4, hLX: -.2, uaRX: .5, uaRZ: .5, faRX: 1.5, chestY: .6, spineY: .2, hipsTy: -.05, thRX: .4, shRX: -.6 }, { uaLX: 1.2, uaLZ: .6, faLX: .3, hLX: -1.1, uaRX: .3, uaRZ: .9, faRX: 1.3, chestY: -.55, spineY: -.25, spineX: -.2, thRX: .75, shRX: -.75, thLX: -.45 }],
  du3: [{ uaRX: 1.9, uaRZ: -.55, faRX: 1.7, hRX: .1, uaLX: 1.9, uaLZ: .55, faLX: 1.7, hLX: .1, spineX: .12, hipsTy: -.06, thLX: .3, thRX: -.2 }, { uaRX: 1.0, uaRZ: 1.0, faRX: .15, hRX: -1.0, uaLX: 1.0, uaLZ: -1.0, faLX: .15, hLX: -1.0, spineX: -.35, headX: .25, hipsTy: -.13, thLX: 1.0, shLX: -.95, thRX: -.65 }],
  du4: [{ uaRX: 2.6, uaRZ: .3, faRX: 1.1, hRX: .1, uaLX: 1.0, uaLZ: -.9, faLX: 1.2, hLX: -.4, chestY: -.35, spineX: .1, thLX: .4, shLX: -.5 }, { uaRX: .7, uaRZ: -.4, faRX: .3, hRX: -1.0, uaLX: 1.9, uaLZ: .3, faLX: .4, hLX: -.9, chestY: .4, spineX: -.3, hipsTy: -.1, thLX: .85, shLX: -.9, thRX: -.5 }],
  ha1: [{ uaRX: 1.5, uaRZ: 1.35, faRX: 1.4, hRX: .1, uaLX: 1.1, uaLZ: .7, faLX: 1.4, chestY: -.85, spineY: -.4, spineX: .08, hipsTy: -.04, thLX: .4, shLX: -.4, thRX: -.3 }, { uaRX: 1.05, uaRZ: -.65, faRX: .2, hRX: -.9, uaLX: .8, uaLZ: -.35, faLX: .7, chestY: .75, spineY: .4, spineX: -.32, hipsTy: -.12, thLX: .95, shLX: -.95, thRX: -.55 }],
  ha2: [{ uaRX: 1.1, uaRZ: -.9, faRX: 1.5, hRX: -.1, uaLX: .9, uaLZ: -.5, faLX: 1.2, chestY: .8, spineY: .35, hipsTy: -.04, thRX: .3, thLX: -.3 }, { uaRX: 1.5, uaRZ: 1.25, faRX: .3, hRX: -.8, uaLX: .8, uaLZ: .4, faLX: .9, chestY: -.7, spineY: -.35, spineX: -.2, hipsTy: -.1, thRX: .85, shRX: -.8, thLX: -.5 }],
  st1: [{ uaRX: .9, uaRZ: .7, faRX: 1.8, hRX: -.2, uaLX: .7, uaLZ: -.3, faLX: 1.2, chestY: -.5, spineY: -.2 }, { uaRX: 1.5, uaRZ: 0, faRX: .15, hRX: -.75, uaLX: 1.2, uaLZ: -.4, faLX: .4, chestY: .4, spineY: .2, spineX: -.1, thLX: .55, shLX: -.55, thRX: -.35 }],
  st2: [{ uaLX: .8, uaLZ: -.8, faLX: 1.8, uaRX: .6, uaRZ: .3, faRX: 1.2, hRX: -.1, chestY: .45, spineY: .2 }, { uaLX: 1.6, uaLZ: .05, faLX: .1, hLX: .5, uaRX: .5, uaRZ: .6, faRX: .9, hRX: -.1, chestY: -.4, spineY: -.2, spineX: -.08, thRX: .5, shRX: -.5, thLX: -.35 }],
  st3: [{ uaRX: 2.8, uaRZ: .2, faRX: .5, hRX: 0, uaLX: 2.5, uaLZ: -.2, faLX: .6, spineX: .2, chestX: .15, headX: .25 }, { uaRX: 1.35, uaRZ: 0, faRX: .1, hRX: -.9, uaLX: 1.4, uaLZ: -.1, faLX: .1, spineX: -.3, chestX: -.12, hipsTy: -.06, thLX: .8, shLX: -.75, thRX: -.45 }],
  skyshot: [{ uaLX: 2.4, uaLY: .9, uaLZ: 0, faLX: .04, chestY: -.7, chestX: .2, spineX: .15, headY: .8, headX: .4, uaRX: 1.8, uaRY: -.35, uaRZ: .75, faRX: 2.1, thLX: .3, thRX: -.25 }, { uaLX: 2.45, uaLY: .95, uaLZ: 0, faLX: .02, chestY: -.75, chestX: .2, spineX: .15, headY: .85, headX: .4, uaRX: 1.4, uaRY: -.6, uaRZ: 1.3, faRX: 1.4, thLX: .3, thRX: -.25 }],
  // how each class stands ready, and how it blocks
  b_ride: [{ uaRX: .25, uaRZ: .55, faRX: .5, uaLX: .35, uaLZ: -.62, faLX: .45, chestY: .55, headY: -.5, spineX: -.10, hipsTy: -.06, thLX: .42, shLX: -.62, thRX: .10, shRX: -.55, thLZ: -.16, thRZ: .16 }],  i_sword: [{ uaRX: .55, uaRZ: .30, faRX: 1.05, hRX: -.75, uaLX: .35, uaLZ: -.35, faLX: 1.1, chestY: -.12 }], i_great: [{ uaRX: .35, uaRZ: .25, faRX: 1.5, hRX: .55, uaLX: .75, uaLZ: .55, faLX: 1.55, chestY: -.2 }], i_spear: [{ uaRX: .35, uaRZ: .35, faRX: 1.1, hRX: -.95, uaLX: .95, uaLZ: .35, faLX: .95, chestY: -.35 }], i_dual: [{ uaRX: .55, uaRZ: .35, faRX: 1.35, hRX: -.7, uaLX: .75, uaLZ: -.30, faLX: 1.25, hLX: -.6, spineX: -.12, hipsTy: -.05 }], i_hammer: [{ uaRX: .45, uaRZ: .35, faRX: 1.55, hRX: .5, uaLX: .45, uaLZ: .15, faLX: 1.35, chestY: -.12 }], i_staff: [{ uaRX: .5, uaRZ: .4, faRX: 1.15, hRX: -.1, uaLX: .4, uaLZ: -.3, faLX: 1.0 }], i_bow: [{ uaLX: .75, uaLZ: -.25, faLX: .75, uaRX: .25, uaRZ: .3, faRX: 1.3, chestY: -.2 }], i_shield: [{ uaLX: .85, uaLZ: .30, faLX: 1.25, uaRX: .3, uaRZ: .45, faRX: 1.1, hRX: -.65, chestY: -.12, hipsTy: -.03 }],
  g_sword: [{ uaRX: 1.35, uaRZ: -.1, faRX: 1.45, hRX: .1, uaLX: 1.1, uaLZ: .1, faLX: 1.5, chestY: .12, spineX: -.1, hipsTy: -.07, thLX: .5, shLX: -.75, thRX: -.1, shRX: -.45 }], g_dual: [{ uaRX: 1.5, uaRZ: -.45, faRX: 1.5, hRX: .1, uaLX: 1.5, uaLZ: .45, faLX: 1.5, hLX: .1, spineX: -.08, hipsTy: -.08, thLX: .5, shLX: -.75, thRX: -.1, shRX: -.45 }], g_bow: [{ uaLX: 1.35, uaLZ: .3, faLX: 1.2, uaRX: 1.1, uaRZ: 0, faRX: 1.7, spineX: -.1, hipsTy: -.08, thLX: .5, shLX: -.75, shRX: -.45 }], g_staff: [{ uaRX: 1.35, uaRZ: .55, faRX: .95, hRX: .35, uaLX: 1.35, uaLZ: -.4, faLX: .95, spineX: -.08, hipsTy: -.07, thLX: .5, shLX: -.75, thRX: -.1, shRX: -.45 }],
  roll: [{ spineX: -.75, chestX: -.45, headX: -.5, thLX: 1.75, thRX: 1.6, shLX: -2.0, shRX: -1.9, uaLX: 1.2, uaRX: 1.2, faLX: 1.7, faRX: 1.7, uaLZ: .3, uaRZ: -.3, hipsTy: 0 }],
  hurt: [{ spineX: .3, chestX: .2, headX: .35, uaLX: .5, uaRX: .5, uaLZ: -.7, uaRZ: .7, faLX: .9, faRX: .9, hipsTy: -.04 }], down: [{ spineX: -.5, chestX: -.3, headX: -.6, hipsTy: -.27, thLX: 1.45, shLX: -2.05, thRX: .05, shRX: -1.6, uaLX: .7, uaRX: .5, faLX: .5, faRX: .3 }], stun: [{ spineX: -.35, chestX: -.2, headX: -.45, uaLX: .1, uaRX: .1, uaLZ: -.15, uaRZ: .15, hipsTy: -.05, thLX: .2, shLX: -.4 }],
};
export class HeroRig {
  constructor(extras) {
    const bones = extras?.bones; if (!bones || bones.length !== NB) throw new Error('Hero skeleton missing');
    this.long = bones[1].joint[1] > 0.7; this.step = 0; this.still = 0; // sculpted people: longer legs, and feet that are planted by solving the knee
    this.b = bones; this.idx = Object.fromEntries(bones.map((b, i) => [b.name, i]));
    this.world = Array.from({ length: NB }, () => new Float32Array(16)); this.local = Array.from({ length: NB }, () => new Float32Array(16));
    this.skin = new Float32Array(NB * 16);
    this.cur = Object.fromEntries(KEYS.map((k) => [k, 0])); this.tgt = { ...this.cur };
    this.t = 0; this.phase = 0; this.look = 0; this.lookT = 0; this.g = null; this.pers = { energy: 1, posture: 0, gesture: 1, fidget: 1 }; this.seed = Math.random() * 6.28; this.L = new Float32Array(16); this.T = new Float32Array(16);
    this.update(0, {});
  }
  /**
   * st: { speed, air, swim, under, seat, ride, fish: 'idle'|'fly'|'wait'|'bite'|'fight', cast 0..1, reel, armRA, turn }
   * Returns Float32Array(18*16) skinning matrices.
   */
  update(dt, st) {
    this.t += dt; const t = this.t, T = this.tgt;
    for (const k of KEYS) T[k] = 0;
    const v = st.speed || 0, w = Math.min(1, v / 1.5), M = st.mv, run = Math.min(1, Math.max(0, (v - (M || this.long ? 2.4 : 4.2)) / (M || this.long ? 2 : 3))), dash = M ? Math.min(1, Math.max(0, (v - 4.6) / 2)) : 0;
    const swim = st.swim, sit = st.seat || st.ride;
    if (v > .1 || swim) this.phase += dt * Math.PI * 2 * (swim ? .75 : .95 + v * .13 + dash * .35) * (1 - (this.wA || 0) * .85) * (this.long && !swim ? this.cadence(v, run) / (.95 + v * .13 + dash * .35) : 1); else if (this.long && Math.abs(st.turn || 0) > .7 && !sit && !st.air) this.phase += dt * 8.5; // turning on the spot: small steps
    const ph = this.phase, s = Math.sin(ph), c = Math.cos(ph);
    // ---- locomotion
    if (!swim && !sit) {
      const A = .5 + .32 * run + .13 * dash;
      T.thLX = s * A * w; T.thRX = -s * A * w;
      T.shLX = -(Math.max(0, c) * (.75 + .7 * run) + .06) * w; T.shRX = -(Math.max(0, -c) * (.75 + .7 * run) + .06) * w;
      T.ftLX = (-s * .25 + Math.max(0, c) * .35) * w; T.ftRX = (s * .25 + Math.max(0, -c) * .35) * w;
      T.uaLX = -s * (.4 + .5 * run) * w; T.uaRX = s * (.4 + .5 * run) * w;
      T.faLX = (.18 + .95 * run) * w + .12; T.faRX = (.18 + .95 * run) * w + .12;
      T.hipsY = s * .1 * w; T.chestY = -s * .14 * w; T.hipsTy = this.long ? (-.040 - .022 * run - Math.cos(ph * 2 + .35) * (.013 * (1 - run) - .024 * run)) * w : (Math.abs(c) - .6) * (.035 + .03 * run) * w - .02 * run;
      T.hipsX = -.04 * w - .16 * run - .10 * dash; T.spineX = -.03 * run; T.headX = .05 * run;
      T.hipsZ = Math.max(-.16, Math.min(.16, -(st.turn || 0) * .05)) * Math.max(w, .3);
      // idle life: breathing, weight shift, glances
      const idle = 1 - w;
      const fid = this.pers.fidget ?? 1; T.chestX += Math.sin(t * 1.7) * .025 * idle; T.hipsZ += Math.sin(t * .55 + this.seed) * .025 * idle * (.5 + fid); T.hipsTy += Math.sin(t * 1.7) * .004 * idle;
      T.uaLZ = -.05 - .03 * Math.sin(t * 1.7) * idle - .1 * run; T.uaRZ = .05 + .03 * Math.sin(t * 1.7) * idle + .1 * run;
      this.lookT -= dt; if (this.lookT <= 0) { this.look = (Math.random() - .5) * .8 * (.4 + (this.pers.fidget ?? 1) * .6); this.lookT = (2 + Math.random() * 4) / (.5 + (this.pers.fidget ?? 1) * .5); }
      T.headY = this.look * idle; T.headZ = Math.sin(t * .4) * .04 * idle;
      if (M) this.jumpLayer(dt, M, T);
      if (M?.act) this.actLayer(M.act, T);
      if (st.air) { T.thLX = .7; T.thRX = .15; T.shLX = -1.1; T.shRX = -.4; T.uaLX = .5; T.uaRX = .3; T.uaLZ = -.6; T.uaRZ = .6; T.faLX = .5; T.faRX = .5; T.hipsTy = 0; T.spineX = -.05; }
    }
    // ---- swimming: freestyle on the surface, breaststroke + frog kick underwater
    if (swim) {
      if (st.under) {
        const k = (Math.sin(ph) + 1) / 2;
        T.uaLX = 2.6 - k * 1.4; T.uaRX = 2.6 - k * 1.4; T.uaLZ = -.2 - k * .9; T.uaRZ = .2 + k * .9; T.faLX = .3 + k * .9; T.faRX = .3 + k * .9;
        T.thLX = .25 * (1 - k); T.thRX = .25 * (1 - k); T.thLZ = -.35 * (1 - k); T.thRZ = .35 * (1 - k); T.shLX = -1.3 * (1 - k); T.shRX = -1.3 * (1 - k);
        T.headX = .55;
      } else if (st.tread) { // on the spot: hands scull, legs pedal slowly; or, at an edge, push down and swing the legs over
        const o = st.out; if (o >= 0) { const a = Math.min(1, o / .35), b = Math.max(0, (o - .35) / .65); T.uaLX = T.uaRX = 1.5 * a * (1 - b) + .1; T.faLX = T.faRX = .9 * a * (1 - b) + .2; T.uaLZ = -.25; T.uaRZ = .25; T.thLX = 1.5 * Math.sin(Math.PI * Math.min(1, b * 1.1)); T.shLX = -1.5 * Math.sin(Math.PI * Math.min(1, b * 1.1)); T.thRX = .3 * b; T.shRX = -.5 * b * (1 - b) * 3; T.spineX = -.35 * a * (1 - b); T.headX = .2; }
        else { T.uaLX = .55 + c * .18; T.uaRX = .55 + c * .18; T.uaLZ = -.75 - s * .28; T.uaRZ = .75 + s * .28; T.faLX = .7 + c * .25; T.faRX = .7 + c * .25; T.thLX = .45 + s * .35; T.thRX = .45 - s * .35; T.shLX = -.9 - c * .4; T.shRX = -.9 + c * .4; T.thLZ = -.12; T.thRZ = .12; T.headX = .08; T.headY = Math.sin(t * .6 + this.seed) * .3; T.chestX = .05; }
      } else {
        T.uaLX = ph % (Math.PI * 2); T.uaRX = (ph + Math.PI) % (Math.PI * 2); T.faLX = .25; T.faRX = .25;
        T.thLX = Math.sin(ph * 2.2) * .32; T.thRX = -Math.sin(ph * 2.2) * .32; T.shLX = -.25; T.shRX = -.25; T.ftLX = .6; T.ftRX = .6;
        T.headX = .8; T.headY = Math.sin(ph) * .45; T.chestY = Math.sin(ph) * .2;
      }
    }
    // ---- seated (boat) or riding a mount
    if (sit) {
      T.thLX = st.ride ? 1.45 : 1.3; T.thRX = T.thLX; T.shLX = st.ride ? -1.5 : -1.25; T.shRX = T.shLX; T.ftLX = .1; T.ftRX = .1; T.hipsTy = -.02; if (this.long) { T.thLX = 1.47; T.thRX = 1.43; T.shLX = -1.22; T.shRX = -1.30; T.ftLX = -.25; T.ftRX = -.13; T.thLZ = -.07; T.thRZ = .09; } // chair: feet flat on the floor
      if (st.ride) { T.thLZ = -.42; T.thRZ = .42; T.shLX = -1.1; T.shRX = -1.1; T.uaLX = .85; T.uaRX = .85; T.uaLZ = .25; T.uaRZ = -.25; T.faLX = .7; T.faRX = .7; T.spineX = -.12; }
      else { T.uaLX = .35; T.uaRX = .35; T.faLX = .9; T.faRX = .9; T.uaLZ = .12; T.uaRZ = -.12; T.spineX = .04 + Math.sin(t * 1.1 + this.seed) * .02; T.chestX = Math.sin(t * 1.6 + this.seed) * .02;
        this.lookT -= dt; if (this.lookT <= 0) { this.look = (Math.random() - .5) * .7; this.lookT = 2.5 + Math.random() * 5; } T.headY = this.look * .6; }
    }
    // ---- fishing overlays (rod in the right hand)
    const f = st.fish || 'idle';
    if (f !== 'idle' && !swim) {
      T.uaRX = st.armRA ?? .9; T.uaRZ = .12; T.faRX = .55; T.hRX = -.2;
      T.uaLX = .95; T.uaLZ = .32; T.faLX = .9; T.hLZ = .3; T.chestY = .12; T.headX = .08;
      if (f === 'fly') { const k = st.cast || 0, sw = Math.sin(k * Math.PI); T.uaRX = 2.3 - k * 1.9; T.faRX = .9 - sw * .5; T.chestY = -.35 + k * .6; T.spineX = -.12 * sw; T.uaLX = .5 + sw * .5; }
      if (f === 'bite') { T.chestX = -.06 + Math.sin(t * 25) * .02; T.headX = .15; }
      if (f === 'fight') { T.spineX = .12; T.hipsX = .08; T.thLX = -.12; T.thRX = .22; T.shRX = -.25; T.uaLX = 1.1; T.faLX = 1.0;
        if (st.reel) { T.faRX = .55 + Math.sin(t * 22) * .22; T.hRZ = Math.cos(t * 22) * .5; T.hRX = Math.sin(t * 22) * .35; } }
    }
    // ---- auction paddle raised in the right hand
    if (st.raise) { T.uaRX = 2.75; T.uaRZ = .18; T.faRX = .3; T.hRX = -.2; T.chestY = .08; T.headX = -.08; }
    // ---- personality: posture (proud / stooped) and idle fidget size
    const pers = this.pers;
    if (pers.posture) { T.chestX += pers.posture * .6; T.spineX += pers.posture * .4; T.headX -= pers.posture * .5; }
    // ---- gestures (NPC + auction acting). One gesture plays at a time, faded in/out over the base pose.
    this.legs = 1; if (this.long && T.hipsTy < -.2) T.hipsTy -= .11;
    if (this.g) {
      const g = this.g; g.t += dt * (pers.energy || 1); const fin = g.dur === Infinity ? 1 : Math.min(1, (g.dur - g.t) / .3);
      const w = Math.max(0, Math.min(1, g.t / .22, fin)), fn = GESTURES[g.name];
      if (fn && w > 0) { const G = fn(g.t, g.dur === Infinity ? 0 : g.t / g.dur, (pers.gesture || 1) * (g.amp || 1), !!sit, this.seed);
        if (G.thLX !== undefined || G.thRX !== undefined) { this.legs = 1 - w; if (this.long && G.hipsTy < -.2) G.hipsTy -= .11; } for (const k in G) { if (k[0] === '+') { const kk2 = k.slice(1); T[kk2] += G[k] * w; } else T[k] += (G[k] - T[k]) * w; } }
      if (g.dur !== Infinity && g.t >= g.dur) this.g = null;
    }
    // ---- look-at: spread over spine, chest and head
    if (st.look) { const y = Math.max(-1.25, Math.min(1.25, st.look.yaw || 0)), pch = Math.max(-.5, Math.min(.6, st.look.pitch || 0));
      T.headY += y * .55; T.chestY += y * .28; T.spineY += y * .17; T.headX += pch * .75; T.chestX += pch * .15; }
    // ---- blend
    const kk = 1 - Math.exp(-dt * (st.mv?.act ? 30 : st.air ? 10 : 12) * (this.g ? 1.15 : 1));
    for (const key of KEYS) { const d = T[key] - this.cur[key]; this.cur[key] += (key === 'uaLX' || key === 'uaRX') && swim && !st.under && !st.tread ? d : d * (dt ? kk : 1); }
    if (swim && !st.under && !st.tread) { this.cur.uaLX = T.uaLX; this.cur.uaRX = T.uaRX; }
    if (this.long && !swim && !sit) this.plant(dt, v, run, st); else this.drop = (this.drop || 0) * .8;
    return this.solve();
  }
  /** Steps per second, so that the ground covered matches the length of a stride */
  cadence(v, run) { return Math.max(.55, .78 + .40 * v - .027 * v * v) * (1 + run * .02); }
  /** Feet: on the ground a foot stays where it was put while the body passes over it, then swings through. The knee and hip follow from that. */
  plant(dt, v, run, st) {
    const C = this.cur, TAU = Math.PI * 2, w = Math.min(1, v / 1.1), m = st.mv, a = m?.act, busy = a ? (ACTS[a.n]?.[0]?.thLX !== undefined || ACTS[a.n]?.[1]?.thLX !== undefined ? 1 : 0) : 0, turn = v > .1 ? 0 : Math.min(1, Math.max(0, Math.abs(st.turn || 0) - .7) / 1.5), goal = this.legs * (1 - busy) * (st.air ? 0 : 1) * (1 - Math.min(1, (this.wA || 0) * 1.4)); this.ik = (this.ik ?? 1) + (goal - (this.ik ?? 1)) * (1 - Math.exp(-dt * 14)); if (this.ik < .01) { this.drop = (this.drop || 0) * .8; return; }
    const B = this.b, L1 = .3201, L2 = .3042, hy = B[12].joint[1], ay = B[14].joint[1], sc = st.scale || 1.16, f = this.cadence(v, run), D = Math.min(.62 - .27 * run, .64 * f * sc / Math.max(v, .1)), S = v / sc * D / f, cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x, e = (x) => { x = cl(x); return x * x * (3 - 2 * x); }; const G = this.ik, R = L1 + L2 - .0015, ft = [], fwd = (q) => q < 0 ? .13 * (1 - Math.cos(q)) - .088 * Math.sin(q) : -.088 * Math.sin(q) - .04 * (1 - Math.cos(q)), up = (q) => q < 0 ? -.13 * Math.sin(q) - .088 * (1 - Math.cos(q)) : .04 * Math.sin(q) - .088 * (1 - Math.cos(q)); let need = 0; // fwd, up: where the ankle goes while the foot rolls over its heel or its toes
    for (const [n, o] of [['L', .25], ['R', .75]]) { let p = (this.phase / TAU - o) % 1; if (p < 0) p++; let z, y, pitch; if (p < D) { const q = p / D; pitch = .30 * w * (1 - e(q / .18)) - .80 * (w * .75 + run * .25) * e((q - .60) / .40); z = S * (.44 - q) + fwd(pitch); y = up(pitch); } else { const q = (p - D) / (1 - D), k = e(q); z = S * (-.56 + k) + fwd(-.8 * w) * (1 - k) + fwd(.3 * w) * k; pitch = (-.80 * (1 - e(q / .55)) + .30 * e((q - .5) / .5)) * w; y = up(-.8 * w) * (1 - k) + up(.3 * w) * k + Math.sin(q * Math.PI) * (.035 + .15 * run) * Math.max(w, 0); } if (turn) { y += Math.max(0, Math.sin((p - D) / (1 - D) * Math.PI)) * .045 * turn; }
      const q = (p - D) / (1 - D), hold = p < D ? 1 : Math.max(1 - e(q / .25), e((q - .7) / .3)); need = Math.max(need, hold * (hy + C.hipsTy - ay - y - Math.sqrt(Math.max(.1, R * R - z * z)))); ft.push([n, z, y, pitch]); }
    this.drop = (this.drop || 0) + (Math.min(.11, need) * G - (this.drop || 0)) * (1 - Math.exp(-dt * 45));
    for (const [n, z, y, pitch] of ft) {
      const H = C.hipsX, dy = hy + C.hipsTy - this.drop - (ay + y), d = Math.max(.2, Math.min(L1 + L2 - .0015, Math.hypot(z, dy))), ca = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), ck = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)))), th = Math.atan2(z, dy) + ca - H, sh = -(Math.PI - ck), fo = pitch - (th + sh + H); const set = (k, q) => { C[k] += (q - C[k]) * G; }; set('th' + n + 'X', th); set('sh' + n + 'X', sh); set('ft' + n + 'X', fo); set('th' + n + 'Z', -C.hipsZ * .9 + (n === 'L' ? .012 : -.012)); }
  }
  /** Jump, fall and landing poses laid over the walk/run/sprint cycle. Every weight eases, so nothing snaps. */
  jumpLayer(dt, M, T) {
    const ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k)), was = this.wA || 0, TAU = Math.PI * 2; this.wA = ease(was, M.air ? 1 : 0, M.air ? 17 : 14); this.wF = ease(this.wF || 0, M.fast ? 1 : 0, 9);
    if (M.air && !this.inAir) this.lead = Math.sin(this.phase) >= 0 ? 1 : -1; this.inAir = M.air; if (M.landed) this.hit = Math.min(1, M.landed / 5.2); this.hit = (this.hit || 0) * Math.exp(-dt * 9.5);
    const L = (this.lead || 1) > 0, A = this.wA, F = this.wF; if (M.air && A > .93) this.phase = Math.floor(this.phase / TAU) * TAU + (L ? 1.25 : 1.25 + Math.PI); // touch down mid-stride on the leading leg
    if (A > .003) {
      const r = Math.max(0, Math.min(1, (M.vy + 1.6) / 4)), up = r * r * (3 - 2 * r), push = M.jumped ? Math.exp(-M.t * 13) : 0; // up: 1 rising .. 0 falling; push: spring off the ground
      const mix = (rise, fall, sRise, sFall) => { const a = fall + (rise - fall) * up, b = sFall + (sRise - sFall) * up; return a + (b - a) * F; }, set = (k, v) => { T[k] += (v - T[k]) * A; }, a = L ? 'L' : 'R', b = L ? 'R' : 'L', sa = L ? -1 : 1; // a = leading side
      set('th' + a + 'X', mix(.95, .42, 1.25, .78) * (1 - push * .7)); set('sh' + a + 'X', mix(-1.25, -.55, -1.0, -.38) * (1 - push * .8)); set('ft' + a + 'X', mix(.35, .08, .1, -.22));
      set('th' + b + 'X', mix(.12, .16, -.78, -.40) * (1 - push * .4)); set('sh' + b + 'X', mix(-.62, -.42, -.95, -.85) * (1 - push * .8)); set('ft' + b + 'X', mix(.5, .15, .5, .3) + push * .2);
      set('ua' + a + 'X', mix(.95, .25, -.85, -.35)); set('ua' + b + 'X', mix(1.15, .35, 1.15, .65)); set('ua' + a + 'Z', sa * mix(.35, .85, .22, .55)); set('ua' + b + 'Z', -sa * mix(.35, .85, .22, .55)); set('fa' + a + 'X', mix(.75, .45, 1.2, .8)); set('fa' + b + 'X', mix(.75, .45, 1.25, .8));
      set('hipsX', mix(-.06, -.05, -.24, -.18)); set('spineX', mix(.04, -.07, -.02, -.08)); set('headX', mix(.06, -.12, .12, 0)); set('hipsY', 0); set('chestY', sa * mix(0, 0, .16, .10)); set('hipsTy', push * .02); set('hipsZ', T.hipsZ * .5);
    }
    if (this.hit > .004) { const h = this.hit * (1 - F * .55), s = 1 - F * .5; T.hipsTy -= .105 * h; T.thLX += .55 * h; T.thRX += .55 * h; T.shLX -= 1.1 * h; T.shRX -= 1.1 * h; T.ftLX += .55 * h * s; T.ftRX += .55 * h * s; T.spineX -= .20 * h; T.headX += .12 * h; T.uaLZ -= .35 * h * s; T.uaRZ += .35 * h * s; }
  }
  /** Combat poses. a: { n: move, w: 0..1 wind-up, s: 0..1 strike, r: 0..1 recovery }. Legs keep their walk cycle; the upper body acts. */
  actLayer(a, T) {
    const P = ACTS[a.n]; if (!P) return; const e = (x) => x * x * (3 - 2 * x), w = e(a.w), s = 1 - Math.pow(1 - a.s, 3), out = 1 - e(a.r), A = P[0], B = P[1] || A; const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
    for (const k of keys) { const f = A[k] ?? T[k], g = B[k] ?? T[k], v = f + (g - f) * s, q = (a.s > 0 ? 1 : w) * out; T[k] += (v - T[k]) * q; }
  }
  solve() {
    const C = this.cur, B = this.b, I = this.idx, L = this.L, Tm = this.T;
    const R = { hips: [C.hipsX, C.hipsY, C.hipsZ], spine: [C.spineX, C.spineY, 0], chest: [C.chestX, C.chestY, C.chestZ], neck: [C.neckX, 0, 0], head: [C.headX, C.headY, C.headZ],
      upperArmL: [C.uaLX, C.uaLY, C.uaLZ], foreArmL: [C.faLX, 0, 0], handL: [C.hLX, 0, C.hLZ], upperArmR: [C.uaRX, C.uaRY, C.uaRZ], foreArmR: [C.faRX, 0, 0], handR: [C.hRX, 0, C.hRZ],
      thighL: [C.thLX, 0, C.thLZ], shinL: [C.shLX, 0, 0], footL: [C.ftLX, 0, 0], thighR: [C.thRX, 0, C.thRZ], shinR: [C.shRX, 0, 0], footR: [C.ftRX, 0, 0] };
    for (let i = 0; i < NB; i++) {
      const b = B[i], r = R[b.name] || [0, 0, 0], j = b.joint, pj = b.parent >= 0 ? B[b.parent].joint : [0, 0, 0];
      rotM(L, r[0], r[1], r[2]); L[12] = j[0] - pj[0]; L[13] = j[1] - pj[1] + (b.name === 'hips' ? C.hipsTy - (this.drop || 0) : 0); L[14] = j[2] - pj[2]; L[15] = 1;
      this.local[i].set(L); if (b.parent < 0) this.world[i].set(L); else mul(this.world[i], this.world[b.parent], L);
      // skin = world * T(-joint)
      Tm.fill(0); Tm[0] = Tm[5] = Tm[10] = Tm[15] = 1; Tm[12] = -j[0]; Tm[13] = -j[1]; Tm[14] = -j[2];
      mul(this.skin.subarray(i * 16, i * 16 + 16), this.world[i], Tm);
    }
    return this.skin;
  }
  /** Play a named gesture (see GESTURES) for `dur` seconds (Infinity = until stop()). */
  play(name, dur = 1.6, amp = 1) { if (!GESTURES[name]) return false; if (this.g && this.g.name === name && dur === Infinity) return true; this.g = { name, t: 0, dur, amp }; return true; }
  stop(name) { if (this.g && (!name || this.g.name === name)) { this.g.dur = Math.min(this.g.dur, this.g.t + .3); } }
  get gesture() { return this.g?.name || null; }
  setPersonality(p) { Object.assign(this.pers, p || {}); }
  /** Model-space position of a point given in the bind pose, carried by bone `name`. */
  point(name, x, y, z) { const m = this.skin.subarray(this.idx[name] * 16, this.idx[name] * 16 + 16); return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
  boneSkin(name) { return this.skin.subarray(this.idx[name] * 16, this.idx[name] * 16 + 16); }
}
/** Outfit palette (16 x RGB) from an outfit's colour map, falling back to the hero's default materials. */
export function palette(defaults, o) {
  const p = new Float32Array(48);
  for (let i = 0; i < 16; i++) { const c = (o && o[i]) || defaults[i] || [1, 1, 1]; p[i * 3] = c[0]; p[i * 3 + 1] = c[1]; p[i * 3 + 2] = c[2]; }
  const sk = (o && o[0]) || defaults[0]; if (sk) { p[42] = Math.min(1, sk[0] * .92 + .07); p[43] = sk[1] * .84; p[44] = sk[2] * .84; } // soft blush that follows skin tone
  return p;
}

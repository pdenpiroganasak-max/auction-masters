// Grand Game Center: the wider list of games, Arcade Tickets, the Prize Counter, leaderboards and events. Pure rules over the save.
// Tickets are earned by playing. They cannot be bought, sold, traded or turned into VC, and nothing here is decided by chance.
import { rng } from '../core/math.js';
export const ZONES = { classic: 'Classic Arcade', racing: 'Racing Zone', rhythm: 'Rhythm Zone', sports: 'Sports Arcade', multi: 'Multiplayer Arena', vr: 'VR Simulation', prize: 'Prize Counter', hall: 'Leaderboard Hall', lounge: 'Arcade Lounge', rooms: 'Private Gaming Rooms' };
const G = (zone, name, note, how, o = {}) => ({ zone, name, note, how, ...o });
/** max: the highest raw score a person can plausibly reach. Anything above it is ignored on every board. par: raw score worth 100 points. */
export const MORE = {
  comet: G('classic', 'Comet Patrol', 'Hold the line above the tower', 'Move with your finger or W A S D. The ship fires by itself. Collect the light, avoid the rest.', { max: 900000, par: 14000 }),
  climb: G('classic', 'Tower Climb', 'Jump from ledge to ledge', 'Left and right to move, Space or tap the upper half to jump. Hold the jump for longer.', { max: 20000, par: 600 }),
  vault: G('classic', 'Vault Breaker', 'One ball, six walls of locks', 'Move the paddle with your finger, the mouse or the arrow keys.', { max: 900000, par: 7000 }),
  pinball: G('classic', 'Beacon Pinball', 'Three balls, one Beacon', 'Tap the left or right side for the flippers, or use A and D. Hold Space or the lower edge to pull the plunger.', { max: 20000000, par: 180000 }),
  maze: G('classic', 'Lost in the Stacks', 'Find every page before the guard does', 'Swipe or use the arrow keys. Collect all pages and reach the door.', { max: 30000, par: 4200 }),
  reflex: G('classic', 'Reflex Wall', 'Thirty seconds of quick hands', 'Tap the pads that light up. Never the red ones. Keys 1 to 9 work too.', { max: 4000, par: 900 }),
  orbit: G('classic', 'Orbit', 'One button, one more round', 'Tap to change direction. Pick up the light, avoid the shards. It never ends, only you do.', { max: 2000, par: 45 }),
  gp: G('racing', 'Tower Grand Prix', 'Four circuits, three laps', 'Steer with the left and right side, or A and D. The car accelerates by itself; hold both sides or S to brake.', { race: true }),
  pong: G('sports', 'Table Tennis', 'First to seven, two clear', 'Move your bat with your finger, or W and S. Hitting near the edge turns the ball.', { duo: true }),
  bowl: G('sports', 'Virtual Bowling', 'Ten frames, real rules', 'Drag to aim, then pull back and let go. Move sideways while you let go to add spin.', { max: 300, par: 180 }),
  target: G('sports', 'Target Gallery', 'Sixty seconds, moving targets', 'Tap or click the targets. Small and gold ones are worth more. Blue ones are friends.', { max: 12000, par: 2800 }),
  steps: G('rhythm', 'Light Steps', 'Twenty-five tiles, and your own feet', 'One tile lights up. Run to it before it goes out. Red tiles cost points. Long runs count more.', { max: 6000, par: 1500, world: ['arcade', 0, 46, Math.PI] }),
  alley: G('sports', 'Hoop Alley', 'Real balls, a hoop that wanders', 'Turn to aim and press Throw. The hoop begins to slide after a while. Baskets in a row count more.', { max: 4500, par: 900, world: ['arcade', -19.7, 54, Math.PI] }),
  rings: G('sports', 'Dive for Rings', 'Ten rings at the bottom of the diving pool', 'Dive and swim through every ring. Come up for air when the bar runs low. Time that is left counts too.', { max: 1750, par: 1100, world: ['lagoon', 30, -12, Math.PI] }),
  vrrun: G('vr', 'VR: Sky Course', 'A course of rings and walls, seen through your own eyes', 'Move with your finger or W A S D. Fly through the rings, not the walls.', { max: 300000, par: 5000, vr: true }),
  vrdive: G('vr', 'VR: Lantern Reef', 'Explore a sea that somebody drew', 'Drag or use the arrow keys to look around, hold Space or two fingers to swim. Find the twelve lanterns.', { max: 2000, par: 1300, vr: true }),
  vrreact: G('vr', 'VR: Pulse Room', 'Things come at you. Politely', 'Tap the orbs as they arrive. Lean away from the red bars with A and D or by moving to one side.', { max: 30000, par: 5000, vr: true }),
  vrcoop: G('vr', 'VR: Twin Lamps', 'Two people, one bridge of light', 'Light the lamp that your partner is standing at. Both lamps of a pair open the next step.', { max: 100, par: 42, vr: true, coop: true }),
};
/** Circuits as control points, 0 to 1. Lap par in seconds. */
export const TRACKS = { bay: ['Neon Bay', 'Wide and fast. Good for learning', [[.2, .25], [.5, .15], [.82, .22], [.88, .5], [.7, .62], [.62, .82], [.32, .85], [.14, .62]], 9.6], market: ['Market Lanes', 'Short straights, sharp corners', [[.15, .2], [.42, .2], [.45, .42], [.62, .42], [.62, .18], [.86, .2], [.86, .55], [.66, .66], [.7, .86], [.36, .84], [.34, .62], [.14, .6]], 17.6], roof: ['Sky Ring', 'One long bend that keeps closing', [[.5, .12], [.78, .2], [.9, .45], [.82, .72], [.58, .88], [.36, .8], [.26, .6], [.38, .42], [.24, .3]], 12.6], vault: ['Vault Run', 'Narrow. The walls have been painted recently', [[.12, .15], [.35, .12], [.4, .3], [.25, .42], [.3, .6], [.52, .5], [.6, .3], [.85, .15], [.9, .4], [.72, .58], [.88, .82], [.5, .88], [.15, .86]], 19.8] };
/** Same total for every car, so the choice is taste, not power. */
export const CARS = { comet: ['Comet', 'Quick off the line', { a: 1.08, v: 0.98, g: 0.99 }, 'wedge'], heron: ['Heron', 'Fast on the straight', { a: 0.96, v: 1.03, g: 0.98 }, 'long'], beetle: ['Beetle', 'Holds the corner', { a: 0.99, v: 0.98, g: 1.05 }, 'round'], crate: ['The Crate', 'Exactly average. Proud of it', { a: 1, v: 1, g: 1 }, 'box'] };
export const PAINT = ['#5ae6d3', '#ff6fb5', '#ffc65c', '#6fa8ff', '#ff7a68', '#7fe0a5', '#c9a6ff', '#fbf1dc'];
/** Boards: one per game, and one per circuit for lap times */
export const LAPB = Object.fromEntries(Object.entries(TRACKS).map(([k, T]) => ['gp' + k, { name: `${MORE.gp.name}, ${T[0]}, best lap`, time: true, par: T[3] }])), BMETA = { ...MORE, ...LAPB };
// ---------- tickets
export const DAYT = 400;
/** What one finished game pays: up to 20 for the result, more when it is a personal best. Limited per day, so there is no reason to play all night. */
/** Live events may double the tickets of a game. The daily limit stays. */
export const extra = { tickets: 1 };
export function tickets(s, pts, pb, now) { const t = s.arc.tk, d = dayOf(now); if (t.d !== d) { t.d = d; t.day = 0; } const v = Math.min(DAYT - t.day, (4 + Math.round(pts * 0.16) + (pb ? 5 : 0)) * extra.tickets); t.day += v; t.n += v; t.all += v; return v; }
export const dayOf = (now) => Math.floor((now + 7 * 36e5) / 864e5), weekOf = (now) => Math.floor((dayOf(now) - 4) / 7);
/** The Prize Counter. Price in tickets, always shown. set '' is always there; the four collections take turns and come back. */
const P = (k, id, name, price, set = '') => ({ k, id, name, price, set });
export const PRIZE = {
  f_ticket: P('frame', 'ticket', 'Nameplate: Ticket Stub', 250), f_pixel: P('frame', 'pixel', 'Nameplate: Pixel', 400), t_reg: P('title', 'Back Again', 'Title: Back Again', 200), t_coin: P('title', 'One More Coin', 'Title: One More Coin', 350), tro_a: P('trophy', 'cab', 'Trophy: Little Cabinet', 300), tro_b: P('trophy', 'stack', 'Trophy: Stack of Tickets', 600),
  w_cap: P('wear', 'gk_cap', 'Token Cap', 450, 'neon'), w_jacket: P('wear', 'gk_neon', 'Neon Alley Jacket', 900, 'neon'), f_neon: P('frame', 'neonrun', 'Nameplate: Neon Run', 500, 'neon'), tro_n: P('trophy', 'neon', 'Trophy: Neon Star', 700, 'neon'),
  w_race: P('wear', 'gk_race', 'Pit Crew Jacket', 900, 'pit'), w_shoe: P('wear', 'gk_shoe', 'Lap Record Shoes', 500, 'pit'), t_pole: P('title', 'Pole Position', 'Title: Pole Position', 450, 'pit'), tro_c: P('trophy', 'cup', 'Trophy: Paper Cup', 700, 'pit'),
  w_beat: P('wear', 'gk_beat', 'Backbeat Hoodie', 850, 'beat'), w_vis: P('wear', 'gk_vis', 'Equaliser Visor', 650, 'beat'), t_beat: P('title', 'On the Beat', 'Title: On the Beat', 450, 'beat'), tro_d: P('trophy', 'note', 'Trophy: The Fifth Note', 700, 'beat'),
  w_reef: P('wear', 'gk_reef', 'Reef Diver Top', 850, 'reef'), w_scarf: P('wear', 'gk_scarf', 'Lantern Scarf', 550, 'reef'), f_reef: P('frame', 'reef', 'Nameplate: Lantern Reef', 500, 'reef'), tro_e: P('trophy', 'fish', 'Trophy: The Polite Fish', 700, 'reef'),
};
export const SETSP = { neon: 'Neon Alley', pit: 'Pit Lane', beat: 'Backbeat', reef: 'Lantern Reef' }, ROT = Object.keys(SETSP);
export const setNow = (now) => ROT[((weekOf(now) % 4) + 4) % 4], setEnds = (now) => ((weekOf(now) + 1) * 7 + 4) * 864e5 - 7 * 36e5;
export const onSale = (now) => Object.keys(PRIZE).filter((k) => !PRIZE[k].set || PRIZE[k].set === setNow(now));
export function claimPrize(s, k, now) { const p = PRIZE[k], t = s.arc.tk; if (!p) return 'Not a prize'; if (t.own.includes(k)) return 'You already have this one'; if (!onSale(now).includes(k)) return 'This collection comes back later'; if (t.n < p.price) return `You need ${p.price - t.n} more tickets`; t.n -= p.price; t.own.push(k); give(s, p); return null; }
const give = (s, p) => { const add = (L) => { if (!L.includes(p.id)) L.push(p.id); }; if (p.k === 'frame') add(s.pass.frames); if (p.k === 'title') add(s.pass.titles); if (p.k === 'wear') add(s.closet); if (p.k === 'trophy') add(s.arc.tk.tro); };
/** After loading: what was paid for is really there */
export const restore = (s) => { for (const k of s.arc.tk.own) if (PRIZE[k]) give(s, PRIZE[k]); };
// ---------- leaderboards: raw score, when, and in which mode. Equal scores: the earlier one is ahead.
export const better = (id, a, b) => BMETA[id]?.time ? a < b : a > b;
export const valid = (id, v) => { if (!Number.isFinite(v) || v < 0) return false; const m = BMETA[id]; if (!m) return v <= 100; if (m.time) return v >= m.par * 0.6 && v <= 200; return v <= (m.max || 100); };
export function post(s, id, v, mode, now) { if (!valid(id, v)) return { day: false, week: false, all: false }; const L = s.arc.lb[id] ||= {}, d = dayOf(now), w = weekOf(now), r = [v, Math.floor(now / 1000), String(mode || '').slice(0, 14)], o = {}; for (const [k, p] of [['day', d], ['week', w], ['all', 0]]) { const c = L[k]; if (!c || c[3] !== p || better(id, v, c[0])) { L[k] = [...r, p]; o[k] = true; } else o[k] = false; } return o; }
export const mine = (s, id, span, now) => { const c = s.arc.lb[id]?.[span], p = span === 'day' ? dayOf(now) : span === 'week' ? weekOf(now) : 0; return c && c[3] === p ? { v: c[0], t: c[1], m: c[2] } : null; };
export const rankRows = (id, L) => { const S = L.filter((r) => valid(id, r.v)).sort((a, b) => a.v === b.v ? a.t - b.t : better(id, a.v, b.v) ? -1 : 1); return S.map((r, i) => ({ ...r, r: i + 1 })); };
/** House players: computer names with fixed scores, so an empty evening still has a table. They are always marked as such. */
const BOTS = ['Sora', 'Oskar', 'Mina', 'Rex Voltage', 'Lucky Lou', 'Penny Wise', 'Felix'];
export function bots(id, span, now) { const p = span === 'day' ? dayOf(now) : span === 'week' ? weekOf(now) : 7, r = rng(`lb${id}${span}${p}`), m = BMETA[id], hi = span === 'day' ? 0.75 : span === 'week' ? 0.95 : 1.15; return BOTS.map((n) => { const u = r.range(0.25, hi); return { n, bot: 1, v: m?.time ? Math.round(m.par * (1.5 - u * 0.45) * 100) / 100 : Math.round((m?.par || 88) * u), t: Math.floor(now / 1000) - Math.floor(r.range(0.05, span === 'day' ? 0.2 : 5) * 86400) }; }); }
/** Other people's published rows: { id: [raw, seconds, mode] }. Anything impossible is dropped. */
export const readRows = (o) => { const f = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k of Object.keys(o).slice(0, 40)) { const r = o[k]; if (Array.isArray(r) && valid(k, r[0]) && Number.isFinite(r[1]) && r[1] > 1.6e9 && r[1] < 4e9) f[k] = { v: r[0], t: r[1], m: String(r[2] || '').slice(0, 14) }; } return f; };
export const myRows = (s, span, now) => { const f = {}; for (const k in s.arc.lb) { const r = mine(s, k, span, now); if (r) f[k] = [r.v, r.t, r.m]; } return f; };
// ---------- events. Never a duty: nothing is lost by staying away.
export function events(now) { const d = dayOf(now), w = weekOf(now), K = Object.keys(MORE).filter((k) => !MORE[k].coop && !MORE[k].duo && !MORE[k].race && !MORE[k].world), r = rng('ae' + d), wd = (d + 4) % 7, T = Object.keys(TRACKS); const E = [{ id: 'd' + d, k: 'daily', name: 'Daily Arcade Challenge', g: r.pick(K), goal: 60, pay: 40, ends: (d + 1) * 864e5 - 7 * 36e5 }, { id: 'r' + w, k: 'race', name: 'Weekly Racing Championship', g: 'gp', v: T[((w % 4) + 4) % 4], goal: 70, pay: 80, ends: setEnds(now) }, { id: 'b' + w, k: 'beat', name: 'Rhythm Tournament', g: 'rhythm', goal: 85, pay: 80, ends: setEnds(now) }]; if (wd === 6 || wd === 0) E.push({ id: 'h' + w, k: 'high', name: 'High Score Weekend', g: ['orbit', 'comet', 'pinball', 'vault'][((w % 4) + 4) % 4], goal: 80, pay: 100, ends: setEnds(now) }); return E; }
export function eventDone(s, g, v, pts, now) { const o = []; for (const e of events(now)) if (e.g === g && (!e.v || e.v === v) && pts >= e.goal && !s.arc.ev.includes(e.id)) { s.arc.ev.push(e.id); s.arc.ev = s.arc.ev.slice(-60); s.arc.tk.n += e.pay; s.arc.tk.all += e.pay; o.push(e); } return o; }
// ---------- save
export const freshTk = () => ({ n: 0, all: 0, d: 0, day: 0, own: [], tro: [] });
export function cleanArc2(a, o) { const q = o && typeof o === 'object' ? o : {}, I = (v, b) => Number.isInteger(v) && v >= 0 && v <= b ? v : 0, t = q.tk && typeof q.tk === 'object' ? q.tk : {}; a.tk = { n: I(t.n, 1e6), all: I(t.all, 1e7), d: I(t.d, 1e6), day: I(t.day, DAYT), own: Object.keys(PRIZE).filter((k) => Array.isArray(t.own) && t.own.includes(k)), tro: [] }; a.lb = {}; const L = q.lb && typeof q.lb === 'object' ? q.lb : {}; for (const k of Object.keys(L).slice(0, 40)) for (const p of ['day', 'week', 'all']) { const r = L[k]?.[p]; if (Array.isArray(r) && valid(k, r[0]) && Number.isFinite(r[1]) && Number.isFinite(r[3])) (a.lb[k] ||= {})[p] = [r[0], r[1], String(r[2] || '').slice(0, 14), r[3]]; } a.ev = (Array.isArray(q.ev) ? q.ev : []).filter((x) => /^[a-z]-?\d+$/.test(x)).slice(-60); a.car = CARS[q.car] ? q.car : 'comet'; a.pnt = I(q.pnt, PAINT.length - 1); a.gh = {}; for (const k in TRACKS) { const g = q.gh?.[k]; if (g && Number.isFinite(g.t) && Array.isArray(g.p) && g.p.length < 1300 && g.p.every(Number.isInteger)) a.gh[k] = { t: g.t, p: g.p }; } return a; }
/** Small text form of the best scores of a week, for other players: id:score:seconds in base 36 */
export const pack = (s, span, now) => Object.entries(myRows(s, span, now)).map(([k, r]) => `${k}:${r[0]}:${r[1].toString(36)}`).join(';').slice(0, 1400);
export const unpack = (t) => { const o = {}; if (typeof t === 'string') for (const q of t.slice(0, 1400).split(';')) { const [k, v, z] = q.split(':'); if (k && /^[a-z]{2,10}$/.test(k)) o[k] = [Number(v), parseInt(z, 36), '']; } return readRows(o); };

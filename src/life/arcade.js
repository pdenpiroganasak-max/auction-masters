// Game Center progress: skill levels, tracks, personal bests, rank, prizes from the claw and achievements. Pure rules over the save. Nothing here can be bought or cashed out.
export const LEVELS = ['Easy', 'Standard', 'Expert'], HARD = [0.4, 1, 1.8, 2.4], EASY = 0.7;
/** Variants of each game. The first one is what everybody plays in a shared round. */
export const VARS = {
  hoops: [['still', 'Steady hoop', 'The hoop waits for you'], ['slide', 'Moving hoop', 'It drifts while you aim'], ['long', 'Long range', 'Far shots, more points']],
  racing: [['bay', 'Neon Bay, traffic', '45 seconds, overtake, do not touch'], ['race', 'Neon Bay, race', 'Three computer drivers, first over the line'], ['cedar', 'Cedar Pass, time trial', 'Tight bends, empty road, 2.4 km'], ['ring', 'Sky Ring, time trial', 'Long fast curves, 3.2 km']],
  rhythm: [['a', 'Glass Elevator', 'Medium pace'], ['b', 'Paddle Up', 'Quick and bright'], ['c', 'Closing Bell', 'Slow and heavy'], ['d', 'Night Shift Waltz', 'Three steps and a turn'], ['e', 'Pixel Rain', 'Very quick, very light'], ['f', 'The Fifth Note', 'Patient. Then not']]
};
export const LEVELLED = ['hockey', 'rhythm', 'racing', 'pong', 'vrcoop'];
export const RANKS = [['Visitor', 0], ['Regular', 250], ['Contender', 900], ['Specialist', 2200], ['Ace', 4500], ['Master', 8000], ['Neon Legend', 14000]];
export const rankOf = (xp) => { let i = 0; while (i < RANKS.length - 1 && xp >= RANKS[i + 1][1]) i++; const a = RANKS[i][1], b = RANKS[i + 1]?.[1]; return { i, name: RANKS[i][0], next: RANKS[i + 1]?.[0] || '', left: b ? b - xp : 0, p: b ? (xp - a) / (b - a) : 1 }; };
/** Prize album of the claw: colour, shape. Three rows, from common to rare. */
export const PRIZES = { bear: ['Pink Bear', '#ff8fb8', 'bear', 0], gem: ['Sea Gem', '#5ae6d3', 'gem', 0], star: ['Lucky Star', '#ffc65c', 'star', 0], ball: ['Violet Ball', '#9a8bff', 'ball', 0], panda: ['Midnight Bear', '#5a6488', 'bear', 1], ruby: ['Ruby Gem', '#ff5c6c', 'gem', 1], comet: ['Blue Comet', '#6fa8ff', 'star', 1], moon: ['Moon Ball', '#e8edf7', 'ball', 1], goldb: ['Golden Bear', '#e6b04a', 'bear', 2], prism: ['Prism Gem', '#f3a6ff', 'gem', 2], nova: ['Nova Star', '#7ff5b0', 'star', 2], beacon: ['Beacon Ball', '#35f0e0', 'ball', 2] };
const TIERS3 = [Object.keys(PRIZES).filter((k) => PRIZES[k][3] === 0), Object.keys(PRIZES).filter((k) => PRIZES[k][3] === 1), Object.keys(PRIZES).filter((k) => PRIZES[k][3] === 2)];
export const drawPrize = (r) => { const v = r(), t = v < 0.62 ? 0 : v < 0.92 ? 1 : 2; return TIERS3[t][Math.floor(r() * 4) % 4]; };
export const GOALS = {
  first: ['First Coin', 'Finish any game'], ten: ['Warmed Up', 'Finish 10 games'], fifty: ['Part of the Furniture', 'Finish 50 games'], shut: ['Closed Door', 'Win at Air Hockey without conceding'], expert: ['Giant Killer', 'Win at Air Hockey on Expert'], swish: ['On Fire', 'Six baskets in a row'], pulse: ['In the Pocket', '95% accuracy in the Rhythm Challenge'], clean: ['Paint Intact', 'Score 60 in Mini Racing without a bump'],
  podium: ['Top Step', 'Win a race against the computer drivers'], trial: ['Under Par', 'Beat the par time in a time trial'], three: ['Three for Three', 'Win a prize with every try of the claw'], album: ['Full Shelf', 'Collect all twelve claw prizes'], six: ['Six Badges', 'Earn the badge of every game'], friend: ['Good Company', 'Win a round against other players']
};
export const PAR = { cedar: 29, ring: 37.5 };
/** What one finished game adds. d: details the game reported. Returns what is new. */
export function finish(s, g, o) {
  const a = s.arc, was = rankOf(a.xp), d = o.d || {}, out = { goals: [], prizes: [], pb: false, rank: null }; const xp = 10 + Math.round(o.pts * 0.9) + (o.lv === 2 ? 20 : 0) + (o.vs ? 15 : 0); a.xp = Math.min(1e6, a.xp + xp); out.xp = xp;
  const key = `${g}.${o.v || ''}.${LEVELLED.includes(g) ? o.lv : ''}`, time = Number.isFinite(d.time), v = time ? -d.time : o.pts; if (a.pb[key] === undefined || v > a.pb[key]) { a.pb[key] = Math.round(v * 100) / 100; out.pb = true; }
  for (const p of d.prizes || []) if (PRIZES[p]) { if (!a.prz[p]) out.prizes.push(p); a.prz[p] = Math.min(999, (a.prz[p] || 0) + 1); }
  const T = { first: a.n >= 1, ten: a.n >= 10, fifty: a.n >= 50, shut: g === 'hockey' && d.won && d.against === 0, expert: g === 'hockey' && d.won && o.lv === 2, swish: g === 'hoops' && d.streak >= 6, pulse: g === 'rhythm' && d.acc >= 95, clean: g === 'racing' && o.pts >= 60 && d.crash === 0, podium: g === 'racing' && d.place === 1, trial: g === 'racing' && time && d.time <= PAR[o.v], three: g === 'claw' && d.got === 3, album: Object.keys(PRIZES).every((k) => a.prz[k]), six: ['hockey', 'hoops', 'rhythm', 'racing', 'claw', 'party'].every((k) => s.badges.includes(k)), friend: s.badges.includes('arcduel') };
  for (const k in GOALS) if (T[k] && !a.goals.includes(k)) { a.goals.push(k); out.goals.push(k); } const now = rankOf(a.xp); if (now.i > was.i) out.rank = now.name; return out;
}
/** Other players' weekly scores as they publish them. Anything odd becomes nothing. */
export const readWeek = (y, w) => Array.isArray(y) && y[0] === w && Array.isArray(y[1]) ? y[1].slice(0, 6).map((v) => Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0) : null;

// The 50 companion abilities. Names come from the design document and must not be changed or added to.
// base: strength before scaling, in the unit u. cap: hard limit after every multiplier. dur, cd: seconds. ch: chance on each eligible event, or 1.
// how: time (starts by itself when ready and its condition holds), chance (may start after an event), action (starts when the player does something).
// on: the event or condition. size: false when body size has nothing to do with it. mut: mutations that strengthen it. fx, snd: how it looks and sounds.
const A = (name, group, how, on, base, u, dur, cd, ch, cap, mut, fx, text, o) => ({ name, group, how, on, base, u, dur, cd, ch, cap, mut: mut.split(' ').filter(Boolean), fx, text, size: true, ...o });
export const GROUPS = { move: ['Movement', '#6fd6ff', 'dash'], fight: ['Combat', '#ff8d6b', 'surge'], life: ['Survival', '#7fe3a4', 'heal'], find: ['Discovery', '#ffd66b', 'radar'], wit: ['Knowledge and luck', '#c9a0ff', 'insight'] };
export const ABILITIES = {
  // ---------- movement
  swift: A('Swift Step', 'move', 'action', 'walk', 10, '%', 8, 14, 1, 30, 'Golden Shadow Radiant', 'trail', 'Walking and running are {v} faster for {d}.'),
  sprint: A('Predator Sprint', 'move', 'action', 'sprint', 15, '%', 8, 18, 1, 32, 'Shadow Radiant Colossal', 'trail', 'Sprinting is {v} faster for {d}.'),
  jump: A('Skybound Jump', 'move', 'action', 'jump', 15, '%', 8, 16, 1, 45, 'Radiant Celestial Crystal', 'rise', 'Jumps go {v} higher for {d}.'),
  dash: A('Phantom Dash', 'move', 'action', 'dodge', 15, '%', 5, 12, 1, 40, 'Shadow Void', 'trail', 'Dodges and dashes cover {v} more ground for {d}.'),
  pace: A('Infinite Pace', 'move', 'action', 'effort', 15, '%', 10, 22, 1, 45, 'Golden Ancient Radiant', 'pulse', 'Sprinting, swimming, climbing and dodging use {v} less stamina for {d}.'),
  wall: A('Wall Runner', 'move', 'action', 'climb', 20, '%', 8, 14, 1, 60, 'Crystal Shadow', 'pulse', 'Climbing is {v} faster for {d}.'),
  glide: A('Wind Glide', 'move', 'action', 'glide', 20, '%', 6, 12, 1, 60, 'Radiant Celestial Golden', 'rise', 'Gliding lasts {v} longer and steers {v} better.'),
  aqua: A('Aqua Velocity', 'move', 'action', 'swim', 15, '%', 10, 16, 1, 50, 'Crystal Frost', 'pulse', 'Swimming is {v} faster for {d}.'),
  feather: A('Feather Drift', 'move', 'action', 'fall', 25, '%', 4, 10, 1, 60, 'Celestial Radiant', 'rise', 'Falling is {v} slower for {d}.'),
  blink: A('Blink Trail', 'move', 'action', 'burst', 2.5, 'm', 0.22, 15, 1, 5, 'Void Shadow Celestial', 'blink', 'Starting a sprint or a dodge carries you {v} further in a flash.'),
  // ---------- combat
  titan: A('Titan Force', 'fight', 'time', 'foe', 12, '%', 6, 20, 1, 35, 'Colossal Ancient Golden', 'surge', 'Attacks are {v} stronger for {d}.'),
  crit: A('Critical Instinct', 'fight', 'time', 'foe', 5, 'pp', 8, 20, 1, 20, 'Shadow Void', 'surge', 'Critical-hit chance rises by {v} for {d}. A critical hit deals half as much again.'),
  iron: A('Iron Skin', 'fight', 'action', 'hurt', 8, '%', 6, 18, 1, 28, 'Crystal Ancient Colossal', 'shield', 'Damage taken is {v} lower for {d}, beginning with the hit that woke it.'),
  rapid: A('Rapid Claw', 'fight', 'action', 'hit', 12, '%', 5, 18, 1, 30, 'Shadow Radiant', 'surge', 'Light attacks are {v} faster for {d}.'),
  thunder: A('Thunder Impact', 'fight', 'chance', 'hit', 8, 'dmg', 0, 4, 0.12, 28, 'Radiant Celestial Golden', 'bolt', 'Attacks have a {c} chance to add {v} lightning damage.'),
  frostburst: A('Frost Burst', 'fight', 'chance', 'hit', 30, '%', 2, 6, 0.15, 60, 'Frost Crystal', 'frost', 'Attacks have a {c} chance to slow the enemy by {v} for {d}.'),
  flamewave: A('Flame Wave', 'fight', 'action', 'heavy', 12, 'dmg', 0, 10, 1, 40, 'Golden Radiant', 'flame', 'A heavy attack sends out a wave of fire for {v} damage to everything within 3.5 metres.'),
  power: A('Power Strike', 'fight', 'time', 'foe', 15, '%', 5, 18, 1, 45, 'Colossal Golden', 'surge', 'Heavy attacks are {v} stronger for {d}.'),
  counter: A('Counter Master', 'fight', 'time', 'foe', 10, '%', 5, 16, 1, 35, 'Shadow Celestial', 'pulse', 'The moment for a perfect dodge or parry is {v} longer for {d}.'),
  boss: A('Boss Breaker', 'fight', 'time', 'boss', 8, '%', 6, 20, 1, 26, 'Ancient Colossal Void', 'surge', 'Damage to bosses is {v} higher for {d}.'),
  guardian: A('Last Guardian', 'fight', 'chance', 'low', 15, 'hp', 6, 60, 0.6, 40, 'Ancient Radiant', 'shield', 'When health falls under a quarter, a {c} chance of a barrier worth {v} for {d}.'),
  barrier: A('Crystal Barrier', 'fight', 'time', 'foe', 8, 'hp', 5, 22, 1, 28, 'Crystal Celestial', 'shield', 'A shield absorbs {v} of damage for up to {d}.'),
  pdodge: A('Phantom Dodge', 'fight', 'action', 'dodge', 10, '%', 5, 14, 1, 35, 'Shadow Void', 'trail', 'The safe moment in a dodge is {v} longer for {d}.'),
  aura: A('Divine Aura', 'fight', 'action', 'combat', 10, '%', 8, 45, 1, 32, 'Radiant Celestial Golden', 'shield', 'Entering combat: damage taken is {v} lower for {d}.'),
  surge: A('Celestial Surge', 'fight', 'action', 'combat', 8, '%', 6, 45, 1, 24, 'Celestial Radiant', 'surge', 'Entering combat: attack, defence and stamina recovery are {v} better for {d}.'),
  // ---------- survival
  nature: A('Nature Regeneration', 'life', 'time', 'rest', 1.5, 'hps', 5, 20, 1, 5, 'Ancient Radiant', 'heal', 'Outside combat, restores {v} of health each second for {d}.'),
  divine: A('Divine Recovery', 'life', 'time', 'rest', 25, '%', 8, 24, 1, 80, 'Radiant Celestial Golden', 'heal', 'Outside combat, all recovery is {v} faster for {d}.'),
  wind2: A('Second Wind', 'life', 'action', 'tired', 18, 'st', 0, 30, 1, 50, 'Golden Radiant Ancient', 'heal', 'When stamina drops under a quarter, {v} of it comes back at once.'),
  purge: A('Toxic Purge', 'life', 'chance', 'status', 30, '%', 0, 12, 0.5, 80, 'Void Ancient', 'pulse', 'A {c} chance to shorten a new chill, burn or shock by {v}.'),
  flameres: A('Flame Resistance', 'life', 'action', 'heat', 25, '%', 12, 14, 1, 80, 'Golden Ancient', 'shield', 'Heat takes {v} less out of you for {d}.'),
  frostres: A('Frost Resistance', 'life', 'action', 'cold', 25, '%', 12, 14, 1, 80, 'Frost Crystal', 'shield', 'Cold takes {v} less out of you for {d}.'),
  stormres: A('Storm Resistance', 'life', 'action', 'storm', 25, '%', 12, 14, 1, 80, 'Radiant Celestial', 'shield', 'Storms and lightning take {v} less out of you for {d}.'),
  // ---------- discovery
  treasure: A('Treasure Hunter', 'find', 'time', 'explore', 25, 'm', 6, 18, 1, 60, 'Golden Radiant', 'radar', 'Shows buried treasure within {v} for {d}.'),
  hidden: A('Hidden Path', 'find', 'time', 'explore', 25, 'm', 8, 20, 1, 60, 'Shadow Ancient', 'radar', 'Shows hidden routes within {v} for {d}.'),
  radar: A('Dimension Radar', 'find', 'time', 'explore', 28, 'm', 8, 22, 1, 65, 'Void Celestial', 'radar', 'Shows dimensional anomalies within {v} for {d}.'),
  tracker: A('Secret Tracker', 'find', 'time', 'explore', 30, 'm', 10, 22, 1, 65, 'Shadow Frost', 'radar', 'Shows the traces of special creatures within {v} for {d}.'),
  ancient: A('Ancient Sense', 'find', 'time', 'explore', 30, 'm', 8, 20, 1, 65, 'Ancient Golden', 'radar', 'Shows ancient objects within {v} for {d}.'),
  deep: A('Deep Explorer', 'find', 'time', 'water', 25, 'm', 10, 18, 1, 60, 'Crystal Frost', 'radar', 'Shows underwater finds within {v} for {d}, and lifts them faster.'),
  rare: A('Rare Finder', 'find', 'action', 'find', 4, 'pp', 0, 8, 1, 15, 'Golden Void', 'spark', 'Each discovery is {v} more likely to be a rare one.', { size: false }),
  signal: A('Creator’s Signal', 'find', 'time', 'explore', 20, 'm', 8, 26, 1, 60, 'Celestial Void', 'radar', 'Shows closed portals within {v} for {d}, so they can be opened.', { size: false }),
  // ---------- knowledge and luck
  insight: A('Market Insight', 'wit', 'time', 'market', 3, 'n', 20, 30, 1, 10, 'Golden Celestial', 'insight', 'Shows tomorrow’s demand for {v} kinds of item.', { size: false }),
  authentic: A('Authenticity Sense', 'wit', 'action', 'inspect', 60, '%', 0, 20, 1, 88, 'Shadow Ancient', 'insight', 'When you inspect a lot, points out one more clue. It is right {v} of the time.', { size: false }),
  appraise: A('Appraiser Vision', 'wit', 'action', 'inspect', 20, '%', 0, 20, 1, 60, 'Golden Crystal', 'insight', 'When you inspect a lot, its estimate becomes {v} narrower.', { size: false }),
  predict: A('Auction Prediction', 'wit', 'time', 'market', 1, 'n', 20, 60, 1, 4, 'Celestial Void', 'insight', 'Shows what kind of auction follows the next one, {v} ahead.', { size: false }),
  memory: A('Collector’s Memory', 'wit', 'time', 'collection', 2, 'n', 20, 30, 1, 8, 'Ancient Golden', 'insight', 'Names {v} missing pieces from sets you have started.', { size: false }),
  social: A('Social Aura', 'wit', 'action', 'talk', 1, 'n', 20, 25, 1, 3, 'Radiant Golden', 'pulse', 'Visitors open up: {v} more to talk about for {d}.', { size: false }),
  quick: A('Quick Interaction', 'wit', 'action', 'interact', 20, '%', 8, 14, 1, 50, 'Shadow Radiant', 'pulse', 'Opening, digging, lifting and pressing take {v} less time for {d}.', { size: false }),
  lucky: A('Lucky Companion', 'wit', 'chance', 'reward', 25, '%', 0, 5, 0.05, 60, 'Golden', 'spark', 'A {c} chance that an activity pays {v} more. Daily limits still apply.', { size: false, chCap: 0.2 }),
  blessing: A('Champion’s Blessing', 'wit', 'action', 'show', 4, 'pts', 0, 0, 1, 10, 'Golden Celestial Radiant', 'spark', 'Worth {v} points for this animal in the Animal Championship. Not in contests with players.', { size: false }),
  trans: A('Transcendent Instinct', 'wit', 'chance', 'ability', 12, '%', 8, 45, 0.35, 35, 'Celestial Void Radiant', 'surge', 'When another ability starts, a {c} chance to make all of them {v} stronger for {d}. Their own limits still hold.', { size: false }),
};
export const AID = Object.keys(ABILITIES);
export const RMUL = [1, 1.15, 1.35, 1.6, 2, 2.5, 3, 3.5, 3.5];
export const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'Giant', 'Colossal'], SMUL = [0.9, 1, 1.1, 1.25, 1.5, 1.8];
/** One matching mutation gives 12%; two, 24%. Never more. */
export const mutMul = (id, muts) => 1 + 0.12 * Math.min(2, muts.filter((m) => ABILITIES[id].mut.includes(m)).length);
/** Species whose document entry gives its own numbers: [strength, seconds] */
export const OWN = { eggrabbit: { swift: [12, 6], pdodge: [10, 5] }, panther: { pdodge: [15, 5] }, dolphin: { aqua: [20, 10] }, eggbird: { treasure: [32, 6] } };
/** Strength of one ability on one animal: base × rarity × size × mutation, then its own limit. extra: Transcendent Instinct, as a fraction. */
export function strength(p, id, extra = 0) {
  const a = ABILITIES[id], own = OWN[p.sp]?.[id]; if (!a) return null; const R = RMUL[p.tier] || 1, S = a.size ? SMUL[p.sz] ?? 1 : 1, M = mutMul(id, p.muts || []), raw = (own ? own[0] : a.base) * R * S * M * (1 + extra), v0 = Math.min(a.cap, raw);
  const v = a.u === 'n' ? Math.floor(v0) : Math.round(v0 * 10) / 10, dur = own ? own[1] : a.dur, ch = id === 'lucky' ? Math.min(a.chCap, a.ch * R * M) : a.ch; return { v, dur, cd: a.cd, ch, R, S, M, capped: raw > a.cap };
}
export const unit = (u, v) => ({ '%': `${v}%`, pp: `${v} points`, m: `${v} m`, hp: `${v}% of health`, hps: `${v}%`, st: `${v}%`, dmg: `${v}`, n: `${v}`, pts: `${v}` })[u];
/** Plain description with this animal's own numbers */
export const describe = (p, id) => { const a = ABILITIES[id], q = strength(p, id); return a.text.replaceAll('{v}', unit(a.u, q.v)).replaceAll('{d}', `${q.dur} seconds`).replaceAll('{c}', `${Math.round(q.ch * 100)}%`); };
export const HOW = { time: 'By itself', chance: 'By chance', action: 'By what you do' };

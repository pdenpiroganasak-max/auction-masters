// The active companion's abilities while you play. Pure logic: the scenes report what happens, this decides what starts, for how long and how strongly.
// Rules that hold everywhere: one companion, every ability has its own cooldown and limit, damage caused by an ability never starts another one,
// and everything is asleep in contests with other players.
import { ABILITIES, strength } from './abilities.js';
export const REST = { duel: 'Abilities rest in duels', ranked: 'Abilities rest in ranked auctions', live: 'Abilities rest in auctions with players', show: 'Abilities rest during the show' };
export class Companion {
  /** pet: () => the active animal or null. roll: random numbers, 0 to 1. on(id, info): called when an ability starts. */
  constructor(pet, roll = Math.random, on = null) { this.pet = pet; this.roll = roll; this.on = on; this.cd = {}; this.act = {}; this.rest = ''; this.t = 0; this.n = 0; this.log = []; this.who = 0; }
  get p() { const p = this.rest ? null : this.pet(); if ((p?.u || 0) !== this.who) { this.who = p?.u || 0; for (const k in this.act) this.act[k].t = 0; this.act = {}; } return p; }
  /** Everything stops: leaving a scene, starting a contest */
  clear(rest = '') { this.act = {}; this.rest = rest; }
  has(id) { return !!this.p?.ab.includes(id); }
  active(id) { return (this.act[id]?.t || 0) > 0; }
  /** Current strength of an ability that is running, else 0 */
  mod(id) { return this.active(id) && this.p ? this.act[id].v : 0; }
  pct(id) { return this.mod(id) / 100; }
  ready(id) { return this.has(id) && !(this.cd[id] > 0); }
  /** Strength it would have now, with Transcendent Instinct if that is running */
  power(id) { return strength(this.p, id, id === 'trans' ? 0 : this.mod('trans') / 100); }
  start(id) {
    const a = ABILITIES[id], q = this.power(id); this.cd[id] = Math.max(q.cd, 1); // a cooldown can never reach zero
    const chain = this.mod('trans') > 0; if (q.dur) this.act[id] = { v: q.v, t: q.dur, dur: q.dur }; this.n++; const e = { id, v: q.v, dur: q.dur, a }; this.log.push(id); if (this.log.length > 40) this.log.shift(); this.on?.(id, e); if (id !== 'trans' && !chain) this.fire('ability'); return e;
  }
  /** Something happened. Returns the abilities it started. */
  fire(ev) { const p = this.p, out = []; if (!p) return out; for (const id of p.ab) { const a = ABILITIES[id]; if (a.on !== ev || a.how === 'time' || this.cd[id] > 0) continue; const ch = this.power(id).ch; if (ch < 1 && this.roll() >= ch) { if (ev !== 'hit' && ev !== 'reward') this.cd[id] = Math.max(1, a.cd * 0.25); continue; } out.push(this.start(id)); } return out; }
  /** on: which conditions hold now, such as { foe: true, boss: true } */
  tick(dt, on = {}) { this.t += dt; for (const k in this.cd) if ((this.cd[k] -= dt) <= 0) delete this.cd[k]; for (const k in this.act) if ((this.act[k].t -= dt) <= 0) delete this.act[k]; const p = this.p; if (!p) return; for (const id of p.ab) { const a = ABILITIES[id]; if (a.how === 'time' && on[a.on] && !(this.cd[id] > 0) && !this.active(id)) this.start(id); } }
  /** For the display: 1 = ready, and what is running */
  view() { const p = this.pet(); return p ? p.ab.map((id) => ({ id, a: ABILITIES[id], on: this.active(id), left: this.act[id]?.t || 0, dur: this.act[id]?.dur || 1, cd: this.cd[id] || 0, k: this.cd[id] ? 1 - this.cd[id] / Math.max(1, ABILITIES[id].cd) : 1 })) : []; }
  /** One roll of Lucky Companion on an activity's pay. The caller still applies its own daily limit. */
  luck(v) { const e = this.fire('reward').find((x) => x.id === 'lucky'); return e ? { v: Math.round(v * (1 + e.v / 100)), lucky: true } : { v, lucky: false }; }
}

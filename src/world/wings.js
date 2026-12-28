// Which wings exist, how you get in and out, and the lift panel that lists every floor. Actions start with wg-.
import { Place } from './place.js';
import { STAGE, ARMORY } from './stagePlace.js';
import { MALL } from './mallPlace.js';
import { HOTEL } from './hotelPlace.js';
import { WELL } from './wellPlace.js';
import { LAGOON } from './lagoonPlace.js';
import { ROOMSW } from './roomsPlace.js';
import { SKY } from './skyPlace.js';
import { SERV } from './servPlace.js';
import { PORTAL, E314, E770, E001, E110 } from './earthPlaces.js';
import { MUSEUM, ARCHIVE, LAB } from './floorsA.js';
import { CLUB, OBS, DEEP } from './floorsB.js';
import { LAST, CREATOR } from './storyPlaces.js';
import { ARCADE } from './arcadePlace.js';
import { SECRET } from './secretPlace.js';
import { DIMS } from './dimPlace.js';
const DEFS = [ARCADE, SECRET, LAST, CREATOR, MUSEUM, ARCHIVE, LAB, CLUB, OBS, DEEP, STAGE, ARMORY, MALL, HOTEL, WELL, LAGOON, ROOMSW, SKY, SERV, PORTAL, E314, E770, E001, E110, ...DIMS];
/** Lift stops of the tower: where you step out on each floor */
const OUT = [[-4.2, -10], [-4.2, -10], [-4.2, -10], [-4.2, -10], [-4.2, -10], [-4.2, -10.4]];
export class Wings {
  constructor(g) { this.g = g; this.p = {}; for (const d of DEFS) this.p[d.id] = new Place(g, d); }
  get on() { return this.g.wing; }
  def(id) { return this.p[id]?.d; }
  /** May the player go in now? A reason, or nothing. */
  shut(id) { return this.p[id]?.d.shut?.(this.g) || null; }
  async go(id, at) { const w = this.p[id], g = this.g; if (!w || this.busy) return; const no = this.shut(id); if (no) return typeof no === 'string' ? g.ui.deny(no) : no(); if (g.show.on) { if (g.show.o) g.show.o.back = null; g.show.close(); } g.ui.closeAll(); if (g.fight.on) g.fight.stop(); g.wingT = id; this.busy = true; try { await w.enter(at); } finally { this.busy = false; } }
  /** The lift panel lists every floor, what is locked and how it opens */
  lift() { this.g.explore.lift(); }
  do(a, r) { if (a.slice(0, 3) !== 'wg-') return false; const g = this.g; if (a === 'wg-go') { const at = r[1] ? r.slice(1).map(Number) : null; if (g.wing?.id === r[0]) { g.ui.closeAll(); if (at) { g.wing.P.place(at[0], at[3] || 0, at[1], at[2]); } } else this.go(r[0], at); } if (a === 'wg-lift') this.lift(); if (a === 'wg-fl') { const L = +r[0], [x, z] = OUT[L]; g.ui.closeAll(); g.snd.play('ding'); g.travel(L, x, z, Math.PI); } if (a === 'wg-out') { const w = g.wing, o = w?.d.out; if (o) g.travel(...o); else w?.leave(); } return true; }
  tick() { const g = this.g; if (g.wing && !g.wing.on) g.wing = null; for (const k in this.p) if (this.p[k].on && this.p[k] !== g.wing) this.p[k].on = false; }
}

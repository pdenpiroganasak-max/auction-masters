// The companion on screen: what its abilities are doing, their light and sound, the movement they change, and the hints they give.
import { time } from '../core/i18n.js';
import { $, esc, vc } from './ui.js';
import { IC } from './icons.js';
import { rng } from '../core/math.js';
import { Companion } from '../life/companion.js';
import { ABILITIES, GROUPS, unit, strength } from '../life/abilities.js';
import { SPECIES } from '../life/animals.js';
import { SETS, BY, CATS } from '../auction/items.js';
import { demand, makeSession, kindOf, slotStart } from '../auction/engine.js';
import { dayKey } from '../auction/house.js';
const FX = { trail: [0.45, 0.85, 1], rise: [0.75, 0.95, 1], pulse: [0.4, 0.95, 0.85], blink: [0.65, 0.4, 1], surge: [1, 0.55, 0.25], shield: [0.45, 0.8, 1], bolt: [1, 0.92, 0.45], frost: [0.7, 0.93, 1], flame: [1, 0.45, 0.12], heal: [0.45, 1, 0.55], radar: [1, 0.82, 0.35], spark: [1, 0.85, 0.35], insight: [0.8, 0.62, 1] };
export class Pals {
  constructor(g) {
    this.g = g; this.comp = new Companion(() => g.s.pets.find((p) => p.u === g.s.buddy) || null, Math.random, (id, e) => this.started(id, e)); const el = this.el = document.createElement('button'); el.id = 'pal'; el.className = 'chip'; el.dataset.a = 'z-pal'; el.hidden = true; $('#hud').append(el); this.msg = document.createElement('div'); this.msg.id = 'palmsg'; this.msg.setAttribute('aria-live', 'polite'); $('#hud').append(this.msg); this.w = { walk: 0, sp: false, k: 0 }; this.key = '';
  }
  get s() { return this.g.s; }
  get pet() { return this.comp.pet(); }
  /** Where to draw: the scene on screen now */
  get spot() { const g = this.g; if (g.fight.on) return [g.fight.parts, g.fight.P]; if (g.grounds?.on) return [g.grounds.parts, g.grounds.P]; if (g.hall?.on) return [g.hall.parts, g.hall.P]; return [g.stage.parts, g.P]; }
  started(id, e) {
    const g = this.g, a = ABILITIES[id], [B, P] = this.spot, c = g.world.buddy(), col = FX[a.fx] || FX.pulse; if (c && !g.auc.on) { c.cast = 1; c.joy = Math.max(c.joy || 0, 0.8); } this.say(`<b style="color:${GROUPS[a.group][1]}">${a.name}</b> <span>${this.brief(id, e)}</span>`); g.snd.play('ab' + a.fx); this.dirty = true;
    if (B && P && !g.auc.on) { const o = { size: 0.06, life: 0.9, g: 0.2, speed: 1.4 }; if (a.fx === 'radar') for (let i = 0; i < 40; i++) B.burst(P.x + Math.cos(i * 0.157) * 1.6, P.y + 0.25, P.z + Math.sin(i * 0.157) * 1.6, 1, col, { ...o, speed: 0.5, r: 0.05, life: 1.1 }); else if (a.fx === 'shield') for (let i = 0; i < 36; i++) { const t = i * 2.4, y = (i / 36) * 2; B.burst(P.x + Math.cos(t) * 0.75, P.y + y, P.z + Math.sin(t) * 0.75, 1, col, { ...o, speed: 0.1, r: 0.02, g: 0, up: 0.1 }); } else if (a.fx === 'heal') B.burst(P.x, P.y + 0.4, P.z, 22, col, { ...o, r: 0.9, up: 1.2, speed: 0.4 }); else if (a.fx === 'rise') B.burst(P.x, P.y + 0.1, P.z, 24, col, { ...o, r: 1.0, up: 2.0, speed: 0.3 }); else if (a.fx === 'surge') B.burst(P.x, P.y + 1.1, P.z, 26, col, { ...o, speed: 2.4, size: 0.07 }); else B.burst(P.x, P.y + 0.7, P.z, 16, col, { ...o, r: 0.7 }); if (c) B.burst(c.x, c.y + c.height * 0.7, c.z, 14, col, { ...o, speed: 1.1, r: 0.3 }); }
    if (['insight', 'predict', 'memory'].includes(id) && g.ui.app) g.ui.drawPhone(true);
  }
  brief(id, e) { const u = ABILITIES[id].u, d = e.dur ? `, ${e.dur} s` : ''; return `${u === 'n' ? '' : `+${unit(u, e.v)}`}${d}`.replace(/^, /, ''); }
  say(h) { this.msg.innerHTML = `<div class="chip">${h}</div>`; this.mt = 2.6; }
  // ---------- movement in any scene
  /** Watch the player's feet, start what fits, and set the speed changes. P: a Player */
  feet(dt, P) {
    const c = this.comp, w = this.w; if (this.lastP !== P) { this.lastP = P; w.k = P.kick; w.sp = false; P.onKick = () => { c.fire('jump'); this.boost(P); }; } if (!P.air && !P.seat && P.speed > 1 && !P.sprinting) { if ((w.walk += dt) > 0.6) { w.walk = 0; c.fire('walk'); } } else w.walk = 0;
    if (P.sprinting && !w.sp && !P.air) { c.fire('sprint'); const b = c.fire('burst').find((e) => e.id === 'blink'); if (b) P.burst = { t: 0.22, v: b.v / 0.22 }; } w.sp = P.sprinting; if (P.air && P.vy < -2.4) c.fire('fall'); this.boost(P);
  }
  boost(P) { const c = this.comp, b = P.boost; b.run = 1 + c.pct('swift'); b.sprint = 1 + c.pct('sprint'); b.jump = 1 + c.pct('jump'); b.fall = 1 - c.pct('feather'); }
  /** Quick Interaction shortens anything that takes a moment */
  quick(t) { this.comp.fire('interact'); return t * (1 - this.comp.pct('quick')); }
  still(P) { const b = P.boost; b.run = b.sprint = b.jump = b.fall = 1; P.burst = null; }
  // ---------- one frame, whichever scene is on
  tick(dt) {
    const g = this.g, c = this.comp, net = g.online.on, contest = g.fight.on && !!g.fight.opt?.duel; const rest = contest ? 'duel' : net ? 'live' : g.life.ring ? 'show' : ''; if (rest !== c.rest) { if (rest) c.clear(rest); else c.rest = ''; this.dirty = true; } const F = g.fight.on && !contest, own = F || g.grounds?.on || g.hall?.on; if (g.hall?.on) c.tick(dt, { market: !!g.ui.pan?.startsWith('m-') }); // the arena and the grounds advance the clock themselves
    if (!own) { const app = g.ui.app, on = { market: app === 'auctions' || app === 'market' || g.auc.on && !g.house.live?.e, collection: app === 'sets' || app === 'collection' }; c.tick(dt, on); if (g.mode === 'play' && !rest && !g.prison.on && !g.story.on && !g.court0.on) this.feet(dt, g.P); else this.still(g.P); }
    if (this.mt > 0 && (this.mt -= dt) <= 0) this.msg.innerHTML = ''; this.draw();
  }
  draw() {
    const g = this.g, p = this.pet, show = !!p && g.mode === 'play' && !g.auc.on && !g.online.on && !g.prison.on && !g.story.on && !g.court0.on && !g.arcade.on && !g.bench.on && !g.life.on && !(g.fight.on && g.fight.opt?.duel); if (this.el.hidden === show) this.el.hidden = !show; if (!show) return; const V = this.comp.view(), k = p.u + p.name + V.map((v) => v.id + (v.on ? Math.ceil(v.left / v.dur * 12) : 'c' + Math.round(v.k * 12))).join() + this.comp.rest; if (k === this.key) return; this.key = k;
    this.el.innerHTML = `<i class="paw" style="--c:#efc679">${IC.paw}</i>${V.length ? V.map((v) => { const k2 = v.on ? v.left / v.dur : v.k; return `<i class="pb ${v.on ? 'on' : v.k >= 1 ? 'rd' : ''}" style="--c:${GROUPS[v.a.group][1]};--k:${Math.round(k2 * 360)}deg" title="${v.a.name}">${v.a.name.split(' ').map((w) => w[0]).join('')}</i>`; }).join('') : ''}`; this.el.setAttribute('aria-label', `Companion: ${p.name}`);
  }
  // ---------- hints
  /** Extra lines from a visitor while Social Aura holds */
  talk(n) { const c = this.comp; c.fire('talk'); const v = Math.floor(c.mod('social')); if (!v) return []; const H = this.g.house, r = rng('aura' + n.name + H.next.slot), day = H.now() + 864e5, lot = H.next.lots.find((l) => !l.hidden), D = Object.keys(CATS).map((k) => [k, demand(k, dayKey(day))]).sort((a, b) => b[1] - a[1]), Z = H.zoo.stock().filter((x) => !x.sold); return r.shuffle([lot && `Between us, the ${lot.item.name} is the lot people came for tonight.`, `Hold on to anything in ${CATS[D[0][0]]}. Tomorrow they will want it more.`, `Do not buy ${CATS[D[D.length - 1][0]]} to sell tomorrow. Trust me on that.`, Z.length && `The Animal Dealer has a ${SPECIES[Z[0].p.sp].name} today. It looked at me as if I owed it money.`, 'Your friend there has good manners. It opened this conversation, you know.'].filter(Boolean)).slice(0, v); }
  /** What the house knows, shown inside the phone while an ability runs */
  block(app) {
    const c = this.comp, H = this.g.house, out = [], box = (id, h) => `<div class="block pal-b"><b style="color:${GROUPS.wit[1]}">${ABILITIES[id].name}</b>${h}</div>`; if (app === 'auctions' || app === 'market') { if (c.active('insight')) { const day = dayKey(H.now() + 864e5); out.push(box('insight', `<span class="sm mut">Tomorrow’s demand</span>${Object.keys(CATS).map((k) => [k, demand(k, day)]).sort((a, b) => Math.abs(b[1] - 1) - Math.abs(a[1] - 1)).slice(0, c.mod('insight')).map(([k, v]) => `<div class="row sp sm"><span>${CATS[k]}</span><b class="${v >= 1 ? 'green' : 'red'}">${Math.round(v * 100)}%</b></div>`).join('')}`)); } if (c.active('predict')) out.push(box('predict', `<span class="sm mut">After the next session</span>${Array.from({ length: Math.floor(c.mod('predict')) }, (_, i) => { const q = makeSession(H.next.slot + 1 + i); return `<div class="row sp sm"><span>${kindOf(q).name}</span><b class="num">${time(slotStart(q.slot))}</b></div>`; }).join('')}`)); }
    if ((app === 'sets' || app === 'collection') && c.active('memory')) { const L = this.missing(Math.floor(c.mod('memory'))); out.push(box('memory', L.length ? L.map(([q, id]) => `<div class="row sp sm"><span>${BY[id].name}</span><span class="mut">${q.name}</span></div>`).join('') : '<span class="sm mut">No set has been started yet.</span>')); } return out.join('');
  }
  missing(n) { const s = this.s, L = []; for (const q of SETS) { const have = q.items.filter((i) => s.inv.some((x) => x.itemId === i)); if (have.length && have.length < q.items.length) for (const i of q.items) if (!have.includes(i)) L.push([q, i]); } return L.slice(0, n); }
  /** The first check on a lot in the house's own auctions */
  inspect(e) { const c = this.comp, l = e?.lot; if (!e?.p || e.pal || this.g.online.on || !this.pet) return; e.pal = {}; for (const x of c.fire('inspect')) { if (x.id === 'appraise') { const mid = (l.low + l.high) / 2, k = x.v / 100, m = mid + (l.truth.genuine - mid) * k, h = (l.high - l.low) / 2 * (1 - k); e.pal.band = [Math.round((m - h) / 10) * 10, Math.round((m + h) / 10) * 10]; } if (x.id === 'authentic') { const good = l.truth.state === 'authentic' || l.truth.state === 'disputed', right = rng('pal' + l.seed)() < x.v / 100, up = good === right; e.p.ev.push({ method: 'pal', lean: up ? 1 : -1, text: up ? 'Your companion leans in and stays calm.' : 'Your companion will not go near it.' }); } } }
}
export { strength, esc, vc };

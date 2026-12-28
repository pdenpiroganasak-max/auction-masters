// Reactions of the special Thai languages: a short line on the screen when something happens. Nothing here changes the game; with an ordinary language it is silent.
import { pack } from '../core/i18n.js';
/** Which notification belongs to which moment. The titles are the English texts of the game, before they are translated. */
const WHEN = [[/^(Verified authentic)$/, 'real'], [/^It was a copy$/, 'fake'], [/more VC than you have|cannot cover that|Not enough VC|not enough VC|You need \d.*VC/i, 'poor'], [/^Trade complete$/, 'trade'], [/rewards? claimed|^Stipend|^Bounty paid|^Season tier|^Claim paid|Task complete/, 'reward'], [/ is yours$/, 'reward']];
/** Texts that must never be joked about: the story and everything that explains a technical problem */
const QUIET = (g) => g.saga?.mode || g.story?.on || g.langs?.back !== null;
export class Reactions {
  constructor(g) {
    this.g = g; this.t = 0; this.last = ''; this.n = {}; this.gap = 0; this.el = Object.assign(document.createElement('div'), { id: 'react', hidden: true }); this.el.setAttribute('translate', 'no'); this.el.setAttribute('role', 'status'); document.body.append(this.el); const me = this;
    const note = g.ui.note.bind(g.ui); g.ui.note = (n) => { note(n); for (const [re, c] of WHEN) if (re.test(n?.title || '')) { me.say(c); break; } };
    const on = g.auc.onEvent.bind(g.auc); g.auc.onEvent = (v) => { on(v); const e = g.house.live?.e; if (v.type === 'sold' && g.auc.on && e) { const r = e.lot?.item?.r ?? 0; if (v.winner === 'you' || e.result?.winner === 'you') me.say(r >= 4 ? 'rare' : 'lot_win', 1); else if (e.bids?.some?.((b) => (b.who || b.id) === 'you')) me.say('lot_lose', 1); } };
    const F = g.fight, st = F.start.bind(F), en = F.end.bind(F); F.start = (...a) => { const r = st(...a); const o = a[1] || {}; me.later(o.duel || o.pvp || (g.online?.match && o.make) ? 'pvp' : me.boss(a[0]) ? 'boss' : '', 2.6); return r; }; F.end = (w, ...a) => { const r = en(w, ...a); if (typeof w === 'boolean') me.later(w ? 'win' : 'lose', 1.1); return r; };
    const A = g.arcade, ae = A.end.bind(A); A.end = (...a) => { const r = ae(...a), x = A.res; if (x && !x.duo && (x.x?.best || x.x?.rec || x.best || x.rec)) me.later('record', 0.8); return r; };
    const L = g.house.life, h = L.hatch.bind(L); L.hatch = (...a) => { const r = h(...a); if (r && !r.err) me.later('hatch', 1.4); return r; };
  }
  boss(id) { return /warden|alex|legend|finale|champ|storm|boss|leviathan/i.test(String(id)); }
  event(t) { if (t === 'session') this.say('auction'); }
  later(c, sec) { if (!c) return; clearTimeout(this.w); this.w = setTimeout(() => this.say(c, 1), sec * 1000); }
  /** One line for a moment. The same line is not used twice in a row, and lines keep their distance unless the moment is important. */
  say(c, big) {
    const P = pack(), L = P?.react?.[c], now = performance.now(); if (!L || this.g.s.settings.react === false || QUIET(this.g) || (!big && now < this.gap)) return ''; this.n[c] = ((this.n[c] ?? Math.floor(Math.random() * L.length)) + 1) % L.length; const x = L[this.n[c]];
    this.gap = now + 7000; return this.line(x);
  }
  line(x) {
    const P = pack(); if (!x || !P) return ''; this.last = x; this.t = 3; this.el.textContent = x; this.el.className = 'p-' + P.id; this.el.hidden = true; void this.el.offsetWidth; this.el.hidden = false; return x;
  }
  tick(dt) { if (this.t > 0 && ((this.t -= dt) <= 0 || QUIET(this.g))) { this.t = 0; this.el.hidden = true; } }
}

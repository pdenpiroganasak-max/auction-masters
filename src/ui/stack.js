// The left column of the screen: floor, goal, companion, group, live event. Each stands under the one above, whatever is shown at the moment. Also keeps the ringing telephone away from open screens.
const COL = ['where', 'goal', 'pal', 'palmsg', 'circ', 'flive'], MOVE = new Set(['circ', 'flive']);
const seen = (e) => e && !e.hidden && e.offsetHeight > 0 && e.style.visibility !== 'hidden';
export function stack(g) {
  const lift = document.getElementById('lift'), pal = document.getElementById('pal'), up = seen(lift), ask = seen(document.querySelector('[data-a="n-yes"]')), W = innerWidth, H = innerHeight; if (pal) pal.style.visibility = (up || ask) && W < 700 ? 'hidden' : ''; let y = 0;
  for (const k of COL) { const e = document.getElementById(k); if (!seen(e)) continue; if (MOVE.has(k) && y) { const t = Math.round(y + 8) + 'px'; if (e.style.top !== t) e.style.top = t; } const b = e.getBoundingClientRect(); if (b.left < W * 0.3 && b.bottom < H * 0.72) y = Math.max(y, b.bottom); }
  const call = document.getElementById('call'), busy = g.ui.open() || g.bench.on || g.court.on || g.life.on || g.arcade.on || g.story.on || g.input.editing || g.auc.on || g.show.on || seen(document.querySelector('[data-a="n-yes"]')); if (call) { const v = call.className === 'in' && busy ? 'hidden' : ''; if (call.style.visibility !== v) call.style.visibility = v; } g.ringHold = !!busy; return up;
}

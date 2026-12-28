// Investigation: each method looks at one kind of evidence, can be wrong, and never reveals the whole truth.
// Rivals use exactly the same function with their own random stream, so nobody sees hidden data.
export const METHODS = [
  { id: 'visual', name: 'Visual Inspection', secs: 2.5, fee: 0, rel: 0.64, up: 0.45, dn: 0.75 },
  { id: 'cert', name: 'Certificate Verification', secs: 3, fee: 0, rel: 0.70, up: 0.55, dn: 0.95 },
  { id: 'prov', name: 'Provenance Check', secs: 4, fee: 0, rel: 0.74, up: 0.70, dn: 1.05 },
  { id: 'hist', name: 'Historical Check', secs: 4, fee: 0, rel: 0.74, up: 0.70, dn: 1.05 },
  { id: 'mat', name: 'Material Analysis', secs: 5.5, fee: 0, rel: 0.83, up: 1.00, dn: 1.55 },
  { id: 'expert', name: 'Expert Appraisal', secs: 5, fee: 90, rel: 0.84, up: 1.05, dn: 1.55 },
  { id: 'scan', name: 'Advanced Scanner', secs: 7, fee: 0, rel: 0.91, up: 1.55, dn: 2.30, limit: 1 },
];
/** Hands-on tools for items you can hold. Not available in the hall. */
export const BENCH = [{ id: 'lamp', name: 'Raking lamp', rel: 0.68, up: 0.45, dn: 0.75 }, { id: 'uv', name: 'UV lamp', rel: 0.76, up: 0.70, dn: 1.10 }, { id: 'loupe', name: 'Loupe', rel: 0.78, up: 0.75, dn: 1.15 }];
/** The same seven checks have their own names when the lot is an egg */
export const EGGM = { visual: 'Condition Check', cert: 'Rarity Assessment', prov: 'Origin Analysis', hist: 'Species Records', mat: 'Shell Analysis', expert: 'Hatchery Keeper', scan: 'Egg Scanner' };
export const mname = (m, cat) => cat === 'egg' && EGGM[m.id] || m.name;
export const MBY = Object.fromEntries([...METHODS, ...BENCH, { id: 'pal', name: 'Authenticity Sense', rel: 0.6, up: 0.9, dn: 1.3 }].map((m) => [m.id, m]));
const TXT = {
  lamp: [['Low light shows uneven, hand-made tool strokes.'], ['Low light shows perfectly parallel machine lines.', 'The dents all have the same depth. Someone used one hammer, once.'], ['The surface was polished at some point. The marks are gone.']],
  uv: [['Old varnish glows evenly, with no fresh patches.'], ['Modern glue lights up along one edge.', 'The “old” finish glows like last year’s paint.'], ['A small patch glows. It could be an old repair.']],
  loupe: [['Fine wear crosses the decoration, as real age does.'], ['The scratches stop exactly where the decoration starts.', 'Tiny casting bubbles, on something said to be carved.'], ['The edges are worn smooth. There is nothing left to read.']],
  visual: [['Wear sits where hands would rest. Tool marks look period-correct.'], ['Wear pattern is too even, as if applied in one sitting.', 'The patina stops in a straight line.'], ['Surface is clean. Nothing obviously right or wrong.']],
  cert: [['Certificate number and seal match the registry.'], ['The certificate’s seal is from the wrong decade.', 'Registry shows this number on a different item.'], ['Certificate is genuine but describes the item only loosely.']],
  prov: [['Unbroken chain of owners, each sale recorded.'], ['Two owners in the chain never met or traded.', 'A gap of forty years with no explanation.'], ['Older records were lost. The recent ones are fine.']],
  hist: [['Style and subject fit the claimed period.'], ['One motif was not used until much later.', 'No contemporary source mentions it, and one should.'], ['Sources disagree about pieces like this.']],
  mat: [['Material age and composition match the claim.'], ['A modern binder shows up in the sample.', 'Metal is far too pure for its supposed date.'], ['Sample is mixed. Possible old restoration.']],
  expert: [['The appraiser would sign for it.'], ['The appraiser declined to sign and asked who is selling.'], ['The appraiser wants more time than the auction allows.']],
  scan: [['Internal structure is consistent and undisturbed.'], ['Internal seam and filler found beneath the surface.'], ['Shielding inside the item blurs the scan.']],
};
/** @returns {{method, lean: 1|0|-1, text}} lean +1 supports authenticity, -1 contradicts, 0 inconclusive */
export function investigate(lot, id, r) {
  const m = MBY[id], t = lot.truth, x = r(); let lean;
  if (t.state === 'authentic') lean = x < m.rel ? 1 : x < m.rel + (1 - m.rel) * 0.62 ? 0 : -1;
  else if (t.state === 'disputed') lean = x < 0.34 ? 1 : x < 0.68 ? 0 : -1;
  else { const d = m.rel * (1 - t.craft * 0.45); lean = x < d ? -1 : x < d + (1 - d) * 0.55 ? 0 : 1; }
  const list = TXT[id][lean > 0 ? 0 : lean < 0 ? 1 : 2]; return { method: id, lean, text: list[Math.floor(r() * list.length)] };
}
/** Move a belief by one more piece of evidence */
export const nudge = (b, id, lean) => { const m = MBY[id], l = logit(Math.min(0.97, Math.max(0.03, b))) + (lean > 0 ? m.up : lean < 0 ? -m.dn : 0); return Math.min(0.97, Math.max(0.03, 1 / (1 + Math.exp(-l)))); };
const logit = (p) => Math.log(p / (1 - p));
/** Belief that the lot is authentic, 0.03 to 0.97. Certainty is only available after verification. */
export function belief(prior, ev) { let l = logit(Math.min(0.95, Math.max(0.05, prior))); for (const e of ev) { const m = e.public ? { up: 1.3, dn: 1.9 } : MBY[e.method]; l += e.lean > 0 ? m.up : e.lean < 0 ? -m.dn : 0; } return Math.min(0.97, Math.max(0.03, 1 / (1 + Math.exp(-l)))); }

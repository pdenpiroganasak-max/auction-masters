// Item database. All names and lore are original to AUCTION MASTERS (proposals, not LOST FRONTIER canon) except the
// legendary equipment requested in the design bible (Mjölnir, Excalibur, Aegis, Divine Bow).
export const CATS = { relic: 'Ancient Relics', tech: 'Lost Technology', mystery: 'Mystery Items', art: 'Artworks', doc: 'Rare Documents', gear: 'Auction Equipment', egg: 'Creature Eggs', myth: 'Mythological Artifacts', weapon: 'Legendary Weapons', divine: 'Divine Equipment' };
export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RCOL = ['#b9c4d2', '#6fd6a0', '#5fb2ff', '#c08bff', '#ffc65c'];
const I = (id, name, cat, r, value, model, use, desc) => ({ id, name, cat, r, value, model, use, desc });
export const ITEMS = [
  I('amphora', 'Sunken Harbour Amphora', 'relic', 0, 420, 'amphora', 'Gallery display', 'Raised from a drowned quay with its wax seal intact. The painted band shows a fleet that never came home.'),
  I('diadem', 'Diadem of the Quiet Queen', 'relic', 3, 4800, 'diadem', 'Collection, competition', 'Seven points, one missing stone. Court records say she removed it herself.'),
  I('scarab', 'Lapis Scarab Seal', 'relic', 1, 860, 'scarab', 'Collection, trading', 'A signet pressed into ten thousand treaties. The underside still carries clay.'),
  I('mask', 'Obsidian Whisper Mask', 'mystery', 2, 1950, 'mask', 'Collection', 'Wearers report hearing the room a second before it speaks.'),
  I('astrolabe', 'Meridian Astrolabe', 'gear', 2, 2300, 'astrolabe', 'Gallery display, trading', 'Tuned to a sky with two extra stars. The error, if it is one, is perfectly consistent.'),
  I('chrono', 'Stalled Chrono-Engine', 'tech', 3, 5600, 'chrono', 'Restoration', 'Its teeth advance once each century. It is due.'),
  I('prism', 'Memory Prism', 'tech', 2, 2700, 'prism', 'Collection', 'Hold it to the light and someone else’s afternoon crosses the wall.'),
  I('moth', 'Clockwork Moth', 'tech', 1, 980, 'moth', 'Gallery display', 'Still turns its head toward lamps. No maker’s mark, no key.'),
  I('strongbox', 'Unopened Strongbox', 'mystery', 1, 740, 'strongbox', 'Open it once verified', 'Three locks, three different centuries. Something inside slides when tilted.'),
  I('cube', 'The Patient Cube', 'mystery', 3, 4200, 'cube', 'Collection', 'Solve one face and it quietly rearranges another.'),
  I('lantern', 'Signal Lantern No. 9', 'mystery', 0, 380, 'lantern', 'Collection', 'Lanterns one through eight were found lit.'),
  I('paint1', 'Dusk Over the Third Harbour', 'art', 1, 1150, 'paint0', 'Gallery display', 'Oil on panel. The varnish hides a second skyline underneath.'),
  I('paint2', 'Study for a Loud Silence', 'art', 2, 2450, 'paint1', 'Gallery display', 'The artist sold it twice and stole it back once.'),
  I('knot', 'Endless Knot, Bronze', 'art', 0, 510, 'knot', 'Gallery display', 'Follow the line with a finger. Everyone stops at the same place.'),
  I('folio', 'Cartographer’s Lost Folio', 'doc', 2, 2100, 'folio', 'Study it: faster checks on mystery items and art', 'Coastlines that match nothing, annotated in a careful, tired hand.'),
  I('scroll', 'Treaty of the Two Rivers', 'doc', 1, 890, 'scroll', 'Study it: faster checks on relics and myths', 'Signed by both kings and one unexplained third party.'),
  I('ledger', 'First Tower Ledger', 'doc', 3, 3900, 'ledger', 'Study it: faster checks on five categories', 'Lists every buyer from the opening night. One name has been cut out.'),
  I('scanner', 'Prototype Artifact Scanner', 'gear', 1, 1250, 'scanner', 'Equipment: your hall scans run faster', 'The bench model that started the Authentication Center. Slightly too honest.'),
  I('gavel', 'The Founding Gavel', 'gear', 3, 3600, 'gavel', 'Collection', 'Struck once to open the tower and once to end an argument.'),
  I('paddle', 'Gilded Bidding Paddle', 'gear', 0, 460, 'paddle', 'Equipment: one extra bid action', 'Number 000. Nobody remembers issuing it.'),
  I('eggfox', 'Forest Egg', 'egg', 1, 1200, 'egg0', 'Hatchery', 'Warm on the side facing the nearest tree.'),
  I('eggwolf', 'Shadow Egg', 'egg', 2, 2050, 'egg1', 'Hatchery', 'Condensation forms on it at moonrise.'),
  I('eggdeer', 'Crystal Egg', 'egg', 2, 3300, 'egg2', 'Hatchery', 'Rings a clear note when set down gently.'),
  I('eggfrost', 'Frost Egg', 'egg', 3, 5700, 'egg3', 'Hatchery', 'The display case has cracked twice. The egg has not.'),
  I('horn', 'Horn of the Deep Court', 'myth', 2, 2900, 'horn', 'Collection', 'Sounded once a tide. Ships still slow down for it.'),
  I('plume', 'Phoenix Plume in Amber', 'myth', 3, 5900, 'plume', 'Collection', 'The amber is warm. It has been warm since it was catalogued.'),
  I('compass', 'Rift Compass', 'tech', 3, 6400, 'compass', 'Collection', 'Four needles, none agreeing on north, all agreeing on somewhere.'),
  I('star', 'Folded Star', 'mystery', 4, 12800, 'star', 'Collection', 'Light bends around it as though the room were making space.'),
  I('mjolnir', 'Mjölnir', 'weapon', 4, 21000, 'mjolnir', 'Collection, arena combat', 'Heavier in some hands than others. The runes brighten before storms.'),
  I('excalibur', 'Excalibur', 'weapon', 4, 19500, 'excalibur', 'Collection, arena combat', 'The edge has never been sharpened. Nobody has found a reason to.'),
  I('aegis', 'Aegis', 'divine', 4, 18000, 'aegis', 'Collection, arena combat', 'Every arrow ever loosed at it is said to have changed its mind.'),
  I('bow', 'Divine Bow', 'divine', 4, 17200, 'bow', 'Collection, arena combat', 'Strung with light. It hums when aimed at something true.'),
  // Phase 4 eggs and Phase 5 equipment. Added at the end so catalogue numbers never change.
  I('eggrabbit', 'Common Egg', 'egg', 0, 900, 'egg4', 'Hatchery', 'Nobody can explain it. It is, however, very soft.'),
  I('eggbird', 'Bird Egg', 'egg', 1, 1500, 'egg5', 'Hatchery', 'It weighs less every morning.'),
  I('egglynx', 'Thunder Egg', 'egg', 2, 3000, 'egg6', 'Hatchery', 'Clicks against metal. Keep it away from door handles.'),
  I('eggphoenix', 'Flame Egg', 'egg', 3, 4900, 'egg7', 'Hatchery', 'The nest around it has been replaced four times.'),
  I('eggancient', 'Ancient Egg', 'egg', 4, 13000, 'egg8', 'Hatchery', 'Listed as a boulder in three separate surveys.'),
  I('eggceleste', 'Celestial Egg', 'egg', 4, 16000, 'egg9', 'Hatchery', 'Its shadow falls toward the light.'),
  I('armor', 'Dawnplate', 'divine', 4, 16500, 'dawnplate', 'Combat armour', 'Beaten from one sheet at first light. It has never been dented twice in the same place.'),
  I('charm', 'Tidecaller Charm', 'myth', 3, 5200, 'charm', 'Combat accessory', 'Warm when the sea is calm. The sea is a long way from here.'),
  // The other nine of the nineteen egg types
  I('aquaegg', 'Aquatic Egg', 'egg', 1, 1800, 'egg10', 'Hatchery', 'Leaves a small puddle, and will not say how.'),
  I('goldegg', 'Golden Egg', 'egg', 2, 3150, 'egg11', 'Hatchery', 'Three people have tried to sell it as solid gold. It is better than that.'),
  I('voidegg', 'Void Egg', 'egg', 3, 5200, 'egg12', 'Hatchery', 'Looking at it from both sides gives two different answers.'),
  I('mythegg', 'Mythical Egg', 'egg', 4, 19500, 'egg13', 'Hatchery', 'The shell is covered in a story. The ending is on the inside.'),
  I('dragonegg', 'Dragon Egg', 'egg', 4, 19800, 'egg14', 'Hatchery', 'The scales are not painted on.'),
  I('hugeegg', 'Colossal Egg', 'egg', 3, 5800, 'egg15', 'Hatchery', 'Delivered by crane. The crane has asked not to do it again.'),
  I('divineegg', 'Divine Egg', 'egg', 4, 23000, 'egg16', 'Hatchery', 'People lower their voices near it without knowing why.'),
  I('transegg', 'Transcendent Egg', 'egg', 4, 31000, 'egg17', 'Hatchery', 'It was catalogued the day before it arrived.'),
  I('primoegg', 'Primordial Egg', 'egg', 4, 33000, 'egg18', 'Hatchery', 'Older than the stone it was found in.'),
];
export const BY = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const SETS = [
  { id: 'royal', name: 'Ancient Royal Collection', items: ['amphora', 'scarab', 'diadem'], title: 'Keeper of Crowns', reward: 900 },
  { id: 'lost', name: 'Lost Technology Collection', items: ['moth', 'prism', 'chrono'], title: 'Archive Engineer', reward: 1100 },
  { id: 'dimension', name: 'Dimension Relic Collection', items: ['cube', 'compass', 'star'], title: 'Rift Curator', reward: 2600 },
  { id: 'golden', name: 'Golden Era Collection', items: ['paddle', 'scanner', 'astrolabe', 'gavel'], title: 'Voice of the Hall', reward: 900 },
  { id: 'creature', name: 'Legendary Creature Collection', items: ['eggfox', 'eggwolf', 'eggdeer', 'eggfrost'], title: 'Hatchery Patron', reward: 2400 },
  { id: 'mystery', name: 'Mysterious Artifact Collection', items: ['lantern', 'strongbox', 'mask'], title: 'Friend of Riddles', reward: 600 },
  { id: 'myth', name: 'Mythology Collection', items: ['horn', 'plume', 'aegis', 'excalibur', 'mjolnir', 'bow'], title: 'Mythwright', reward: 8000 },
];
/** public: what buyers are told. p: chance [authentic, disputed, replica, forged]. protect: covered by buyer protection */
export const SELLERS = {
  trusted: { name: 'Trusted Collector', prior: 0.92, p: [0.92, 0.04, 0.03, 0.01], protect: true, note: 'Long, clean record with the house.' },
  antique: { name: 'Antique Dealer', prior: 0.80, p: [0.80, 0.08, 0.08, 0.04], protect: true, note: 'Knows the stock. Occasionally fooled.' },
  fresh: { name: 'New Seller', prior: 0.72, p: [0.74, 0.08, 0.09, 0.09], protect: true, note: 'First consignment. No record either way.' },
  mystery: { name: 'Mystery Seller', prior: 0.62, p: [0.62, 0.12, 0.10, 0.16], protect: false, note: 'Identity withheld. Sold as seen.' },
  forger: { name: 'Forgery Dealer', prior: 0.35, p: [0.35, 0.12, 0.25, 0.28], protect: false, note: 'Fined for selling copies. Some lots are real. Sold as seen.' },
  suspicious: { name: 'Suspicious Dealer', prior: 0.45, p: [0.45, 0.12, 0.15, 0.28], protect: false, note: 'Two past disputes. Sold as seen.' },
};
export const STATES = { authentic: { name: 'Authentic', f: 1 }, disputed: { name: 'Disputed', f: 0.52 }, replica: { name: 'Replica', f: 0.16 }, forged: { name: 'Forged', f: 0.06 } };

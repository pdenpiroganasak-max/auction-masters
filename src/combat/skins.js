import { FLSKIN } from '../live/rewards.js';
// Weapon skins. A skin is a look: model shape, colours, glow, trail and hit sparks. It has no number that the fight engine reads.
const K = (cls, name, rar, src, price, st, trail, note) => ({ cls, name, rar, src, price, st, trail, note });
export const SKINS = {
  ...FLSKIN(K),
  s_ivory: K('sword', 'Ivory Letter', 'common', 'perm', 400, { m: '#fff6e4', g: '#b98c5a', v: 1 }, [1, 0.95, 0.85], 'Pale steel with a paper-white edge.'),
  s_reef: K('sword', 'Reef Runner', 'rare', 'perm', 1100, { m: '#7fe0cf', g: '#2f6f7a', glow: '#6ff0dc', v: 2 }, [0.4, 1, 0.9], 'The colour of shallow water at noon.'),
  s_nightmail: K('sword', 'Night Mail', 'epic', 'rotate', 2200, { m: '#2c3158', g: '#8f9cff', glow: '#9fb0ff', v: 3 }, [0.55, 0.6, 1], 'Dark blue, with a line of light like a train window.'),
  g_oak: K('great', 'Old Gate', 'common', 'perm', 450, { m: '#8a6a4a', g: '#4a3626', v: 0 }, [0.95, 0.8, 0.55], 'Wood-toned steel, as if cut from a door.'),
  g_glacier: K('great', 'Glacier', 'rare', 'perm', 1200, { m: '#c4ecff', g: '#5a86a8', glow: '#a6ecff', v: 2 }, [0.6, 0.92, 1], 'A slow, cold slab.'),
  g_furnace: K('great', 'Furnace Door', 'epic', 'rotate', 2400, { m: '#3a2a28', g: '#c06a34', glow: '#ff8a3a', v: 4 }, [1, 0.5, 0.2], 'Dark iron with fire behind it.'),
  p_bamboo: K('spear', 'Green Bamboo', 'common', 'perm', 400, { m: '#d8e8c0', g: '#5a8a4a', v: 0 }, [0.7, 1, 0.6], 'A simple green shaft.'),
  p_kingfisher: K('spear', 'Kingfisher', 'rare', 'perm', 1150, { m: '#5ac8f0', g: '#e08a3a', glow: '#7fe0ff', v: 1 }, [0.3, 0.8, 1], 'Blue above, orange below.'),
  p_comet: K('spear', 'Comet Tail', 'epic', 'rotate', 2300, { m: '#f0ecff', g: '#6a5ab0', glow: '#c8b8ff', v: 4 }, [0.8, 0.7, 1], 'A thin thread of light runs its whole length.'),
  d_peach: K('dual', 'Peach and Plum', 'common', 'perm', 420, { m: '#ffd0b8', g: '#8a4a6a', v: 1 }, [1, 0.75, 0.7], 'One pair, two warm colours.'),
  d_circuit: K('dual', 'Circuit', 'rare', 'perm', 1200, { m: '#2f3a44', g: '#3ad0a0', glow: '#5affc0', v: 4 }, [0.35, 1, 0.7], 'Green light in dark glass.'),
  d_moth: K('dual', 'Lantern Moth', 'epic', 'rotate', 2350, { m: '#f6e0b0', g: '#8a6a3a', glow: '#ffd88a', v: 3 }, [1, 0.85, 0.5], 'Curved like wings at a window.'),
  h_brick: K('hammer', 'Red Brick', 'common', 'perm', 430, { m: '#b0583c', g: '#5a3a2a', v: 0 }, [1, 0.6, 0.4], 'Exactly what it says.'),
  h_bellfounder: K('hammer', 'Bellfounder', 'rare', 'perm', 1200, { m: '#d0a050', g: '#7a5428', glow: '#ffd070', v: 1 }, [1, 0.85, 0.4], 'Cast from bell metal.'),
  h_geode: K('hammer', 'Geode', 'epic', 'rotate', 2400, { m: '#5a5068', g: '#b8a0d8', glow: '#d08cff', v: 4 }, [0.8, 0.5, 1], 'Plain stone outside, crystal within.'),
  b_willow: K('bow', 'Willow', 'common', 'perm', 400, { m: '#a88a5a', g: '#5a7a4a', v: 1 }, [0.75, 0.95, 0.6], 'Bends without complaint.'),
  b_harbour: K('bow', 'Harbour Light', 'rare', 'perm', 1150, { m: '#e8eef6', g: '#c0483a', glow: '#ff8a7a', v: 2 }, [1, 0.5, 0.45], 'White and red, like the end of a pier.'),
  b_swallow: K('bow', 'Swallowtail', 'epic', 'rotate', 2300, { m: '#26345a', g: '#e8c070', glow: '#8fb8ff', v: 4 }, [0.55, 0.75, 1], 'Four feathers on each limb.'),
  t_birch: K('staff', 'White Birch', 'common', 'perm', 420, { m: '#d8f0ff', g: '#d8cdb8', v: 0 }, [0.85, 0.95, 1], 'Pale bark and a clear stone.'),
  t_vineyard: K('staff', 'Vineyard', 'rare', 'perm', 1200, { m: '#a060c0', g: '#5a4a2a', glow: '#c880ff', v: 2 }, [0.75, 0.45, 1], 'A living ring around a purple light.'),
  t_lighthouse: K('staff', 'Lighthouse', 'epic', 'rotate', 2350, { m: '#fff0c8', g: '#3a5a8a', glow: '#ffe89a', v: 3 }, [1, 0.92, 0.55], 'The lamp at the top is always lit.'),
  c_tin: K('shield', 'Tin Soldier', 'common', 'perm', 450, { m: '#c84a44', g: '#e8c060', v: 1 }, [1, 0.6, 0.5], 'Painted red, with yellow edges.'),
  c_lagoon: K('shield', 'Lagoon Guard', 'rare', 'perm', 1200, { m: '#3a90a0', g: '#d8c088', glow: '#70f0e0', v: 2 }, [0.4, 0.95, 0.9], 'Sea green with pale gold.'),
  c_clock: K('shield', 'Clockface', 'epic', 'rotate', 2400, { m: '#f4ecd8', g: '#6a5030', glow: '#ffe0a0', v: 4 }, [1, 0.9, 0.6], 'The hands stopped at five to twelve.'),
  // looks made for the four divine pieces and those who stand near them: colour only, no strength
  v_dawn: K('sword', 'Dawn Regalia', 'divine', 'limited', 4800, { m: '#fff4dc', g: '#ffcf6a', glow: '#ffe6a0', v: 4 }, [1, 0.92, 0.6], 'A cosmetic look. It adds no strength.'),
  v_thunder: K('hammer', 'Thunderhead', 'divine', 'limited', 4800, { m: '#6a7aa8', g: '#e0e8ff', glow: '#a8c8ff', v: 3 }, [0.65, 0.8, 1], 'A cosmetic look. It adds no strength.'),
  v_aegean: K('shield', 'Aegean', 'divine', 'limited', 4800, { m: '#2f6ac0', g: '#ffe0a0', glow: '#8fe0ff', v: 4 }, [0.5, 0.85, 1], 'A cosmetic look. It adds no strength.'),
  v_zenith: K('bow', 'Zenith', 'divine', 'limited', 4800, { m: '#ffffff', g: '#ffd070', glow: '#fff0b0', v: 4 }, [1, 0.95, 0.7], 'A cosmetic look. It adds no strength.'),
  // the season's own set: free and Premium track of the Season Pass, or the shop while the season runs
  n_gavel: K('hammer', 'Season Gavel', 'rare', 'season', 1500, { m: '#7a3a2a', g: '#ffd070', glow: '#ffd98a', v: 1 }, [1, 0.8, 0.4], 'A gavel, much too large.'),
  n_paddle: K('great', 'Bidding Paddle', 'rare', 'pass', 0, { m: '#f2ead8', g: '#20407a', v: 0 }, [0.95, 0.95, 0.85], 'Season Pass, free track.'),
  n_ribbon: K('spear', 'Red Ribbon', 'epic', 'pass', 0, { m: '#ffd8d0', g: '#c02a3a', glow: '#ff6a70', v: 4 }, [1, 0.35, 0.4], 'Season Pass Premium.'),
  n_quill: K('dual', 'Two Quills', 'epic', 'season', 2600, { m: '#f8f4ea', g: '#2a3a5a', glow: '#bcd4ff', v: 3 }, [0.8, 0.9, 1], 'For signing things quickly.'),
  // Fight Pass and God Challenge rewards: earned, never sold
  q_practice: K('sword', 'Well Used', 'uncommon', 'fight', 0, { m: '#b8a890', g: '#6a4a30', v: 1 }, [0.95, 0.85, 0.7], 'Fight Pass, free track. Every dent is yours.'),
  q_crimson: K('great', 'Crimson Seal', 'epic', 'fight', 0, { m: '#7a1a28', g: '#e0b860', glow: '#ff5a5a', v: 4 }, [1, 0.3, 0.3], 'Fight Pass Premium.'),
  q_rift: K('dual', 'Rift Edge', 'epic', 'fight', 0, { m: '#3a2a6a', g: '#8fd0ff', glow: '#a08cff', v: 4 }, [0.6, 0.5, 1], 'Fight Pass Premium.'),
  q_beacon: K('sword', 'Kept Flame', 'legendary', 'god', 0, { m: '#e8fff8', g: '#2a7a78', glow: '#7ff0df', v: 4 }, [0.4, 1, 0.9], 'For winning against Aren Vale.'),
  q_furrow: K('hammer', 'Furrow', 'legendary', 'god', 0, { m: '#7a5a3a', g: '#8fae4a', glow: '#d8e070', v: 2 }, [0.85, 0.9, 0.4], 'For winning against Rowan Pike.'),
  q_oar: K('spear', 'Long Oar', 'legendary', 'god', 0, { m: '#4a8ac0', g: '#c8a060', glow: '#8fd8ff', v: 2 }, [0.45, 0.8, 1], 'For winning against Edda Rowan.'),
  q_firstlight: K('staff', 'First Light', 'legendary', 'god', 0, { m: '#ffffff', g: '#e0c070', glow: '#fff0b8', v: 4 }, [1, 0.94, 0.7], 'For winning against Alexander Vale.'),
  // for one event each week
  e_snow: K('staff', 'First Snow', 'rare', 'event', 1400, { m: '#eaf6ff', g: '#8fb0c8', glow: '#e0f6ff', v: 4 }, [0.9, 0.97, 1], 'Sold during the weekly event only.'),
  e_harvest: K('great', 'Harvest', 'rare', 'event', 1400, { m: '#e0b050', g: '#7a5a2a', glow: '#ffd070', v: 3 }, [1, 0.85, 0.4], 'Sold during the weekly event only.'),
  e_koi: K('dual', 'Koi', 'rare', 'event', 1400, { m: '#ff9a70', g: '#f4efe6', glow: '#ffc0a0', v: 3 }, [1, 0.6, 0.4], 'Sold during the weekly event only.'),
  e_neon: K('bow', 'Neon Sign', 'rare', 'event', 1400, { m: '#ff5aa8', g: '#2a2a4a', glow: '#ff8ad0', v: 3 }, [1, 0.4, 0.75], 'Sold during the weekly event only.'),
};
export const BUNDLES = { first: { name: 'First Rack', note: 'Ivory Letter, Willow and White Birch', list: ['s_ivory', 'b_willow', 't_birch'], off: 0.25 }, water: { name: 'Shore Set', note: 'Reef Runner, Kingfisher and Lagoon Guard', list: ['s_reef', 'p_kingfisher', 'c_lagoon'], off: 0.2 }, night: { name: 'Night Set', note: 'Night Mail and Swallowtail', list: ['s_nightmail', 'b_swallow'], off: 0.15 } };

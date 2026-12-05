// The style guide's tiles for the Scorpion, Golem, Mole, Pirate and Trickster (ADR 0105), in each
// state their look shows. sections.ts lists them with the rest; the broadside's smoke, the swap and
// the Mole's earth are on the court (puffs.ts, and the "Court puffs" section).
import { DIG_EVERY_TICKS } from '../sim/balls/mole.ts';
import { RELOAD_TICKS } from '../sim/balls/pirate.ts';
import { RECOCK_TICKS } from '../sim/balls/scorpion.ts';
import { TRICK_CHARGE_TICKS } from '../sim/balls/trickster.ts';
import type { Tile } from './sections.ts';
import { TICK } from './tick.ts';

const EAST = { x: 1, y: 0.25 };

/** The Scorpion's tail `share` of the way through its recock, its last sting `ago` ticks back. */
const tail = (share: number, ago: number) => ({
  readyAt: TICK + Math.round((1 - share) * RECOCK_TICKS),
  stungAt: TICK - ago,
  stungId: 'ball-1',
});
/** The Mole above ground, `share` of the way to its next dive. */
const above = (share: number) => ({
  nextDig: TICK + Math.round((1 - share) * DIG_EVERY_TICKS),
  surfaceBy: 0,
  digging: false,
  burstAt: -1,
  struck: [],
});
/** The Pirate `share` of the way through its reload, its last broadside `ago` ticks back. */
const guns = (share: number, ago: number) => ({
  loadedAt: TICK + Math.round((1 - share) * RELOAD_TICKS),
  firedAt: TICK - ago,
});
/** The Trickster's ring `share` full, its last trick when the ring last emptied. */
const ring = (share: number) => {
  const swappedAt = TICK - Math.round(share * TRICK_CHARGE_TICKS);
  return { readyAt: swappedAt + TRICK_CHARGE_TICKS, swappedAt };
};

export const BATCH_ELEVEN: readonly (readonly [string, readonly Tile[]])[] = [
  [
    'Scorpion: a near-black scorpion seen from above on its amber ball, head along its heading. Its tail is its state: cocked high and out to the side with the stinger glowing gold (ready), whipped forward past its claws (the sting), then lying back dull and rising as it recocks',
    [
      { label: 'cocked, ready', id: 'scorpion', abilityState: tail(1, 400), toward: EAST },
      { label: 'stinging', id: 'scorpion', abilityState: tail(0, 3), toward: EAST },
      { label: 'just stung', id: 'scorpion', abilityState: tail(0.08, 10), toward: EAST },
      { label: 'recocking', id: 'scorpion', abilityState: tail(0.6, 72), toward: EAST },
      {
        label: 'stinging, still',
        id: 'scorpion',
        abilityState: tail(0, 3),
        toward: EAST,
        still: true,
      },
      { label: 'mirror B', id: 'scorpion', repeat: true, toward: EAST },
      { label: 'defeated', id: 'scorpion', defeated: true },
    ],
  ],
  [
    'Golem: a carved stone head, slate grey, with a mossy brow and a crack across it. A big hit breaking on its stone flares its eyes gold and lights the crack from inside, the gold glance ring round it',
    [
      { label: 'at rest', id: 'golem' },
      { label: 'a hit breaks on it', id: 'golem', glance: 0.85 },
      { label: 'fading', id: 'golem', glance: 0.3 },
      { label: 'hit flash', id: 'golem', flash: 0.6 },
      { label: 'mirror B', id: 'golem', repeat: true },
      { label: 'defeated', id: 'golem', defeated: true },
    ],
  ],
  [
    'Mole: a velvet-brown mole peeking out of its hole at the bottom of the ball, broad digging paws with pale claws on the rim, a tiny pink snout. As its next dive nears it kicks up clods; under ground it is a solid, uneven mound of rubble (never see-through like the Ghost): a lumpy edge, stones and clods sticking out, crumbs round it, darker where freshly turned, nothing of the mole showing; bursting up throws earth out of the hole',
    [
      { label: 'just dug', id: 'mole', abilityState: above(0.1) },
      { label: 'dive near', id: 'mole', abilityState: above(0.95) },
      { label: 'under ground', id: 'mole', abilityState: { ...above(0), digging: true } },
      {
        label: 'under, still',
        id: 'mole',
        abilityState: { ...above(0), digging: true },
        still: true,
      },
      { label: 'bursting up', id: 'mole', abilityState: { ...above(0), burstAt: TICK - 4 } },
      { label: 'mirror B', id: 'mole', repeat: true },
      { label: 'defeated', id: 'mole', defeated: true },
    ],
  ],
  [
    'Pirate: a two-masted brig seen from above on its sea-teal ball, bow along its heading, cream sails and a black flag. Two cannons a side straddle midship, where its broadsides leave: run in after a broadside, running out as it reloads, all the way out (a fuse lit) when loaded; on a broadside both sides flash and recoil',
    [
      { label: 'loaded', id: 'pirate', abilityState: guns(1, 600), toward: EAST },
      { label: 'broadside', id: 'pirate', abilityState: guns(0, 3), toward: EAST },
      { label: 'reloading', id: 'pirate', abilityState: guns(0.5, 210), toward: EAST },
      {
        label: 'broadside, still',
        id: 'pirate',
        abilityState: guns(0, 3),
        toward: EAST,
        still: true,
      },
      { label: 'mirror B', id: 'pirate', repeat: true, toward: EAST },
      { label: 'defeated', id: 'pirate', defeated: true },
    ],
  ],
  [
    'Trickster: a jester, its mask split cream and gold under a three-pointed belled cap, a playing card in the cap’s band. The card is its ring: dark, it fills with gold from the bottom as the trick charges, spinning; full, it faces front, its diamond red, and gleams. A trick is a puff of smoke on it',
    [
      { label: 'ring empty', id: 'trickster', abilityState: ring(0.04) },
      { label: 'half full', id: 'trickster', abilityState: ring(0.5) },
      { label: 'full, ready', id: 'trickster', abilityState: ring(1) },
      {
        label: 'the trick',
        id: 'trickster',
        abilityState: { readyAt: TICK + 745, swappedAt: TICK - 5 },
      },
      {
        label: 'filling, still',
        id: 'trickster',
        abilityState: ring(0.5),
        still: true,
      },
      { label: 'mirror B', id: 'trickster', repeat: true },
      { label: 'defeated', id: 'trickster', defeated: true },
    ],
  ],
];

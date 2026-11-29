// The style guide's tiles for Ra, Poseidon and the Hydra (ADR 0095), in each state their look shows.
// sections.ts lists them with the rest; the flare, the wave and a new head's burst are on the court.
import { CHARGE_TICKS } from '../sim/balls/ra.ts';
import { WAVE_EVERY_TICKS } from '../sim/balls/poseidon.ts';
import type { Tile } from './sections.ts';
import { TICK } from './tick.ts';

/** Ra `share` of the way through its charge. */
const charging = (share: number) => ({
  calmFrom: TICK - Math.round(share * CHARGE_TICKS),
  flaredAt: -1,
  struck: [],
  lostAt: -1,
  lost: 0,
});
/** Poseidon `share` of the way to its next wave (its tide). */
const tide = (share: number) => ({ nextWave: TICK + Math.round((1 - share) * WAVE_EVERY_TICKS) });

export const BATCH_TEN: readonly (readonly [string, readonly Tile[]])[] = [
  [
    'Ra: a gold sun disc ringed with twelve sharp rays, long and short, its white-hot core holding a kohl-lined eye. Its rays are its charge meter: dim bronze at the start, they light white-hot one by one round the disc as it goes unhurt, the halo brightening and pulsing faster, until it flares and the sun goes white-hot; a hit snuffs the lit rays out (grey, a puff on the court)',
    [
      { label: 'charge empty', id: 'ra', abilityState: charging(0) },
      { label: 'half charged', id: 'ra', abilityState: charging(0.5) },
      { label: 'nearly full', id: 'ra', abilityState: charging(0.97) },
      {
        label: 'fizzled',
        id: 'ra',
        abilityState: { ...charging(0), calmFrom: TICK + 10, lostAt: TICK - 4, lost: 0.6 },
      },
      { label: 'just flared', id: 'ra', abilityState: { ...charging(0), flaredAt: TICK - 3 } },
      { label: 'mirror B', id: 'ra', repeat: true },
      { label: 'defeated', id: 'ra', defeated: true },
    ],
  ],
  [
    'Poseidon: a deep-blue ball, the sea in its lower half, a slim gold trident with barbed prongs and a collar leaning through it, the water swirling where its shaft goes under. The sea is its tide: low after a wave, at the brim as the next comes (a swell forms at the wall it will come from)',
    [
      { label: 'low tide', id: 'poseidon', abilityState: tide(0) },
      { label: 'rising', id: 'poseidon', abilityState: tide(0.5) },
      { label: 'wave due', id: 'poseidon', abilityState: tide(0.98) },
      { label: 'hit flash', id: 'poseidon', flash: 0.6 },
      { label: 'mirror B', id: 'poseidon', repeat: true },
      { label: 'defeated', id: 'poseidon', defeated: true },
    ],
  ],
  [
    'Hydra: a portrait on a field of teal-emerald scales: only necks and heads, rising from below the edge, each neck a tapering S widening into a horned dragon head side-on (open jaws, fangs, a slit gold eye). One big head at first; every big hit fans a new head in, the others spreading and shrinking, to a crown of five',
    [
      { label: 'one head', id: 'hydra', abilityState: { grown: 0, grewAt: -1 } },
      { label: 'three heads', id: 'hydra', abilityState: { grown: 2, grewAt: -1 } },
      { label: 'five heads', id: 'hydra', abilityState: { grown: 4, grewAt: -1 } },
      { label: 'head growing', id: 'hydra', abilityState: { grown: 2, grewAt: TICK - 6 } },
      { label: 'mirror B', id: 'hydra', repeat: true },
      { label: 'defeated', id: 'hydra', defeated: true },
    ],
  ],
];

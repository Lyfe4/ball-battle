/**
 * Renderer tokens for the Scorpion, Golem, Mole, Pirate and Trickster (ADR 0105), spread into
 * `theme`: their court puffs (puffs.ts, draw-puffs.ts).
 */
export const BALLS_27 = {
  /** A broadside's smoke, from the point each cannonball leaves the ship, drifting after it. */
  cannonSmokeMs: 760,
  cannonSmoke: '#e7e2d8',
  cannonSmokeShade: '#b9b1a3',
  cannonFlash: '#ffcf5a',
  /** How far the smoke drifts along the shot's way, and how wide each puff grows (world units). */
  cannonSmokeDrift: 70,
  cannonSmokeSize: 26,
  /**
   * A cannonball in flight: dark grey iron, lit from the upper left with a small glint, its rim a
   * lighter iron that keeps 3:1 on the floor (arena-contrast.test.ts); a short grey smoke streak
   * behind it, never the ship's colour (the hit's sparks keep that).
   */
  cannonball: '#555b65',
  cannonballShade: '#383c44',
  cannonballRim: '#959ba5',
  cannonballGlint: '#eef0f3',
  cannonballRimWidth: 3,
  cannonballTrailAlpha: 0.45,
  /** A Trickster's swap: a puff of smoke where each ball stood, and a gold arc between them. */
  swapMs: 520,
  swapSmoke: '#ece4f2',
  swapSmokeShade: '#c9bcd6',
  swapArc: '#f5b82e',
  /** A Mole bursting up: clods of earth thrown out of the hole, and a ring of dust. */
  earthMs: 560,
  earthClod: '#7a5236',
  earthClodLit: '#a87a52',
  earthDust: '#c9a785',
  earthClods: 10,
  earthReach: 120,
} as const;

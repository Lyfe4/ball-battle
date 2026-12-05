// The style guide's court puffs (ADR 0105, puffs.ts): a Pirate's broadside smoke leaving both
// sides of the ship and its two iron cannonballs flying out of it (projectiles.ts), a Trickster's swap from where it stood to where its attacker went, and the
// earth a Mole throws up as it bursts out. Early and late in their lives, large and at phone size,
// with and without reduced motion. Dev only.
import { drawWorld, NO_EFFECTS } from '../render/draw.ts';
import type { PuffFrame } from '../render/puffs.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { CANNON_RADIUS, CANNON_SPEED } from '../sim/balls/pirate.ts';
import { getDefinition } from '../sim/definitions.ts';
import { createWorld } from '../sim/world.ts';
import { canvasFor } from './canvas.ts';
import { TICK } from './tick.ts';

/** The Pirate along the top, the swap in the middle, the Mole's burst at the bottom. */
function puffs(progress: number): PuffFrame {
  return {
    cannons: [
      { point: { x: 300, y: 160 }, way: { x: 0, y: -1 }, progress },
      { point: { x: 300, y: 240 }, way: { x: 0, y: 1 }, progress },
    ],
    swaps: [{ from: { x: 620, y: 470 }, to: { x: 880, y: 560 }, progress }],
    earth: [{ point: { x: 330, y: 780 }, progress }],
  };
}

function puffFigure(cssSize: number, reducedMotion: boolean, progress: number): HTMLElement {
  const { canvas, ctx } = canvasFor(cssSize);
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, 'pirate'),
    getDefinition(BALL_LOOKUP, 'trickster'),
    getDefinition(BALL_LOOKUP, 'mole'),
  ]);
  const [pirate, trickster, mole] = world.balls;
  if (pirate === undefined || trickster === undefined || mole === undefined) {
    throw new Error('expected three balls');
  }
  const balls = [
    { ...pirate, position: { x: 300, y: 200 }, velocity: { x: 750, y: 0 } },
    { ...trickster, position: { x: 880, y: 560 } },
    { ...mole, position: { x: 330, y: 780 } },
  ];
  // Both cannonballs out of the broadside, as far along as its smoke.
  const flown = 70 + 220 * progress;
  const cannonball = (id: string, way: number) => ({
    id,
    ownerId: pirate.id,
    position: { x: 300, y: 200 + way * flown },
    velocity: { x: 0, y: way * CANNON_SPEED },
    radius: CANNON_RADIUS,
    damage: 0,
    ticksLeft: 30,
  });
  const projectiles = [cannonball('projectile-0', -1), cannonball('projectile-1', 1)];
  const view = { canvasPixels: canvas.width, cssPixels: cssSize };
  drawWorld(ctx, { ...world, tick: TICK, balls, projectiles }, BALL_LOOKUP, view, {
    ...NO_EFFECTS,
    puffs: puffs(progress),
    reducedMotion,
  });
  const out = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `${String(Math.round(progress * 100))}% through${reducedMotion ? ', reduced motion' : ''}, ${String(cssSize)} px`;
  out.append(canvas, caption);
  return out;
}

/** Every court puff, early and late, large and at phone size, moving and still. */
export function courtPuffsSection(): HTMLElement {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent =
    'Court puffs (ADR 0105): a Pirate’s broadside, smoke from the exact points both grey iron cannonballs left; a Trickster’s swap, a gold arc with smoke at both ends; a Mole bursting up, clods and a ring of dust';
  const row = document.createElement('div');
  row.className = 'row';
  for (const reduced of [false, true]) {
    for (const progress of [0.1, 0.55]) row.append(puffFigure(560, reduced, progress));
  }
  for (const reduced of [false, true]) row.append(puffFigure(343, reduced, 0.1));
  section.append(heading, row);
  return section;
}

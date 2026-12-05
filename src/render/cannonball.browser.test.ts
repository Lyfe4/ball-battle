// The Pirate's cannonballs on a real canvas (2026-12-06): grey iron, never the ship's sea-teal,
// whose colour stays on the hit's sparks. The default shot is drawn in its owner's colour.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import type { ProjectileState, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { drawProjectiles } from './projectiles.ts';
import { theme } from './theme.ts';
import { BALL_DESIGNS } from './ball-designs/index.ts';
import { useDesigns } from './looks.ts';

// Drawn with every design, as the game draws once they have come (looks.ts).
useDesigns(BALL_DESIGNS);

const hex = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));

/** The colours `owner`'s shot paints, flying east across a fresh 100 x 100 canvas. */
function shotPixels(owner: string): number[][] {
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, owner),
    getDefinition(BALL_LOOKUP, 'brawler'),
  ]);
  const shot: ProjectileState = {
    id: 'projectile-0',
    ownerId: 'ball-0',
    position: { x: 60, y: 50 },
    velocity: { x: 480, y: 0 },
    radius: 16,
    damage: 30,
    ticksLeft: 30,
  };
  const scene: WorldState = { ...world, projectiles: [shot] };
  const canvas = document.createElement('canvas');
  canvas.width = 100;
  canvas.height = 100;
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('no 2d context');
  drawProjectiles(ctx, scene, BALL_LOOKUP);
  const { data } = ctx.getImageData(0, 0, 100, 100);
  const pixels: number[][] = [];
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] ?? 0) === 255) pixels.push([data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0]);
  }
  return pixels;
}

const near = (pixel: readonly number[], color: string) =>
  hex(color).every((channel, i) => Math.abs(channel - (pixel[i] ?? 0)) <= 6);

describe("the Pirate's cannonballs", () => {
  it('fly as grey iron: its body, rim and glint, none of the ship’s colour', () => {
    const pixels = shotPixels('pirate');
    const pirate = getDefinition(BALL_LOOKUP, 'pirate');
    for (const iron of [theme.cannonball, theme.cannonballRim, theme.cannonballGlint]) {
      expect(
        pixels.some((pixel) => near(pixel, iron)),
        iron,
      ).toBe(true);
    }
    expect(pixels.some((pixel) => near(pixel, pirate.color))).toBe(false);
  });

  it('while another ball’s shot keeps its owner’s colour', () => {
    const archer = getDefinition(BALL_LOOKUP, 'archer');
    const pixels = shotPixels('archer');
    expect(pixels.some((pixel) => near(pixel, archer.color))).toBe(true);
  });
});

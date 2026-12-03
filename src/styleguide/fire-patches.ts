// The style guide's Inferno patches (ADR 0100 addendum): one patch through its life (catching,
// just burned, between burns, nearly out), each with the zone's real circle dashed over it to check
// the fire stays inside, then six at once beside the Inferno as a fight leaves them, large and at
// phone size, with and without reduced motion. Dev only.
import { drawWorld, NO_EFFECTS } from '../render/draw.ts';
import { BURN_EVERY_TICKS, CATCH_TICKS, PATCH_RADIUS, PATCH_TICKS } from '../sim/balls/inferno.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import type { ZoneState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { canvasFor } from './canvas.ts';
import { TICK } from './tick.ts';

/** A patch dropped `age` ticks before the guide's tick, at (x, y). */
function patch(id: number, ownerId: string, x: number, y: number, age: number): ZoneState {
  const spawnTick = TICK - age;
  return {
    id: `zone-${String(id)}`,
    ownerId,
    position: { x, y },
    radius: PATCH_RADIUS,
    damage: 3,
    spawnTick,
    strikeTick: spawnTick + CATCH_TICKS,
    endTick: spawnTick + CATCH_TICKS + PATCH_TICKS,
    pulseEveryTicks: BURN_EVERY_TICKS,
  };
}

function figure(cssSize: number, still: boolean): HTMLElement {
  const { canvas, ctx } = canvasFor(cssSize);
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, 'inferno'),
    getDefinition(BALL_LOOKUP, 'brawler'),
  ]);
  const [inferno, brawler] = world.balls;
  if (inferno === undefined || brawler === undefined) throw new Error('expected two balls');
  // Top row, one patch through its life; below, the trail a fight leaves (one every 26 ticks).
  const life = [10, CATCH_TICKS, CATCH_TICKS + 5, CATCH_TICKS + PATCH_TICKS - 12];
  const zones = [
    ...life.map((age, index) => patch(index, inferno.id, 140 + index * 240, 160, age)),
    ...[0, 1, 2, 3, 4, 5].map((index) =>
      patch(10 + index, inferno.id, 150 + index * 140, 520 + (index % 2) * 110, 26 + index * 26),
    ),
  ];
  const balls = [
    { ...inferno, position: { x: 80, y: 430 } },
    { ...brawler, position: { x: 860, y: 880 } },
  ];
  const shown = { ...world, tick: TICK, balls, zones };
  drawWorld(
    ctx,
    shown,
    BALL_LOOKUP,
    { canvasPixels: canvas.width, cssPixels: cssSize },
    {
      ...NO_EFFECTS,
      reducedMotion: still,
    },
  );
  // The sim's circles, dashed: the fire must stay inside them.
  const border = 22;
  const scale = canvas.width / (shown.arena.size + border * 2);
  ctx.setTransform(scale, 0, 0, scale, border * scale, border * scale);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  for (const zone of zones.slice(0, 4)) {
    ctx.beginPath();
    ctx.arc(zone.position.x, zone.position.y, zone.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const out = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `catching, just burned, between burns, nearly out; a trail of six${still ? ', reduced motion' : ''}, ${String(cssSize)} px`;
  out.append(canvas, caption);
  return out;
}

/** The Inferno's patches as fire, large and at phone size, moving and still. */
export function firePatchesSection(): HTMLElement {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent =
    'Inferno patches (ADR 0100 addendum, layered): a scorched blot over a bed of coals and a ring of flames, inside the zone’s real circle (dashed)';
  const row = document.createElement('div');
  row.className = 'row';
  row.append(figure(560, false), figure(560, true), figure(343, false), figure(343, true));
  section.append(heading, row);
  return section;
}

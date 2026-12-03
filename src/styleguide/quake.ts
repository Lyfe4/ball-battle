// The style guide's Quake shockwaves (ADR 0100 addendum, Quake B): a charge at three points, rings
// gathering to the centre, and the strike heaving outward at three points of its fade, each over the
// zone's real circle (dashed), large and at phone size, with and without reduced motion. Dev only.
import { drawWorld, NO_EFFECTS } from '../render/draw.ts';
import { drawStrikes } from '../render/zones.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { WARNING_TICKS, ZONE_RADIUS } from '../sim/balls/quake.ts';
import { getDefinition } from '../sim/definitions.ts';
import type { ZoneState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { canvasFor } from './canvas.ts';
import { TICK } from './tick.ts';

/** Three charges in the top row, three strikes below; the zone's real radius, so they overlap. */
const CHARGES = [0.25, 0.5, 0.9] as const;
const STRENGTHS = [0.9, 0.5, 0.2] as const;
const column = (index: number) => 170 + index * 330;

function figure(cssSize: number, still: boolean): HTMLElement {
  const { canvas, ctx } = canvasFor(cssSize);
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, 'quake'),
    getDefinition(BALL_LOOKUP, 'brawler'),
  ]);
  const [quake, brawler] = world.balls;
  if (quake === undefined || brawler === undefined) throw new Error('expected two balls');
  const zones: ZoneState[] = CHARGES.map((charge, index) => {
    const spawnTick = TICK - Math.round(charge * WARNING_TICKS);
    return {
      id: `zone-${String(index)}`,
      ownerId: quake.id,
      position: { x: column(index), y: 250 },
      radius: ZONE_RADIUS,
      damage: 7,
      spawnTick,
      strikeTick: spawnTick + WARNING_TICKS,
    };
  });
  const balls = [
    { ...quake, position: { x: 500, y: 520 }, abilityState: { readyTick: TICK } },
    { ...brawler, position: { x: 940, y: 940 } },
  ];
  const shown = { ...world, tick: TICK, balls, zones };
  const view = { canvasPixels: canvas.width, cssPixels: cssSize };
  drawWorld(ctx, shown, BALL_LOOKUP, view, { ...NO_EFFECTS, reducedMotion: still });
  const strikes = STRENGTHS.map((strength, index) => ({
    zoneId: `zone-${String(10 + index)}`,
    ownerId: quake.id,
    position: { x: column(index), y: 760 },
    radius: ZONE_RADIUS,
    hit: true,
    strength,
  }));
  drawStrikes(ctx, shown, strikes, BALL_LOOKUP, still);
  // The sim's circles, dashed: nothing may leave them.
  const border = 22;
  const scale = canvas.width / (shown.arena.size + border * 2);
  ctx.setTransform(scale, 0, 0, scale, border * scale, border * scale);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  for (const { position } of [...zones, ...strikes]) {
    ctx.beginPath();
    ctx.arc(position.x, position.y, ZONE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const out = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `charging 25%, 50%, 90%; striking at 90%, 50%, 20% strength; the Quake jolting${still ? ', reduced motion' : ''}, ${String(cssSize)} px`;
  out.append(canvas, caption);
  return out;
}

/** The Quake's shockwaves, large and at phone size, moving and still. */
export function quakeSection(): HTMLElement {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent =
    'Quake shockwaves (ADR 0100 addendum): rings gather to the centre as it charges, then the ground heaves out to the zone’s real circle (dashed)';
  const row = document.createElement('div');
  row.className = 'row';
  row.append(figure(560, false), figure(560, true), figure(343, false), figure(343, true));
  section.append(heading, row);
  return section;
}

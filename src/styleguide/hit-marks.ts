// The style guide's hits and misses (ADR 0100 and its addendum on hit effects v3): a bump at each
// tier (light, solid, heavy), a two-way head-on bump meeting, and a shot, each flashing, squashed
// and throwing sparks as the arena draws them (hits.ts); then a shot's puff on the wall, the
// Sniper's laser trace, a Storm circle in its last moment and a Storm strike that missed. Each
// part-way through, large and at phone size, with and without reduced motion. Dev only.
import { drawWorld, NO_EFFECTS } from '../render/draw.ts';
import type { HitMarkFrame } from '../render/hit-marks.ts';
import { HIT_LOOK, hitFlash, hitSquash, MEET_MS, RING_MS, type Hit } from '../render/hits.ts';
import type { BallState } from '../sim/types.ts';
import { drawStrikes } from '../render/zones.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { createWorld } from '../sim/world.ts';
import { canvasFor } from './canvas.ts';
import { TICK } from './tick.ts';

/** The wall and laser in the middle, the Storm along the bottom. */
function marks(progress: number): HitMarkFrame {
  return {
    puffs: [{ point: { x: 1000, y: 470 }, normal: { x: -1, y: 0 }, ownerId: 'ball-0', progress }],
    traces: [{ from: { x: 230, y: 470 }, to: { x: 1000, y: 470 }, progress }],
  };
}

function missFigure(cssSize: number, reducedMotion: boolean, progress: number): HTMLElement {
  const { canvas, ctx } = canvasFor(cssSize);
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, 'sniper'),
    getDefinition(BALL_LOOKUP, 'storm'),
  ]);
  const [sniper, storm] = world.balls;
  if (sniper === undefined || storm === undefined) throw new Error('expected two balls');
  const balls = [
    { ...sniper, position: { x: 180, y: 470 } },
    { ...storm, position: { x: 880, y: 900 } },
  ];
  const zone = {
    id: 'zone-9',
    ownerId: storm.id,
    position: { x: 250, y: 780 },
    radius: 140,
    damage: 42,
    spawnTick: TICK - 44,
    strikeTick: TICK + 8,
  };
  const shown = { ...world, tick: TICK, balls, zones: [zone] };
  const view = { canvasPixels: canvas.width, cssPixels: cssSize };
  drawWorld(ctx, shown, BALL_LOOKUP, view, {
    ...NO_EFFECTS,
    hitMarks: marks(progress),
    reducedMotion,
  });
  const miss = {
    zoneId: 'zone-8',
    ownerId: storm.id,
    position: { x: 600, y: 780 },
    radius: 140,
    hit: false,
    strength: 1 - progress,
  };
  drawStrikes(ctx, shown, [miss], BALL_LOOKUP, reducedMotion);
  const out = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `${String(Math.round(progress * 100))}% through${reducedMotion ? ', reduced motion' : ''}, ${String(cssSize)} px`;
  out.append(canvas, caption);
  return out;
}

/** A ball as the figure shows it, and its hit. */
interface Shown {
  readonly ball: BallState;
  readonly hit: Hit;
}

/** Bumps at each tier along the top; a two-way head-on bump and a shot below. */
function hitsShown(brawler: BallState, berserker: BallState): Shown[] {
  const at = (ball: BallState, id: string, x: number, y: number): BallState => ({
    ...ball,
    id,
    position: { x, y },
  });
  const up = { x: 0, y: -1 };
  const bump = (id: string, x: number, tier: Hit['tier']): Shown => ({
    ball: at(brawler, id, x, 230),
    hit: {
      targetId: id,
      sourceId: 'right',
      tier,
      emphasis: false,
      normal: up,
      // Hit from below: the sparks leave its far side, upwards.
      spark: { origin: { x, y: 230 + 50 - 95 }, dir: up },
      ring: tier === 'heavy',
      seed: x,
    },
  });
  const headOn = (id: string, x: number, way: number, from: string): Shown => ({
    ball: at(way < 0 ? brawler : berserker, id, x, 560),
    hit: {
      targetId: id,
      sourceId: from,
      tier: 'solid',
      emphasis: true,
      normal: { x: way, y: 0 },
      spark: { origin: { x: 470 + way * 95, y: 560 }, dir: { x: way, y: 0 } },
      ring: true,
      seed: x,
    },
  });
  return [
    bump('light', 170, 'light'),
    bump('solid', 500, 'solid'),
    bump('heavy', 830, 'heavy'),
    headOn('left', 420, -1, 'right'),
    headOn('right', 520, 1, 'left'),
    {
      ball: at(berserker, 'shot', 830, 560),
      hit: {
        targetId: 'shot',
        sourceId: 'left',
        tier: 'solid',
        emphasis: false,
        normal: undefined,
        // Struck on its upper left by a shot going down and right: back the way it came.
        spark: { origin: { x: 830 - 42, y: 560 - 42 }, dir: { x: -0.6, y: -0.8 } },
        ring: false,
        seed: 7,
      },
    },
  ];
}

function hitFigure(cssSize: number, reducedMotion: boolean, sinceMs: number): HTMLElement {
  const { canvas, ctx } = canvasFor(cssSize);
  const world = createWorld(1, [
    getDefinition(BALL_LOOKUP, 'brawler'),
    getDefinition(BALL_LOOKUP, 'berserker'),
  ]);
  const [brawler, berserker] = world.balls;
  if (brawler === undefined || berserker === undefined) throw new Error('expected two balls');
  const shown = hitsShown(brawler, berserker);
  const byId = new Map(shown.map((one) => [one.ball.id, one.hit]));
  const balls = shown.map((one) => ({ ...one.ball, health: one.ball.health * 0.7 }));
  const view = { canvasPixels: canvas.width, cssPixels: cssSize };
  const share = (ms: number) => Math.min(1, sinceMs / ms);
  drawWorld(ctx, { ...world, tick: TICK, balls }, BALL_LOOKUP, view, {
    ...NO_EFFECTS,
    flash: (id) => {
      const hit = byId.get(id);
      return hit === undefined ? 0 : hitFlash(hit, sinceMs);
    },
    squash: (id) => {
      const hit = byId.get(id);
      return hit === undefined || reducedMotion ? undefined : hitSquash(hit, sinceMs);
    },
    ghost: (_id, health) => health / 0.7,
    hits: {
      sparks: shown.flatMap(({ hit }) =>
        hit.spark === undefined
          ? []
          : [{ ...hit, spark: hit.spark, progress: share(HIT_LOOK[hit.tier].sparkMs) }],
      ),
      rings: shown
        .filter(({ hit }) => hit.ring)
        .map(({ hit }) => ({ targetId: hit.targetId, progress: share(RING_MS) })),
      meets: [{ point: { x: 470, y: 560 }, progress: share(MEET_MS) }],
    },
    reducedMotion,
  });
  const out = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = `${String(sinceMs)} ms after the hits${reducedMotion ? ', reduced motion' : ''}, ${String(cssSize)} px`;
  out.append(canvas, caption);
  return out;
}

/** Every hit and miss, early and late in its life, large and at phone size, moving and still. */
export function hitMarksSection(): HTMLElement {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent =
    'Reading hits (ADR 0100, hit effects v3): bumps light, solid and heavy (with its ring); a two-way head-on bump meeting; a shot, its sparks back the way it came. Then a shot on the wall, the Sniper’s trace, a Storm circle in its last 0.3 s, and a Storm miss';
  const row = document.createElement('div');
  row.className = 'row';
  for (const reduced of [false, true]) {
    for (const sinceMs of [40, 150]) row.append(hitFigure(560, reduced, sinceMs));
  }
  for (const reduced of [false, true]) row.append(hitFigure(343, reduced, 40));
  for (const reduced of [false, true]) {
    for (const progress of [0.15, 0.55]) row.append(missFigure(560, reduced, progress));
  }
  for (const reduced of [false, true]) row.append(missFigure(343, reduced, 0.15));
  section.append(heading, row);
  return section;
}

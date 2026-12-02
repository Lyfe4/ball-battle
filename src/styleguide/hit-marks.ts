// The style guide's hit marks (ADR 0100): a bump's burst at a glance, angled and head-on (with
// "Direct!", which shows only with `?direct`), a shot's puff on the wall, the Sniper's laser trace,
// a Storm circle in its last moment and a Storm strike that missed. Each as the arena draws it,
// part-way through, large and at phone size, with and without reduced motion. Dev only.
import { drawWorld, NO_EFFECTS } from '../render/draw.ts';
import type { HitMarkFrame } from '../render/hit-marks.ts';
import { drawStrikes } from '../render/zones.ts';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { createWorld } from '../sim/world.ts';
import { canvasFor } from './canvas.ts';
import { TICK } from './tick.ts';

/** Bumps along the top, the wall and laser in the middle, the Storm along the bottom. */
function marks(progress: number): HitMarkFrame {
  const up = { x: 0, y: -1 };
  return {
    bursts: [
      { point: { x: 170, y: 200 }, into: up, kind: 'glance', progress },
      { point: { x: 500, y: 200 }, into: up, kind: 'angled', progress },
      { point: { x: 830, y: 200 }, into: up, kind: 'headOn', progress },
    ],
    directs: [{ point: { x: 830, y: 200 }, progress }],
    puffs: [{ point: { x: 1000, y: 470 }, normal: { x: -1, y: 0 }, ownerId: 'ball-0', progress }],
    traces: [{ from: { x: 230, y: 470 }, to: { x: 1000, y: 470 }, progress }],
  };
}

function figure(cssSize: number, reducedMotion: boolean, progress: number): HTMLElement {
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

/** Every hit mark, early and late in its life, large and at phone size, moving and still. */
export function hitMarksSection(): HTMLElement {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent =
    'Reading hits (ADR 0100): bumps at a glance, angled and head-on ("Direct!" with ?direct); a shot on the wall; the Sniper’s trace; a Storm circle in its last 0.3 s, and a Storm miss';
  const row = document.createElement('div');
  row.className = 'row';
  for (const reduced of [false, true]) {
    for (const progress of [0.15, 0.55]) row.append(figure(560, reduced, progress));
  }
  for (const reduced of [false, true]) row.append(figure(343, reduced, 0.15));
  section.append(heading, row);
  return section;
}

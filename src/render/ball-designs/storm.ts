import { COOLDOWN_TICKS, nextStrikeTickOf } from '../../sim/balls/storm.ts';
import type { BallState } from '../../sim/types.ts';
import { TAU } from '../circle.ts';
import { theme } from '../theme.ts';
import { chargeFraction } from './state.ts';
import type { BallDesign, Painter } from './types.ts';

// The Storm (ADR 0100 addendum "the Storm, a thunderhead"): a thunderhead of puffs, a back row and
// a front row, that darkens from pale to slate as its next strike charges, sparks crackling inside
// it, more and brighter as it builds, a bolt showing under it in the last of the charge, and the
// whole cloud lighting up white as it calls a strike.

/** The back and front rows of puffs, as [x, y, radius] fractions of r. */
const BACK = [
  [-0.42, 0.02, 0.26],
  [-0.12, -0.22, 0.34],
  [0.26, -0.16, 0.32],
  [0.48, 0.06, 0.22],
] as const;
const FRONT = [
  [-0.3, 0.14, 0.24],
  [0.02, 0.06, 0.3],
  [0.32, 0.16, 0.22],
] as const;
/** The bolt under it, as [x, y] fractions of r. */
const BOLT = [
  [0.08, 0.18],
  [-0.16, 0.48],
  [0, 0.48],
  [-0.12, 0.8],
  [0.2, 0.4],
  [0.04, 0.4],
  [0.18, 0.18],
] as const;
/** The bolt fades in over the last share of the charge. */
const BOLT_FROM = 0.85;
/** The call's flash lasts this many ticks. */
const CALL_TICKS = 12;

/** How far its next strike has charged (0 to 1), and the call's flash (1 just called, to 0). */
export function stormLook(ball: BallState, tick: number): { charge: number; flash: number } {
  const next = nextStrikeTickOf(ball);
  if (next === undefined) return { charge: 0, flash: 0 };
  const since = tick - (next - COOLDOWN_TICKS);
  return {
    charge: chargeFraction(next, tick, COOLDOWN_TICKS),
    flash: since >= 0 && since < CALL_TICKS ? 1 - since / CALL_TICKS : 0,
  };
}

/** `from` toward `to` by t, both '#rrggbb'. */
export function mix(from: string, to: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const parts = [1, 3, 5].map((i) =>
    Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * t),
  );
  return `rgb(${parts.join(',')})`;
}

/** A small integer hash to 0..1, the same on every engine. */
const hash = (n: number): number => (((n * 2654435761) >>> 0) % 1000) / 1000;

function cloud(p: Painter, r: number, puffs: readonly (readonly number[])[], color: string) {
  p.fillStyle = color;
  p.beginPath();
  for (const [x = 0, y = 0, size = 0] of puffs) {
    p.moveTo((x + size) * r, y * r);
    p.arc(x * r, y * r, size * r, 0, TAU);
  }
  p.fill();
}

/** A small jagged spark from (x, y) down and across, in four steps. */
function crackle(p: Painter, x: number, y: number, dx: number, dy: number, seed: number) {
  p.beginPath();
  p.moveTo(x, y);
  for (let k = 1; k < 4; k++) {
    const jog = (hash(seed + k) - 0.5) * 0.5 * (Math.abs(dx) + Math.abs(dy));
    p.lineTo(x + (dx * k) / 4 + jog, y + (dy * k) / 4 - jog * 0.5);
  }
  p.lineTo(x + dx, y + dy);
  p.stroke();
}

/**
 * A thunderhead that darkens as its strike charges (every 105 ticks), sparks crackling in it every
 * few ticks, the bolt fading in under it before the call and the cloud flashing white as it calls.
 * At phone size, fewer and thicker sparks. Reduced motion: the sparks hold their places (they
 * still grow in number with the charge); the darkening and the call's flash only fade.
 */
export const stormDesign: BallDesign = {
  facing: 'none',
  draw(p, { ball, radius: r, tick, still, simple }) {
    const { charge, flash } = stormLook(ball, tick);
    cloud(p, r, BACK, mix(theme.stormBackCalm, theme.stormBackCharged, charge));
    cloud(p, r, FRONT, mix(theme.stormFrontCalm, theme.stormFrontCharged, charge));
    const count = Math.round(charge * (simple ? 2 : 5));
    p.strokeStyle = theme.stormSpark;
    p.lineWidth = r * (simple ? 0.07 : 0.04);
    p.lineCap = 'round';
    p.lineJoin = 'round';
    const moving = still !== true;
    const step = moving ? Math.floor(tick / 3) : 0;
    for (let k = 0; k < count; k++) {
      const seed = step * 7 + k * 13;
      // Every few ticks some sparks go out and others jump elsewhere: a crackle, not a pattern.
      if (moving && hash(seed) < 0.35) continue;
      const x = (hash(seed + 1) - 0.5) * 0.8 * r;
      const y = (hash(seed + 2) - 0.5) * 0.3 * r;
      crackle(p, x, y, (hash(seed + 3) - 0.5) * 0.3 * r, 0.16 * r, seed);
    }
    if (charge > BOLT_FROM || flash > 0) {
      p.save();
      p.globalAlpha *= flash > 0 ? 1 : (charge - BOLT_FROM) / (1 - BOLT_FROM);
      p.fillStyle = theme.stormBolt;
      p.beginPath();
      BOLT.forEach(([x, y], index) => {
        if (index === 0) p.moveTo(x * r, y * r);
        else p.lineTo(x * r, y * r);
      });
      p.closePath();
      p.fill();
      p.restore();
    }
    if (flash > 0) {
      p.save();
      p.globalAlpha *= flash * 0.85;
      cloud(p, r, [...BACK, ...FRONT], theme.stormCall);
      p.restore();
    }
  },
};

import { CHARGE_TICKS, chargeOf, COOLDOWN_TICKS } from '../../sim/balls/sniper.ts';
import type { BallState } from '../../sim/types.ts';
import { theme } from '../theme.ts';
import type { BallDesign } from './types.ts';

interface Scope {
  /** The scope ring's radius, and where each crosshair arm starts and ends, as fractions of r. */
  readonly ring: number;
  readonly inner: number;
  readonly outer: number;
  /** Line weight as a multiple of theme.markLine. */
  readonly weight: number;
}

const FULL: Scope = { ring: 0.5, inner: 0.2, outer: 0.8, weight: 1 };
const SIMPLE: Scope = { ring: 0.48, inner: 0.16, outer: 0.82, weight: 1.8 };
/** The centre dot, as a fraction of r: larger and laser red while a shot is locked. */
const DOT = 0.08;
const LOCKED_DOT = 0.13;

/** What the scope shows on a tick, read from the Sniper's state alone. */
export interface SniperLook {
  /** How far through its reload, 0 just fired to 1 ready: the ring fills clockwise. */
  readonly reload: number;
  /** How far through a lock, 0 just locked to 1 on the shot; undefined while not locked. */
  readonly lock: number | undefined;
  /** 1 on the shot's tick, fading to 0 over sniperFlashTicks: the muzzle flash. */
  readonly flash: number;
}

/** The scope's state on `tick`, from the ball's ability state (ADR 0100 addendum). */
export function sniperLookOf(ball: BallState, tick: number): SniperLook {
  const charge = chargeOf(ball);
  if (charge !== undefined) {
    const lock = Math.min(1, Math.max(0, 1 - (charge.fireTick - tick) / CHARGE_TICKS));
    return { reload: 1, lock, flash: 0 };
  }
  const next = ball.abilityState['nextChargeTick'];
  if (typeof next !== 'number') return { reload: 1, lock: undefined, flash: 0 };
  const reload = Math.min(1, Math.max(0, 1 - (next - tick) / COOLDOWN_TICKS));
  // The shot left COOLDOWN_TICKS before the next charge (none yet before the first).
  const since = tick - (next - COOLDOWN_TICKS);
  const flash =
    since >= 0 && since < theme.sniperFlashTicks ? 1 - since / theme.sniperFlashTicks : 0;
  return { reload, lock: undefined, flash };
}

/**
 * A scope crosshair (ADR 0100 addendum): its ring fills clockwise from the top over the 1.75 s
 * reload, faint where it is still empty. On a lock the whole crosshair turns laser red, the centre
 * dot grows and the arms close in on it as the shot nears; on the shot the centre flashes white.
 * The laser line itself is drawn in the arena (aim-line.ts). The crosshair never rotates. With
 * reduced motion the arms hold half-closed through a lock and the flash only fades.
 */
export const sniperDesign: BallDesign = {
  facing: 'none',
  draw(p, { ball, radius: r, accent, simple, tick, still }) {
    const scope = simple ? SIMPLE : FULL;
    const { reload, lock, flash } = sniperLookOf(ball, tick);
    const locked = lock !== undefined;
    const color = locked ? theme.sniperLaser : accent;
    const close = locked ? (still === true ? 0.5 : lock) : 0;
    const inner = scope.inner - theme.sniperArmsIn * close;
    const outer = scope.outer - theme.sniperArmsIn * 1.6 * close;
    p.lineWidth = r * theme.markLine * scope.weight * (locked ? theme.sniperLockedWeight : 1);
    p.lineCap = 'round';
    // The ring: faint all round, then the reloaded share from the top, clockwise.
    p.strokeStyle = color;
    const alpha = p.globalAlpha;
    if (!locked && reload < 1) {
      p.globalAlpha = alpha * theme.sniperRingEmptyAlpha;
      p.beginPath();
      p.arc(0, 0, scope.ring * r, 0, Math.PI * 2);
      p.stroke();
      p.globalAlpha = alpha;
    }
    p.beginPath();
    const share = locked ? 1 : reload;
    if (share > 0) {
      p.arc(0, 0, scope.ring * r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
    }
    for (const [x, y] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      p.moveTo(x * inner * r, y * inner * r);
      p.lineTo(x * outer * r, y * outer * r);
    }
    p.stroke();

    p.fillStyle = color;
    p.beginPath();
    p.arc(0, 0, (locked ? LOCKED_DOT : DOT) * r * (simple ? 1.4 : 1), 0, Math.PI * 2);
    p.fill();

    if (flash > 0) {
      // The muzzle flash: a white-hot star over the centre, fading (it never grows).
      p.globalAlpha = alpha * flash;
      p.fillStyle = theme.sniperFlash;
      const reach = theme.sniperFlashReach * r;
      const waist = 0.09 * r;
      p.beginPath();
      p.moveTo(0, -reach);
      for (const [x, y] of [
        [waist, -waist],
        [reach, 0],
        [waist, waist],
        [0, reach],
        [-waist, waist],
        [-reach, 0],
        [-waist, -waist],
      ] as const) {
        p.lineTo(x, y);
      }
      p.closePath();
      p.fill();
      p.globalAlpha = alpha;
    }
  },
};

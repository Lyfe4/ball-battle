// Each ball's "How it works" in the manual (ADR 0049), written from the constants its ability
// uses so it never goes stale: the second part of the roster, in its order. A chunk with the manual
// (ADR 0105 addendum): none of it is in the first script.
import { BLAST_DAMAGE, DROP_TICKS, FUSE_TICKS } from '../../../sim/balls/bomber.ts';
import { BOOMERANG_DAMAGE, COOLDOWN_TICKS, TURN_TICKS } from '../../../sim/balls/boomerang.ts';
import {
  BIG_HIT,
  MOMENT_EVERY_TICKS,
  RECHARGE_TICKS,
  REWIND_MOMENTS,
} from '../../../sim/balls/chrono.ts';
import { PHASE_CYCLE_TICKS, PHASE_TICKS, SPECTRAL_HIT } from '../../../sim/balls/ghost.ts';
import { PAST_CAP_SHARE, STONE_CAP } from '../../../sim/balls/golem.ts';
import { percentOf, secondsOf } from '../../../sim/balls/how-it-works.ts';
import {
  BURN_DAMAGE,
  BURN_EVERY_TICKS,
  DROP_EVERY_TICKS,
  PATCH_TICKS,
} from '../../../sim/balls/inferno.ts';
import {
  BURST,
  DIG_EVERY_TICKS,
  DIG_FROM,
  DIG_TICKS,
  GROUND_SHARE,
} from '../../../sim/balls/mole.ts';
import {
  MINION_DAMAGE,
  MINION_LIFETIME_TICKS,
  SUMMON_TICKS,
} from '../../../sim/balls/necromancer.ts';
import { BROADSIDE_WITHIN, CANNON, RELOAD_TICKS } from '../../../sim/balls/pirate.ts';
import { ZONE_DAMAGE as SHOCKWAVE_DAMAGE } from '../../../sim/balls/quake.ts';
import { CHARGE_TICKS, FLARE_DAMAGE } from '../../../sim/balls/ra.ts';
import {
  CYCLE_TICKS,
  SHIELDED_SHARE,
  SHIELDED_SPEED,
  SHIELD_TICKS,
  SPEAR_DAMAGE,
} from '../../../sim/balls/spartan.ts';
import { ZONE_DAMAGE as STRIKE_DAMAGE } from '../../../sim/balls/storm.ts';
import { GROWN_HIT, GROWTH_PER_TICK, MAX_RADIUS } from '../../../sim/balls/titan.ts';
import { SHELL, throughShell } from '../../../sim/balls/tortoise.ts';
import { STANDARD_BALL_RADIUS } from '../../../sim/constants.ts';

export const HOW_IT_WORKS_SECOND: Readonly<Record<string, readonly string[]>> = {
  ghost: [
    `It is phased for ${secondsOf(PHASE_TICKS)} s of every ${secondsOf(PHASE_CYCLE_TICKS)} s. Then nothing touches it: balls, shots, skulls and bombs pass through, and no hit lands but the wail.`,
    `Passing through a ball while phased hits it for ${SPECTRAL_HIT}, once per pass.`,
  ],
  mole: [
    `Every ${secondsOf(DIG_EVERY_TICKS)} s, if its enemy is ${String(DIG_FROM)} or more away, it tunnels at it for up to ${secondsOf(DIG_TICKS)} s, then bursts up for ${String(BURST)} to every enemy beside it.`,
    `Under ground, bumps and shots pass over it, and area hits land at ${percentOf(GROUND_SHARE)}.`,
  ],
  necromancer: [
    `Every ${secondsOf(SUMMON_TICKS)} s, if its skull is gone, it raises a new one: one out at a time.`,
    `A skull bounces around and bites the first enemy it reaches for ${MINION_DAMAGE}.`,
    `A skull lasts ${secondsOf(MINION_LIFETIME_TICKS)} s. Aimed attacks go for it when it is nearer, and an area hit clears it.`,
  ],
  chrono: [
    `When an ability hits it for ${BIG_HIT} or more, or would knock it out, it jumps back to where it was up to ${secondsOf(MOMENT_EVERY_TICKS * REWIND_MOMENTS)} s earlier, with the health it had then.`,
    `Then it recharges for ${secondsOf(RECHARGE_TICKS)} s. Bumps and hits under ${BIG_HIT} are never rewound.`,
  ],
  titan: [
    `It grows all match, to ${String(MAX_RADIUS / STANDARD_BALL_RADIUS)} times as wide by ${secondsOf((MAX_RADIUS - STANDARD_BALL_RADIUS) / GROWTH_PER_TICK)} s.`,
    `Its bump grows with it, to ${String(GROWN_HIT)} times as hard. Heavy, it barely turns when light balls hit it.`,
  ],
  tortoise: [
    `Every hit on it loses ${String(SHELL)}, but never more than half: a ${String(SHOCKWAVE_DAMAGE)} shockwave lands at ${String(Math.round(throughShell(SHOCKWAVE_DAMAGE)))}, a ${String(STRIKE_DAMAGE)} strike at ${String(Math.round(throughShell(STRIKE_DAMAGE)))}.`,
    'Bumps, shots, bites, burns and poison alike. Nothing blocks the wail.',
  ],
  golem: [
    `Any single hit past ${String(STONE_CAP)}, bump or not, lands only ${percentOf(PAST_CAP_SHARE)} of the part past ${String(STONE_CAP)}.`,
    `Hits of ${String(STONE_CAP)} or less land whole, so many of them wear it down.`,
  ],
  inferno: [
    `Every ${secondsOf(DROP_EVERY_TICKS)} s it leaves a patch of fire behind it that burns for ${secondsOf(PATCH_TICKS)} s.`,
    `An enemy in the fire takes ${BURN_DAMAGE} every ${secondsOf(BURN_EVERY_TICKS)} s, however many patches it is in.`,
  ],
  ra: [
    `Left unhurt for ${secondsOf(CHARGE_TICKS)} s, its rays all lit, it flares: ${String(FLARE_DAMAGE)} to every ball near it, thrown back.`,
    'Any hit it takes, even poison, puts the charge back to nothing.',
  ],
  boomerang: [
    `Every ${secondsOf(COOLDOWN_TICKS)} s it throws a boomerang at the nearest enemy for ${BOOMERANG_DAMAGE}. It turns back after ${secondsOf(TURN_TICKS)} s or at a wall.`,
    'It can hit going out and again on the way back, then comes home to be thrown again.',
  ],
  bomber: [
    `Every ${secondsOf(DROP_TICKS)} s it drops a bomb that blows after ${secondsOf(FUSE_TICKS)} s, hitting enemies in the blast for ${BLAST_DAMAGE}.`,
    'An enemy that runs into an armed bomb sets it off at once.',
  ],
  spartan: [
    `Its rhythm is ${secondsOf(CYCLE_TICKS)} s. For ${secondsOf(SHIELD_TICKS)} s its shield is planted: it moves at ${percentOf(SHIELDED_SPEED)} speed and every hit on it is cut to ${percentOf(SHIELDED_SHARE)}, rounded down.`,
    `Then it throws its spear where the nearest enemy is, for ${SPEAR_DAMAGE}, and fights in the open.`,
  ],
  pirate: [
    `When an enemy is within ${String(BROADSIDE_WITHIN)} and out to one side, it fires a broadside: a slow cannonball shot for ${String(CANNON)} straight out of each side at once.`,
    `It never shoots ahead, behind or far, and takes ${secondsOf(RELOAD_TICKS)} s to reload.`,
  ],
};

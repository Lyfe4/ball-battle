// Each ball's "How it works" in the manual (ADR 0049), written from the constants its ability
// uses so it never goes stale: the third part of the roster, in its order. A chunk with the manual
// (ADR 0105 addendum): none of it is in the first script.
import { AREA_SHARE, SHOT_TIMES } from '../../../sim/balls/balloon.ts';
import { WAIL_DAMAGE, WAIL_EVERY_TICKS, WAIL_RADIUS } from '../../../sim/balls/banshee.ts';
import { BIG_HIT as BATTERY_BIG_HIT, CAPACITY, STORE_SHARE } from '../../../sim/balls/battery.ts';
import { HEAL_AMOUNT, HEAL_EVERY_TICKS, PAUSE_TICKS } from '../../../sim/balls/bloom.ts';
import { CURSE_FUSE_TICKS, CURSE_SHARE, curseBurstFor } from '../../../sim/balls/hex.ts';
import { percentOf, secondsOf } from '../../../sim/balls/how-it-works.ts';
import {
  BITE,
  BIG_HIT as HYDRA_BIG_HIT,
  MOST_HEADS,
  SLOW_PER_HEAD,
} from '../../../sim/balls/hydra.ts';
import {
  BUMP,
  CHARGE_EVERY_TICKS,
  CHARGE_SPEED,
  CHARGE_TICKS,
  GLANCE_SHARE,
  LANCE_TIMES,
} from '../../../sim/balls/jouster.ts';
import {
  CRUSH_PER_TENTACLE,
  GRAB_EVERY_TICKS,
  HOLD_TICKS,
  RIPPLE_TICKS,
  STANDARD_TENTACLES,
} from '../../../sim/balls/kraken.ts';
import { COPY_BACK_TICKS, COPY_OFFSET } from '../../../sim/balls/mirage.ts';
import { CRASH_DAMAGE, WAVE_EVERY_TICKS } from '../../../sim/balls/poseidon.ts';
import { HALF_BUMP, HALF_SPEED, SPLIT_AT } from '../../../sim/balls/slime.ts';
import { MOST_WEBS, WEB_NIP, WEB_SLOW_TICKS, WEB_TICKS } from '../../../sim/balls/spider.ts';
import { TRICK_CHARGE_TICKS } from '../../../sim/balls/trickster.ts';
import { TICK_RATE } from '../../../sim/constants.ts';
import { HELD_SHARE } from '../../../sim/status.ts';

export const HOW_IT_WORKS_THIRD: Readonly<Record<string, readonly string[]>> = {
  bloom: [
    `Left alone for ${secondsOf(PAUSE_TICKS)} s, it opens and regrows ${HEAL_AMOUNT} health every ${secondsOf(HEAL_EVERY_TICKS)} s.`,
    'Every hit it takes, of any kind, closes it into a bud and starts the wait again.',
  ],
  hex: [
    `Its bump marks the other ball. ${CURSE_FUSE_TICKS / TICK_RATE} s later the mark bursts for ${percentOf(CURSE_SHARE)} of that ball’s full health.`,
    'A bump on a ball already marked does nothing: the countdown keeps running.',
    `So big balls take big bursts: ${curseBurstFor(80)} on an 80-health ball, ${curseBurstFor(40)} on a 40-health one.`,
  ],
  spider: [
    'Each wall it bounces off gets a web where it touched.',
    `A ball that bounces off a web takes ${WEB_NIP} damage and is slowed for ${WEB_SLOW_TICKS / TICK_RATE} s, and the web snaps.`,
    `Up to ${MOST_WEBS} webs at once, each lasting ${WEB_TICKS / TICK_RATE} s.`,
  ],
  battery: [
    `Any hit of ${BATTERY_BIG_HIT} or more but a bump or a shot lands at ${percentOf(1 - STORE_SHARE)}: it stores the rest, up to ${CAPACITY}.`,
    'Its next bump adds everything stored. Bumps and shots are never stored.',
  ],
  slime: [
    `The first hit that leaves it at ${percentOf(SPLIT_AT)} health or less splits it into two small slimes sharing what is left.`,
    `Each half is ${percentOf(HALF_SPEED - 1)} faster and bumps for ${percentOf(HALF_BUMP)}. Both must be knocked out.`,
  ],
  hydra: [
    `Every hit of ${String(HYDRA_BIG_HIT)} or more it takes grows a head, up to ${String(MOST_HEADS + 1)} in all.`,
    `Each new head adds ${String(BITE)} to its bump and takes ${percentOf(SLOW_PER_HEAD)} of its speed.`,
  ],
  balloon: [
    `Lightning, shockwaves, bombs, fire and snares land at ${percentOf(AREA_SHARE)}: they pass under it.`,
    `Every shot hits it for ${percentOf(SHOT_TIMES)}. Bumps land as they are.`,
  ],
  banshee: [
    `Every ${secondsOf(WAIL_EVERY_TICKS)} s it wails: ${WAIL_DAMAGE} to every enemy within ${WAIL_RADIUS}, a third of the court.`,
    'No shield, phasing or floating takes any of it. Its bump is weak.',
  ],
  kraken: [
    `Every ${secondsOf(GRAB_EVERY_TICKS + RIPPLE_TICKS)} s ripples mark where its enemy is heading; ${secondsOf(RIPPLE_TICKS)} s later tentacles rise there and wrap it.`,
    `A held ball moves at ${percentOf(HELD_SHARE)}; after ${secondsOf(HOLD_TICKS)} s it is crushed for ${CRUSH_PER_TENTACLE} a tentacle: ${CRUSH_PER_TENTACLE * STANDARD_TENTACLES} on most balls, more on big ones. It anchors while it squeezes.`,
  ],
  poseidon: [
    `Every ${secondsOf(WAVE_EVERY_TICKS)} s a wave sweeps the court toward its nearest enemy and carries it to the far wall; a heavier ball stands firmer.`,
    `A carried ball that hits that wall takes ${String(CRASH_DAMAGE)}.`,
  ],
  mirage: [
    `Its copy hangs ${String(COPY_OFFSET)} away. Arrows, Sniper shots, spears, boomerangs and lightning aim at the copy while it shows.`,
    `A shot or a strike reaching the copy pops it; it comes back ${secondsOf(COPY_BACK_TICKS)} s later on another side.`,
    'Bumps, poison and anything not aimed reach the Mirage as normal.',
  ],
  trickster: [
    'While its ring is full, the next shot, area hit, skull or spike about to hit it lands on whoever sent it: they swap places, and it hits them whole.',
    'A bump has nothing to turn: it takes it and keeps its charge. Nothing blocks the wail, so the wail is never turned.',
    `The ring starts empty and fills in ${secondsOf(TRICK_CHARGE_TICKS)} s; each trick empties it.`,
  ],
  jouster: [
    `Every ${secondsOf(CHARGE_EVERY_TICKS)} s it charges straight at its enemy, ${percentOf(CHARGE_SPEED - 1)} faster for up to ${secondsOf(CHARGE_TICKS)} s.`,
    `A bump within about 30° of dead on does ${String(LANCE_TIMES)} times its ${String(BUMP)}; any other only ${percentOf(GLANCE_SHARE)} of it.`,
  ],
};

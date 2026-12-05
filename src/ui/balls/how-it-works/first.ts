// Each ball's "How it works" in the manual (ADR 0049), written from the constants its ability
// uses so it never goes stale: the first part of the roster, in its order. A chunk with the manual
// (ADR 0105 addendum): none of it is in the first script.
import {
  COOLDOWN_TICKS as ARCHER_COOLDOWN_TICKS,
  ARROW_DAMAGE,
} from '../../../sim/balls/archer.ts';
import { MAX_RAGE, RAGE_DAMAGE, RAGE_PER_HIT } from '../../../sim/balls/berserker.ts';
import { SLOW_TICKS } from '../../../sim/balls/frost.ts';
import { percentOf, secondsOf } from '../../../sim/balls/how-it-works.ts';
import {
  BUMP,
  LEAST_TIMES,
  MOST_TIMES,
  SNARE_BITE,
  SNARE_EVERY_TICKS,
  SNARE_HOLD_TICKS,
} from '../../../sim/balls/hunter.ts';
import {
  HIT_PULL_REST_TICKS,
  HIT_PULL_TICKS,
  PULL_PERIOD_TICKS,
  PULL_TICKS,
} from '../../../sim/balls/magnet.ts';
import {
  COOLDOWN_TICKS as QUAKE_COOLDOWN_TICKS,
  WARNING_TICKS as QUAKE_WARNING_TICKS,
  ZONE_DAMAGE as QUAKE_ZONE_DAMAGE,
} from '../../../sim/balls/quake.ts';
import { RECOCK_TICKS, STING, STRIKE_CHANCE, TAIL_REACH } from '../../../sim/balls/scorpion.ts';
import {
  CHARGE_TICKS,
  SHOT_DAMAGE,
  COOLDOWN_TICKS as SNIPER_COOLDOWN_TICKS,
} from '../../../sim/balls/sniper.ts';
import { DAMAGE_PER_STACK, MAX_STACKS, SPEED_PER_STACK } from '../../../sim/balls/speedster.ts';
import {
  COOLDOWN_TICKS as STORM_COOLDOWN_TICKS,
  WARNING_TICKS as STORM_WARNING_TICKS,
  ZONE_DAMAGE as STORM_ZONE_DAMAGE,
} from '../../../sim/balls/storm.ts';
import { REFLECT_SHARE } from '../../../sim/balls/thorns.ts';
import { LIFESTEAL, THIRST_SPEED, THIRST_TICKS } from '../../../sim/balls/vampire.ts';
import { POISON_TICKS } from '../../../sim/balls/venom.ts';
import { POISON_DAMAGE, POISON_INTERVAL_TICKS, SLOW_FACTOR } from '../../../sim/status.ts';

export const HOW_IT_WORKS_FIRST: Readonly<Record<string, readonly string[]>> = {
  brawler: [
    'No ability: just its bump.',
    'Like every ball’s, its bump does full damage head-on, down to a quarter at a glance.',
  ],
  speedster: [
    `Each wall bounce adds a stack (a corner adds two), up to ${MAX_STACKS}. Each stack makes it ${percentOf(SPEED_PER_STACK)} faster.`,
    `Its next bump spends them all: ${DAMAGE_PER_STACK} extra damage a stack, up to ${MAX_STACKS * DAMAGE_PER_STACK}, as a hit of its own that spikes never reflect.`,
  ],
  vampire: [
    `It heals ${percentOf(LIFESTEAL)} of what its bumps deal, rounded, never past full health.`,
    'Only bumps heal it: a ball it never touches feeds it nothing.',
    `Any hit but a bump or spikes makes it ${percentOf(THIRST_SPEED - 1)} faster for ${secondsOf(THIRST_TICKS)} s, even poison.`,
  ],
  archer: [
    `Every ${secondsOf(ARCHER_COOLDOWN_TICKS)} s it shoots an arrow at the nearest enemy for ${ARROW_DAMAGE}, aimed where that enemy is heading.`,
    'Its own bump is weak, so it wins with its arrows.',
  ],
  storm: [
    `Every ${secondsOf(STORM_COOLDOWN_TICKS)} s it marks a circle near its enemy. ${secondsOf(STORM_WARNING_TICKS)} s later lightning strikes it for ${STORM_ZONE_DAMAGE}.`,
    'A ball that gets out of the circle in time takes nothing.',
  ],
  frost: [
    `Its bump slows the other ball by ${percentOf(SLOW_FACTOR)} for ${secondsOf(SLOW_TICKS)} s.`,
    'Each new bump starts the slow again; it never stacks.',
  ],
  thorns: [
    `Every bump it takes hurts the attacker back for ${percentOf(REFLECT_SHARE)} of it, rounded.`,
    'Only bumps meet its spikes: shots, strikes and poison don’t.',
  ],
  scorpion: [
    `A moment after an enemy comes within ${String(TAIL_REACH)} of it, its tail stings for ${String(STING)} and flings it back before it can bump.`,
    `Each tick, a cocked tail strikes with a ${percentOf(STRIKE_CHANCE)} chance; then it takes ${secondsOf(RECOCK_TICKS)} s to cock again.`,
  ],
  venom: [
    `Its bump poisons: ${POISON_DAMAGE} damage every ${secondsOf(POISON_INTERVAL_TICKS)} s, ${Math.floor(POISON_TICKS / POISON_INTERVAL_TICKS)} times.`,
    'Each new bump starts the poison again; it never stacks.',
  ],
  berserker: [
    `Every hit it takes stores rage, up to ${MAX_RAGE}: bumps, shots, poison and burns alike. Hits at the same moment store one; reflected spikes store none.`,
    `Its next bump lets it all out: ${RAGE_PER_HIT} extra damage per hit stored, up to ${RAGE_DAMAGE}. The hit it takes back in that bump starts the next.`,
  ],
  sniper: [
    `It locks onto where the nearest enemy is, shows a laser for ${secondsOf(CHARGE_TICKS)} s, then fires one shot down it for ${SHOT_DAMAGE}.`,
    `It doesn’t lead, so a moving ball often slips off the line. One shot about every ${secondsOf(SNIPER_COOLDOWN_TICKS + CHARGE_TICKS)} s.`,
  ],
  hunter: [
    `Its bump of ${String(BUMP)} lands harder the slower its prey is moving: up to ${String(MOST_TIMES)} times on a held or planted ball, as little as ${percentOf(LEAST_TIMES)} on a fast one.`,
    `Every ${secondsOf(SNARE_EVERY_TICKS)} s it leaves a snare; an enemy that runs into one is bitten for ${String(SNARE_BITE)} and held for ${secondsOf(SNARE_HOLD_TICKS)} s.`,
  ],
  quake: [
    `Every wall bounce sends out a wide shockwave where it hit: ${secondsOf(QUAKE_WARNING_TICKS)} s later, ${QUAKE_ZONE_DAMAGE} to any enemy near it.`,
    `Then no shockwave for ${secondsOf(QUAKE_COOLDOWN_TICKS)} s.`,
  ],
  magnet: [
    `Every ${secondsOf(PULL_PERIOD_TICKS)} s it pulls the nearest enemy toward it for ${secondsOf(PULL_TICKS)} s.`,
    `A shot or a skull that hits it starts a harder pull at once, for ${secondsOf(HIT_PULL_TICKS)} s; the next can start ${secondsOf(HIT_PULL_REST_TICKS)} s after it ends.`,
    'The pull only turns the other ball; it keeps its own speed.',
  ],
};

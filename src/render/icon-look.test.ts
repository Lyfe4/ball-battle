import { describe, expect, it } from 'vitest';
import { COOLDOWN_TICKS as ARCHER_COOLDOWN } from '../sim/balls/archer.ts';
import { CAPACITY } from '../sim/balls/battery.ts';
import { MAX_RAGE } from '../sim/balls/berserker.ts';
import { BALL_LOOKUP, BALLS } from '../sim/balls/index.ts';
import { MAX_STACKS } from '../sim/balls/speedster.ts';
import { spartanRaisedOf } from '../sim/balls/spartan.ts';
import { MAX_RADIUS } from '../sim/balls/titan.ts';
import { getDefinition } from '../sim/definitions.ts';
import { wailMomentOf } from './ball-designs/banshee.ts';
import { fuseLeft } from './ball-designs/bomber.ts';
import { headsOf, sinceGrew } from './ball-designs/hydra.ts';
import { lanceDown } from './ball-designs/jouster.ts';
import { tentaclesRisen } from './ball-designs/kraken.ts';
import { summonProgress } from './ball-designs/necromancer.ts';
import { tideOf } from './ball-designs/poseidon.ts';
import { flareCharge, sinceFlare } from './ball-designs/ra.ts';
import { sniperLookOf } from './ball-designs/sniper.ts';
import { chargeFraction, rageCrackCount, streakCount } from './ball-designs/state.ts';
import { stormLook } from './ball-designs/storm.ts';
import type { DesignView } from './ball-designs/types.ts';
import { titanGrowth } from './ball-designs/titan.ts';
import { ICON_LOOKS, ICON_TICK, iconWorld } from './icon-look.ts';

const iconOf = (id: string) => iconWorld(getDefinition(BALL_LOOKUP, id));
const stateOf = (id: string) => iconOf(id).ball.abilityState;
const numberIn = (id: string, key: string) => {
  const value = stateOf(id)[key];
  if (typeof value !== 'number') throw new Error(`${id}'s ${key} is not a number`);
  return value;
};

describe('every ball’s icon, drawn in its full, ready look (2026-12-04)', () => {
  it('is named for every ball of the roster, and only for them', () => {
    expect(Object.keys(ICON_LOOKS).toSorted()).toStrictEqual(BALLS.map((b) => b.id).toSorted());
  });

  it('is drawn at the icon’s tick, every ball still facing up and to the right', () => {
    for (const { id } of BALLS) {
      const { world, ball } = iconOf(id);
      expect(world.tick, id).toBe(ICON_TICK);
      expect(world.balls[0], id).toBe(ball);
      expect(ball.velocity).toStrictEqual({ x: 0.8, y: -0.6 });
    }
  });

  it('shows every charge full: no bow, bolt, ring, skull, tide, arm or ray part-way', () => {
    const { ball: storm } = iconOf('storm');
    expect(stormLook(storm, ICON_TICK)).toStrictEqual({ charge: 1, flash: 0 });
    expect(sniperLookOf(iconOf('sniper').ball, ICON_TICK)).toMatchObject({ reload: 1, flash: 0 });
    expect(chargeFraction(numberIn('archer', 'nextShotTick'), ICON_TICK, ARCHER_COOLDOWN)).toBe(1);
    const necromancer = iconOf('necromancer').ball;
    const view = { ball: necromancer, tick: ICON_TICK, minionsOut: 0 } as unknown as DesignView;
    expect(summonProgress(view)).toBe(1);
    expect(tideOf(iconOf('poseidon').ball, ICON_TICK)).toBe(1);
    expect(tentaclesRisen(iconOf('kraken').ball, ICON_TICK)).toBe(1);
    const ra = iconOf('ra').ball;
    expect(flareCharge(ra, ICON_TICK)).toBe(1);
    expect(sinceFlare(ra, ICON_TICK, 16)).toBeUndefined();
  });

  it('shows every store full: stacks, rage, charge, heads and size', () => {
    expect(streakCount(numberIn('speedster', 'stacks'))).toBe(MAX_STACKS);
    expect(rageCrackCount(numberIn('berserker', 'rage'), MAX_RAGE)).toBe(MAX_RAGE);
    expect(numberIn('battery', 'stored')).toBe(CAPACITY);
    const hydra = iconOf('hydra').ball;
    expect(headsOf(hydra)).toBe(5);
    expect(sinceGrew(hydra, ICON_TICK, 16)).toBeUndefined();
    expect(titanGrowth(iconOf('titan').ball.radius)).toBe(1);
    expect(iconOf('titan').ball.radius).toBe(MAX_RADIUS);
  });

  it('shows each ready, not acting: a whole fuse, the shield planted, breath drawn, lance down', () => {
    expect(fuseLeft(numberIn('bomber', 'nextDropTick'), ICON_TICK)).toBe(1);
    expect(spartanRaisedOf(iconOf('spartan').ball)).toBe(true);
    expect(wailMomentOf(iconOf('banshee').ball, ICON_TICK)).toMatchObject({ breath: 1, wail: 0 });
    const jouster = stateOf('jouster');
    expect(lanceDown(jouster as unknown as Parameters<typeof lanceDown>[0], ICON_TICK)).toBe(1);
    expect(jouster['charging']).toBe(false);
  });

  it('keeps a start that is already ready: whole, in hand, clear, open, running', () => {
    for (const id of ['slime', 'boomerang', 'mirage', 'bloom', 'chrono', 'quake', 'magnet']) {
      expect(ICON_LOOKS[id], id).toStrictEqual({});
      expect(stateOf(id), id).toStrictEqual(getDefinition(BALL_LOOKUP, id).initialAbilityState);
    }
  });
});

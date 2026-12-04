import { describe, expect, it } from 'vitest';
import { MAX_RAGE } from '../sim/balls/berserker.ts';
import { BALL_LOOKUP, BALLS } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { createWorld } from '../sim/world.ts';
import { tentaclesRisen } from './ball-designs/kraken.ts';
import { sniperLookOf } from './ball-designs/sniper.ts';
import { rageCrackCount } from './ball-designs/state.ts';
import { stormLook } from './ball-designs/storm.ts';
import { ICON_TICK, iconWorld, READY_LOOKS } from './icon-look.ts';

const iconOf = (id: string) => iconWorld(getDefinition(BALL_LOOKUP, id));
const READY = ['berserker', 'kraken', 'sniper', 'storm'];

/** An icon's world before ready looks (#329): the world's start, the ball heading up-right. */
function previousIcon(id: string) {
  const definition = getDefinition(BALL_LOOKUP, id);
  const world = createWorld(0, [definition, definition]);
  const [self, other] = world.balls;
  if (self === undefined || other === undefined) throw new Error('Two balls');
  const ball = { ...self, position: { x: 0, y: 0 }, velocity: { x: 0.8, y: -0.6 } };
  const balls = [ball, { ...other, position: { x: 10_000, y: -7_500 } }];
  return { world: { ...world, balls }, ball, still: false };
}

describe('ball icons outside a fight (the owner’s choice of 2026-12-04)', () => {
  it('draws exactly four balls ready: the Storm, the Berserker, the Kraken and the Sniper', () => {
    expect(Object.keys(READY_LOOKS).toSorted()).toStrictEqual(READY);
    for (const id of READY) {
      expect(BALL_LOOKUP.has(id), id).toBe(true);
      const { world, ball, still } = iconOf(id);
      expect(world.tick, id).toBe(ICON_TICK);
      expect(world.balls[0], id).toBe(ball);
      expect(ball.velocity).toStrictEqual({ x: 0.8, y: -0.6 });
      expect(still, id).toBe(true);
    }
  });

  it('shows those four full: the bolt, the rage, the arms and the ring', () => {
    expect(stormLook(iconOf('storm').ball, ICON_TICK)).toStrictEqual({ charge: 1, flash: 0 });
    const rage = iconOf('berserker').ball.abilityState['rage'];
    expect(typeof rage === 'number' && rageCrackCount(rage, MAX_RAGE)).toBe(MAX_RAGE);
    expect(tentaclesRisen(iconOf('kraken').ball, ICON_TICK)).toBe(1);
    expect(sniperLookOf(iconOf('sniper').ball, ICON_TICK)).toMatchObject({ reload: 1, flash: 0 });
  });

  it('draws every other ball exactly as before: the world’s start, not held still', () => {
    const others = BALLS.filter(({ id }) => !READY.includes(id));
    expect(others.length).toBe(BALLS.length - READY.length);
    for (const { id } of others) expect(iconOf(id), id).toStrictEqual(previousIcon(id));
  });
});

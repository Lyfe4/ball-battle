import { describe, expect, it } from 'vitest';
import { defineBall } from '../sim/define-ball.ts';
import { indexDefinitions } from '../sim/definitions.ts';
import { createWorld } from '../sim/world.ts';
import { drawnSeeThrough, seeThroughAlphaOf } from './phased-look.ts';
import { theme } from './theme.ts';

const digger = defineBall<Readonly<{ under: boolean }>>({
  id: 'digger',
  name: 'Digger',
  description: 'Test fixture: phased while under.',
  color: '#9b7360',
  radius: 50,
  speed: 700,
  maxHealth: 60,
  contactDamage: 15,
  initialAbilityState: { under: true },
  hooks: {},
  phasedOf: (self) => self.abilityState.under,
});
const lookup = indexDefinitions([digger]);
const [ball] = createWorld(1, [digger, digger]).balls;
if (ball === undefined) throw new Error('no ball');
const above = { ...ball, abilityState: { under: false } };

describe('drawnSeeThrough', () => {
  it('draws a phased ball see-through (the Ghost)', () => {
    expect(drawnSeeThrough(ball, lookup, new Map())).toBe(true);
    expect(drawnSeeThrough(ball, lookup, new Map([['digger', {}]]))).toBe(true);
  });

  it('draws a phased ball under ground solid (the Mole)', () => {
    expect(drawnSeeThrough(ball, lookup, new Map([['digger', { underground: true }]]))).toBe(false);
  });

  it('draws a missing ball solid', () => {
    expect(drawnSeeThrough(undefined, lookup, new Map())).toBe(false);
  });

  it('draws a ball that is not phased solid', () => {
    expect(drawnSeeThrough(above, lookup, new Map())).toBe(false);
  });

  it("fades a see-through ball's trail, never one under ground", () => {
    const balls = [ball];
    expect(seeThroughAlphaOf(balls, lookup, new Map())(ball.id)).toBe(theme.phasedAlpha);
    expect(
      seeThroughAlphaOf(balls, lookup, new Map([['digger', { underground: true }]]))(ball.id),
    ).toBe(1);
  });
});

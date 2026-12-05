import { describe, expect, it } from 'vitest';
import { BALLS } from '../sim/balls/index.ts';
import { MIN_IMPACT_MULTIPLIER } from '../sim/constants.ts';
import { howItWorksOf } from './balls/how-it-works/index.ts';
import { HEAD_ON_SENTENCE, TERMS, termsOf, textOf } from './terms.ts';

const byId = (id: string) => {
  const ball = BALLS.find((each) => each.id === id);
  if (ball === undefined) throw new Error(`No ${id}`);
  return ball;
};
const namesOf = (id: string) => termsOf(byId(id)).map((term) => term.name);

describe('the game’s words (ADR 0101)', () => {
  it('bans words that meant several rules from every ball’s text', () => {
    // Each of these meant a different rule on each ball (ADR 0101): say the ball's own rule.
    const banned = /from afar|from range|small hits?|contact hit/i;
    const found = BALLS.flatMap((ball) =>
      [ball.description, ball.ability?.name ?? '', ...howItWorksOf(ball.id)]
        .filter((line) => banned.test(line))
        .map((line) => `${ball.id}: ${line}`),
    );
    expect(found).toStrictEqual([]);
  });

  it('the ban catches what it bans', () => {
    const banned = /from afar|from range|small hits?|contact hit/i;
    expect(banned.test('Heals off its bumps; a hit from afar speeds it up.')).toBe(true);
    expect(banned.test('Its shell takes 3 off every hit: small hits land half.')).toBe(true);
  });

  it('says a quarter at a glance because the floor is a quarter', () => {
    expect(MIN_IMPACT_MULTIPLIER).toBe(0.25);
    expect(HEAD_ON_SENTENCE).toBe(
      'A bump does full damage dead on, down to a quarter at a glance.',
    );
  });

  it('lists only the terms a ball’s own text uses', () => {
    expect(namesOf('vampire')).toStrictEqual([
      'Bump',
      'Any other hit',
      'Slowed, poisoned, held',
      'Spikes',
    ]);
    expect(namesOf('bloom')).toStrictEqual([]);
    expect(namesOf('brawler')).toStrictEqual(['Bump', 'Head-on / glancing']);
    expect(namesOf('ghost')).toContain('Phased');
    expect(namesOf('ghost')).toContain('Nothing blocks it');
    expect(namesOf('necromancer')).toContain('Skull');
  });

  it('gives every term a ball that uses it', () => {
    for (const term of TERMS) {
      expect(
        BALLS.some((ball) => term.usedIn.test(textOf(ball))),
        term.name,
      ).toBe(true);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { standingOf } from '../../sim/counter-map.ts';
import { BALLS } from '../../sim/balls/index.ts';
import { mattersOf } from './pick-focus.ts';

const ids = BALLS.map((ball) => ball.id);

describe('the ball that matters at a pick', () => {
  it('is the shown ball when answering', () => {
    const choice = {
      kind: 'answer',
      facing: 'storm',
      options: ['frost'],
      opponents: ['storm', 'hydra'],
    } as const;
    expect(mattersOf(choice, 'frost')).toBe('storm');
  });

  it('is their best answer when nothing is shown: the worst standing, the first on a tie', () => {
    const opponents = ids.slice(0, 6);
    for (const kind of ['show', 'open'] as const) {
      for (const ball of ids.slice(6, 12)) {
        const found = mattersOf({ kind, options: [ball], opponents }, ball);
        const worst = Math.min(...opponents.map((face) => standingOf(ball, face)));
        expect(found).toBe(opponents.find((face) => standingOf(ball, face) === worst));
      }
    }
  });

  it('is none with nothing of theirs left', () => {
    expect(mattersOf({ kind: 'show', options: ['frost'], opponents: [] }, 'frost')).toBeUndefined();
  });
});

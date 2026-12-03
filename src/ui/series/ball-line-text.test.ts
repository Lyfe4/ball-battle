import { describe, expect, it } from 'vitest';
import { BALLS } from '../../sim/balls/index.ts';
import { aboutLabel } from './ball-line-text.ts';

describe('the chosen ball’s line', () => {
  it('names a ball with "the", but Ra and Poseidon by name alone', () => {
    const byId = (id: string) => BALLS.find((ball) => ball.id === id) ?? { id, name: id };
    expect(aboutLabel(byId('storm'))).toBe('About the Storm');
    expect(aboutLabel(byId('ra'))).toBe('About Ra');
    expect(aboutLabel(byId('poseidon'))).toBe('About Poseidon');
  });
});

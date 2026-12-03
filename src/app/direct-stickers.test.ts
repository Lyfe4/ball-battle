import { describe, expect, it } from 'vitest';
import { directStickers } from './direct-stickers.ts';

describe('directStickers', () => {
  it('is off unless the address asks for it', () => {
    expect(directStickers('')).toBe(false);
    expect(directStickers('?view=manual&frames')).toBe(false);
    expect(directStickers('?direct')).toBe(true);
    expect(directStickers('?view=bot&direct=1')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { slowChunkOf, SLOW_CHUNK_COOKIE } from './slow-chunk.ts';

describe('a slowed chunk', () => {
  it('reads the path and delay from its cookie among others', () => {
    const cookie = `a=1; ${SLOW_CHUNK_COOKIE}=${encodeURIComponent('/src/screens/manual.ts')}:600; b=2`;
    expect(slowChunkOf(cookie)).toStrictEqual({ path: '/src/screens/manual.ts', ms: 600 });
  });

  it('slows nothing without it, or with no delay', () => {
    expect(slowChunkOf(undefined)).toBeUndefined();
    expect(slowChunkOf('a=1')).toBeUndefined();
    expect(slowChunkOf(`${SLOW_CHUNK_COOKIE}=%2Fx.ts:0`)).toBeUndefined();
    expect(slowChunkOf(`${SLOW_CHUNK_COOKIE}=%2Fx.ts`)).toBeUndefined();
  });
});

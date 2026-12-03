import { describe, expect, it } from 'vitest';
import { burstSeed, shardAt, shardPieces } from './particles.ts';
import { theme } from './theme.ts';

describe('burst seeds', () => {
  it('are the same for the same tick and ball, and differ otherwise', () => {
    expect(burstSeed(120, 'ball-1')).toBe(burstSeed(120, 'ball-1'));
    expect(burstSeed(121, 'ball-1')).not.toBe(burstSeed(120, 'ball-1'));
    expect(burstSeed(120, 'ball-2')).not.toBe(burstSeed(120, 'ball-1'));
  });
});

describe('knockout shards', () => {
  it('breaks a ball into the theme’s number of wedges covering the whole circle', () => {
    const pieces = shardPieces(3);
    expect(pieces).toHaveLength(theme.shardCount);
    const span = pieces.reduce((sum, piece) => sum + (piece.to - piece.from), 0);
    expect(span).toBeCloseTo(Math.PI * 2, 9);
    expect(shardPieces(3)).toStrictEqual(pieces);
  });

  it('moves each wedge outwards and fades it out', () => {
    const [piece] = shardPieces(5);
    if (piece === undefined) throw new Error('expected a shard');
    const center = { x: 500, y: 500 };
    const start = shardAt(piece, center, 50, 0, 0);
    expect(start?.points[0]).toStrictEqual(center);
    expect(start?.alpha).toBe(1);
    const later = shardAt(piece, center, 50, 0, theme.shardMs / 2);
    const moved = later?.points[0];
    if (moved === undefined) throw new Error('expected a shard outline');
    const outward =
      (moved.x - center.x) * piece.direction.x + (moved.y - center.y) * piece.direction.y;
    expect(outward).toBeGreaterThan(0);
    expect(shardAt(piece, center, 50, 0, theme.shardMs)).toBeUndefined();
  });
});

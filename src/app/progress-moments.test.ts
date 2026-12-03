import { describe, expect, it } from 'vitest';
import type { SeriesState } from '../sim/series.ts';
import { onProgress, seriesDecided, tipsReset } from './progress-moments.ts';

describe('the progress moments (ADR 0102)', () => {
  it('passes every moment on in order, even before the sync came', () => {
    tipsReset();
    seriesDecided({} as SeriesState);
    const heard: string[] = [];
    onProgress({
      decided: () => heard.push('decided'),
      over: () => heard.push('over'),
      reset: () => heard.push('reset'),
    });
    expect(heard).toStrictEqual(['reset', 'decided']);
    tipsReset();
    expect(heard).toStrictEqual(['reset', 'decided', 'reset']);
  });
});

import { describe, expect, it } from 'vitest';
import { createFirstSeries, FIRST_SERIES_STORAGE_KEY } from './first-series.ts';
import {
  absorbFacts,
  deviceFacts,
  factsMissing,
  factsOfParts,
  higherFirst,
  partsOf,
  unionFacts,
} from './progress-facts.ts';
import {
  createTips,
  FAVOURED_LOSS_ELSEWHERE,
  FAVOURED_LOSS_STORAGE_KEY,
  HINTS_SEEN_STORAGE_KEY,
  READY_SEEN_STORAGE_KEY,
} from './tips.ts';

function memory(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const storage = () => ({
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  });
  return { storage, store };
}

const throwing = () => {
  throw new Error('blocked');
};

const EVERY_KIND = [
  'chose:showdown',
  'coach:draft',
  'first:graduated',
  'hint:archer',
  'hint:headOn',
  'line:favoured',
  'ready:archer|brawler',
];

describe('the facts of what a player has seen (ADR 0102)', () => {
  it('splits into parts and back, every kind', () => {
    expect(factsOfParts(partsOf(EVERY_KIND))).toEqual(EVERY_KIND);
  });

  it('leaves out anything off the grammar, as a newer page may send', () => {
    const parts = partsOf([
      'hint:archer',
      'hint:',
      'ready:archer',
      'ready:Archer|brawler',
      'chose:ranked',
      'first:guided',
      'colourless',
      'line:other',
    ]);
    expect(factsOfParts(parts)).toEqual(['hint:archer']);
  });

  it('takes the highest rung of the first series: done beats graduated', () => {
    expect(higherFirst(undefined, undefined)).toBeUndefined();
    expect(higherFirst(undefined, 'graduated')).toBe('graduated');
    expect(higherFirst('graduated', 'done')).toBe('done');
    expect(higherFirst('done', 'graduated')).toBe('done');
    expect(partsOf(['first:done', 'first:graduated']).first).toBe('done');
  });

  it('unions in any order, and twice is once', () => {
    const a = ['hint:archer', 'ready:archer|brawler'];
    const b = ['hint:venom', 'hint:archer'];
    const c = ['first:done'];
    expect(unionFacts(a, b)).toEqual(unionFacts(b, a));
    expect(unionFacts(unionFacts(a, b), c)).toEqual(unionFacts(a, unionFacts(b, c)));
    expect(unionFacts(a, a)).toEqual([...a].sort());
    expect(unionFacts(unionFacts(a, b), b)).toEqual(unionFacts(a, b));
  });

  it('says what a device still has to send', () => {
    expect(factsMissing(['hint:a', 'hint:b', 'hint:b'], ['hint:a'])).toEqual(['hint:b']);
    expect(factsMissing(['hint:a'], ['hint:a', 'hint:c'])).toEqual([]);
  });
});

describe('the device holds its facts in its own keys', () => {
  it('reads the tips and the first series as facts', () => {
    const { storage } = memory({
      [FIRST_SERIES_STORAGE_KEY]: 'graduated',
      'ballbattle.formatsChosen': 'showdown',
      'ballbattle.formatsTaught': 'draft',
      [HINTS_SEEN_STORAGE_KEY]: 'archer,headOn',
      [READY_SEEN_STORAGE_KEY]: 'archer|brawler',
      [FAVOURED_LOSS_STORAGE_KEY]: '42:0:archer:venom',
    });
    const holders = [createTips(storage), createFirstSeries(storage)];
    expect(deviceFacts(holders)).toEqual(EVERY_KIND);
  });

  it('holds no facts on a brand-new device, and reading writes nothing', () => {
    const { storage, store } = memory();
    expect(deviceFacts([createTips(storage), createFirstSeries(storage)])).toEqual([]);
    expect(store.size).toBe(0);
  });

  it('learns facts into its keys, so the next page load knows them too', () => {
    const { storage, store } = memory({
      [FIRST_SERIES_STORAGE_KEY]: 'guided',
      [HINTS_SEEN_STORAGE_KEY]: 'venom',
    });
    const tips = createTips(storage);
    const first = createFirstSeries(storage);
    absorbFacts([tips, first], EVERY_KIND);
    expect(store.get(HINTS_SEEN_STORAGE_KEY)?.split(',').sort()).toEqual([
      'archer',
      'headOn',
      'venom',
    ]);
    expect(store.get(READY_SEEN_STORAGE_KEY)).toBe('archer|brawler');
    expect(store.get(FIRST_SERIES_STORAGE_KEY)).toBe('graduated');
    expect(tips.takeHint('archer')).toBe(false);
    expect(tips.takeReady('brawler', 'archer')).toBe(false);
    const again = [createTips(storage), createFirstSeries(storage)];
    expect(deviceFacts(again)).toEqual(unionFacts(EVERY_KIND, ['hint:venom']));
  });

  it('never says the favoured-loss line on a device that learnt it was said elsewhere', () => {
    const { storage, store } = memory();
    const tips = createTips(storage);
    absorbFacts([tips], ['line:favoured']);
    expect(store.get(FAVOURED_LOSS_STORAGE_KEY)).toBe(FAVOURED_LOSS_ELSEWHERE);
    expect(tips.takeFavouredLoss('7:1:archer:venom')).toBe(false);
    expect(createTips(storage).takeFavouredLoss('7:1:archer:venom')).toBe(false);
  });

  it('keeps the round a line was said under when it learns the line again', () => {
    const { storage } = memory({ [FAVOURED_LOSS_STORAGE_KEY]: '7:1:archer:venom' });
    const tips = createTips(storage);
    absorbFacts([tips], ['line:favoured']);
    expect(tips.takeFavouredLoss('7:1:archer:venom')).toBe(true);
  });

  it('ends the guided series when it learns one further on, telling home once', () => {
    const { storage } = memory({ [FIRST_SERIES_STORAGE_KEY]: 'guided' });
    const first = createFirstSeries(storage);
    let told = 0;
    first.listen(() => (told += 1));
    absorbFacts([first], ['first:graduated', 'chose:showdown']);
    expect(first.done()).toBe(true);
    expect(first.isNew('showdown')).toBe(false);
    expect(first.isNew('blind')).toBe(true);
    absorbFacts([first], ['first:graduated']);
    expect(told).toBe(1);
    absorbFacts([first], ['first:done']);
    expect(told).toBe(2);
    expect(first.isNew('blind')).toBe(false);
  });

  it('never moves the first series back down', () => {
    const { storage, store } = memory({ [FIRST_SERIES_STORAGE_KEY]: 'done' });
    const first = createFirstSeries(storage);
    let told = 0;
    first.listen(() => (told += 1));
    absorbFacts([first], ['first:graduated']);
    expect(store.get(FIRST_SERIES_STORAGE_KEY)).toBe('done');
    expect(told).toBe(0);
  });

  it('learns into memory where storage throws, so this page load never re-teaches', () => {
    const tips = createTips(throwing);
    const first = createFirstSeries(throwing);
    absorbFacts([tips, first], ['hint:archer', 'first:graduated']);
    expect(tips.takeHint('archer')).toBe(false);
    expect(deviceFacts([tips, first])).toEqual(['first:done', 'hint:archer']);
  });
});

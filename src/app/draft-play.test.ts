// The draft in the app (ADR 0095): Play's memory of it, its links, its save and its first-time coach.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import { setupWithPicks } from '../sim/series.ts';
import { playLikeTheGame } from '../sim/test-support.ts';
import {
  beginDraft,
  botPicks,
  pickBall,
  setupOf,
  suggestionOf,
  turnOf,
  type DraftSession,
} from './draft-session.ts';
import { createFirstSeries, type FirstSeriesStorage } from './first-series.ts';
import {
  drafts,
  FIRST_PLAY,
  loadPlaySetup,
  PLAY_PICKING_STORAGE_KEY,
  savePlaySetup,
  writePlayParams,
} from './modes.ts';
import { loadSetup, saveSetup } from './series-save.ts';
import { parseSeriesParams, writeSeriesParams } from './series-url.ts';
import { PICKING_KEY } from '../flows/picking-key.ts';

const ROSTER = [...BALL_LOOKUP.keys()];

function memory(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const storage: FirstSeriesStorage = () => ({
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  });
  return { storage, store };
}

/** `picks` picks of a draft (the player takes Pick for me's ball), or all of them. */
function drafted(seed: number, picks = Infinity): DraftSession {
  let session = beginDraft(seed, 'normal', 'reveal', 5);
  for (let made = 0; made < picks && turnOf(session) !== undefined; made++) {
    session =
      turnOf(session) === 'b'
        ? botPicks(session, ROSTER)
        : pickBall(session, suggestionOf(session, ROSTER) ?? '', ROSTER);
  }
  return session;
}

describe('Play’s picking (ADR 0095)', () => {
  it('drafts by default, and remembers Blind once chosen', () => {
    expect(FIRST_PLAY.picking).toBe('draft');
    // The browser flows name the key themselves (picking-key.ts).
    expect(PICKING_KEY).toBe(PLAY_PICKING_STORAGE_KEY);
    const { storage, store } = memory();
    expect(loadPlaySetup(storage).picking).toBe('draft');
    savePlaySetup(storage, { ...FIRST_PLAY, picking: 'blind' });
    expect(store.get(PLAY_PICKING_STORAGE_KEY)).toBe('blind');
    expect(loadPlaySetup(storage).picking).toBe('blind');
    expect(loadPlaySetup(memory({ [PLAY_PICKING_STORAGE_KEY]: 'nonsense' }).storage).picking).toBe(
      'draft',
    );
  });

  it('drafts only in Reveal and Showdown: Blind sets an order', () => {
    expect(drafts({ format: 'reveal', picking: 'draft' })).toBe(true);
    expect(drafts({ format: 'showdown', picking: 'draft' })).toBe(true);
    expect(drafts({ format: 'blind', picking: 'draft' })).toBe(false);
    expect(drafts({ format: 'reveal', picking: 'blind' })).toBe(false);
  });

  it('sends Play to the draft, or the lineup when it picks blind', () => {
    const at = (setup: typeof FIRST_PLAY) => {
      const params = new URLSearchParams();
      writePlayParams(params, setup);
      return params.toString();
    };
    expect(at(FIRST_PLAY)).toBe('mode=bo5&fmt=reveal&step=draft');
    expect(at({ ...FIRST_PLAY, picking: 'blind' })).toBe('mode=bo5&fmt=reveal&step=lineup');
    expect(at({ ...FIRST_PLAY, format: 'blind' })).toBe('mode=bo5&step=lineup');
  });
});

describe('a drafted series’ link (ADR 0095)', () => {
  const opened = setupOf(drafted(31));
  // A link holds a whole series, picks and all, as the game writes it at the end.
  const setup =
    opened === undefined ? undefined : setupWithPicks(playLikeTheGame(opened, BALL_LOOKUP));

  it('names the draft and replays as the same series', () => {
    expect(setup).toBeDefined();
    if (setup === undefined) return;
    const params = new URLSearchParams();
    writeSeriesParams(params, setup);
    expect(params.get('draft')).toBe('6');
    expect(params.get('la')?.split(',')).toHaveLength(6);
    expect(parseSeriesParams(params, ROSTER)?.setup).toStrictEqual(setup);
  });

  it('is blind without `draft=`, as every older link', () => {
    if (setup === undefined) return;
    const params = new URLSearchParams();
    writeSeriesParams(params, setup);
    params.delete('draft');
    // Six balls a side is no Best of 5 lineup: the link opens the setup instead of replaying.
    expect(parseSeriesParams(params, ROSTER)?.setup).toBeUndefined();
    params.set('draft', '7');
    expect(parseSeriesParams(params, ROSTER)?.setup).toBeUndefined();
  });
});

describe('a draft kept across a reload (ADR 0042, 0095)', () => {
  it('comes back half done, and the drafted series about to start comes back too', () => {
    const half = drafted(8, 5);
    const { storage } = memory();
    saveSetup(storage, { draft: [], drafting: half });
    expect(loadSetup(storage, BALL_LOOKUP).drafting).toStrictEqual(half);
    const revealed = setupOf(drafted(8));
    saveSetup(storage, { draft: [], ...(revealed === undefined ? {} : { revealed }) });
    expect(loadSetup(storage, BALL_LOOKUP).revealed).toStrictEqual(revealed);
    expect(revealed?.ruleset).toBe(RULESET_VERSION);
  });
});

describe('the first draft’s coach (ADR 0095)', () => {
  it('shows once, to any device past its first series, and never during it', () => {
    const guided = createFirstSeries(memory().storage);
    expect(guided.takeDraftBox()).toBe(false);
    const done = createFirstSeries(memory({ 'ballbattle.firstSeries': 'done' }).storage);
    expect(done.takeDraftBox()).toBe(true);
    expect(done.takeDraftBox()).toBe(false);
  });

  it('shows once on a live draft too, before the first series as well, and then never again', () => {
    const guided = createFirstSeries(memory().storage);
    expect(guided.takeDraftBox(true)).toBe(true);
    expect(guided.takeDraftBox(true)).toBe(false);
    expect(guided.takeDraftBox()).toBe(false);
    const done = createFirstSeries(memory({ 'ballbattle.firstSeries': 'done' }).storage);
    expect(done.takeDraftBox()).toBe(true);
    expect(done.takeDraftBox(true)).toBe(false);
  });

  it('tags the draft New after the first series until it is played', () => {
    const graduated = createFirstSeries(memory({ 'ballbattle.firstSeries': 'graduated' }).storage);
    expect(graduated.isNew('draft')).toBe(true);
    graduated.chose('draft');
    expect(graduated.isNew('draft')).toBe(false);
  });
});

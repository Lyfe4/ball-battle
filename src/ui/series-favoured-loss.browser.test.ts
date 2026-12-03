// The favoured-loss line (feedback 1, 8A) on the series panel: under the story of the round the
// screen names (`favouredLoss`, decided once ever by the series controller and tips.ts), never
// under any other round's, and never while a round plays.
import { describe, expect, it } from 'vitest';
import { BALL_LOOKUP } from '../sim/balls/index.ts';
import { COUNTER_MAP } from '../sim/counter-map.ts';
import { RULESET_VERSION } from '../sim/ruleset.ts';
import { nextMatch, recordOutcome, startSeries } from '../sim/series.ts';
import { createSeriesPanel } from './series-panel.ts';
import { FAVOURED_LOSS_LINE } from './series-text.ts';

const favoured = COUNTER_MAP.find((entry) => entry.intended === 'x');
if (favoured === undefined) throw new Error('No favoured pair in the map');
const others = [...BALL_LOOKUP.keys()].filter((id) => id !== favoured.x && id !== favoured.y);

describe('the favoured-loss line', () => {
  it('shows under the story of the round named, and nowhere else', () => {
    const panel = document.createElement('section');
    const exit = document.createElement('div');
    document.body.replaceChildren(panel, exit);
    const noop = () => undefined;
    const view = createSeriesPanel({ panel, exit }, BALL_LOOKUP, {
      onNext: noop,
      onPick: noop,
      onRematch: noop,
      onNewSeries: noop,
      onLeave: noop,
    });
    view.setVisible(true);
    // Blind: round 1 is each lineup's first ball, the player's favoured, and the bot wins it.
    const start = startSeries({
      ruleset: RULESET_VERSION,
      opponent: { kind: 'bot', bot: 'normal', lineupSeed: 1 },
      seed: 1,
      a: [favoured.x, others[0] ?? '', others[1] ?? ''],
      b: [favoured.y, others[2] ?? '', others[3] ?? ''],
    });
    const line = () => panel.querySelector<HTMLElement>('.series-favoured-loss');
    const moment = { current: undefined, settled: true, linkState: undefined } as const;

    view.update({ ...moment, state: start, current: nextMatch(start), settled: false });
    expect(line()?.hidden).toBe(true);

    const lost = recordOutcome(start, 'b');
    view.update({ ...moment, state: lost, favouredLoss: 0 });
    expect(line()?.hidden).toBe(false);
    expect(line()?.textContent).toBe(FAVOURED_LOSS_LINE);

    view.update({ ...moment, state: lost });
    expect(line()?.hidden).toBe(true);
    const next = recordOutcome(lost, 'a');
    view.update({ ...moment, state: next, favouredLoss: 0 });
    expect(line()?.hidden).toBe(true);
  });
});

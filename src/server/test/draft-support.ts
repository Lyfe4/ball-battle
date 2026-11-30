// The live draft (ADR 0095 phase 2) for the database tests: picks made through the real route, and
// the draft's clock moved by shifting its stored times back (the database's `now()` can't move).
import type { StartView } from '../../api/start.ts';
import type { Side } from '../../sim/index.ts';
import type { Sql } from '../db.ts';
import { startOne } from '../routes/starts.ts';
import { CURRENT_RULESET, rulesetSim } from '../rulesets.ts';
import type { Answer } from './client.ts';
import type { Player } from './series-support.ts';

/** `player`'s draft pick: `ball` as pick number `index`. */
export const pickIn = (player: Player, id: string, ball: string, index: number): Promise<Answer> =>
  player.browser.call(startOne, 'POST', `/api/v1/starts/${id}`, { pick: ball, index });

export const startView = async (player: Player, id: string): Promise<StartView> =>
  (await player.browser.call(startOne, 'GET', `/api/v1/starts/${id}`)).body as StartView;

/** Who picks at each step of `view`'s draft, by today's ruleset's own rule. */
export async function orderOf(view: StartView): Promise<readonly Side[]> {
  if (view.drafted === null) throw new Error('Not a drafted start');
  const sim = await rulesetSim(CURRENT_RULESET);
  return sim.draftOrder(view.drafted.first, view.drafted.size);
}

/** The first ball of today's roster nobody has taken yet. */
export async function firstFree(view: StartView): Promise<string> {
  const { ROSTER } = await rulesetSim(CURRENT_RULESET);
  const taken = view.drafted?.picks ?? [];
  const ball = ROSTER.find((one) => !taken.includes(one));
  if (ball === undefined) throw new Error('The pool is empty');
  return ball;
}

/**
 * Every pick left of start `id`'s draft made in turn by its player, each the first ball left (or
 * `choose`'s): the last makes the series. Returns the start as the last picker saw it. `left`: stop
 * with that many picks still to make. `answered`: each pick's answer, as the page gets it.
 */
export async function draftAll(
  players: Readonly<Record<Side, Player>>,
  id: string,
  choose?: (side: Side, index: number) => string | undefined,
  { left = 0, answered }: { left?: number; answered?: (body: unknown) => void } = {},
): Promise<StartView> {
  let view = await startView(players.a, id);
  await startView(players.b, id);
  const order = await orderOf(view);
  for (let index = view.drafted?.picks.length ?? 0; index < order.length - left; index += 1) {
    const side = order[index] ?? 'a';
    const ball = choose?.(side, index) ?? (await firstFree(view));
    const answer = await pickIn(players[side], id, ball, index);
    if (answer.status !== 200) throw new Error(`Pick ${String(index)}: ${String(answer.status)}`);
    answered?.(answer.body);
    view = answer.body as StartView;
  }
  return view;
}

/** Moves a start's every time `ms` into the past: its agreement, deadlines and opens. */
export function travelDraft(admin: Sql, id: string, ms: number) {
  const by = `${String(ms)} milliseconds`;
  return admin`
    update game.starts set agreed_at = agreed_at - ${by}::interval,
      deadline_at = deadline_at - ${by}::interval,
      pick_deadline_at = pick_deadline_at - ${by}::interval,
      opened_a = opened_a - ${by}::interval, opened_b = opened_b - ${by}::interval
    where id = ${id}`;
}

/**
 * Start `id` as one made before the draft (ADR 0080, both lineups at once): what a start in flight
 * across the deploy is, and what a ruleset without the draft makes. `lineupMs` from the agreement.
 */
export function asBlindStart(admin: Sql, id: string, lineupMs: number) {
  return admin`
    update game.starts set draft_size = null, draft_first = null, series_key = null,
      key_id = null, pick_deadline_at = null,
      deadline_at = agreed_at + make_interval(secs => ${lineupMs / 1000})
    where id = ${id}`;
}

// What the draft's hints show (ADR 0095, in full since 2026-11-30), worked out for the draft step:
// each pool ball's mark against their picks so far (with the ball it is against drawn beside it),
// and on their tray the chosen ball against each of theirs, their threats and the line in words.
import { countOf, threatsOf, versusAll } from '../../app/draft-hints.ts';
import { hintOf } from '../../app/draft-session.ts';
import type { Level } from '../../sim/counter-map.ts';
import type { DraftState } from '../../sim/draft.ts';
import type { BallDefinition } from '../../sim/types.ts';
import type { BallGridState } from '../balls/ball-grid.ts';
import { matchupTip, type Lean } from '../balls/matchups.ts';
import { againstOf, versusLine, type DraftThem } from '../draft-text.ts';
import type { TrayHints } from './draft-trays.ts';

const leanOf = (standing: number): Lean =>
  standing > 0 ? 'favoured' : standing < 0 ? 'unfavoured' : 'even';
const levelOf = (standing: number): Level | undefined =>
  standing === 2 || standing === -2 ? 'strong' : standing === 0 ? undefined : 'edge';

export interface DraftHintView {
  readonly grid: NonNullable<BallGridState['marks']>;
  readonly trays: TrayHints;
}

/** The hints for `draft` from the player's seat, with `chosen` the ball chosen in the pool. */
export function draftHintsOf(
  byId: ReadonlyMap<string, BallDefinition>,
  draft: DraftState,
  taken: ReadonlyMap<string, string>,
  chosen: string | undefined,
  them: DraftThem,
): DraftHintView {
  const nameOf = (id: string) => byId.get(id)?.name ?? id;
  const hints = [...byId.keys()]
    .filter((id) => !taken.has(id))
    .map((id) => [id, hintOf(id, draft.b)] as const);
  const pointed = hints.flatMap(([id, hint]) =>
    hint.against === undefined ? [] : [[id, hint.against] as const],
  );
  const versus = chosen === undefined ? undefined : versusAll(chosen, draft.b);
  const threats = threatsOf(draft.a, draft.b);
  return {
    grid: {
      against: againstOf(them),
      againstOf: new Map(pointed.map(([id, against]) => [id, nameOf(against)] as const)),
      againstBall: new Map(
        pointed.flatMap(([id, against]) => {
          const ball = byId.get(against);
          return ball === undefined ? [] : [[id, ball] as const];
        }),
      ),
      leans: new Map(hints.map(([id, hint]) => [id, leanOf(hint.standing)])),
      levels: new Map(hints.map(([id, hint]) => [id, levelOf(hint.standing)])),
      tips: new Map(
        pointed.map(([id, against]) => [id, matchupTip(id, against, nameOf, 'yours')] as const),
      ),
    },
    trays: {
      ...(chosen === undefined || versus === undefined
        ? {}
        : {
            versus: {
              name: nameOf(chosen),
              of: new Map(versus.map(({ against, standing }) => [against, standing])),
            },
          }),
      threats: new Map([...threats].map(([ball, beaten]) => [ball, beaten.map(nameOf)] as const)),
      line: versusLine(
        chosen === undefined ? undefined : nameOf(chosen),
        versus === undefined ? undefined : countOf(versus),
        draft.b.length,
      ),
    },
  };
}

// A ball page's "Words" (ADR 0101): the game's terms its own text uses, folded under How it works
// in the same look, each defined from the one table (`src/ui/terms.ts`). A ball whose text uses
// none shows no fold.
import type { BallDefinition } from '../../sim/types.ts';
import { element } from '../dom.ts';
import { termsOf } from '../terms.ts';

export interface BallWords {
  readonly element: HTMLDetailsElement;
  show(ball: BallDefinition): void;
}

export function createBallWords(): BallWords {
  const root = element('details', 'ball-detail-how ball-detail-words');
  const summary = element('summary', 'ball-detail-how-summary', 'Words');
  const list = element('dl', 'ball-detail-words-list');
  root.append(summary, list);
  return {
    element: root,
    show(ball) {
      const terms = termsOf(ball);
      list.replaceChildren(
        ...terms.flatMap((term) => [
          element('dt', 'ball-detail-word', term.name),
          element('dd', 'ball-detail-word-meaning', term.meaning),
        ]),
      );
      root.hidden = terms.length === 0;
      root.open = false;
    },
  };
}

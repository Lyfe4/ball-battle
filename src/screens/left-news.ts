// "You left the match" (ADR 0086): said once on home after the player left a live match, on the
// incoming banner's look, with OK.
import { leftLine, takeLeft } from '../app/left-match.ts';
import { createIncomingBanner } from '../ui/online/incoming-banner.ts';

/** Says it if the player has just left a live match: home calls it as it shows. */
export function createLeftNews(): () => void {
  const root = document.createElement('div');
  document.body.append(root);
  const banner = createIncomingBanner(root, 'Match', {
    accept: () => Promise.resolve(),
    decline: () => Promise.resolve(),
    dismiss: () => {
      banner.show(undefined);
    },
    later: () => undefined,
  });
  return () => {
    const they = takeLeft();
    if (they !== undefined) {
      banner.show({ who: they, title: leftLine(they), line: '', answers: 'ok' });
    }
  };
}

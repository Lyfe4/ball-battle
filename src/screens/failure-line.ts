// One line for a failure (online-failure-text.ts): a module of its own, so Forget me in every
// build (forget-me-host.ts, main chunk) carries nothing else of the online failure words (ADR 0094).
import type { FailureKind } from '../app/api.ts';

/** One line for a failure where a whole notice won't fit (settings' Forget me). */
export function failureLine(kind: FailureKind, reason?: string): string {
  switch (kind) {
    case 'offline':
      return 'You’re offline: try again when you’re back.';
    case 'timeout':
      return 'The server is taking too long to answer: try again in a moment.';
    case 'error':
      return 'The server couldn’t answer just now: try again in a moment.';
    case 'refused':
      return reason ?? 'The server turned this down.';
  }
}

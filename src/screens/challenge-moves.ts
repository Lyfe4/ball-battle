// Where a challenge screen moves on to, each read before it shows (online-prime.ts): the series,
// or the lineups picked together (ADR 0080). From online-challenge.ts.
import { writeOnlineSeriesParams, writeStartParams } from '../app/online-url.ts';

type Write = (params: URLSearchParams) => void;

export interface ChallengeMoves {
  /** Into series `id` once it is read, in place of this screen. */
  readonly intoSeries: (id: string) => Promise<void>;
  /** Into the lineups picked together once read: in place of the card, or moved to (`go`). */
  readonly intoStart: (id: string, how?: 'replace' | 'go') => Promise<void>;
}

export function createChallengeMoves(host: {
  primeSeries(id: string): Promise<void>;
  primeStart(id: string): Promise<void>;
  go(write: Write): void;
  replaceWith(write: Write): void;
}): ChallengeMoves {
  return {
    async intoSeries(id) {
      await host.primeSeries(id);
      host.replaceWith((url) => {
        writeOnlineSeriesParams(url, id);
      });
    },
    async intoStart(id, how = 'replace') {
      await host.primeStart(id);
      const write: Write = (url) => {
        writeStartParams(url, id);
      };
      if (how === 'go') host.go(write);
      else host.replaceWith(write);
    },
  };
}

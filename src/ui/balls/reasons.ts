// The counter map's reasons (ADR 0098): why each pair leans as it does, in one line. The words are
// the UI's, not the sim's (a bot reads only the levels), and at 595 reasons they are the largest
// block of text the game has, so they are a chunk of their own (reasons/index.ts), asked for the
// first time a screen needs one: the manual, a matchup's tooltip, the quick match's verdict, the
// ready card. Until it has come, a reason is undefined and its place shows a placeholder line of
// the same height; the screen draws again when it comes (`onReasons`), so nothing jumps.

type Reasons = Readonly<Record<string, string>>;

let reasons: Reasons | undefined;
let asked: Promise<void> | undefined;
const waiting = new Set<() => void>();

/** Asks for the reasons' chunk (once; again after a failure, the next time one is needed). */
export function loadReasons(): Promise<void> {
  asked ??= import('./reasons/index.ts').then(
    (chunk) => {
      reasons = chunk.COUNTER_REASONS;
      const listeners = [...waiting];
      waiting.clear();
      for (const listener of listeners) listener();
    },
    (error: unknown) => {
      asked = undefined;
      throw error;
    },
  );
  return asked;
}

/**
 * Why the pair `a` and `b` leans as it does (either order): the reason, '' for a pair the map has
 * none for (a mirror), or undefined while the chunk hasn't come (asked for here).
 */
export function reasonOf(a: string, b: string): string | undefined {
  if (reasons === undefined) {
    loadReasons().catch(() => undefined);
    return undefined;
  }
  return reasons[`${a}|${b}`] ?? reasons[`${b}|${a}`] ?? '';
}

/** Calls `listener` once the reasons are here: at once when they are, else when they come. */
export function onReasons(listener: () => void): void {
  if (reasons !== undefined) {
    listener();
    return;
  }
  waiting.add(listener);
  loadReasons().catch(() => undefined);
}

/** Whether the reasons are here (a screen that can wait draws its placeholder until then). */
export const reasonsReady = (): boolean => reasons !== undefined;

// Google sign-in's results as the page reads them from its URL (ADR 0079): a module of their own,
// so the main chunk's URL reader (online-url.ts) carries nothing else of the accounts API (ADR 0094).

/**
 * Where Google's callback sends the page back (`?view=signin&google=<result>`): signed in, an
 * existing account to switch to, or why not.
 */
export const GOOGLE_RESULTS = [
  'signed_in',
  'switch',
  /** The player cancelled at Google, or Google refused. */
  'cancelled',
  /** The sign-in took longer than 10 minutes, was started elsewhere, or its link was reused. */
  'expired',
  'in_a_match',
  'failed',
] as const;

export type GoogleResult = (typeof GOOGLE_RESULTS)[number];

export const isGoogleResult = (value: unknown): value is GoogleResult =>
  GOOGLE_RESULTS.some((result) => result === value);

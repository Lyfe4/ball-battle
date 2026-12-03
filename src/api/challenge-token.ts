// A challenge link's token (ADR 0052): a module of its own, so the main chunk's URL reader
// (online-url.ts) carries nothing else of the challenges API (ADR 0094).

/** A link's token as it may appear in a URL: 22 base64url characters (16 bytes). */
export const isChallengeToken = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{22}$/.test(value);

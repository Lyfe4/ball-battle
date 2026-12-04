// What the database deletes on its own, and when (ADR 0103): pg_cron runs `game.sweep_retention()`
// every minute (migration `20261204120000_retention.sql`), which reads these ages from SQL functions
// pinned to the constants below by `retention.db.test.ts`. The privacy policy says the same
// (`scripts/legal-pages.test.ts`).

/** A live match's check-ins (`game.presence`) are deleted this long after it ends. */
export const PRESENCE_KEEP_MINUTES = 10;

/**
 * Lineups picked together (`game.starts`) are deleted this long after the players agreed to play,
 * with the live link accepted into them; a live link is deleted this long after its sender was last
 * heard from.
 */
export const START_KEEP_HOURS = 24;

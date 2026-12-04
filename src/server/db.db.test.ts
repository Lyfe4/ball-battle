// A function instance's connection (ADR 0103 section 5): its first query is the only statement it
// sends (no lookup of the database's types first), and an idle one outlasts the presence ping, so a
// player who pings keeps one connection instead of opening a new one for nearly every ping.
import { afterEach, describe, expect, it } from 'vitest';
import { PRESENCE_PING_MS } from '../api/friends.ts';
import { databaseFor, IDLE_SECONDS, type Sql } from './db.ts';

let sql: Sql | undefined;

afterEach(async () => {
  await sql?.end({ timeout: 1 });
  sql = undefined;
});

describe('a function instance’s database connection', () => {
  it('sends a cold connection’s first query alone, with no type lookup before it', async () => {
    const sent: string[] = [];
    sql = databaseFor(process.env['TEST_DATABASE_URL'] ?? '', (query) => {
      sent.push(query);
    });
    // A string goes as Postgres's `unknown` type (db.ts), as every query's strings do.
    const [row] = await sql<{ ids: string[]; id: string; n: number }[]>`
      select array['a', 'b']::text[] as ids, ${'00000000-0000-0000-0000-000000000001'}::uuid as id,
        ${2}::int as n`;
    // Built-in arrays still come back as arrays: they need no lookup.
    expect(row).toStrictEqual({
      ids: ['a', 'b'],
      id: '00000000-0000-0000-0000-000000000001',
      n: 2,
    });
    expect(sent).toHaveLength(1);
    expect(sent.join('\n')).not.toMatch(/pg_type/);
  });

  it('keeps an idle connection longer than the presence ping', () => {
    expect(IDLE_SECONDS * 1000).toBeGreaterThan(PRESENCE_PING_MS);
  });
});

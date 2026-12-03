// Every frozen ruleset carries its marks (ADR 0102), and today's are today's counter map: the
// server counts a player's online picks by them, and imports no sim to check.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { matchupOf } from '../src/sim/counter-map.ts';
import { ROSTER } from '../src/sim/index.ts';
import { RULESET_VERSION } from '../src/sim/ruleset.ts';
import { marksFile, marksText, type MarksFile } from './ruleset-marks.ts';

const rulesets = new URL('../rulesets/', import.meta.url);
const versions = readdirSync(rulesets)
  .map((name) => /^r(\d+)$/.exec(name)?.[1])
  .filter((version) => version !== undefined)
  .map(Number)
  .sort((a, b) => a - b);
const fileOf = (version: number, name: string) => new URL(`r${String(version)}/${name}`, rulesets);
const marksOf = (version: number) =>
  JSON.parse(readFileSync(fileOf(version, 'marks.json'), 'utf8')) as MarksFile;

describe("the frozen rulesets' marks (ADR 0102)", () => {
  it('sit beside every bundle, naming their own ruleset', () => {
    expect(versions).toContain(RULESET_VERSION);
    for (const version of versions) {
      expect(existsSync(fileOf(version, 'marks.json')), `r${String(version)}`).toBe(true);
      expect(marksOf(version).ruleset).toBe(version);
    }
  });

  it("are today's counter map for today's ruleset, as the freeze writes them", () => {
    const text = readFileSync(fileOf(RULESET_VERSION, 'marks.json'), 'utf8');
    expect(text).toBe(marksText(marksFile(RULESET_VERSION, ROSTER, matchupOf)));
  });

  it('name only pairings of their own roster, and a ball of the pairing', async () => {
    for (const version of versions) {
      const sim = (await import(fileOf(version, 'sim.mjs').href)) as {
        readonly ROSTER: readonly string[];
      };
      const roster = new Set(sim.ROSTER);
      for (const [pair, favoured] of Object.entries(marksOf(version).favoured)) {
        const [a = '', b = ''] = pair.split('|');
        expect(a < b && roster.has(a) && roster.has(b), `r${String(version)} ${pair}`).toBe(true);
        expect([a, b]).toContain(favoured);
      }
    }
  });
});

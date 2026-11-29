// Every ball's ability as a finishing blow (finish.ts): a real knockout dealt by each ball's ability,
// found in real fights, played through the knockout's finish. A ring that sweeps out after its hit
// reaches the ball before the knockout's moment and not before its lead; every other ability's
// finishing hit lands where it is seen, so it needs no lead; and the court's effects run on long
// enough for each to finish. The rings as drawn: finish.browser.test.ts.
import { describe, expect, it } from 'vitest';
import { TICK_MS } from '../app/fixed-step.ts';
import { BALLS } from '../sim/balls/index.ts';
import { ROSTER_TIMEOUT_MS } from '../sim/balls/roster-support.ts';
import {
  finishedWorld,
  finishOf,
  leadTicksOf,
  LONGEST_FINISH_TICKS,
  MAX_LEAD_TICKS,
  RUN_TICKS,
  SWEEPS,
} from './finish.ts';
import { abilityKnockout, edgeFrom, FINISHES } from './finish-support.ts';

describe('every ball’s ability as a finishing blow', () => {
  it('names how each ball finishes, and every ring has its sweep', () => {
    expect(Object.keys(FINISHES).toSorted()).toStrictEqual(BALLS.map((ball) => ball.id).toSorted());
    const rings = Object.entries(FINISHES).flatMap(([id, kind]) => (kind === 'ring' ? [id] : []));
    expect(Object.keys(SWEEPS).toSorted()).toStrictEqual(rings.toSorted());
  });

  it('runs the court on long enough for the longest finishing effect', () => {
    expect(RUN_TICKS).toBeGreaterThanOrEqual(LONGEST_FINISH_TICKS);
  });

  it.each(BALLS.map((ball) => ball.id).filter((id) => FINISHES[id] !== 'none'))(
    '%s: its finishing effect lands before the knockout’s moment, then runs on',
    (id) => {
      const found = abilityKnockout(id);
      expect(found, `a knockout by ${id}’s ability in real fights`).toBeDefined();
      if (found === undefined) return;
      const { previous, result, killer, victim } = found;
      const lead = leadTicksOf(result, false);
      expect(leadTicksOf(result, true), 'reduced motion: no lead').toBe(0);
      const finish = finishOf(previous, result, 0, lead * TICK_MS);
      expect(finish).toBeDefined();
      if (finish === undefined) return;
      const end = result.world;
      const sweep = SWEEPS[id];
      if (FINISHES[id] === 'ring' && sweep !== undefined) {
        expect(lead, 'the knockout waits for the ring').toBeGreaterThan(0);
        expect(lead).toBeLessThan(MAX_LEAD_TICKS);
        // At the knockout's moment the ring has reached the ball's edge; a tick before, it had not.
        const edge = edgeFrom(killer, victim);
        expect(sweep(killer, end.tick + lead)).toBeGreaterThanOrEqual(edge);
        expect(sweep(killer, end.tick + lead - 1)).toBeLessThan(edge);
        // Until then the ball stands, on its health before the hit; at the moment it is out.
        const before = finishedWorld(end, finish, finish.landMs - 1);
        expect(before.balls.find((ball) => ball.id === victim.id)?.health).toBeGreaterThan(0);
        const landed = finishedWorld(end, finish, finish.landMs);
        expect(landed.balls.find((ball) => ball.id === victim.id)?.health).toBe(0);
      } else {
        expect(lead, 'a hit that lands where it is seen needs no lead').toBe(0);
      }
      // The court runs on after the knockout, then holds still.
      expect(finishedWorld(end, finish, finish.landMs + 10 * TICK_MS).tick).toBeGreaterThan(
        end.tick,
      );
      const ranOn = finishedWorld(end, finish, finish.landMs + (RUN_TICKS + 30) * TICK_MS);
      expect(ranOn.tick).toBe(end.tick + RUN_TICKS);
    },
    ROSTER_TIMEOUT_MS,
  );
});

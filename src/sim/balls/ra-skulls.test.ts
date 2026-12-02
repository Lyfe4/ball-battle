// Ra's flare hits balls only (ADR 0096): a Necromancer's skull in its reach lives on. The counter
// reason for Ra vs the Necromancer says so (`reasons-ra.ts`); this pins the rule it describes.
import { describe, expect, it } from 'vitest';
import { indexDefinitions } from '../definitions.ts';
import { step } from '../step.ts';
import type { WorldState } from '../types.ts';
import { createWorld } from '../world.ts';
import { necromancer } from './necromancer.ts';
import { FLARE_REACH, ra, type RaState } from './ra.ts';

const lookup = indexDefinitions([ra, necromancer]);

describe('Ra and the skulls', () => {
  it('flares past a skull in its reach without clearing it', () => {
    let flaresNearSkull = 0;
    let skullsKeptThroughAFlare = 0;
    for (let seed = 0; seed < 12; seed++) {
      let world: WorldState = createWorld(seed, [ra, necromancer]);
      while (world.match.status === 'running') {
        const before = world;
        const next = step(world, lookup);
        world = next.world;
        const self = world.balls.find((ball) => ball.definitionId === ra.id);
        const state = self?.abilityState as RaState | undefined;
        if (self === undefined || state?.flaredAt !== before.tick) continue;
        const near = before.minions.filter((skull) => {
          const dx = skull.position.x - self.position.x;
          const dy = skull.position.y - self.position.y;
          return Math.sqrt(dx * dx + dy * dy) - skull.radius - self.radius <= FLARE_REACH;
        });
        if (near.length === 0) continue;
        flaresNearSkull++;
        const popped = new Set(
          next.events.flatMap((event) => (event.type === 'minionHit' ? [event.minionId] : [])),
        );
        for (const skull of near) {
          if (popped.has(skull.id) || skull.ticksLeft <= 1) continue;
          expect(world.minions.some((minion) => minion.id === skull.id)).toBe(true);
          skullsKeptThroughAFlare++;
        }
      }
    }
    // The fights must actually have flared beside skulls for the check to mean anything.
    expect(flaresNearSkull).toBeGreaterThan(5);
    expect(skullsKeptThroughAFlare).toBeGreaterThan(5);
  });
});

// Finding a knockout dealt by a ball's ability, for the finish tests (finish.slow.test.ts, the
// drawn rings in finish.browser.test.ts).
import { BALL_LOOKUP, BALLS } from '../sim/balls/index.ts';
import { getDefinition } from '../sim/definitions.ts';
import { step } from '../sim/step.ts';
import type { BallState, StepResult, WorldState } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';

/**
 * How each ball's ability finishes a fight. `ring`: a ring sweeping out from it after the hit (the
 * knockout waits for it). `seen`: the hit lands where it is seen (a shot or minion arriving, a
 * strike or burst on the ball, a hook on contact), so the knockout plays at once and its effect
 * runs on. `none`: its ability never deals the last hit (it finishes by bumps). A new ball must
 * be named here.
 */
export const FINISHES: Readonly<Record<string, 'ring' | 'seen' | 'none'>> = {
  banshee: 'ring',
  ra: 'ring',
  archer: 'seen',
  sniper: 'seen',
  boomerang: 'seen',
  spartan: 'seen',
  necromancer: 'seen',
  storm: 'seen',
  quake: 'seen',
  bomber: 'seen',
  inferno: 'seen',
  venom: 'seen',
  hex: 'seen',
  spider: 'seen',
  kraken: 'seen',
  poseidon: 'seen',
  speedster: 'seen',
  ghost: 'seen',
  thorns: 'seen',
  hunter: 'seen',
  scorpion: 'seen',
  mole: 'seen',
  pirate: 'seen',
  trickster: 'seen',
  brawler: 'none',
  vampire: 'none',
  frost: 'none',
  berserker: 'none',
  magnet: 'none',
  chrono: 'none',
  titan: 'none',
  tortoise: 'none',
  bloom: 'none',
  battery: 'none',
  slime: 'none',
  hydra: 'none',
  balloon: 'none',
  mirage: 'none',
  jouster: 'none',
  golem: 'none',
};

export interface Finished {
  readonly previous: WorldState;
  readonly result: StepResult;
  readonly killer: BallState;
  readonly victim: BallState;
}

/** A knockout dealt by `ballId`'s ability, from real fights against the roster, or undefined. */
export function abilityKnockout(ballId: string): Finished | undefined {
  for (const other of BALLS) {
    if (other.id === ballId) continue;
    for (let seed = 1; seed <= 4; seed += 1) {
      let world = createWorld(seed, [getDefinition(BALL_LOOKUP, ballId), other]);
      while (world.match.status === 'running') {
        const previous = world;
        const result = step(world, BALL_LOOKUP);
        world = result.world;
        const killer = world.balls.find((ball) => ball.definitionId === ballId);
        const dealt = result.events.find(
          (event) =>
            event.type === 'damage' &&
            event.via !== undefined &&
            event.sourceId === killer?.id &&
            event.healthAfter <= 0,
        );
        const victimId = dealt?.type === 'damage' ? dealt.targetId : undefined;
        const victim = world.balls.find((ball) => ball.id === victimId);
        const ended = result.events.some((event) => event.type === 'matchEnded');
        if (ended && killer !== undefined && victim !== undefined) {
          return { previous, result, killer, victim };
        }
      }
    }
  }
  return undefined;
}

/** How far the ball's edge is from the killer's centre: where a ring reaches it. */
export const edgeFrom = (killer: BallState, victim: BallState): number =>
  Math.hypot(victim.position.x - killer.position.x, victim.position.y - killer.position.y) -
  victim.radius;

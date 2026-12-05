// BallBattle's sim at ruleset 27, frozen by `pnpm ruleset:freeze` (ADR 0052). Generated: never edit.
// src/sim/definitions.ts
/** Builds the lookup step() needs. Duplicate ids would make lookups ambiguous, so they throw. */
function indexDefinitions(definitions) {
	const lookup = /* @__PURE__ */ new Map();
	for (const definition of definitions) {
		const existing = lookup.get(definition.id);
		if (existing !== void 0 && existing !== definition) throw new Error(`Two different ball definitions share the id "${definition.id}"`);
		lookup.set(definition.id, definition);
	}
	return lookup;
}
/** A ball whose definition is missing can only come from a bug, so fail loudly. */
function getDefinition(definitions, id) {
	const definition = definitions.get(id);
	if (definition === void 0) throw new Error(`No ball definition with id "${id}"`);
	return definition;
}
/** Seconds of simulated time per tick. */
var DT = 1 / 60;
/** Side length of the square arena in world units, independent of screen size. */
var ARENA_SIZE = 1e3;
/**
* How close two balls must be, beyond touching, to still count as in contact. Covers balls that
* were just separated and drift apart slowly, so one collision is never counted twice.
*/
var CONTACT_SLOP = .5;
/**
* Contact damage scales with how directly the attacker hit: the cosine of its approach angle,
* clamped to [MIN_IMPACT_MULTIPLIER, 1], so a glancing, retreating or standing ball still hurts a
* little (ADR 0002, ADR 0008).
*/
var MIN_IMPACT_MULTIPLIER = .25;
// src/sim/defence.ts
/**
* A hit of `amount` on `target` after its definition's `incomingDamageOf`, as a whole number of 0 or
* more, and the event when its defence took anything. A defence may also raise a hit (the Balloon's
* shots, ADR 0075): `raised` is what it added, and no event marks it. A ball without a defence
* takes the hit whole.
*/
function defendHit(target, sourceId, amount, definitions, tick, via) {
	const { incomingDamageOf } = getDefinition(definitions, target.definitionId);
	if (incomingDamageOf === void 0 || amount <= 0) return {
		rest: amount,
		event: void 0,
		raised: 0
	};
	const defended = incomingDamageOf(target, amount, tick, via);
	if (!Number.isFinite(defended)) throw new Error(`Ball "${target.id}" defended a hit to a non-finite value`);
	const rest = Math.max(0, Math.round(defended));
	if (rest >= amount) return {
		rest,
		event: void 0,
		raised: rest - amount
	};
	return {
		rest,
		event: {
			type: "hitReduced",
			tick,
			ballId: target.id,
			sourceId,
			reduced: amount - rest,
			rest
		},
		raised: 0
	};
}
// src/sim/combat.ts
function isAlive(ball) {
	return ball.health > 0;
}
/** Order-independent key for a pair of balls, as stored in WorldState.contacts. */
function pairKey(idA, idB) {
	return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
}
/**
* The contact set for the end of this tick. A pair enters it only by actually colliding (being in
* `collided`), and stays while both balls are alive and within CONTACT_SLOP of touching. Balls
* that merely pass close without overlapping are never in contact, so their real hit next tick
* still counts. Returned sorted so the world is identical however it was built.
*/
function nextContacts(balls, previous, collided) {
	const byId = new Map(balls.map((ball) => [ball.id, ball]));
	return [.../* @__PURE__ */ new Set([...previous, ...collided])].filter((key) => {
		const [idA = "", idB = ""] = key.split("|");
		const a = byId.get(idA);
		const b = byId.get(idB);
		if (a === void 0 || b === void 0 || !isAlive(a) || !isAlive(b)) return false;
		const dx = b.position.x - a.position.x;
		const dy = b.position.y - a.position.y;
		const reach = a.radius + b.radius + CONTACT_SLOP;
		return dx * dx + dy * dy <= reach * reach;
	}).sort();
}
/**
* How much of its contact damage a ball deals, from how directly it hit (the cosine of its
* approach angle, see Contact.directness): full head-on, less for a glancing hit, and the minimum
* for a ball moving away or standing still. Speed does not matter (ADR 0008).
*/
function directnessMultiplier(directness) {
	return Math.min(1, Math.max(MIN_IMPACT_MULTIPLIER, directness));
}
/**
* Damage for one hit, rounded to a whole number so health stays readable. Any hit from a ball with
* contact damage deals at least 1. Math.round is exact, so this is deterministic (ADR 0001).
*/
function impactDamage(contactDamage, multiplier) {
	return contactDamage > 0 ? Math.max(1, Math.round(contactDamage * multiplier)) : 0;
}
/** True while a ball's definition says it is phased (ADR 0026): it passes through other balls. */
function isPhased(ball, definition) {
	return definition.phasedOf?.(ball) ?? false;
}
/**
* The base contact damage a ball deals in its current state: its definition's `contactDamageOf`
* if it declares one, otherwise its `contactDamage` (ADR 0015). Throws for a non-finite or
* negative value, which only a bug can produce.
*/
function contactDamageOf(ball, definition, target) {
	const damage = definition.contactDamageOf?.(ball, definition, target) ?? definition.contactDamage;
	if (!Number.isFinite(damage) || damage < 0) throw new Error(`Ball "${ball.id}" has an invalid contact damage (${String(damage)})`);
	return damage;
}
/**
* Applies contact damage for each new contact. Each ball's hit is scaled by how directly it was
* moving at the other before the bounce. Within a pair both hits are worked out from health before the
* exchange. If both hits would be lethal, the ball that dealt the larger raw damage survives on
* 1 health; equal raw damage knocks both out (ADR 0002, lethal-exchange tiebreak).
*/
function applyContactDamage(balls, newContacts, definitions, tick, before = balls) {
	const byId = new Map(balls.map((ball) => [ball.id, ball]));
	if (newContacts.length === 0) return {
		balls,
		damage: [],
		reduced: []
	};
	const beforeById = new Map(before.map((ball) => [ball.id, ball]));
	const bumpTargetOf = (target) => {
		const { x, y } = (beforeById.get(target.id) ?? target).velocity;
		return { speed: Math.sqrt(x * x + y * y) };
	};
	const damage = [];
	const reduced = [];
	const pendingHit = (target, source, directness) => {
		const definition = getDefinition(definitions, source.definitionId);
		const multiplier = directnessMultiplier(directness);
		const times = definition.bumpTimesOf?.(directness) ?? 1;
		return {
			target,
			source,
			raw: impactDamage(contactDamageOf(source, definition, bumpTargetOf(target)) * times, multiplier),
			multiplier,
			times,
			reduced: 0
		};
	};
	const apply = (hit, survives) => {
		const { target, source, raw, multiplier } = hit;
		const healthAfter = survives ? Math.min(target.health, 1) : Math.max(0, target.health - raw);
		const amount = target.health - healthAfter;
		if (amount <= 0 && !survives) return target;
		damage.push({
			type: "damage",
			tick,
			targetId: target.id,
			sourceId: source.id,
			cause: "contact",
			amount,
			healthAfter,
			multiplier,
			survivedLethal: survives,
			...hit.times !== 1 ? { times: hit.times } : {},
			...hit.reduced > 0 ? { reduced: hit.reduced } : {}
		});
		return {
			...target,
			health: healthAfter
		};
	};
	const defend = (hit) => {
		const defended = defendHit(hit.target, hit.source.id, hit.raw, definitions, tick, "contact");
		if (defended.event !== void 0) reduced.push(defended.event);
		return {
			...hit,
			raw: defended.rest,
			reduced: defended.event?.reduced ?? 0
		};
	};
	for (const { ballIds, directness, phased } of newContacts) {
		if (phased) continue;
		const a = byId.get(ballIds[0]);
		const b = byId.get(ballIds[1]);
		if (a === void 0 || b === void 0) continue;
		const toA = defend(pendingHit(a, b, directness[1]));
		const toB = defend(pendingHit(b, a, directness[0]));
		const lethal = (hit) => hit.raw > 0 && hit.raw >= hit.target.health;
		const mutualLethal = isAlive(a) && isAlive(b) && lethal(toA) && lethal(toB);
		byId.set(a.id, apply(toA, mutualLethal && toB.raw > toA.raw));
		byId.set(b.id, apply(toB, mutualLethal && toA.raw > toB.raw));
	}
	return {
		balls: balls.map((ball) => byId.get(ball.id) ?? ball),
		damage,
		reduced
	};
}
/**
* A ballDefeated event for every ball that was alive at the start of the tick and is not now.
* The defeater is the source of the last damage event that hit it this tick.
*/
function defeatsThisTick(before, after, events, tick) {
	const lastHitBy = /* @__PURE__ */ new Map();
	for (const event of events) if (event.type === "damage") lastHitBy.set(event.targetId, event.sourceId);
	const afterById = new Map(after.map((ball) => [ball.id, ball]));
	const defeated = [];
	for (const ball of before) {
		const now = afterById.get(ball.id);
		const defeatedById = lastHitBy.get(ball.id);
		if (now !== void 0 && defeatedById !== void 0 && isAlive(ball) && !isAlive(now)) defeated.push({
			type: "ballDefeated",
			tick,
			ballId: ball.id,
			defeatedById
		});
	}
	return defeated;
}
// src/sim/rng.ts
var GOLDEN_GAMMA = 1831565813;
var UINT32_RANGE = 4294967296;
/** Normalises any number to a valid generator state. Non-finite seeds map to 0. */
function seedRng(seed) {
	return Number.isFinite(seed) ? Math.trunc(seed) >>> 0 : 0;
}
/** Returns a float in [0, 1) and the advanced state. */
function nextFloat(state) {
	const next = state + GOLDEN_GAMMA >>> 0;
	let t = next;
	t = Math.imul(t ^ t >>> 15, t | 1);
	t ^= t + Math.imul(t ^ t >>> 7, t | 61);
	return {
		value: ((t ^ t >>> 14) >>> 0) / UINT32_RANGE,
		state: next
	};
}
/** Returns a float in [min, max) and the advanced state. */
function nextRange(state, min, max) {
	const { value, state: next } = nextFloat(state);
	return {
		value: min + value * (max - min),
		state: next
	};
}
/**
* Mixes several integers into one generator state (a murmur3-style finaliser per part). Used to
* give each hook call its own independent stream; see ADR 0003. Integer-only, so exact everywhere.
*/
function deriveSeed(parts) {
	let hash = 2166136261;
	for (const part of parts) {
		hash = Math.imul(hash ^ part >>> 0, 2246822507);
		hash ^= hash >>> 13;
		hash = Math.imul(hash, 3266489909);
		hash ^= hash >>> 16;
	}
	return hash >>> 0;
}
/**
* A stream of floats in [0, 1) starting from `state`. The returned function keeps its own
* position, so it must only be handed to one consumer (one hook call) and never stored in the
* world.
*/
function createStream(state) {
	let current = state;
	return () => {
		const result = nextFloat(current);
		current = result.state;
		return result.value;
	};
}
// src/sim/bounce-variance.ts
/**
* tan(BOUNCE_MAX_ANGLE_DEGREES / 2), precomputed because Math.tan is not allowed in the sim
* (ADR 0001). A test checks it against Math.tan.
*/
var BOUNCE_MAX_HALF_TAN = .06992681194351041;
/**
* Rotates `v` by the angle 2·atan(t), using the rational parametrisation of the circle:
* cos = (1 − t²)/(1 + t²), sin = 2t/(1 + t²). Only + − * /, so it is exact on every engine and
* keeps the speed to within rounding.
*/
function rotateByHalfTan(v, t) {
	const tSquared = t * t;
	const denominator = 1 + tSquared;
	const cos = (1 - tSquared) / denominator;
	const sin = 2 * t / denominator;
	return {
		x: v.x * cos - v.y * sin,
		y: v.x * sin + v.y * cos
	};
}
/** True if `rotated` still moves away from every wall bounced off along the given axes. */
function keepsAwayFromWalls(reflected, rotated, bouncedX, bouncedY) {
	return (!bouncedX || Math.sign(rotated.x) === Math.sign(reflected.x)) && (!bouncedY || Math.sign(rotated.y) === Math.sign(reflected.y));
}
/**
* The reflected velocity turned by 2·atan(t), mirrored to −t if that would point back into a wall
* it just bounced off. A turn can only flip an axis whose component is smaller than |v|·sin of the
* angle, and both components can't be that small at once, so one of ±t always works for a moving
* ball. The unturned fallback is only a guard for a zero velocity.
*/
function turnBounce(reflected, t, bouncedX, bouncedY) {
	for (const candidate of [t, -t]) {
		const rotated = rotateByHalfTan(reflected, candidate);
		if (keepsAwayFromWalls(reflected, rotated, bouncedX, bouncedY)) return rotated;
	}
	return reflected;
}
/**
* Gives every live ball that bounced this tick a small random turn, drawn from the world RNG: one
* draw per bouncing ball, in ball order, however many walls it hit. Positions never change, so
* balls stay inside the arena.
*/
function applyBounceVariance(movements, rngState) {
	let state = rngState;
	return {
		balls: movements.map(({ ball, bounces, bouncesX, bouncesY }) => {
			if (bounces === 0 || !isAlive(ball)) return ball;
			const draw = nextRange(state, -.06992681194351041, BOUNCE_MAX_HALF_TAN);
			state = draw.state;
			return {
				...ball,
				velocity: turnBounce(ball.velocity, draw.value, bouncesX > 0, bouncesY > 0)
			};
		}),
		rngState: state
	};
}
// src/sim/define-ball.ts
/**
* Declares a ball. Inside the definition, hooks see `self.abilityState` as the ball's own type
* `S`; the result is the erased BallDefinition that the registry and step() work with.
*
* This is the one place the two are bridged, with a single cast. It is sound because a ball's
* ability state is only ever created from its own `initialAbilityState` (createWorld) and replaced
* by its own hooks' `setAbilityState` actions (apply-actions.ts), so a hook always receives the
* state shape it declared. See ADR 0003.
*/
function defineBall(definition) {
	return definition;
}
// src/sim/balls/how-it-works.ts
/** Ticks as the seconds a player reads, to one decimal at most: 105 ticks is "1.8". */
function secondsOf(ticks) {
	return String(Math.round(ticks / 60 * 10) / 10);
}
/** A share as a whole percentage: 0.37 is "37%". */
function percentOf(share) {
	return `${String(Math.round(share * 100))}%`;
}
// src/sim/side.ts
/** The side a ball fights for: the id of the ball it was split from, or its own id. */
function sideOf(ball) {
	return ball.side ?? ball.id;
}
/** The side of the ball with this id (an owner of a shot, zone or minion), or the id itself. */
function sideOfId(balls, id) {
	const ball = balls.find((other) => other.id === id);
	return ball === void 0 ? id : sideOf(ball);
}
/** True when `ball` fights for the side of the ball `ownerId`: it is that ball or its ally. */
function isAllyOf(balls, ball, ownerId) {
	return ball.id === ownerId || sideOf(ball) === sideOfId(balls, ownerId);
}
// src/sim/balls/targeting.ts
/**
* The live ball closest to `self` (by centre distance), other than itself; undefined if none.
* Ties go to the earlier ball in the array, so the choice is deterministic. For abilities that act
* on a ball (the Magnet's pull); aimed attacks use `nearestTarget`.
*/
function nearestEnemy(self, balls) {
	let nearest;
	let nearestDistance = Infinity;
	for (const ball of balls) {
		if (sideOf(ball) === sideOf(self) || !isAlive(ball)) continue;
		const dx = ball.position.x - self.position.x;
		const dy = ball.position.y - self.position.y;
		const distance = dx * dx + dy * dy;
		if (distance < nearestDistance) {
			nearest = ball;
			nearestDistance = distance;
		}
	}
	return nearest;
}
/**
* The target an aimed attack picks (ADR 0026): the nearest live enemy ball or enemy minion,
* whichever is closer. One rule for every ball that aims (the Archer, Storm and Sniper), so a
* minion nearer than its owner draws the arrow, the lightning or the shot. A phased ball is aimed at
* like any other; the shot passes through it (ADR 0049). Ties go to the ball, then to the earlier
* one in its array, so the choice is deterministic. A ball is aimed at where `aimPointOf` says (the
* hook context's: the Mirage's copy while it shows, ADR 0077), but which is nearest is measured to
* the ball itself.
*/
function nearestTarget(self, balls, minions, aimPointOf) {
	const ball = nearestEnemy(self, balls);
	let nearest = ball === void 0 ? void 0 : {
		kind: "ball",
		...pick({
			...ball,
			position: aimPointOf(ball)
		})
	};
	let nearestDistance = ball === void 0 ? Infinity : distanceSquared(self.position, ball.position);
	for (const minion of minions) {
		if (sideOfId(balls, minion.ownerId) === sideOf(self)) continue;
		const distance = distanceSquared(self.position, minion.position);
		if (distance < nearestDistance) {
			nearest = {
				kind: "minion",
				...pick(minion)
			};
			nearestDistance = distance;
		}
	}
	return nearest;
}
function pick({ id, position, velocity }) {
	return {
		id,
		position,
		velocity
	};
}
function distanceSquared(a, b) {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	return dx * dx + dy * dy;
}
/** World units per second. */
var ARROW_SPEED = 1650;
/**
* tan of half the widest spread, i.e. tan(2°) for up to ±4° either side of the aim. Precomputed
* because Math.tan is not allowed in the sim (ADR 0001).
*/
var SPREAD_HALF_TAN = .03492076949174773;
/**
* Where to aim so an arrow at `arrowSpeed` meets a target moving in a straight line: the target's
* position after time t, for the smallest t > 0 with |D + V·t| = arrowSpeed·t (D from shooter to
* target, V the target's velocity). Solved as a quadratic with only + − * / and Math.sqrt
* (ADR 0001). Falls back to the target's current position if the arrow can never catch it. It
* does not foresee wall bounces.
*/
function leadTarget(shooter, target, targetVelocity, arrowSpeed) {
	const dx = target.x - shooter.x;
	const dy = target.y - shooter.y;
	const a = targetVelocity.x * targetVelocity.x + targetVelocity.y * targetVelocity.y - arrowSpeed * arrowSpeed;
	const halfB = dx * targetVelocity.x + dy * targetVelocity.y;
	const c = dx * dx + dy * dy;
	let t;
	if (a === 0) t = halfB < 0 ? -c / (2 * halfB) : void 0;
	else {
		const discriminant = halfB * halfB - a * c;
		if (discriminant >= 0) {
			const root = Math.sqrt(discriminant);
			const candidates = [(-halfB - root) / a, (-halfB + root) / a].filter((value) => value > 0);
			t = candidates.length > 0 ? Math.min(...candidates) : void 0;
		}
	}
	if (t === void 0) return target;
	return {
		x: target.x + targetVelocity.x * t,
		y: target.y + targetVelocity.y * t
	};
}
/**
* A glass cannon: weak in contact, but every COOLDOWN_TICKS it shoots an arrow at the nearest
* enemy, leading its aim to where the enemy will be when the arrow arrives, with a small random
* spread. The next shot is stored as an absolute
* tick, so the hook does nothing at all between shots.
*/
var archer = defineBall({
	id: "archer",
	name: "Archer",
	description: "Leads an arrow every 1.8 s; frail up close.",
	color: "#22d3ee",
	ability: {
		name: "Arrows",
		shownBy: { kind: "projectileFired" },
		tipOn: "self"
	},
	howItWorks: [`Every ${secondsOf(110)} s it shoots an arrow at the nearest enemy for 11, aimed where that enemy is heading.`, "Its own bump is weak, so it wins with its arrows."],
	radius: 50,
	speed: 780,
	maxHealth: 47,
	contactDamage: 6,
	initialAbilityState: { nextShotTick: 30 },
	hooks: { onTick: ({ world, self, random, aimPointOf }) => {
		const due = self.abilityState.nextShotTick;
		if (world.tick < due) return [];
		const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
		if (target === void 0) return [];
		const aimAt = leadTarget(self.position, target.position, target.velocity, ARROW_SPEED);
		const dx = aimAt.x - self.position.x;
		const dy = aimAt.y - self.position.y;
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (distance === 0) return [];
		return [{
			kind: "spawnProjectile",
			velocity: rotateByHalfTan({
				x: dx / distance * ARROW_SPEED,
				y: dy / distance * ARROW_SPEED
			}, (random() * 2 - 1) * SPREAD_HALF_TAN),
			radius: 6,
			damage: 11,
			lifetimeTicks: 180
		}, {
			kind: "setAbilityState",
			state: { nextShotTick: world.tick + 110 }
		}];
	} }
});
/**
* The most health in the roster (ADR 0015). Every hit it takes, of any kind, stores a point of rage
* (up to MAX_RAGE); its next bump spends it all as extra contact damage (ADR 0045, group 4). Many small hits (poison ticks, burns, a boomerang, skull bites) fill
* it fast; a few big ones barely do. Rage hits are contact hits: directness scales them and Thorns
* reflects them.
*/
var berserker = defineBall({
	id: "berserker",
	name: "Berserker",
	description: "Every hit it takes builds rage; its next bump lets it out.",
	color: "#f97316",
	ability: {
		name: "Rage",
		shownBy: {
			kind: "hook",
			hook: "onHitBall"
		},
		tipOn: "self"
	},
	howItWorks: [`Every hit it takes stores rage, up to 3: bumps, shots, poison and burns alike. Hits at the same moment store one; reflected spikes store none.`, `Its next bump lets it all out: 3 extra damage per hit stored, up to 9. The hit it takes back in that bump starts the next.`],
	radius: 50,
	speed: 780,
	maxHealth: 88,
	contactDamage: 18.2,
	initialAbilityState: { rage: 0 },
	contactDamageOf: (self, stats) => stats.contactDamage + 3 * self.abilityState.rage,
	hooks: {
		onHitBall: ({ self }) => self.abilityState.rage === 0 ? [] : [{
			kind: "setAbilityState",
			state: { rage: 0 }
		}],
		onDamageTaken: ({ self }) => self.abilityState.rage >= 3 ? [] : [{
			kind: "setAbilityState",
			state: { rage: self.abilityState.rage + 1 }
		}]
	}
});
// src/sim/balls/brawler.ts
/** The baseline: no ability, just solid stats. Every other ball is balanced against this one. */
var brawler = defineBall({
	id: "brawler",
	name: "Brawler",
	description: "No tricks. Hits hard and takes a beating.",
	color: "#ef4444",
	howItWorks: ["No ability: just its bump.", "Like every ball’s, its bump does full damage head-on, down to a quarter at a glance."],
	radius: 50,
	speed: 770,
	maxHealth: 67,
	contactDamage: 26,
	initialAbilityState: {},
	hooks: {}
});
// src/sim/status.ts
/** Throws unless `durationTicks` is a whole number of at least 1; only a bug can produce one. */
function assertStatusDuration(kind, durationTicks, sourceId) {
	if (!Number.isInteger(durationTicks) || durationTicks < 1) throw new Error(`"${sourceId}" tried to apply ${kind} for an invalid ${durationTicks} ticks`);
}
/**
* How long a status lasts on a ball that resists it (ADR 0016): the requested duration times the
* share it keeps, rounded to whole ticks but never below 1. A share of 0 means immune, and returns
* 0: the status is not applied at all. No share (undefined) is the full duration.
*/
function resistedDuration(durationTicks, keeps) {
	if (keeps === void 0) return durationTicks;
	if (!Number.isFinite(keeps) || keeps < 0 || keeps > 1) throw new Error(`A status resistance must be a share from 0 to 1, got ${keeps}`);
	return keeps === 0 ? 0 : Math.max(1, Math.round(durationTicks * keeps));
}
/** Share of its cruise speed a slowed ball loses (ADR 0012, 0045). The Frost's lever. */
var SLOW_FACTOR = .45;
/** A slowed ball's cruise speed. */
function slowedSpeed(speed) {
	return speed * .55;
}
/** Share of its cruise speed a held ball keeps (ADR 0075): wrapped, it barely moves. */
var HELD_SHARE = .15;
/** True when a poison first applied on `sinceTick` ticks on `tick`: every interval after it. */
function isPoisonTick(sinceTick, tick) {
	const elapsed = tick - sinceTick;
	return elapsed > 0 && elapsed % 34 === 0;
}
/** True if the ball has a status of this kind. Expired statuses are already removed by `step`. */
function hasStatus(ball, kind) {
	return ball.statuses.some((status) => status.kind === kind);
}
/**
* The ball with `request` applied by `sourceId` on `tick`. A kind it already has is refreshed,
* never stacked: its expiry becomes the later of the two, so a refresh never shortens it, and the
* newest source is recorded; the tick it was first applied is kept. Throws for a duration that is not a whole number of at least 1.
*/
function withStatus(ball, request, sourceId, tick) {
	const { kind, durationTicks } = request;
	assertStatusDuration(kind, durationTicks, sourceId);
	const existing = ball.statuses.find((status) => status.kind === kind);
	const expiresTick = Math.max(existing?.expiresTick ?? 0, tick + durationTicks);
	const status = {
		kind,
		sourceId,
		expiresTick,
		sinceTick: existing?.sinceTick ?? tick
	};
	return {
		ball: {
			...ball,
			statuses: [...ball.statuses.filter((other) => other.kind !== kind), status]
		},
		event: {
			type: "statusApplied",
			tick,
			ballId: ball.id,
			sourceId,
			status: kind,
			expiresTick,
			refreshed: existing !== void 0
		}
	};
}
/** Removes every status whose expiry is `tick` or earlier, with one event per status removed. */
function expireStatuses(balls, tick) {
	const events = [];
	return {
		balls: balls.map((ball) => {
			if (!ball.statuses.some((status) => status.expiresTick <= tick)) return ball;
			for (const status of ball.statuses) if (status.expiresTick <= tick) events.push({
				type: "statusExpired",
				tick,
				ballId: ball.id,
				status: status.kind
			});
			return {
				...ball,
				statuses: ball.statuses.filter((status) => status.expiresTick > tick)
			};
		}),
		events
	};
}
/**
* Slow and sturdy; every hit chills the target. Slowed balls cruise much slower, which cuts what
* speed feeds: the Speedster's speed and the wall bounces that build its stacks, and the Quake's
* wall hits that send out its shockwaves (ADR 0045).
*/
var frost = defineBall({
	id: "frost",
	name: "Frost",
	description: "Every bump slows its enemy right down; it is slow itself.",
	color: "#bae6fd",
	ability: {
		name: "Slow",
		shownBy: {
			kind: "status",
			status: "slowed"
		},
		tipOn: "struck"
	},
	howItWorks: [`Its bump slows the other ball by ${percentOf(SLOW_FACTOR)} for ${secondsOf(270)} s.`, "Each new bump starts the slow again; it never stacks."],
	radius: 50,
	speed: 720,
	maxHealth: 83,
	contactDamage: 22,
	initialAbilityState: {},
	hooks: { onHitBall: ({ other }) => [{
		kind: "applyStatus",
		targetId: other.id,
		status: "slowed",
		durationTicks: 270
	}] }
});
/**
* Every wall bounce sets off a shockwave where it hit: a zone at the impact point that strikes
* WARNING_TICKS later (ADR 0006) and hurts any enemy near it, minions too. Then nothing for
* COOLDOWN_TICKS. The sim clamps the zone into the arena. It needs walls: a slowed Quake reaches them
* less often. Damage only (ADR 0045): many small, wide shockwaves, too small for a rewind to undo and
* a big share of each lost to armor (group 4).
*/
var quake = defineBall({
	id: "quake",
	name: "Quake",
	description: "Its wall hits send out small, wide shockwaves.",
	color: "#78716c",
	ability: {
		name: "Shockwave",
		shownBy: {
			kind: "hook",
			hook: "onWallHit"
		},
		tipOn: "self"
	},
	howItWorks: [`Every wall bounce sends out a wide shockwave where it hit: ${secondsOf(12)} s later, 7 to any enemy near it.`, `Then no shockwave for ${secondsOf(12)} s.`],
	radius: 50,
	speed: 760,
	maxHealth: 70,
	contactDamage: 15,
	initialAbilityState: { readyTick: 0 },
	hooks: { onWallHit: ({ world, self }) => {
		if (world.tick < self.abilityState.readyTick) return [];
		return [{
			kind: "spawnZone",
			position: self.position,
			radius: 250,
			damage: 7,
			delayTicks: 12
		}, {
			kind: "setAbilityState",
			state: { readyTick: world.tick + 12 }
		}];
	} }
});
/** World units per second: fast, so the line is what decides a hit, not the flight time. */
var SHOT_SPEED = 2400;
/**
* Locks its aim on the nearest enemy, shows a laser along that line for CHARGE_TICKS, then fires
* one fast, heavy shot down it. The aim is the enemy's position when the charge starts, with no
* leading and no spread: a target that keeps moving is usually off the line by the time the shot
* comes, so the faster the target, the more often it misses. Shots never touch Thorns' spikes.
*/
var sniper = defineBall({
	id: "sniper",
	name: "Sniper",
	description: "Locks on and fires one heavy shot every 2 s.",
	color: "#818cf8",
	ability: {
		name: "Sniper shot",
		shownBy: { kind: "projectileFired" },
		tipOn: "self"
	},
	howItWorks: [`It locks onto where the nearest enemy is, shows a laser for ${secondsOf(12)} s, then fires one shot down it for 22.`, `It doesn’t lead, so a moving ball often slips off the line. One shot about every ${secondsOf(117)} s.`],
	radius: 50,
	speed: 780,
	maxHealth: 78,
	contactDamage: 9,
	initialAbilityState: {
		nextChargeTick: 60,
		charge: null
	},
	hooks: { onTick: ({ world, self, aimPointOf }) => {
		const { charge, nextChargeTick } = self.abilityState;
		if (charge !== null) {
			if (world.tick < charge.fireTick) return [];
			return [{
				kind: "spawnProjectile",
				velocity: {
					x: charge.aim.x * SHOT_SPEED,
					y: charge.aim.y * SHOT_SPEED
				},
				radius: 6,
				damage: 22,
				lifetimeTicks: 60
			}, {
				kind: "setAbilityState",
				state: {
					nextChargeTick: world.tick + 105,
					charge: null
				}
			}];
		}
		if (world.tick < nextChargeTick) return [];
		const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
		if (target === void 0) return [];
		const dx = target.position.x - self.position.x;
		const dy = target.position.y - self.position.y;
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (distance === 0) return [];
		const aim = {
			x: dx / distance,
			y: dy / distance
		};
		return [{
			kind: "setAbilityState",
			state: {
				nextChargeTick,
				charge: {
					fireTick: world.tick + 12,
					aim
				}
			}
		}];
	} }
});
/** Extra speed per stack, as a fraction of base speed. */
var SPEED_PER_STACK = .13;
/** Speed the Speedster travels at with `stacks` stacks. */
function speedForStacks(baseSpeed, stacks) {
	return baseSpeed * (1 + SPEED_PER_STACK * stacks);
}
/**
* Every wall bounce adds a stack (a corner is two), up to MAX_STACKS. Hitting a ball cashes the
* stacks in as bonus damage and resets them. Its speed follows its stacks through `cruiseSpeed`
* (ADR 0008): the hooks only change stacks, so nothing can compound the speed past the cap.
*/
var speedster = defineBall({
	id: "speedster",
	name: "Speedster",
	description: "Wall bounces build speed and its next bump’s damage.",
	color: "#facc15",
	ability: {
		name: "Speed hit",
		shownBy: {
			kind: "hookDamage",
			hook: "onHitBall"
		},
		tipOn: "self"
	},
	howItWorks: [`Each wall bounce adds a stack (a corner adds two), up to 5. Each stack makes it ${percentOf(SPEED_PER_STACK)} faster.`, `Its next bump spends them all: 2 extra damage a stack, up to 10, as a hit of its own that spikes never reflect.`],
	radius: 50,
	speed: 800,
	maxHealth: 70,
	contactDamage: 14,
	initialAbilityState: { stacks: 0 },
	cruiseSpeed: (state, stats) => speedForStacks(stats.speed, state.stacks),
	topSpeed: speedForStacks(800, 5),
	hooks: {
		onWallHit: ({ self, bounces }) => {
			const stacks = Math.min(5, self.abilityState.stacks + bounces);
			if (stacks === self.abilityState.stacks) return [];
			return [{
				kind: "setAbilityState",
				state: { stacks }
			}];
		},
		onHitBall: ({ self, other }) => {
			const { stacks } = self.abilityState;
			if (stacks === 0) return [];
			return [{
				kind: "damage",
				targetId: other.id,
				amount: stacks * 2
			}, {
				kind: "setAbilityState",
				state: { stacks: 0 }
			}];
		}
	}
});
/**
* A uniformly random point in a disk of `radius` around the origin, by rejection sampling from
* `random` (no trig, ADR 0001). Each try is accepted with probability π/4, so a handful is enough.
*/
function randomOffset(random, radius) {
	for (;;) {
		const x = random() * 2 - 1;
		const y = random() * 2 - 1;
		if (x * x + y * y <= 1) return {
			x: x * radius,
			y: y * radius
		};
	}
}
/**
* Calls down lightning: every COOLDOWN_TICKS it marks a zone around the nearest enemy's current
* position, off by a random amount, which strikes WARNING_TICKS later (ADR 0006). One big hit and
* nothing else (ADR 0045: no more shock). The sim clamps the zone into the arena. The next strike is
* stored as an absolute tick, so onTick does nothing at all in between. A zone already called still
* strikes.
*/
var storm = defineBall({
	id: "storm",
	name: "Storm",
	description: "Calls a big lightning strike on its enemy, after a warning.",
	color: "#93c5fd",
	ability: {
		name: "Lightning",
		shownBy: { kind: "zoneSpawned" },
		tipOn: "zone"
	},
	howItWorks: [`Every ${secondsOf(105)} s it marks a circle near its enemy. ${secondsOf(52)} s later lightning strikes it for 42.`, "A ball that gets out of the circle in time takes nothing."],
	radius: 50,
	speed: 780,
	maxHealth: 74,
	contactDamage: 11,
	initialAbilityState: { nextStrikeTick: 60 },
	hooks: { onTick: ({ world, self, random, aimPointOf }) => {
		const due = self.abilityState.nextStrikeTick;
		if (world.tick < due) return [];
		const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
		if (target === void 0) return [];
		const offset = randomOffset(random, 60);
		return [{
			kind: "spawnZone",
			position: {
				x: target.position.x + offset.x,
				y: target.position.y + offset.y
			},
			radius: 140,
			damage: 42,
			delayTicks: 52
		}, {
			kind: "setAbilityState",
			state: { nextStrikeTick: world.tick + 105 }
		}];
	} }
});
// src/sim/balls/thorns.ts
/** Share of the contact damage Thorns takes that it reflects back at the attacker. */
var REFLECT_SHARE = .37;
/** Damage reflected for taking `amount` contact damage. Rounded so health stays whole. */
function reflectFor(amount) {
	return Math.round(amount * REFLECT_SHARE);
}
/**
* Covered in spikes: every contact hit it takes bounces part of the damage back at the attacker,
* as Thorns' ability damage (ADR 0012, 0013). Reflection scales with the hit, so the hardest
* hitter hurts itself the most: Thorns is the Brawler's one counter. Arrows and lightning never
* touch it, so they are never reflected. Reflected damage fires no further hooks, so two Thorns
* can't loop.
*/
var thorns = defineBall({
	id: "thorns",
	name: "Thorns",
	description: "Spiked: every bump it takes hurts the attacker back.",
	color: "#16a34a",
	ability: {
		name: "Spikes",
		shownBy: {
			kind: "hookDamage",
			hook: "onDamageTaken"
		},
		tipOn: "self"
	},
	howItWorks: [`Every bump it takes hurts the attacker back for ${percentOf(REFLECT_SHARE)} of it, rounded.`, "Only bumps meet its spikes: shots, strikes and poison don’t."],
	radius: 50,
	speed: 727,
	maxHealth: 80,
	contactDamage: 18,
	initialAbilityState: {},
	hooks: { onDamageTaken: ({ attacker, amount, cause }) => {
		if (cause !== "contact") return [];
		const reflected = reflectFor(amount);
		return reflected > 0 ? [{
			kind: "damage",
			targetId: attacker.id,
			amount: reflected
		}] : [];
	} }
});
// src/sim/balls/vampire.ts
/** Fraction of the damage it deals that the Vampire heals. */
var LIFESTEAL = .95;
/** How much faster it travels while thirsty (ADR 0077). */
var THIRST_SPEED = 1.35;
/** Health healed for dealing `amount` damage. Rounded so health stays whole. */
function lifestealFor(amount) {
	return Math.round(amount * LIFESTEAL);
}
/**
* Heals itself for most of the damage its bumps deal, never above its max health, on little health
* of its own: a glass cannon that beats bumpers. Only bumps: it drinks nothing from a ball it never
* touches, so shooters beat it (ADR 0045). Thirst (ADR 0077): any hit that isn't a bump (a shot, a
* strike, a skull, poison) makes it THIRST_SPEED as fast for THIRST_TICKS, so it closes in on what
* hurts it from afar. Its speed follows the state through `cruiseSpeed` (ADR 0008).
*/
var vampire = defineBall({
	id: "vampire",
	name: "Vampire",
	description: "Heals off its bumps; any other hit speeds it up.",
	color: "#a855f7",
	ability: {
		name: "Lifesteal",
		shownBy: { kind: "healed" },
		tipOn: "self"
	},
	howItWorks: [
		`It heals ${percentOf(LIFESTEAL)} of what its bumps deal, rounded, never past full health.`,
		"Only bumps heal it: a ball it never touches feeds it nothing.",
		`Any hit but a bump or spikes makes it ${percentOf(.3500000000000001)} faster for ${secondsOf(60)} s, even poison.`
	],
	radius: 50,
	speed: 750,
	topSpeed: 750 * THIRST_SPEED,
	maxHealth: 37,
	contactDamage: 23,
	initialAbilityState: { thirstyUntil: 0 },
	cruiseSpeed: (state, stats) => state.thirstyUntil > 0 ? stats.speed * THIRST_SPEED : stats.speed,
	hooks: {
		onTick: ({ world, self }) => self.abilityState.thirstyUntil > 0 && world.tick >= self.abilityState.thirstyUntil ? [{
			kind: "setAbilityState",
			state: { thirstyUntil: 0 }
		}] : [],
		onDamageDealt: ({ self, amount, cause }) => {
			if (cause !== "contact") return [];
			const heal = lifestealFor(amount);
			return heal > 0 ? [{
				kind: "heal",
				targetId: self.id,
				amount: heal
			}] : [];
		},
		onDamageTaken: ({ world, self, attacker, cause, amount }) => cause === "contact" || amount <= 0 || attacker.id === self.id ? [] : [{
			kind: "setAbilityState",
			state: { thirstyUntil: world.tick + 60 }
		}]
	}
});
// src/sim/balls/venom.ts
/**
* Every ball Venom touches is poisoned for this long: it takes POISON_DAMAGE of Venom's ability
* damage every POISON_INTERVAL_TICKS (ADR 0012), three ticks in all (the status is removed at the
* start of its expiry tick, hence the one extra tick). Refreshed, never stacked, by every new
* contact, so a Venom that keeps touching its enemy keeps it poisoned.
*/
var POISON_TICKS = 103;
/**
* Light bumps that poison (ADR 0012, 0045). Most of its damage is a few small poison ticks after
* each bump: too small for the Chrono to rewind and never touching the Thorns' spikes, while armor
* takes a share off each one, a fade makes one miss and regrowth heals some back.
*/
var venom = defineBall({
	id: "venom",
	name: "Venom",
	description: `Bumps poison its enemy: ${String(Math.floor(POISON_TICKS / 34))} more hits of ${String(5)} follow.`,
	color: "#84cc16",
	ability: {
		name: "Poison",
		shownBy: {
			kind: "status",
			status: "poisoned"
		},
		tipOn: "struck"
	},
	howItWorks: [`Its bump poisons: 5 damage every ${secondsOf(34)} s, ${Math.floor(POISON_TICKS / 34)} times.`, "Each new bump starts the poison again; it never stacks."],
	radius: 50,
	speed: 780,
	maxHealth: 71,
	contactDamage: 10,
	initialAbilityState: {},
	hooks: { onHitBall: ({ other }) => [{
		kind: "applyStatus",
		targetId: other.id,
		status: "poisoned",
		durationTicks: POISON_TICKS
	}] }
});
// src/sim/steer.ts
/**
* `velocity` turned toward `toward` (a point) from `position`: the unit heading plus `share` of the
* unit direction to the point, renormalised to the original speed. `share` 0 leaves it alone, 1
* turns it halfway between its heading and the point (or straight at it if it was heading away).
* Only + − * / and Math.sqrt (ADR 0001). A ball standing still, or already on the point, is left
* as it is.
*/
function steerToward(position, velocity, toward, share) {
	const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
	const dx = toward.x - position.x;
	const dy = toward.y - position.y;
	const distance = Math.sqrt(dx * dx + dy * dy);
	if (speed === 0 || distance === 0 || share === 0) return velocity;
	const x = velocity.x / speed + dx / distance * share;
	const y = velocity.y / speed + dy / distance * share;
	const length = Math.sqrt(x * x + y * y);
	if (length === 0) return {
		x: dx / distance * speed,
		y: dy / distance * speed
	};
	return {
		x: x / length * speed,
		y: y / length * speed
	};
}
/** Throws unless `share` is a finite number from 0 to 1; only a bug can produce another. */
function assertSteerShare(share, ownerId) {
	if (!Number.isFinite(share) || share < 0 || share > 1) throw new Error(`An ability of "${ownerId}" tried to steer with an invalid share ${share}`);
}
/** How far each tick of a timed pull turns the enemy's heading toward the Magnet (ADR 0026). */
var PULL_SHARE = .025;
/** Its share: harder than a timed pull, so the shooter is dragged in before it gets loose. */
var HIT_PULL_SHARE = .07;
/** True for a hit from range, which starts a pull at once: a projectile or a minion. */
function startsPull(via) {
	return via === "projectile" || via === "minion";
}
/**
* Every PULL_PERIOD_TICKS it pulls the nearest enemy toward itself for PULL_TICKS: each tick the
* enemy's heading turns toward the Magnet (the `steer` action, ADR 0026). Only direction changes;
* the enemy keeps its own speed, so a pull drags a ball into contact instead of flinging it.
* A hit from range (a projectile or minion, `via`) starts a harder pull at once, unless one is in
* progress or resting (ADR 0058): it reacts to the kind of hit, as the Battery does (ADR 0056), so
* against a ball that never hits from range it is the timed pull alone.
*/
var magnet = defineBall({
	id: "magnet",
	name: "Magnet",
	description: `Pulls every ${secondsOf(120)} s, and at once when a shot or skull hits it.`,
	color: "#e11d48",
	ability: {
		name: "Pull",
		shownBy: {
			kind: "hook",
			hook: "onTick"
		},
		tipOn: "self"
	},
	howItWorks: [
		`Every ${secondsOf(120)} s it pulls the nearest enemy toward it for ${secondsOf(36)} s.`,
		`A shot or a skull that hits it starts a harder pull at once, for ${secondsOf(60)} s; the next can start ${secondsOf(60)} s after it ends.`,
		"The pull only turns the other ball; it keeps its own speed."
	],
	radius: 50,
	speed: 760,
	maxHealth: 68,
	contactDamage: 25,
	initialAbilityState: {
		nextPullTick: 60,
		pullUntilTick: 0,
		pullShare: PULL_SHARE,
		hitReadyTick: 0
	},
	hooks: {
		onTick: ({ world, self }) => {
			const { nextPullTick, pullUntilTick, pullShare } = self.abilityState;
			const actions = [];
			let share = pullShare;
			if (world.tick >= nextPullTick) {
				share = world.tick < pullUntilTick ? Math.max(PULL_SHARE, pullShare) : PULL_SHARE;
				actions.push({
					kind: "setAbilityState",
					state: {
						...self.abilityState,
						nextPullTick: world.tick + 120,
						pullUntilTick: Math.max(pullUntilTick, world.tick + 36),
						pullShare: share
					}
				});
			}
			const target = world.tick >= nextPullTick || world.tick < pullUntilTick ? nearestEnemy(self, world.balls) : void 0;
			if (target !== void 0) {
				actions.push({
					kind: "steer",
					targetId: target.id,
					toward: self.position,
					share
				});
				actions.push({
					kind: "setVelocity",
					velocity: steerToward(self.position, self.velocity, target.position, share)
				});
			}
			return actions;
		},
		onDamageTaken: ({ world, self, via }) => {
			const { pullUntilTick, hitReadyTick } = self.abilityState;
			if (!startsPull(via) || world.tick < pullUntilTick || world.tick < hitReadyTick) return [];
			return [{
				kind: "setAbilityState",
				state: {
					...self.abilityState,
					pullUntilTick: world.tick + 60,
					pullShare: HIT_PULL_SHARE,
					hitReadyTick: world.tick + 60 + 60
				}
			}];
		}
	}
});
/** True when a Ghost whose rhythm started at `phase` is phased on `tick`. */
function phasedAt(tick, phase) {
	return phase >= 0 && (tick + phase) % 240 < 70;
}
/**
* Phases (ADR 0049): for PHASE_TICKS of every PHASE_CYCLE_TICKS, from a seeded point in its rhythm,
* nothing touches it. It passes through balls, shots, skulls and bombs, and no hit of any kind
* lands (`incomingDamageOf`). Passing through a ball while phased deals its spectral hit, once per
* pass. One rule, the same against any ball: a phased ball can still be aimed at and pulled, so
* an aimed shot just flies through it.
*/
var ghost = defineBall({
	id: "ghost",
	name: "Ghost",
	description: "Phases every 4 s: slips through all, hitting as it goes.",
	color: "#c4b5fd",
	ability: {
		name: "Phase",
		shownBy: {
			kind: "hookDamage",
			hook: "onHitBall"
		},
		tipOn: "self"
	},
	howItWorks: [`It is phased for ${secondsOf(70)} s of every ${secondsOf(240)} s. Then nothing touches it: balls, shots, skulls and bombs pass through, and no hit lands but the wail.`, `Passing through a ball while phased hits it for 12, once per pass.`],
	radius: 50,
	speed: 770,
	maxHealth: 65,
	contactDamage: 22,
	initialAbilityState: {
		phase: -1,
		phased: false
	},
	phasedOf: (self) => self.abilityState.phased,
	incomingDamageOf: (self, amount, tick) => phasedAt(tick, self.abilityState.phase) ? 0 : amount,
	hooks: {
		onTick: ({ world, self, random }) => {
			const phase = self.abilityState.phase >= 0 ? self.abilityState.phase : Math.floor(random() * 240);
			const phased = phasedAt(world.tick, phase);
			return phased === self.abilityState.phased && phase === self.abilityState.phase ? [] : [{
				kind: "setAbilityState",
				state: {
					phase,
					phased
				}
			}];
		},
		onHitBall: ({ self, other }) => self.abilityState.phased ? [{
			kind: "damage",
			targetId: other.id,
			amount: 12
		}] : []
	}
});
/**
* A uniformly random unit direction from `random`, by rejection sampling inside the unit circle
* (no trig, ADR 0001). Each try is accepted with probability about π/4.
*/
function randomDirection$1(random) {
	for (;;) {
		const x = random() * 2 - 1;
		const y = random() * 2 - 1;
		const lengthSquared = x * x + y * y;
		if (lengthSquared > 1e-6 && lengthSquared <= 1) {
			const length = Math.sqrt(lengthSquared);
			return {
				x: x / length,
				y: y / length
			};
		}
	}
}
/**
* Every SUMMON_TICKS it raises a minion (ADR 0026): a small skeleton ball launched in a random
* direction at a steady speed, bouncing off the walls like a ball, that pops on the first enemy
* ball it reaches. At most MAX_MINIONS at once. Minions draw aimed attacks when they are nearer
* than the Necromancer, and an area strike clears every minion inside it.
*/
var necromancer = defineBall({
	id: "necromancer",
	name: "Necromancer",
	description: "Keeps a skull out that bites and draws aimed attacks.",
	color: "#4d7c0f",
	ability: {
		name: "Skeletons",
		shownBy: { kind: "minionSpawned" },
		tipOn: "minion"
	},
	howItWorks: [
		`Every ${secondsOf(55)} s, if its skull is gone, it raises a new one: one out at a time.`,
		`A skull bounces around and bites the first enemy it reaches for 11.`,
		`A skull lasts ${secondsOf(600)} s. Aimed attacks go for it when it is nearer, and an area hit clears it.`
	],
	radius: 50,
	speed: 760,
	maxHealth: 71,
	contactDamage: 14,
	initialAbilityState: { nextSummonTick: 45 },
	hooks: { onTick: ({ world, self, random }) => {
		if (world.tick < self.abilityState.nextSummonTick) return [];
		const direction = randomDirection$1(random);
		return [{
			kind: "spawnMinion",
			velocity: {
				x: direction.x * 640,
				y: direction.y * 640
			},
			radius: 26,
			damage: 11,
			lifetimeTicks: 600,
			maxAlive: 1
		}, {
			kind: "setAbilityState",
			state: { nextSummonTick: world.tick + 55 }
		}];
	} }
});
/** Back to its oldest moment, if it is charged and has one, and recharge. */
function rewind(state, tick) {
	const oldest = state.history[0];
	if (tick < state.readyTick || oldest === void 0) return [];
	return [{
		kind: "rewind",
		position: {
			x: oldest.x,
			y: oldest.y
		},
		velocity: {
			x: oldest.vx,
			y: oldest.vy
		},
		health: oldest.health
	}, {
		kind: "setAbilityState",
		state: {
			history: [],
			readyTick: tick + 600
		}
	}];
}
/**
* Rewinds big hits (ADR 0034, 0045): when an ability hits it for BIG_HIT or more while it is
* charged, it goes back to where it was a moment earlier, with the health it had then, and
* recharges for RECHARGE_TICKS. That undoes the big hit and little else. A hit that would knock it
* out counts as big, whatever it was. Small hits (poison ticks,
* burns, arrows) and bumps are never rewound, and what has already landed on it stays: a status
* keeps ticking.
*/
var chrono = defineBall({
	id: "chrono",
	name: "Chrono",
	description: `Rewinds hits of 20 or more, not bumps; recharges ${secondsOf(600)} s.`,
	color: "#d4a373",
	ability: {
		name: "Rewind",
		shownBy: { kind: "rewound" },
		tipOn: "self"
	},
	howItWorks: [`When an ability hits it for 20 or more, or would knock it out, it jumps back to where it was up to ${secondsOf(30)} s earlier, with the health it had then.`, `Then it recharges for ${secondsOf(600)} s. Bumps and hits under 20 are never rewound.`],
	radius: 50,
	speed: 770,
	maxHealth: 62,
	contactDamage: 22,
	initialAbilityState: {
		history: [],
		readyTick: 0
	},
	hooks: {
		onTick: ({ world, self }) => {
			if (world.tick % 15 !== 0) return [];
			const { position, velocity, health } = self;
			const moment = {
				x: position.x,
				y: position.y,
				vx: velocity.x,
				vy: velocity.y,
				health
			};
			const history = [...self.abilityState.history, moment].slice(-2);
			return [{
				kind: "setAbilityState",
				state: {
					...self.abilityState,
					history
				}
			}];
		},
		onDamageTaken: ({ world, self, amount, cause }) => cause === "ability" && amount >= 20 ? rewind(self.abilityState, world.tick) : [],
		onKnockedOut: ({ world, self }) => rewind(self.abilityState, world.tick)
	}
});
// src/sim/balls/titan.ts
/** How much the Titan's radius grows each tick, in world units. */
var GROWTH_PER_TICK = .07;
/** How many times its base contact damage it hits for at MAX_RADIUS, rising in step with its size. */
var GROWN_HIT = 1.85;
/** The Titan's radius on `tick`: the standard size at the start, growing to MAX_RADIUS. */
function titanRadius(tick) {
	return Math.min(90, 50 + GROWTH_PER_TICK * tick);
}
/**
* Grows bigger and heavier as the match goes on (ADR 0034): the one ball allowed a different size.
* Its mass is r², so light, fast balls bounce off it while it barely turns; a bigger body is also
* an easier target for arrows, shots and fire. Its bumps grow with it (ADR 0045, group 4): weak
* early, crushing late.
*/
var titan = defineBall({
	id: "titan",
	name: "Titan",
	description: "Grows as the match goes on, and its bumps grow with it.",
	color: "#86efac",
	howItWorks: [`It grows all match, to ${String(90 / 50)} times as wide by ${secondsOf(40 / GROWTH_PER_TICK)} s.`, `Its bump grows with it, to ${String(GROWN_HIT)} times as hard. Heavy, it barely turns when light balls hit it.`],
	radius: 50,
	speed: 750,
	maxHealth: 78,
	contactDamage: 14.5,
	initialAbilityState: {},
	contactDamageOf: (self, stats) => stats.contactDamage * (1 + .8500000000000001 * (self.radius - 50) / 40),
	hooks: {},
	radiusOf: (_self, tick) => titanRadius(tick)
});
/**
* Leaves a trail of short-lived burning patches (ADR 0034): lasting zones (ADR 0006) that burn
* every enemy ball inside on a fixed rhythm, and burn up enemy minions. The whole trail burns on one
* beat, and a ball standing in several patches is burned once (one owner's lasting zones never
* stack, ADR 0045): a steady drip of small burns, so armor takes a share of each, a fade makes a few
* miss and regrowth keeps up. A slow ball lingers in the fire; a fast one is soon through it.
*/
var inferno = defineBall({
	id: "inferno",
	name: "Inferno",
	description: "Leaves a trail of fire that burns. Its burns never stack.",
	color: "#fdba74",
	ability: {
		name: "Fire trail",
		shownBy: { kind: "zoneSpawned" },
		tipOn: "zone"
	},
	howItWorks: [`Every ${secondsOf(26)} s it leaves a patch of fire behind it that burns for ${secondsOf(130)} s.`, `An enemy in the fire takes 3 every ${secondsOf(13)} s, however many patches it is in.`],
	radius: 50,
	speed: 740,
	maxHealth: 74,
	contactDamage: 7,
	initialAbilityState: {},
	hooks: { onTick: ({ world, self }) => world.tick % 26 === 0 ? [{
		kind: "spawnZone",
		position: self.position,
		radius: 62,
		damage: 3,
		delayTicks: 20,
		linger: {
			ticks: 130,
			pulseEveryTicks: 13
		}
	}] : [] }
});
/** World units per second, out and back: well above any ball's speed, so it always gets home. */
var BOOMERANG_SPEED = 1700;
/** True while `ownerId` has a boomerang in the air. */
function hasBoomerangOut(world, ownerId) {
	return world.projectiles.some((projectile) => projectile.ownerId === ownerId && projectile.returning !== void 0);
}
/**
* Throws a boomerang (ADR 0043): a returning projectile, led at the nearest enemy like an arrow,
* that turns back after TURN_TICKS or at a wall and homes on the Boomerang, which catches it. A hit
* doesn't stop it, so it can hit the same ball going out and coming back: the way back crosses
* whatever is near the Boomerang. It throws again once COOLDOWN_TICKS have passed and the last one
* is home (or lost to a skull, which a boomerang can't fly through).
*/
var boomerang = defineBall({
	id: "boomerang",
	name: "Boomerang",
	description: "Its boomerang hits going out and coming back.",
	color: "#2dd4bf",
	ability: {
		name: "Comes back",
		shownBy: { kind: "projectileFired" },
		tipOn: "self"
	},
	howItWorks: [`Every ${secondsOf(130)} s it throws a boomerang at the nearest enemy for 7. It turns back after ${secondsOf(22)} s or at a wall.`, "It can hit going out and again on the way back, then comes home to be thrown again."],
	radius: 50,
	speed: 760,
	maxHealth: 52,
	contactDamage: 10,
	initialAbilityState: { nextThrowTick: 40 },
	hooks: { onTick: ({ world, self, aimPointOf }) => {
		const due = self.abilityState.nextThrowTick;
		if (world.tick < due || hasBoomerangOut(world, self.id)) return [];
		const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
		if (target === void 0) return [];
		const aimAt = leadTarget(self.position, target.position, target.velocity, BOOMERANG_SPEED);
		const dx = aimAt.x - self.position.x;
		const dy = aimAt.y - self.position.y;
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (distance === 0) return [];
		return [{
			kind: "spawnProjectile",
			velocity: {
				x: dx / distance * BOOMERANG_SPEED,
				y: dy / distance * BOOMERANG_SPEED
			},
			radius: 12,
			damage: 7,
			lifetimeTicks: 240,
			returnAfterTicks: 22
		}, {
			kind: "setAbilityState",
			state: { nextThrowTick: world.tick + 130 }
		}];
	} }
});
/**
* Drops one big bomb every few seconds (ADR 0043, 0045 group 4): a zone (ADR 0006) with a visible
* fuse that blows after FUSE_TICKS, or at once when an enemy touches it after it arms (a trigger).
* The faster a ball goes, the more ground it covers and the more bombs it runs into. Skulls and a
* phased ball pass over a bomb without setting it off, though its blast still catches them.
*/
var bomber = defineBall({
	id: "bomber",
	name: "Bomber",
	description: "Drops a big bomb now and then: it blows when touched.",
	color: "#f91fce",
	ability: {
		name: "Bombs",
		shownBy: { kind: "zoneSpawned" },
		tipOn: "zone"
	},
	howItWorks: [`Every ${secondsOf(220)} s it drops a bomb that blows after ${secondsOf(210)} s, hitting enemies in the blast for 28.`, "An enemy that runs into an armed bomb sets it off at once."],
	radius: 50,
	speed: 760,
	maxHealth: 62,
	contactDamage: 11,
	initialAbilityState: { nextDropTick: 45 },
	hooks: { onTick: ({ world, self }) => {
		if (world.tick < self.abilityState.nextDropTick) return [];
		return [{
			kind: "spawnZone",
			position: self.position,
			radius: 100,
			damage: 28,
			delayTicks: 210,
			trigger: {
				radius: 44,
				armTicks: 18
			}
		}, {
			kind: "setAbilityState",
			state: { nextDropTick: world.tick + 220 }
		}];
	} }
});
/** Its speed while the shield is planted, as a share of its own (a bit under half). */
var SHIELDED_SPEED = .42;
/** The share of a hit that lands while the shield is planted (rounded down). */
var SHIELDED_SHARE = .5;
var SPEAR_SPEED = 1500;
/** Where in its rhythm a Spartan that started at `phase` is at `tick`. */
function rhythmAt(tick, phase) {
	return (tick + Math.max(0, phase)) % 250;
}
/** True while a Spartan that started its rhythm at `phase` has its shield planted at `tick`. */
function shieldRaisedAt(tick, phase) {
	return rhythmAt(tick, phase) < 135;
}
/** What a planted shield lets through of a hit of `amount`: half, rounded down. */
function shieldedHit(amount) {
	return Math.floor(amount * SHIELDED_SHARE);
}
/**
* Shield and spear: one steady rhythm of about 4 s. For the first part it plants its shield (half
* speed, and every hit, of any kind, does half, rounded down), then lowers it, throws its spear
* where the nearest enemy is (one heavy hit from afar, no lead) and fights in the open for the rest.
* Each match starts the rhythm at a seeded random point, so it never runs in lock-step with another
* ball's timer.
*/
var spartan = defineBall({
	id: "spartan",
	name: "Spartan",
	description: "Plants its shield to halve hits, then throws its spear.",
	color: "#dc2626",
	ability: {
		name: "Shield and spear",
		shownBy: { kind: "projectileFired" },
		tipOn: "self"
	},
	howItWorks: [`Its rhythm is ${secondsOf(250)} s. For ${secondsOf(135)} s its shield is planted: it moves at ${percentOf(SHIELDED_SPEED)} speed and every hit on it is cut to ${percentOf(SHIELDED_SHARE)}, rounded down.`, `Then it throws its spear where the nearest enemy is, for 28, and fights in the open.`],
	radius: 50,
	speed: 730,
	maxHealth: 45,
	contactDamage: 16,
	initialAbilityState: {
		phase: -1,
		raised: false
	},
	cruiseSpeed: (state, stats) => state.raised ? stats.speed * SHIELDED_SPEED : stats.speed,
	incomingDamageOf: (self, amount, tick) => shieldRaisedAt(tick, self.abilityState.phase) ? shieldedHit(amount) : amount,
	hooks: { onTick: ({ world, self, random, aimPointOf }) => {
		const phase = self.abilityState.phase >= 0 ? self.abilityState.phase : Math.floor(random() * 250);
		const raised = shieldRaisedAt(world.tick, phase);
		const mark = raised === self.abilityState.raised && phase === self.abilityState.phase ? [] : [{
			kind: "setAbilityState",
			state: {
				phase,
				raised
			}
		}];
		if (rhythmAt(world.tick, phase) !== 135) return mark;
		const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
		if (target === void 0) return mark;
		const dx = target.position.x - self.position.x;
		const dy = target.position.y - self.position.y;
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (distance === 0) return mark;
		return [...mark, {
			kind: "spawnProjectile",
			velocity: {
				x: dx / distance * SPEAR_SPEED,
				y: dy / distance * SPEAR_SPEED
			},
			radius: 9,
			damage: 28,
			lifetimeTicks: 120
		}];
	} }
});
/**
* Regrows (ADR 0045): HEAL_AMOUNT every HEAL_EVERY_TICKS, all match long, except that every hit it
* takes, of any kind, pauses its regrowth for PAUSE_TICKS. Rare hits are healed back between them;
* a steady stream of small hits keeps it closed and stops the regrowth.
*/
var bloom = defineBall({
	id: "bloom",
	name: "Bloom",
	description: "Regrows once left alone for 2 s; any hit makes it wait again.",
	color: "#f472b6",
	ability: {
		name: "Regrowth",
		shownBy: { kind: "healed" },
		tipOn: "self"
	},
	howItWorks: [`Left alone for ${secondsOf(120)} s, it opens and regrows 1 health every ${secondsOf(12)} s.`, "Every hit it takes, of any kind, closes it into a bud and starts the wait again."],
	radius: 50,
	speed: 780,
	maxHealth: 52,
	contactDamage: 21.5,
	initialAbilityState: {
		nextHealTick: 12,
		pausedUntil: 0
	},
	hooks: {
		onTick: ({ world, self }) => {
			const { nextHealTick, pausedUntil } = self.abilityState;
			if (world.tick < nextHealTick || world.tick < pausedUntil) return [];
			return [{
				kind: "heal",
				targetId: self.id,
				amount: 1
			}, {
				kind: "setAbilityState",
				state: {
					nextHealTick: world.tick + 12,
					pausedUntil
				}
			}];
		},
		onDamageTaken: ({ world, self }) => [{
			kind: "setAbilityState",
			state: {
				nextHealTick: Math.max(self.abilityState.nextHealTick, world.tick + 120),
				pausedUntil: world.tick + 120
			}
		}]
	}
});
/** The burst takes this share of the cursed ball's full health. */
var CURSE_SHARE = .27;
/** The burst on a ball of `maxHealth`: CURSE_SHARE of it, rounded, at least 1. */
function curseBurstFor(maxHealth) {
	return Math.max(1, Math.round(maxHealth * CURSE_SHARE));
}
var NO_CURSE = {
	cursedId: "",
	cursedTick: 0,
	burstTick: 0
};
/**
* Curses (ADR 0049): its bump marks the enemy, and CURSE_FUSE_TICKS later the mark bursts for
* CURSE_SHARE of that ball's full health. A bump on a ball already marked does nothing: the
* countdown keeps running. It works the same on any ball; a big ball takes a big burst because it
* is big, and a frail one a small burst. The burst is ability damage from its onTick hook, so it is
* no bump: Thorns' spikes never answer it, and a phased Ghost takes none of it.
*/
var hex = defineBall({
	id: "hex",
	name: "Hex",
	description: "Its bump curses: 3 s later its enemy loses 27% health.",
	color: "#d946ef",
	ability: {
		name: "Curse",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "struck"
	},
	howItWorks: [
		`Its bump marks the other ball. 3 s later the mark bursts for ${percentOf(CURSE_SHARE)} of that ball’s full health.`,
		"A bump on a ball already marked does nothing: the countdown keeps running.",
		`So big balls take big bursts: ${curseBurstFor(80)} on an 80-health ball, ${curseBurstFor(40)} on a 40-health one.`
	],
	radius: 50,
	speed: 770,
	maxHealth: 66,
	contactDamage: 15,
	initialAbilityState: NO_CURSE,
	hooks: {
		onHitBall: ({ world, self, other }) => {
			const { cursedId, burstTick } = self.abilityState;
			if (cursedId === other.id && world.tick < burstTick) return [];
			return [{
				kind: "setAbilityState",
				state: {
					cursedId: other.id,
					cursedTick: world.tick,
					burstTick: world.tick + 180
				}
			}];
		},
		onTick: ({ world, self, maxHealthOf }) => {
			const { cursedId, burstTick } = self.abilityState;
			if (cursedId === "" || world.tick < burstTick) return [];
			const target = world.balls.find((ball) => ball.id === cursedId);
			const clear = {
				kind: "setAbilityState",
				state: NO_CURSE
			};
			if (target === void 0 || target.health <= 0) return [clear];
			return [clear, {
				kind: "damage",
				targetId: cursedId,
				amount: curseBurstFor(maxHealthOf(target))
			}];
		}
	}
});
/** One bounce catches once: a ball caught this recently is not caught again. */
var CATCH_GAP_TICKS = 10;
/** The walls `ball` touches (within `slack`), with where along each wall. */
function wallsTouched(ball, size, slack) {
	const { x, y } = ball.position;
	const reach = ball.radius + slack;
	const touched = [];
	if (x <= reach) touched.push({
		side: 0,
		at: y
	});
	if (x >= size - reach) touched.push({
		side: 1,
		at: y
	});
	if (y <= reach) touched.push({
		side: 2,
		at: x
	});
	if (y >= size - reach) touched.push({
		side: 3,
		at: x
	});
	return touched;
}
/** How fast `ball` is leaving `side` (0 or less: not moving away from it). */
function speedAwayFrom(ball, side) {
	const { x, y } = ball.velocity;
	return side === 0 ? x : side === 1 ? -x : side === 2 ? y : -y;
}
/** The gap between `ball`'s edge and `side`. */
function gapTo(ball, side, size) {
	const { x, y } = ball.position;
	return (side === 0 ? x : side === 1 ? size - x : side === 2 ? y : size - y) - ball.radius;
}
/** True when `ball` has just bounced off `web`: at its wall, inside its reach, moving away. */
function bouncedOff(ball, web, size) {
	const away = speedAwayFrom(ball, web.side);
	const along = web.side < 2 ? ball.position.y : ball.position.x;
	return away > 0 && gapTo(ball, web.side, size) <= away * .016666666666666666 + .5 && Math.abs(along - web.at) < 145;
}
/**
* Webs (ADR 0049, 0060): every wall it bounces off gets a web where it touched, reaching
* WEB_HALF_LENGTH each way. An enemy that bounces off a webbed stretch of wall is nipped for
* WEB_NIP and slowed for WEB_SLOW_TICKS, and the web that caught it is used up (gone): it spins a
* new one on its next bounce off that wall. At most MOST_WEBS at once, each lasting WEB_TICKS; a
* web spun again on the same stretch is moved and renewed, not doubled. A phased ball slips through.
*/
var spider = defineBall({
	id: "spider",
	name: "Spider",
	description: "Its webs on the walls slow and nip balls that bounce off.",
	color: "#d4d4d8",
	ability: {
		name: "Webs",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "struck"
	},
	howItWorks: [
		"Each wall it bounces off gets a web where it touched.",
		`A ball that bounces off a web takes 3 damage and is slowed for 6 s, and the web snaps.`,
		`Up to 6 webs at once, each lasting 12 s.`
	],
	radius: 50,
	speed: 770,
	maxHealth: 71,
	contactDamage: 18,
	initialAbilityState: {
		webs: [],
		caught: {}
	},
	hooks: {
		onWallHit: ({ world, self }) => {
			const size = world.arena.size;
			let webs = self.abilityState.webs.filter((web) => web.until > world.tick);
			const { x, y } = self.velocity;
			const speed = Math.sqrt(x * x + y * y);
			for (const { side, at } of wallsTouched(self, size, speed * DT + 1)) {
				webs = webs.filter((web) => web.side !== side || Math.abs(web.at - at) >= 145);
				webs.push({
					side,
					at,
					since: world.tick,
					until: world.tick + 720
				});
			}
			if (webs.length > 6) webs = webs.slice(webs.length - 6);
			return [{
				kind: "setAbilityState",
				state: {
					...self.abilityState,
					webs
				}
			}];
		},
		onTick: ({ world, self, isPhased }) => {
			const size = world.arena.size;
			let webs = self.abilityState.webs.filter((web) => web.until > world.tick);
			const live = webs.length;
			const actions = [];
			const caught = { ...self.abilityState.caught };
			for (const ball of world.balls) {
				if (ball.id === self.id || ball.health <= 0 || isPhased(ball)) continue;
				if ((caught[ball.id] ?? -10) > world.tick - CATCH_GAP_TICKS) continue;
				const web = webs.find((one) => bouncedOff(ball, one, size));
				if (web === void 0) continue;
				webs = webs.filter((one) => one !== web);
				caught[ball.id] = world.tick;
				actions.push({
					kind: "damage",
					targetId: ball.id,
					amount: 3
				}, {
					kind: "applyStatus",
					targetId: ball.id,
					status: "slowed",
					durationTicks: 360
				});
			}
			if (actions.length === 0 && live === self.abilityState.webs.length) return [];
			return [{
				kind: "setAbilityState",
				state: {
					webs,
					caught
				}
			}, ...actions];
		}
	}
});
/** True for the hits it stores part of: big strikes and blasts (zones) and bursts (onTick). */
function storesHit(via, amount) {
	return amount >= 15 && (via === "zone" || via === "onTick");
}
/**
* Stores part of every big strike, blast or burst that hits it, and its next bump lets it all out
* as extra contact damage (ADR 0056; hitting harder is contactDamageOf, ADR 0015). Bumps, shots,
* arrows, burns and poison are never stored. Its defence reads what dealt the hit (`via`).
*/
var battery = defineBall({
	id: "battery",
	name: "Battery",
	description: "Stores big strikes and blasts; its next bump lets them out.",
	color: "#2563eb",
	ability: {
		name: "Store",
		shownBy: { kind: "hitReduced" },
		tipOn: "self"
	},
	howItWorks: [`Any hit of 15 or more but a bump or a shot lands at ${percentOf(.6699999999999999)}: it stores the rest, up to 40.`, "Its next bump adds everything stored. Bumps and shots are never stored."],
	radius: 50,
	speed: 870,
	maxHealth: 70,
	contactDamage: 23.5,
	initialAbilityState: { stored: 0 },
	incomingDamageOf: (_self, amount, _tick, via) => storesHit(via, amount) ? Math.ceil(amount * .6699999999999999) : amount,
	contactDamageOf: (self, stats) => stats.contactDamage + self.abilityState.stored,
	hooks: {
		onHitBall: ({ self }) => self.abilityState.stored === 0 ? [] : [{
			kind: "setAbilityState",
			state: { stored: 0 }
		}],
		onDamageTaken: ({ self, reduced }) => reduced <= 0 ? [] : [{
			kind: "setAbilityState",
			state: { stored: Math.min(40, self.abilityState.stored + reduced) }
		}]
	}
});
// src/sim/balls/slime.ts
/** It splits the first time a hit leaves it at this share of its full health or less. */
var SPLIT_AT = .5;
/** Each half cruises at this multiple of the Slime's speed... */
var HALF_SPEED = 1.2;
/** ... and bumps for this share of its bump. */
var HALF_BUMP = .85;
/**
* Split (ADR 0060): the first time a hit leaves it at half its health or less, it splits into two
* small, quicker slimes on its side (the split action, ADR 0059) that share what it has left, the
* first half taking the odd point. The enemy has to finish both. Any hit, from anything, can split
* it; a ball split from it never splits again.
*/
var slime = defineBall({
	id: "slime",
	name: "Slime",
	description: "At half health it splits in two; finish both to win.",
	color: "#e8f580",
	ability: {
		name: "Split",
		shownBy: { kind: "split" },
		tipOn: "self"
	},
	howItWorks: [`The first hit that leaves it at ${percentOf(SPLIT_AT)} health or less splits it into two small slimes sharing what is left.`, `Each half is ${percentOf(.19999999999999996)} faster and bumps for ${percentOf(HALF_BUMP)}. Both must be knocked out.`],
	radius: 50,
	speed: 760,
	maxHealth: 76,
	contactDamage: 24,
	initialAbilityState: { split: false },
	radiusOf: (self) => self.abilityState.split ? 30 : 50,
	cruiseSpeed: (state, stats) => state.split ? stats.speed * HALF_SPEED : stats.speed,
	contactDamageOf: (self, stats) => self.abilityState.split ? stats.contactDamage * HALF_BUMP : stats.contactDamage,
	hooks: { onDamageTaken: ({ self, stats }) => {
		const { health } = self;
		if (self.abilityState.split || health > stats.maxHealth * .5 || health < 2) return [];
		const left = Math.max(2, Math.round(health));
		const keep = Math.ceil(left / 2);
		return [{
			kind: "setAbilityState",
			state: { split: true }
		}, {
			kind: "split",
			keepHealth: keep,
			splitHealth: left - keep,
			state: { split: true },
			spread: 30
		}];
	} }
});
// src/sim/balls/balloon.ts
/** Share of an area hit (fire, a bomb, a shockwave, lightning) that lands: it floats over them. */
var AREA_SHARE = .55;
/** How much harder a shot hits it: a shot pops a balloon. */
var SHOT_TIMES = 1.4;
/** True for the hits that strike the court: a zone's strike or a lasting zone's pulse. */
function isAreaHit(via) {
	return via === "zone" || via === "zonePulse";
}
/**
* Floats (ADR 0075): area hits pass under it, so a strike, blast, shockwave or burn lands at
* AREA_SHARE, and anything shot at it lands SHOT_TIMES as hard. Bumps, skulls, poison and hooks'
* own damage land as they are. Its defence reads what dealt the hit (`via`), on both damage paths.
*/
var balloon = defineBall({
	id: "balloon",
	name: "Balloon",
	description: "Floats: area hits do half; shots hit it harder.",
	color: "#ff6b6b",
	ability: {
		name: "Float",
		shownBy: { kind: "hitReduced" },
		tipOn: "self"
	},
	howItWorks: [`Lightning, shockwaves, bombs, fire and snares land at ${percentOf(AREA_SHARE)}: they pass under it.`, `Every shot hits it for ${percentOf(SHOT_TIMES)}. Bumps land as they are.`],
	radius: 50,
	speed: 760,
	maxHealth: 76,
	contactDamage: 24,
	initialAbilityState: {},
	incomingDamageOf: (_self, amount, _tick, via) => isAreaHit(via) ? amount * AREA_SHARE : via === "projectile" ? amount * SHOT_TIMES : amount,
	hooks: {}
});
/**
* Wails (ADR 0075): every WAIL_EVERY_TICKS it hits every enemy ball within WAIL_RADIUS for
* WAIL_DAMAGE, and nothing blocks it: no shield, phasing or floating takes any of it (an
* `unblockable` damage action). Its own bump is weak, so most of what it deals is the wail.
*/
var banshee = defineBall({
	id: "banshee",
	name: "Banshee",
	description: "Every few seconds it wails all around; nothing blocks it.",
	color: "#a0729f",
	ability: {
		name: "Wail",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "self"
	},
	howItWorks: [`Every ${secondsOf(170)} s it wails: 33 to every enemy within 320, a third of the court.`, "No shield, phasing or floating takes any of it. Its bump is weak."],
	radius: 50,
	speed: 770,
	maxHealth: 56,
	contactDamage: 4,
	initialAbilityState: { nextWailTick: 120 },
	hooks: { onTick: ({ world, self }) => {
		if (world.tick < self.abilityState.nextWailTick) return [];
		const actions = [{
			kind: "setAbilityState",
			state: { nextWailTick: world.tick + 170 }
		}];
		for (const ball of world.balls) {
			if (sideOf(ball) === sideOf(self) || ball.health <= 0) continue;
			const dx = ball.position.x - self.position.x;
			const dy = ball.position.y - self.position.y;
			const reach = 320 + ball.radius;
			if (dx * dx + dy * dy <= reach * reach) actions.push({
				kind: "damage",
				targetId: ball.id,
				amount: 33,
				unblockable: true
			});
		}
		return actions;
	} }
});
/** The Kraken's own speed while it holds a ball, as a share: it anchors to squeeze. */
var ANCHOR_SHARE = .3;
/** Tentacles that wrap a ball of `radius`: 2 for a standard ball or a Slime half, 4 for a grown Titan. */
function tentaclesFor(radius) {
	const byWidth = Math.round(2 * radius / 50);
	return Math.max(2, byWidth);
}
var sameHolds = (a, b) => {
	const ids = Object.keys(a);
	return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id]);
};
var within = (spot, ball) => {
	const dx = spot.x - ball.position.x;
	const dy = spot.y - ball.position.y;
	return Math.sqrt(dx * dx + dy * dy) <= 90 + ball.radius;
};
/**
* Tentacles (ADR 0075): every GRAB_EVERY_TICKS, once it holds nothing, it marks a spot where each
* enemy ball will be RIPPLE_TICKS later if it keeps its line, and ripples show there. Then the
* tentacles burst up: a ball within GRAB_REACH of a spot (never a phased one) is held, cruising at
* HELD_SHARE of its speed, and after HOLD_TICKS crushed once for CRUSH_PER_TENTACLE a tentacle, a
* wider ball getting more. The Kraken anchors (ANCHOR_SHARE of its speed) while it holds.
*/
var kraken = defineBall({
	id: "kraken",
	name: "Kraken",
	description: "Tentacles grab its enemy and crush it; more on big balls.",
	color: "#0891b2",
	ability: {
		name: "Tentacles",
		shownBy: {
			kind: "status",
			status: "held"
		},
		tipOn: "struck"
	},
	howItWorks: [`Every ${secondsOf(230)} s ripples mark where its enemy is heading; ${secondsOf(30)} s later tentacles rise there and wrap it.`, `A held ball moves at ${percentOf(HELD_SHARE)}; after ${secondsOf(90)} s it is crushed for 6 a tentacle: 12 on most balls, more on big ones. It anchors while it squeezes.`],
	radius: 50,
	speed: 760,
	maxHealth: 62,
	contactDamage: 16,
	initialAbilityState: {
		nextGrabTick: 90,
		burstTick: -1,
		spots: [],
		holds: {}
	},
	cruiseSpeed: (state, stats) => Object.keys(state.holds).length > 0 ? stats.speed * ANCHOR_SHARE : stats.speed,
	hooks: { onTick: ({ world, self, isPhased }) => {
		const state = self.abilityState;
		const { tick } = world;
		const enemies = world.balls.filter((ball) => sideOf(ball) !== sideOf(self) && ball.health > 0);
		const actions = [];
		let { nextGrabTick, burstTick, spots } = state;
		const holds = {};
		for (const [id, crushTick] of Object.entries(state.holds)) {
			const ball = enemies.find((enemy) => enemy.id === id);
			if (ball === void 0) continue;
			if (crushTick > tick) holds[id] = crushTick;
			else {
				const amount = 6 * tentaclesFor(ball.radius);
				actions.push({
					kind: "damage",
					targetId: id,
					amount
				});
			}
		}
		if (burstTick < 0 && tick >= nextGrabTick && Object.keys(holds).length === 0) {
			const ahead = 30 / 60;
			const size = world.arena.size;
			spots = enemies.map((ball) => ({
				x: Math.min(size, Math.max(0, ball.position.x + ball.velocity.x * ahead)),
				y: Math.min(size, Math.max(0, ball.position.y + ball.velocity.y * ahead))
			}));
			burstTick = tick + 30;
		}
		if (burstTick >= 0 && tick >= burstTick) {
			for (const ball of enemies) {
				if (isPhased(ball) || !spots.some((spot) => within(spot, ball))) continue;
				holds[ball.id] = tick + 90;
				actions.push({
					kind: "applyStatus",
					targetId: ball.id,
					status: "held",
					durationTicks: 90
				});
			}
			burstTick = -1;
			spots = [];
			nextGrabTick = tick + 200;
		}
		if (nextGrabTick === state.nextGrabTick && burstTick === state.burstTick && spots === state.spots && sameHolds(holds, state.holds)) return actions;
		return [{
			kind: "setAbilityState",
			state: {
				nextGrabTick,
				burstTick,
				spots,
				holds
			}
		}, ...actions];
	} }
});
/** The eight sides a copy can hang on, as unit vectors (no trig, ADR 0001). */
var SIDES = [
	[1, 0],
	[.7071, .7071],
	[0, 1],
	[-.7071, .7071],
	[-1, 0],
	[-.7071, -.7071],
	[0, -1],
	[.7071, -.7071]
];
/** Where the copy of a Mirage at `position` hangs, kept inside a court of `size`. */
function copyPosition(position, state, size) {
	const clamp = (value) => Math.min(size - 40, Math.max(40, value));
	return {
		x: clamp(position.x + state.copyDx),
		y: clamp(position.y + state.copyDy)
	};
}
/**
* A shimmering copy (ADR 0077): a copy of it hangs COPY_OFFSET away on one of eight sides, and every
* aimed attack at the Mirage aims at the copy instead (its `decoyOf`, read by `nearestTarget`).
* A shot passing within COPY_POP_REACH of the copy, or a strike landing there, pops it; it comes
* back COPY_BACK_TICKS later on a side picked at random. The copy has no body: nothing bumps it, it
* deals nothing, and it never draws an attack aimed at another ball (unlike the Necromancer's skull,
* a minion that fights and draws shots by being nearer). Bumps reach the Mirage as normal.
*/
var mirage = defineBall({
	id: "mirage",
	name: "Mirage",
	description: "Shots and lightning go for its shimmering copy.",
	color: "#fda4af",
	ability: {
		name: "Copy",
		shownBy: {
			kind: "hook",
			hook: "onTick"
		},
		tipOn: "copy"
	},
	howItWorks: [
		`Its copy hangs ${String(170)} away. Arrows, Sniper shots, spears, boomerangs and lightning aim at the copy while it shows.`,
		`A shot or a strike reaching the copy pops it; it comes back ${secondsOf(230)} s later on another side.`,
		"Bumps, poison and anything not aimed reach the Mirage as normal."
	],
	radius: 50,
	speed: 770,
	maxHealth: 76,
	contactDamage: 23.5,
	initialAbilityState: {
		copyOn: false,
		copyDx: 0,
		copyDy: 0,
		backAt: 30
	},
	decoyOf: (self, size) => self.abilityState.copyOn ? copyPosition(self.position, self.abilityState, size) : void 0,
	hooks: { onTick: ({ world, self, random }) => {
		const s = self.abilityState;
		if (!s.copyOn) {
			if (world.tick < s.backAt) return [];
			const [x, y] = SIDES[Math.floor(random() * SIDES.length)] ?? SIDES[0];
			return [{
				kind: "setAbilityState",
				state: {
					copyOn: true,
					copyDx: x * 170,
					copyDy: y * 170,
					backAt: world.tick
				}
			}];
		}
		const at = copyPosition(self.position, s, world.arena.size);
		const reaches = (position, radius) => {
			const dx = position.x - at.x;
			const dy = position.y - at.y;
			const reach = 60 + radius;
			return dx * dx + dy * dy <= reach * reach;
		};
		const ours = (ownerId) => world.balls.some((ball) => ball.id === ownerId && sideOf(ball) === sideOf(self));
		return world.projectiles.some((shot) => !ours(shot.ownerId) && reaches(shot.position, shot.radius)) || world.zones.some((zone) => !ours(zone.ownerId) && zone.strikeTick === world.tick && reaches(zone.position, zone.radius)) ? [{
			kind: "setAbilityState",
			state: {
				...s,
				copyOn: false,
				backAt: world.tick + 230
			}
		}] : [];
	} }
});
/** How much faster it travels while charging. */
var CHARGE_SPEED = 1.5;
/** Any other bump lands at this share: the lance glances off. */
var GLANCE_SHARE = .4;
var SPEED$1 = 770;
var BUMP$1 = 11;
/**
* A lance (ADR 0077): every CHARGE_EVERY_TICKS it turns straight at the nearest enemy and charges
* at CHARGE_SPEED for CHARGE_TICKS, or until it hits a ball. Any bump of its own, charging or not,
* lands LANCE_TIMES as hard when it is head-on (HEAD_ON or more direct) and at GLANCE_SHARE
* otherwise (`bumpTimesOf`), so its whole hit is in where it meets a ball, never in a damage action
* (ADR 0015). Its bump is light (11), so a lance hit is at most 33: it never one-shots a ball.
*/
var jouster = defineBall({
	id: "jouster",
	name: "Jouster",
	description: "Its lance hits triple head-on, but a glance only scratches.",
	color: "#a16207",
	ability: {
		name: "Lance",
		shownBy: {
			kind: "hook",
			hook: "onTick"
		},
		tipOn: "self"
	},
	howItWorks: [`Every ${secondsOf(150)} s it charges straight at its enemy, ${percentOf(.5)} faster for up to ${secondsOf(60)} s.`, `A bump within about 30° of dead on does ${String(3)} times its ${String(BUMP$1)}; any other only ${percentOf(GLANCE_SHARE)} of it.`],
	radius: 50,
	speed: SPEED$1,
	maxHealth: 66,
	contactDamage: BUMP$1,
	initialAbilityState: {
		nextCharge: 60,
		chargeEnds: 0,
		charging: false
	},
	cruiseSpeed: (state, stats) => state.charging ? stats.speed * CHARGE_SPEED : stats.speed,
	topSpeed: SPEED$1 * CHARGE_SPEED,
	bumpTimesOf: (directness) => directness >= .85 ? 3 : GLANCE_SHARE,
	hooks: {
		onTick: ({ world, self }) => {
			const s = self.abilityState;
			const tick = world.tick;
			const target = nearestEnemy(self, world.balls);
			if (tick >= s.nextCharge && target !== void 0) {
				const dx = target.position.x - self.position.x;
				const dy = target.position.y - self.position.y;
				const distance = Math.sqrt(dx * dx + dy * dy);
				if (distance === 0) return [];
				return [{
					kind: "setAbilityState",
					state: {
						nextCharge: tick + 150,
						chargeEnds: tick + 60,
						charging: true
					}
				}, {
					kind: "setVelocity",
					velocity: {
						x: dx / distance * SPEED$1,
						y: dy / distance * SPEED$1
					}
				}];
			}
			return s.charging && tick >= s.chargeEnds ? [{
				kind: "setAbilityState",
				state: {
					...s,
					charging: false
				}
			}] : [];
		},
		onHitBall: ({ self }) => self.abilityState.charging ? [{
			kind: "setAbilityState",
			state: {
				...self.abilityState,
				charging: false
			}
		}] : []
	}
});
/** How much harder its bump lands per share its prey is slower than PREY_SPEED... */
var SLOW_PREY_TIMES = 5.5;
/** ... and how much softer per share its prey is faster. */
var FAST_PREY_TIMES = .7;
/** Its bump never lands harder than this many times... */
var MOST_TIMES = 2.2;
/** ... or softer than this share. */
var LEAST_TIMES = .75;
var SPEED = 760;
var BUMP = 24.5;
/** How many times its bump lands on prey moving at `speed`. */
function preyTimes(speed) {
	const off = 1 - speed / 760;
	const times = 1 + (off > 0 ? SLOW_PREY_TIMES : FAST_PREY_TIMES) * off;
	return Math.min(MOST_TIMES, Math.max(LEAST_TIMES, times));
}
/**
* Hunts slow prey (ADR 0091): its bump lands harder the slower the ball it hits was moving as it
* came in (`contactDamageOf` reads the target's real speed before the bounce), so a planted,
* anchored, held, slowed or naturally slow ball takes more and a fast one less (`preyTimes`). Now
* and then it lays a snare where it is (a zone with a swept trigger, ADR 0043): an enemy that runs
* into it is bitten for SNARE_BITE and held (the Kraken's `held`) for SNARE_HOLD_TICKS. A phased
* ball passes over a snare.
*/
var hunter = defineBall({
	id: "hunter",
	name: "Hunter",
	description: "Hits slow prey hardest; leaves snares that hold.",
	color: "#b07a4f",
	ability: {
		name: "Snare",
		shownBy: { kind: "zoneSpawned" },
		tipOn: "zone"
	},
	howItWorks: [`Its bump of ${String(BUMP)} lands harder the slower its prey is moving: up to ${String(MOST_TIMES)} times on a held or planted ball, as little as ${percentOf(LEAST_TIMES)} on a fast one.`, `Every ${secondsOf(360)} s it leaves a snare; an enemy that runs into one is bitten for ${String(2)} and held for ${secondsOf(30)} s.`],
	radius: 50,
	speed: SPEED,
	maxHealth: 66,
	contactDamage: BUMP,
	initialAbilityState: { nextSnareTick: 120 },
	contactDamageOf: (_self, stats, target) => stats.contactDamage * preyTimes(target.speed),
	hooks: { onTick: ({ world, self }) => {
		if (world.tick < self.abilityState.nextSnareTick) return [];
		return [{
			kind: "spawnZone",
			position: self.position,
			radius: 52,
			damage: 2,
			delayTicks: 300,
			status: {
				kind: "held",
				durationTicks: 30
			},
			trigger: {
				radius: 32,
				armTicks: 30
			}
		}, {
			kind: "setAbilityState",
			state: { nextSnareTick: world.tick + 360 }
		}];
	} }
});
/** The shell never takes more than this share of a hit: a small hit still lands half. */
var SHELL_MOST_SHARE = .5;
/** What a hit of `amount` does through the shell (before the sim rounds it). */
function throughShell(amount) {
	return amount - Math.min(3, amount * SHELL_MOST_SHARE);
}
/**
* A shell (ADR 0091): every hit it takes, from any source (a bump, a shot, a strike, a burn, a
* skull, a poison tick), loses SHELL, but never more than SHELL_MOST_SHARE of it (`incomingDamageOf`,
* ADR 0045). Big hits barely notice; small ones (shockwaves, burns, poison, nips, bites) land at
* about half. An unblockable hit (the wail) skips it, as it skips every defence (ADR 0075). Its
* own bump is plain.
*/
var tortoise = defineBall({
	id: "tortoise",
	name: "Tortoise",
	description: `Its shell takes ${String(3)} off every hit, but never over half.`,
	color: "#8a9a3b",
	ability: {
		name: "Shell",
		shownBy: { kind: "hitReduced" },
		tipOn: "self"
	},
	howItWorks: [`Every hit on it loses ${String(3)}, but never more than half: a ${String(7)} shockwave lands at ${String(Math.round(throughShell(7)))}, a ${String(42)} strike at ${String(Math.round(throughShell(42)))}.`, "Bumps, shots, bites, burns and poison alike. Nothing blocks the wail."],
	radius: 50,
	speed: 740,
	maxHealth: 68,
	contactDamage: 21,
	initialAbilityState: {},
	incomingDamageOf: (_self, amount) => throughShell(amount),
	hooks: {}
});
/** Its look's fields at the start, which never change a fight. */
var LOOK = {
	struck: [],
	lostAt: -1,
	lost: 0
};
/**
* Ra (ADR 0096): it charges while nothing hurts it; after CHARGE_TICKS unhurt it flares, and every
* enemy ball whose edge is within FLARE_REACH of its edge takes FLARE_DAMAGE and is turned
* straight away from it. Any hit it takes (bump, shot, poison) starts the charge again. Each start
* comes up to CHARGE_JITTER_TICKS late, drawn from the match's seed (ADR 0003), so two Ras never
* flare on the same tick. A phased ball is not touched.
*/
var ra = defineBall({
	id: "ra",
	name: "Ra",
	description: "Left unhurt, it flares, burning all around it.",
	color: "#f59e0b",
	ability: {
		name: "Solar Flare",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "self"
	},
	howItWorks: [`Left unhurt for ${secondsOf(330)} s, its rays all lit, it flares: ${String(38)} to every ball near it, thrown back.`, "Any hit it takes, even poison, puts the charge back to nothing."],
	radius: 50,
	speed: 760,
	maxHealth: 57,
	contactDamage: 24,
	initialAbilityState: {
		calmFrom: -1,
		flaredAt: -1,
		...LOOK
	},
	hooks: {
		onTick: ({ world, self, isPhased, random }) => {
			if (self.abilityState.calmFrom < 0) return [{
				kind: "setAbilityState",
				state: {
					calmFrom: Math.floor(random() * 30),
					flaredAt: -1,
					...LOOK
				}
			}];
			if (world.tick - self.abilityState.calmFrom < 330) return [];
			const actions = [];
			const struck = [];
			for (const ball of world.balls) {
				if (sideOf(ball) === sideOf(self) || ball.health <= 0 || isPhased(ball)) continue;
				const dx = ball.position.x - self.position.x;
				const dy = ball.position.y - self.position.y;
				if (Math.sqrt(dx * dx + dy * dy) - ball.radius - self.radius > 500) continue;
				struck.push(ball.id);
				actions.push({
					kind: "damage",
					targetId: ball.id,
					amount: 38
				});
				actions.push({
					kind: "steer",
					targetId: ball.id,
					toward: {
						x: ball.position.x + dx * 4,
						y: ball.position.y + dy * 4
					},
					share: 1
				});
			}
			return [{
				kind: "setAbilityState",
				state: {
					...self.abilityState,
					calmFrom: world.tick,
					flaredAt: world.tick,
					struck
				}
			}, ...actions];
		},
		onDamageTaken: ({ world, self, amount, random }) => amount > 0 ? [{
			kind: "setAbilityState",
			state: {
				...self.abilityState,
				calmFrom: world.tick + Math.floor(random() * 30),
				lostAt: world.tick,
				lost: Math.min(1, Math.max(0, (world.tick - self.abilityState.calmFrom) / 330))
			}
		}] : []
	}
});
/** Ticks from one wave to the next (3 s). */
var WAVE_EVERY_TICKS = 180;
/** How hard the wave turns a standard ball toward the far wall each tick it is inside it. */
var WAVE_PUSH = .35;
/** How long after a wave begins a ball it carried can still crash (2 s). */
var CRASH_BY_TICKS = 120;
/**
* How firmly a ball is carried next to a standard one: the square root of its lightness by width
* (standard radius / its radius, at most 1). A grown Titan (r 90) is turned 0.75 as hard.
*/
function lightnessOf(radius) {
	const share = 50 / radius;
	return Math.sqrt(share > 1 ? 1 : share);
}
/** How far `point` is from the wall a wave sweeping (dirX, dirY) starts at. */
function alongWave(point, dirX, dirY, size) {
	if (dirX > 0) return point.x;
	if (dirX < 0) return size - point.x;
	if (dirY > 0) return point.y;
	return size - point.y;
}
/** How far a wave that began on `waveAt` has come from its starting wall on `tick`. */
function waveFront(waveAt, tick, size) {
	return (tick - waveAt + 1) * size / 36;
}
/** The way a wave sweeps: along the main axis from Poseidon toward its nearest enemy. */
function waveDirection(self, enemies) {
	let best;
	let bestDistance = Infinity;
	for (const ball of enemies) {
		const dx = ball.position.x - self.position.x;
		const dy = ball.position.y - self.position.y;
		if (dx * dx + dy * dy < bestDistance) {
			bestDistance = dx * dx + dy * dy;
			best = ball;
		}
	}
	const dx = best === void 0 ? 1 : best.position.x - self.position.x;
	const dy = best === void 0 ? 0 : best.position.y - self.position.y;
	if (Math.abs(dx) >= Math.abs(dy)) return {
		x: dx < 0 ? -1 : 1,
		y: 0
	};
	return {
		x: 0,
		y: dy < 0 ? -1 : 1
	};
}
/**
* Poseidon (ADR 0096): from FIRST_WAVE_TICK, then every WAVE_EVERY_TICKS, a wave sweeps the whole
* court in WAVE_TICKS, from the wall behind it toward its nearest enemy. An enemy inside the wave
* (WAVE_DEPTH deep) is turned toward the far wall every tick (a `steer` of WAVE_PUSH, a heavier
* ball less: lightnessOf), and one that hits that wall within CRASH_BY_TICKS crashes for
* CRASH_DAMAGE. A phased ball is not carried. Its own bump is light.
*/
var poseidon = defineBall({
	id: "poseidon",
	name: "Poseidon",
	description: "Its waves dash enemies against the wall.",
	color: "#3b6fd8",
	ability: {
		name: "Wave",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "struck"
	},
	howItWorks: [`Every ${secondsOf(WAVE_EVERY_TICKS)} s a wave sweeps the court toward its nearest enemy and carries it to the far wall; a heavier ball stands firmer.`, `A carried ball that hits that wall takes ${String(14)}.`],
	radius: 50,
	speed: 760,
	maxHealth: 61,
	contactDamage: 7,
	initialAbilityState: {
		nextWave: 90,
		waveAt: -WAVE_EVERY_TICKS,
		dirX: 1,
		dirY: 0,
		swept: [],
		crashed: [],
		splashAt: -1,
		splashX: 0,
		splashY: 0
	},
	hooks: { onTick: ({ world, self, isPhased }) => {
		const size = world.arena.size;
		const enemies = world.balls.filter((ball) => sideOf(ball) !== sideOf(self) && ball.health > 0);
		let state = self.abilityState;
		let changed = false;
		if (world.tick >= state.nextWave) {
			const dir = waveDirection(self, enemies);
			state = {
				...state,
				nextWave: world.tick + WAVE_EVERY_TICKS,
				waveAt: world.tick,
				dirX: dir.x,
				dirY: dir.y,
				swept: [],
				crashed: []
			};
			changed = true;
		}
		const { waveAt, dirX, dirY } = state;
		const since = world.tick - waveAt;
		if (since >= CRASH_BY_TICKS) return changed ? [{
			kind: "setAbilityState",
			state
		}] : [];
		const actions = [];
		const front = waveFront(waveAt, world.tick, size);
		const swept = [...state.swept];
		const crashed = [...state.crashed];
		let splash = {
			splashAt: state.splashAt,
			splashX: state.splashX,
			splashY: state.splashY
		};
		for (const ball of enemies) {
			const along = alongWave(ball.position, dirX, dirY, size);
			if (since < 36 && along <= front && along > front - 150) {
				if (isPhased(ball)) continue;
				if (!swept.includes(ball.id)) swept.push(ball.id);
				actions.push({
					kind: "steer",
					targetId: ball.id,
					toward: {
						x: dirX === 0 ? ball.position.x : dirX > 0 ? size : 0,
						y: dirY === 0 ? ball.position.y : dirY > 0 ? size : 0
					},
					share: WAVE_PUSH * lightnessOf(ball.radius)
				});
				continue;
			}
			if (!swept.includes(ball.id) || crashed.includes(ball.id)) continue;
			const atFarWall = size - along - ball.radius <= 20;
			const awayFromIt = ball.velocity.x * dirX + ball.velocity.y * dirY < 0;
			if (!atFarWall || !awayFromIt) continue;
			crashed.push(ball.id);
			splash = {
				splashAt: world.tick,
				splashX: dirX === 0 ? ball.position.x : dirX > 0 ? size : 0,
				splashY: dirY === 0 ? ball.position.y : dirY > 0 ? size : 0
			};
			actions.push({
				kind: "damage",
				targetId: ball.id,
				amount: 14
			});
		}
		const news = swept.length !== state.swept.length || crashed.length !== state.crashed.length;
		if (!changed && !news) return actions;
		return [{
			kind: "setAbilityState",
			state: {
				...state,
				swept,
				crashed,
				...splash
			}
		}, ...actions];
	} }
});
/** The share of its speed each grown head takes. */
var SLOW_PER_HEAD = .03;
/**
* The Hydra (ADR 0096): every hit it takes that lands BIG_HIT or more at once grows a head, up to
* MOST_HEADS: each adds BITE to its bump and takes SLOW_PER_HEAD of its speed (`cruiseSpeed`).
* Small hits (poison, burns, chip shots) grow nothing.
*/
var hydra = defineBall({
	id: "hydra",
	name: "Hydra",
	description: "Big hits grow it heads: harder bites, slower.",
	color: "#147a62",
	ability: {
		name: "Heads",
		shownBy: {
			kind: "hook",
			hook: "onDamageTaken"
		},
		tipOn: "self"
	},
	howItWorks: [`Every hit of ${String(10)} or more it takes grows a head, up to ${String(5)} in all.`, `Each new head adds ${String(5)} to its bump and takes ${percentOf(SLOW_PER_HEAD)} of its speed.`],
	radius: 50,
	speed: 760,
	maxHealth: 71,
	contactDamage: 20,
	initialAbilityState: {
		grown: 0,
		grewAt: -1
	},
	cruiseSpeed: (state, stats) => stats.speed * (1 - SLOW_PER_HEAD * state.grown),
	contactDamageOf: (self, stats) => stats.contactDamage + 5 * self.abilityState.grown,
	hooks: { onDamageTaken: ({ world, self, amount }) => amount >= 10 && self.abilityState.grown < 4 ? [{
		kind: "setAbilityState",
		state: {
			grown: self.abilityState.grown + 1,
			grewAt: world.tick
		}
	}] : [] }
});
/** Each tick something is in reach, the cocked tail strikes with this chance: a moment's wait. */
var STRIKE_CHANCE = .3;
/** How far toward straight back a sting turns the ball it stings (a `steer` share, ADR 0026). */
var FLING = .7;
/** The nearest enemy ball its tail can sting now: in reach and coming closer; undefined if none. */
function stingTarget(self, balls, isPhased) {
	let best;
	let bestGap = Infinity;
	for (const ball of balls) {
		if (sideOf(ball) === sideOf(self) || ball.health <= 0 || isPhased(ball)) continue;
		const dx = ball.position.x - self.position.x;
		const dy = ball.position.y - self.position.y;
		const distance = Math.sqrt(dx * dx + dy * dy);
		const gap = distance - ball.radius - self.radius;
		if (gap > 95 || distance === 0) continue;
		if (-((ball.velocity.x - self.velocity.x) * dx + (ball.velocity.y - self.velocity.y) * dy) / distance <= 0) continue;
		if (gap < bestGap) {
			best = ball;
			bestGap = gap;
		}
	}
	return best;
}
/**
* The Scorpion (ADR 0105): once an enemy comes within its tail's reach while closing in, the
* cocked tail strikes a moment later (STRIKE_CHANCE a tick, so two tails rarely strike together):
* STING, and the ball is flung back before its bump lands. Then the tail takes RECOCK_TICKS to cock
* again. Shots, area hits and grips never come within reach of the tail.
*/
var scorpion = defineBall({
	id: "scorpion",
	name: "Scorpion",
	description: "Its tail stings what comes close and flings it back.",
	color: "#c2610c",
	ability: {
		name: "Sting",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "struck"
	},
	howItWorks: [`A moment after an enemy comes within ${String(95)} of it, its tail stings for ${String(8)} and flings it back before it can bump.`, `Each tick, a cocked tail strikes with a ${percentOf(STRIKE_CHANCE)} chance; then it takes ${secondsOf(120)} s to cock again.`],
	radius: 50,
	speed: 760,
	maxHealth: 64,
	contactDamage: 14,
	initialAbilityState: {
		readyAt: 30,
		stungAt: -1,
		stungId: ""
	},
	hooks: { onTick: ({ world, self, isPhased, random }) => {
		if (world.tick < self.abilityState.readyAt) return [];
		const target = stingTarget(self, world.balls, isPhased);
		if (target === void 0 || random() >= .3) return [];
		const dx = target.position.x - self.position.x;
		const dy = target.position.y - self.position.y;
		return [
			{
				kind: "setAbilityState",
				state: {
					readyAt: world.tick + 120 + Math.floor(random() * 20),
					stungAt: world.tick,
					stungId: target.id
				}
			},
			{
				kind: "damage",
				targetId: target.id,
				amount: 8
			},
			{
				kind: "steer",
				targetId: target.id,
				toward: {
					x: target.position.x + dx * 4,
					y: target.position.y + dy * 4
				},
				share: FLING
			}
		];
	} }
});
/** The share of a hit's part past STONE_CAP that still lands. */
var PAST_CAP_SHARE = .4;
/** What a hit of `amount` lands on the Golem: whole up to STONE_CAP, PAST_CAP_SHARE of the rest. */
function stoneOf(amount) {
	return amount <= 18 ? amount : 18 + (amount - 18) * PAST_CAP_SHARE;
}
/**
* The Golem (ADR 0105): stone. The part of any single hit past STONE_CAP, whatever dealt it (a
* lance, a bump, a flare, a curse's burst, a spear), lands only at PAST_CAP_SHARE; every hit up to
* the cap lands whole. Big hitters chip it; small, steady hitters wear it down.
*/
var golem = defineBall({
	id: "golem",
	name: "Golem",
	description: "Stone: big hits mostly break on it.",
	color: "#8e9aa8",
	ability: {
		name: "Stone",
		shownBy: { kind: "hitReduced" },
		tipOn: "self"
	},
	howItWorks: [`Any single hit past ${String(18)}, bump or not, lands only ${percentOf(PAST_CAP_SHARE)} of the part past ${String(18)}.`, `Hits of ${String(18)} or less land whole, so many of them wear it down.`],
	radius: 50,
	speed: 730,
	maxHealth: 69,
	contactDamage: 25,
	initialAbilityState: {},
	incomingDamageOf: (_self, amount) => stoneOf(amount),
	hooks: {}
});
/** Its speed under ground, as a share of its own. */
var DIG_SPEED_SHARE = 1.2;
/** Area hits (strikes, shockwaves, bombs, fire, snares) land at this share while it is under. */
var GROUND_SHARE = .35;
/** Whether a hit comes through the ground: an area hit's strike or a burning patch's pulse. */
function isGroundHit(via) {
	return via === "zone" || via === "zonePulse";
}
/**
* The Mole (ADR 0105): when its nearest enemy is far, it dives and tunnels at it as a moving mound.
* Under ground it is phased (ADR 0049: bumps and shots pass over it, though it is still aimed at),
* and area hits land at GROUND_SHARE. Once under its enemy, or when it must come up, it bursts up:
* BURST to every enemy beside it.
*/
var mole = defineBall({
	id: "mole",
	name: "Mole",
	description: "Tunnels at a far enemy and bursts up beside it.",
	color: "#9b7360",
	ability: {
		name: "Burrow",
		shownBy: {
			kind: "hookDamage",
			hook: "onTick"
		},
		tipOn: "self"
	},
	howItWorks: [`Every ${secondsOf(300)} s, if its enemy is ${String(450)} or more away, it tunnels at it for up to ${secondsOf(60)} s, then bursts up for ${String(12)} to every enemy beside it.`, `Under ground, bumps and shots pass over it, and area hits land at ${percentOf(GROUND_SHARE)}.`],
	radius: 50,
	speed: 760,
	maxHealth: 59,
	contactDamage: 16,
	initialAbilityState: {
		nextDig: 75,
		surfaceBy: 0,
		digging: false,
		burstAt: -1,
		struck: []
	},
	cruiseSpeed: (state, stats) => state.digging ? stats.speed * DIG_SPEED_SHARE : stats.speed,
	phasedOf: (self) => self.abilityState.digging,
	incomingDamageOf: (self, amount, _tick, via) => self.abilityState.digging && isGroundHit(via) ? amount * GROUND_SHARE : amount,
	hooks: { onTick: ({ world, self, stats, isPhased, random }) => {
		const s = self.abilityState;
		const tick = world.tick;
		if (!s.digging) {
			const foe = nearestEnemy(self, world.balls);
			if (tick < s.nextDig || foe === void 0) return [];
			const fx = foe.position.x - self.position.x;
			const fy = foe.position.y - self.position.y;
			if (fx * fx + fy * fy < 202500) return [];
			const nextDig = tick + 300 + Math.floor(random() * 30);
			return [{
				kind: "setAbilityState",
				state: {
					...s,
					digging: true,
					surfaceBy: tick + 60,
					nextDig
				}
			}];
		}
		const target = nearestEnemy(self, world.balls);
		const dx = target === void 0 ? 0 : target.position.x - self.position.x;
		const dy = target === void 0 ? 0 : target.position.y - self.position.y;
		const distance = Math.sqrt(dx * dx + dy * dy);
		if (!(target !== void 0 && distance <= target.radius + 20) && tick < s.surfaceBy) {
			if (distance === 0) return [];
			const speed = stats.speed * DIG_SPEED_SHARE;
			return [{
				kind: "setVelocity",
				velocity: {
					x: dx / distance * speed,
					y: dy / distance * speed
				}
			}];
		}
		const hits = [];
		const struck = [];
		for (const ball of world.balls) {
			if (sideOf(ball) === sideOf(self) || ball.health <= 0 || isPhased(ball)) continue;
			const bx = ball.position.x - self.position.x;
			const by = ball.position.y - self.position.y;
			if (Math.sqrt(bx * bx + by * by) - ball.radius - self.radius > 45) continue;
			struck.push(ball.id);
			hits.push({
				kind: "damage",
				targetId: ball.id,
				amount: 12
			});
		}
		return [{
			kind: "setAbilityState",
			state: {
				...s,
				digging: false,
				burstAt: tick,
				struck
			}
		}, ...hits];
	} }
});
var CANNON_LIFETIME_TICKS = Math.round(45);
var BALL_LOOKUP = indexDefinitions([
	brawler,
	speedster,
	vampire,
	archer,
	storm,
	frost,
	thorns,
	scorpion,
	venom,
	berserker,
	sniper,
	hunter,
	quake,
	magnet,
	ghost,
	mole,
	necromancer,
	chrono,
	titan,
	tortoise,
	golem,
	inferno,
	ra,
	boomerang,
	bomber,
	spartan,
	defineBall({
		id: "pirate",
		name: "Pirate",
		description: "A tough ship: broadsides at whatever comes alongside.",
		color: "#2a8a9a",
		ability: {
			name: "Broadside",
			shownBy: { kind: "projectileFired" },
			tipOn: "self"
		},
		howItWorks: [`When an enemy is within ${String(220)} and out to one side, it fires a broadside: a slow cannonball shot for ${String(30)} straight out of each side at once.`, `It never shoots ahead, behind or far, and takes ${secondsOf(420)} s to reload.`],
		radius: 50,
		speed: 750,
		maxHealth: 68,
		contactDamage: 14,
		initialAbilityState: {
			loadedAt: 60,
			firedAt: -1
		},
		hooks: { onTick: ({ world, self, aimPointOf }) => {
			if (world.tick < self.abilityState.loadedAt) return [];
			const target = nearestTarget(self, world.balls, world.minions, aimPointOf);
			if (target === void 0) return [];
			const vx = self.velocity.x;
			const vy = self.velocity.y;
			const speed = Math.sqrt(vx * vx + vy * vy);
			const dx = target.position.x - self.position.x;
			const dy = target.position.y - self.position.y;
			const distance = Math.sqrt(dx * dx + dy * dy);
			if (speed === 0 || distance === 0 || distance > 220) return [];
			const cos = (vx * dx + vy * dy) / (speed * distance);
			if (cos > .42 || cos < -.42) return [];
			const hx = vx / speed;
			const hy = vy / speed;
			const shot = (sx, sy) => ({
				kind: "spawnProjectile",
				velocity: {
					x: sx * 480,
					y: sy * 480
				},
				radius: 16,
				damage: 30,
				lifetimeTicks: CANNON_LIFETIME_TICKS
			});
			return [
				shot(-hy, hx),
				shot(hy, -hx),
				{
					kind: "setAbilityState",
					state: {
						loadedAt: world.tick + 420,
						firedAt: world.tick
					}
				}
			];
		} }
	}),
	bloom,
	hex,
	spider,
	battery,
	slime,
	hydra,
	balloon,
	banshee,
	kraken,
	poseidon,
	mirage,
	defineBall({
		id: "trickster",
		name: "Trickster",
		description: "Turns a hit back on whoever sent it, swapping places.",
		color: "#b8407f",
		ability: {
			name: "Trick",
			shownBy: { kind: "hitTurned" },
			tipOn: "self"
		},
		howItWorks: [
			"While its ring is full, the next shot, area hit, skull or spike about to hit it lands on whoever sent it: they swap places, and it hits them whole.",
			"A bump has nothing to turn: it takes it and keeps its charge. Nothing blocks the wail, so the wail is never turned.",
			`The ring starts empty and fills in ${secondsOf(750)} s; each trick empties it.`
		],
		radius: 50,
		speed: 770,
		maxHealth: 67,
		contactDamage: 25,
		initialAbilityState: {
			readyAt: 750,
			swappedAt: -1
		},
		hooks: {},
		turnHitOf: (self, hit) => hit.tick < self.abilityState.readyAt ? void 0 : {
			readyAt: hit.tick + 750,
			swappedAt: hit.tick
		}
	}),
	jouster
]);
// src/sim/counter-pair.ts
/** The entry for the pair x and y: `pair('frost', 'speedster', 'x', 'strong')`. */
function pair(x, y, ...lean) {
	return lean[0] === "even" ? {
		x,
		y,
		intended: lean[0]
	} : {
		x,
		y,
		intended: lean[0],
		level: lean[1]
	};
}
// src/sim/counter-map-batch-3.ts
/**
* Each counter was measured before it was kept (ADR 0026). The Magnet's pull forces a brawl, so it
* beats the balls that are weak up close and loses to Thorns, whose spikes it drags into itself.
* The Ghost's phasing stops contact hits, so it beats the Speedster, whose whole game is contact,
* and loses to every ball whose attacks never needed contact. Minions draw aimed attacks, so the
* Necromancer beats the Archer and Sniper; an area strike clears its minion. ADR 0028 made phasing
* one rule (a phased ball can't be touched, gripped or aimed at), so the Ghost is favoured over the
* Magnet and the Necromancer.
* Every pair with the Storm, Quake, Berserker, Vampire, Archer, Sniper or Boomerang moved to the
* counter-map-rules-out-*.ts files with ADR 0045, which removed the interaction rules, and every
* other pair with the Chrono, Guardian, Ghost, Bloom or Venom to counter-map-hit-kinds-*.ts with
* the redesign's second group.
*/
var BATCH_THREE_ENTRIES = [
	pair("brawler", "magnet", "even"),
	pair("magnet", "speedster", "even"),
	pair("magnet", "frost", "y", "strong"),
	pair("thorns", "magnet", "x", "strong"),
	pair("brawler", "necromancer", "even"),
	pair("necromancer", "speedster", "even"),
	pair("necromancer", "frost", "y", "edge"),
	pair("necromancer", "thorns", "even"),
	pair("magnet", "necromancer", "x", "edge")
];
// src/sim/counter-map-batch-4.ts
/**
* Each counter was measured before it was kept (ADR 0034). The Chrono's rewind undoes the last
* half second, so it undoes a single big hit (a stacked rush, a strike, a shot) and little of a
* drip: what a Vampire drank and poison still on it are not rewound. The Titan's growing body
* meets its enemy more often and shrugs light balls off, so light hitters lose the trade; spikes
* and fire get more of it. The Inferno's fire burns what lingers or crosses it, phased or not, and
* burns skulls up; a fast ball outruns it and a ranged one never crosses it.
* Every pair with the Storm, Quake, Berserker, Vampire, Archer, Sniper or Boomerang moved to the
* counter-map-rules-out-*.ts files with ADR 0045, which removed the interaction rules, and every
* other pair with the Chrono, Guardian, Ghost, Bloom or Venom to counter-map-hit-kinds-*.ts with
* the redesign's second group.
*/
var BATCH_FOUR_ENTRIES = [
	pair("brawler", "titan", "even"),
	pair("titan", "speedster", "x", "edge"),
	pair("titan", "frost", "even"),
	pair("thorns", "titan", "x", "edge"),
	pair("titan", "magnet", "even"),
	pair("titan", "necromancer", "even"),
	pair("brawler", "inferno", "even"),
	pair("speedster", "inferno", "x", "edge"),
	pair("inferno", "frost", "even"),
	pair("inferno", "thorns", "x", "edge"),
	pair("magnet", "inferno", "even"),
	pair("inferno", "necromancer", "x", "edge"),
	pair("inferno", "titan", "even")
];
// src/sim/counter-map-batch-5.ts
/**
* Each counter was measured before it was kept (ADR 0043). A boomerang chips twice a throw from
* range, so phasing and fire answer it poorly; a fast ball outruns it, a bigger body wins the
* trades and a skull stops it dead. Bombs punish whoever covers the most ground, and a ball that
* shoots from range crosses them least.
* Every pair with the Storm, Quake, Berserker, Vampire, Archer, Sniper or Boomerang moved to the
* counter-map-rules-out-*.ts files with ADR 0045, which removed the interaction rules, and every
* other pair with the Chrono, Guardian, Ghost, Bloom or Venom to counter-map-hit-kinds-*.ts with
* the redesign's second group.
*/
var BATCH_FIVE_ENTRIES = [
	pair("brawler", "bomber", "even"),
	pair("bomber", "speedster", "x", "strong"),
	pair("frost", "bomber", "even"),
	pair("thorns", "bomber", "y", "edge"),
	pair("magnet", "bomber", "even"),
	pair("necromancer", "bomber", "y", "edge"),
	pair("titan", "bomber", "even"),
	pair("inferno", "bomber", "y", "edge")
];
// src/sim/counter-map-first.ts
/**
* The Brawler as the safe pick, even against everyone but Thorns, its one designed counter
* (docs/vision.md, ADR 0013). Frost (ADR 0012) slows, so it beats the Speedster; Venom (ADR 0014)
* is favoured against Thorns. The Frost and Venom are even again since ADR 0028 removed the cold's
* resistance to poison.
* Every pair with the Storm, Quake, Berserker, Vampire, Archer, Sniper or Boomerang moved to the
* counter-map-rules-out-*.ts files with ADR 0045, which removed the interaction rules, and every
* other pair with the Chrono, Guardian, Ghost, Bloom or Venom to counter-map-hit-kinds-*.ts with
* the redesign's second group.
*/
var FIRST_ENTRIES = [
	pair("brawler", "speedster", "even"),
	pair("frost", "speedster", "x", "strong"),
	pair("brawler", "frost", "y", "edge"),
	pair("thorns", "brawler", "x", "strong"),
	pair("thorns", "speedster", "even"),
	pair("thorns", "frost", "even")
];
// src/sim/counter-map-hit-kinds-chrono.ts
/**
* The Chrono. Every edge here is a kind of hit meeting a defence that works the same on any ball: a
* rewind undoes a big hit, a fade makes the hits just after a hit miss, regrowth heals between hits,
* and poison ticks are small.
*/
var HIT_KIND_CHRONO_ENTRIES = [
	pair("chrono", "brawler", "even"),
	pair("chrono", "speedster", "x", "edge"),
	pair("chrono", "frost", "even"),
	pair("chrono", "thorns", "even"),
	pair("chrono", "venom", "y", "strong"),
	pair("chrono", "magnet", "even"),
	pair("chrono", "necromancer", "even"),
	pair("chrono", "titan", "even"),
	pair("chrono", "inferno", "y", "strong"),
	pair("chrono", "bomber", "x", "strong"),
	pair("chrono", "bloom", "y", "strong")
];
// src/sim/counter-map-hit-kinds-ghost-bloom-venom.ts
/**
* The Ghost, the Bloom and the Venom. Every edge here is a kind of hit meeting a defence that works the same on any
* ball: a rewind undoes a big hit, armor takes a bit off every hit (a big share of a small one), a
* fade makes the hits just after a hit miss, regrowth heals all the time, and poison ticks are small.
*/
var HIT_KIND_GHOST_BLOOM_VENOM_ENTRIES = [
	pair("bloom", "brawler", "even"),
	pair("bloom", "speedster", "even"),
	pair("bloom", "frost", "x", "strong"),
	pair("bloom", "thorns", "x", "edge"),
	pair("bloom", "venom", "y", "strong"),
	pair("bloom", "magnet", "even"),
	pair("bloom", "necromancer", "even"),
	pair("bloom", "titan", "y", "edge"),
	pair("bloom", "inferno", "y", "strong"),
	pair("bloom", "bomber", "y", "edge"),
	pair("venom", "brawler", "even"),
	pair("venom", "speedster", "x", "edge"),
	pair("venom", "frost", "even"),
	pair("venom", "thorns", "x", "strong"),
	pair("venom", "magnet", "even"),
	pair("venom", "necromancer", "x", "edge"),
	pair("venom", "titan", "even"),
	pair("venom", "inferno", "even"),
	pair("venom", "bomber", "even")
];
// src/sim/counter-map-rules-out-archer-sniper.ts
/**
* The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
* the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
* from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
*/
var RULES_OUT_ARCHER_SNIPER_ENTRIES = [
	pair("archer", "bloom", "x", "strong"),
	pair("archer", "bomber", "even"),
	pair("archer", "boomerang", "even"),
	pair("archer", "chrono", "x", "edge"),
	pair("archer", "inferno", "x", "edge"),
	pair("archer", "sniper", "even"),
	pair("archer", "thorns", "x", "edge"),
	pair("brawler", "archer", "even"),
	pair("frost", "archer", "y", "edge"),
	pair("magnet", "archer", "x", "strong"),
	pair("necromancer", "archer", "x", "strong"),
	pair("speedster", "archer", "x", "strong"),
	pair("titan", "archer", "even"),
	pair("venom", "archer", "even"),
	pair("brawler", "sniper", "even"),
	pair("chrono", "sniper", "x", "edge"),
	pair("inferno", "sniper", "y", "edge"),
	pair("magnet", "sniper", "even"),
	pair("necromancer", "sniper", "x", "edge"),
	pair("sniper", "bloom", "even"),
	pair("sniper", "bomber", "even"),
	pair("sniper", "boomerang", "even"),
	pair("sniper", "frost", "even"),
	pair("sniper", "thorns", "x", "strong"),
	pair("sniper", "venom", "even"),
	pair("speedster", "sniper", "x", "strong"),
	pair("titan", "sniper", "even")
];
// src/sim/counter-map-rules-out-berserker-vampire.ts
/**
* The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
* the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
* from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
*/
var RULES_OUT_BERSERKER_VAMPIRE_ENTRIES = [
	pair("berserker", "archer", "x", "edge"),
	pair("berserker", "bloom", "y", "strong"),
	pair("berserker", "bomber", "even"),
	pair("berserker", "boomerang", "x", "strong"),
	pair("berserker", "frost", "y", "edge"),
	pair("berserker", "inferno", "x", "strong"),
	pair("berserker", "necromancer", "x", "edge"),
	pair("berserker", "speedster", "even"),
	pair("berserker", "venom", "x", "strong"),
	pair("brawler", "berserker", "even"),
	pair("chrono", "berserker", "even"),
	pair("magnet", "berserker", "even"),
	pair("sniper", "berserker", "even"),
	pair("thorns", "berserker", "x", "edge"),
	pair("titan", "berserker", "even"),
	pair("vampire", "berserker", "x", "strong"),
	pair("archer", "vampire", "x", "edge"),
	pair("brawler", "vampire", "even"),
	pair("frost", "vampire", "y", "edge"),
	pair("magnet", "vampire", "even"),
	pair("necromancer", "vampire", "even"),
	pair("sniper", "vampire", "even"),
	pair("thorns", "vampire", "y", "edge"),
	pair("vampire", "bloom", "x", "edge"),
	pair("vampire", "bomber", "y", "strong"),
	pair("vampire", "boomerang", "even"),
	pair("vampire", "chrono", "x", "edge"),
	pair("vampire", "inferno", "x", "edge"),
	pair("vampire", "speedster", "x", "edge"),
	pair("vampire", "titan", "x", "edge"),
	pair("vampire", "venom", "x", "edge")
];
// src/sim/counter-map-rules-out-boomerang.ts
/**
* The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
* the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
* from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
*/
var RULES_OUT_BOOMERANG_ENTRIES = [
	pair("bloom", "boomerang", "y", "strong"),
	pair("boomerang", "bomber", "even"),
	pair("boomerang", "inferno", "x", "edge"),
	pair("brawler", "boomerang", "even"),
	pair("chrono", "boomerang", "y", "edge"),
	pair("frost", "boomerang", "even"),
	pair("magnet", "boomerang", "x", "strong"),
	pair("necromancer", "boomerang", "x", "strong"),
	pair("speedster", "boomerang", "x", "strong"),
	pair("thorns", "boomerang", "even"),
	pair("titan", "boomerang", "x", "edge"),
	pair("venom", "boomerang", "even")
];
// src/sim/counter-map-rules-out-storm-quake.ts
/**
* The three interaction rules are gone (ADR 0045), so every edge here comes from what one ball does
* the same way to any ball: lightning and shockwaves strike an area, arrows, shots and boomerangs hit
* from range, lifesteal drinks most of what its bumps deal, and rage grows with every hit taken.
*/
var RULES_OUT_STORM_QUAKE_ENTRIES = [
	pair("archer", "storm", "even"),
	pair("berserker", "storm", "even"),
	pair("brawler", "storm", "even"),
	pair("chrono", "storm", "x", "strong"),
	pair("magnet", "storm", "even"),
	pair("necromancer", "storm", "even"),
	pair("speedster", "storm", "x", "edge"),
	pair("storm", "bloom", "even"),
	pair("storm", "bomber", "even"),
	pair("storm", "boomerang", "even"),
	pair("storm", "frost", "even"),
	pair("storm", "inferno", "even"),
	pair("storm", "quake", "even"),
	pair("storm", "sniper", "even"),
	pair("storm", "thorns", "x", "edge"),
	pair("storm", "vampire", "x", "strong"),
	pair("titan", "storm", "even"),
	pair("venom", "storm", "even"),
	pair("archer", "quake", "even"),
	pair("brawler", "quake", "even"),
	pair("chrono", "quake", "y", "strong"),
	pair("frost", "quake", "even"),
	pair("inferno", "quake", "y", "edge"),
	pair("magnet", "quake", "even"),
	pair("quake", "berserker", "y", "edge"),
	pair("quake", "bloom", "x", "edge"),
	pair("quake", "bomber", "even"),
	pair("quake", "boomerang", "even"),
	pair("quake", "necromancer", "x", "strong"),
	pair("quake", "sniper", "even"),
	pair("quake", "speedster", "x", "edge"),
	pair("quake", "thorns", "even"),
	pair("quake", "vampire", "even"),
	pair("quake", "venom", "even"),
	pair("titan", "quake", "even")
];
// src/sim/counter-map-ghost.ts
/**
* The reworked Ghost phases for just over a second in every four, and then nothing touches it: balls,
* shots, skulls and bombs pass through, and no hit lands. Passing through a ball deals its spectral
* hit. Over a quarter of every kind of hit misses alike, so it beats only the balls whose damage comes as
* a steady drip after the touch (Venom's poison, the Hex's curse), and loses to the Bloom, which
* regrows between its spread-out hits.
*/
var GHOST_ENTRIES = [
	pair("ghost", "brawler", "even"),
	pair("ghost", "speedster", "x", "edge"),
	pair("ghost", "vampire", "x", "edge"),
	pair("archer", "ghost", "even"),
	pair("storm", "ghost", "even"),
	pair("ghost", "frost", "even"),
	pair("ghost", "thorns", "even"),
	pair("ghost", "venom", "x", "strong"),
	pair("ghost", "berserker", "even"),
	pair("sniper", "ghost", "even"),
	pair("quake", "ghost", "even"),
	pair("ghost", "magnet", "even"),
	pair("ghost", "necromancer", "even"),
	pair("chrono", "ghost", "y", "edge"),
	pair("ghost", "titan", "even"),
	pair("ghost", "inferno", "even"),
	pair("boomerang", "ghost", "even"),
	pair("ghost", "bomber", "y", "edge"),
	pair("spartan", "ghost", "even"),
	pair("ghost", "bloom", "y", "strong")
];
// src/sim/counter-map-hex.ts
/**
* The Hex's bump curses, and 3 s later the mark bursts for over a quarter of the cursed ball's full
* health. A big ball takes a big burst, so it beats the sturdy balls (and the Inferno, whose light
* bumps barely hurt back), and loses to the frail ones that take a small burst and heal or halve
* it, and to the Ghost, which can't be cursed while phased.
*/
var HEX_ENTRIES = [
	pair("hex", "brawler", "even"),
	pair("hex", "speedster", "x", "strong"),
	pair("hex", "vampire", "y", "strong"),
	pair("hex", "archer", "y", "edge"),
	pair("hex", "storm", "even"),
	pair("hex", "frost", "x", "strong"),
	pair("hex", "thorns", "x", "strong"),
	pair("hex", "venom", "even"),
	pair("hex", "berserker", "x", "strong"),
	pair("hex", "sniper", "x", "edge"),
	pair("hex", "quake", "even"),
	pair("hex", "magnet", "even"),
	pair("hex", "ghost", "y", "strong"),
	pair("hex", "necromancer", "x", "edge"),
	pair("hex", "chrono", "even"),
	pair("hex", "titan", "even"),
	pair("hex", "inferno", "x", "edge"),
	pair("hex", "boomerang", "even"),
	pair("hex", "bomber", "even"),
	pair("hex", "spartan", "y", "edge"),
	pair("hex", "bloom", "even"),
	pair("hex", "spider", "x", "edge")
];
// src/sim/counter-map-spider.ts
/**
* The Spider webs every wall it bounces off; a ball that bounces off a web is slowed and nipped.
* The slow is the decider, so it beats the balls whose ability feeds on speed or walls, and the
* Slime, whose two halves both bounce into webs. A web that catches is used up (ADR 0060), so a
* ball that keeps coming back to one wall (the Chrono) is even. It loses to the balls a slow costs nothing
* (the Archer's arrows, the Boomerang, the Bomber's blasts, the Spartan's spear behind its shield).
*/
var SPIDER_ENTRIES = [
	pair("spider", "brawler", "even"),
	pair("spider", "speedster", "x", "strong"),
	pair("spider", "vampire", "even"),
	pair("spider", "archer", "y", "strong"),
	pair("spider", "storm", "even"),
	pair("spider", "frost", "even"),
	pair("spider", "thorns", "even"),
	pair("spider", "venom", "even"),
	pair("spider", "berserker", "y", "edge"),
	pair("spider", "sniper", "even"),
	pair("spider", "quake", "even"),
	pair("spider", "magnet", "even"),
	pair("spider", "ghost", "even"),
	pair("spider", "necromancer", "even"),
	pair("spider", "chrono", "x", "edge"),
	pair("spider", "titan", "even"),
	pair("spider", "inferno", "even"),
	pair("spider", "boomerang", "y", "edge"),
	pair("spider", "bomber", "y", "strong"),
	pair("spider", "spartan", "y", "edge"),
	pair("spider", "bloom", "even")
];
// src/sim/counter-map-spartan.ts
/**
* The Spartan plants its shield (every hit does half while it is up, and it slows down), then throws
* one heavy spear and fights in the open. Half of a hit is half whoever deals it, so the shield
* decides few pairs on its own: it beats the ball that lives on its own bumps, and loses to the
* strike it is too slow to leave and the rewind that undoes its spear.
*/
var SPARTAN_ENTRIES = [
	pair("spartan", "brawler", "even"),
	pair("spartan", "speedster", "even"),
	pair("spartan", "vampire", "x", "strong"),
	pair("spartan", "archer", "even"),
	pair("spartan", "storm", "y", "strong"),
	pair("spartan", "frost", "even"),
	pair("spartan", "thorns", "x", "edge"),
	pair("spartan", "venom", "even"),
	pair("spartan", "berserker", "even"),
	pair("spartan", "sniper", "y", "edge"),
	pair("spartan", "quake", "even"),
	pair("spartan", "magnet", "even"),
	pair("spartan", "necromancer", "even"),
	pair("spartan", "chrono", "y", "strong"),
	pair("spartan", "titan", "x", "edge"),
	pair("spartan", "inferno", "x", "edge"),
	pair("spartan", "boomerang", "even"),
	pair("spartan", "bomber", "even"),
	pair("spartan", "bloom", "even")
];
// src/sim/counter-map-battery.ts
/**
* The Battery stores part of every big strike, blast or burst and lets it out on its next bump, so
* it beats the balls built on one big hit (the Storm, Bomber and Hex). Against everyone else it is a
* fast, hard bumper: Thorns' spikes punish its bumps, and the Frost's and the Spider's slows take
* away the speed it fights with.
*/
var BATTERY_ENTRIES = [
	pair("battery", "brawler", "even"),
	pair("battery", "speedster", "even"),
	pair("battery", "vampire", "y", "edge"),
	pair("battery", "archer", "even"),
	pair("battery", "storm", "x", "strong"),
	pair("battery", "frost", "y", "strong"),
	pair("battery", "thorns", "y", "strong"),
	pair("battery", "venom", "y", "edge"),
	pair("battery", "berserker", "even"),
	pair("battery", "sniper", "even"),
	pair("battery", "quake", "even"),
	pair("battery", "ghost", "y", "edge"),
	pair("battery", "necromancer", "even"),
	pair("battery", "chrono", "even"),
	pair("battery", "titan", "y", "edge"),
	pair("battery", "inferno", "even"),
	pair("battery", "boomerang", "even"),
	pair("battery", "bomber", "x", "strong"),
	pair("battery", "spartan", "even"),
	pair("battery", "bloom", "y", "edge"),
	pair("battery", "hex", "x", "strong"),
	pair("battery", "magnet", "even"),
	pair("battery", "spider", "y", "edge")
];
// src/sim/counter-map-slime.ts
/**
* At half health the Slime splits into two small, quick slimes, and the enemy must finish both. So
* it beats the balls that win with one aimed hit at a time (an arrow, a heavy shot only ever
* finishes one half), and loses to the balls that gain from two bodies: the Spider's webs catch
* both halves, and the Vampire drinks from two.
*/
var SLIME_ENTRIES = [
	pair("slime", "brawler", "even"),
	pair("slime", "speedster", "x", "edge"),
	pair("slime", "vampire", "y", "edge"),
	pair("slime", "archer", "x", "edge"),
	pair("slime", "storm", "even"),
	pair("slime", "frost", "y", "edge"),
	pair("slime", "thorns", "even"),
	pair("slime", "venom", "y", "edge"),
	pair("slime", "berserker", "even"),
	pair("slime", "sniper", "x", "strong"),
	pair("slime", "quake", "even"),
	pair("slime", "magnet", "even"),
	pair("slime", "ghost", "y", "edge"),
	pair("slime", "necromancer", "even"),
	pair("slime", "chrono", "even"),
	pair("slime", "titan", "even"),
	pair("slime", "inferno", "even"),
	pair("slime", "boomerang", "even"),
	pair("slime", "bomber", "even"),
	pair("slime", "spartan", "x", "edge"),
	pair("slime", "bloom", "y", "edge"),
	pair("slime", "hex", "x", "edge"),
	pair("slime", "spider", "y", "edge"),
	pair("slime", "battery", "even")
];
// src/sim/counter-map-balloon.ts
/**
* It floats: fire, bombs, shockwaves and lightning land at half, but every shot hits it harder. So
* it beats the balls that win through the court (the Inferno, Bomber, Storm and Quake) and loses
* to the shooters (the Archer, Sniper and Boomerang). Bumps, curses and heals meet it as anyone.
*/
var BALLOON_ENTRIES = [
	pair("balloon", "brawler", "even"),
	pair("balloon", "speedster", "even"),
	pair("balloon", "vampire", "y", "edge"),
	pair("balloon", "archer", "y", "strong"),
	pair("balloon", "storm", "x", "strong"),
	pair("balloon", "frost", "even"),
	pair("balloon", "thorns", "y", "edge"),
	pair("balloon", "venom", "even"),
	pair("balloon", "berserker", "even"),
	pair("balloon", "sniper", "y", "strong"),
	pair("balloon", "quake", "x", "strong"),
	pair("balloon", "magnet", "even"),
	pair("balloon", "ghost", "even"),
	pair("balloon", "necromancer", "even"),
	pair("balloon", "chrono", "even"),
	pair("balloon", "titan", "even"),
	pair("balloon", "inferno", "x", "strong"),
	pair("balloon", "boomerang", "y", "strong"),
	pair("balloon", "bomber", "x", "strong"),
	pair("balloon", "spartan", "y", "edge"),
	pair("balloon", "bloom", "y", "edge"),
	pair("balloon", "hex", "y", "edge"),
	pair("balloon", "spider", "even"),
	pair("balloon", "battery", "x", "edge"),
	pair("balloon", "slime", "even"),
	pair("balloon", "banshee", "x", "edge"),
	pair("balloon", "kraken", "y", "edge")
];
// src/sim/counter-map-banshee.ts
/**
* Its wail hits all around it and nothing blocks it. So it beats the balls whose defence is not
* being touched (the phased Ghost); it edges the frail Vampire, which heals only from bumps (since
* ruleset 23 each wail sends it in fast, ADR 0077); and loses to the Chrono, which rewinds one big
* hit, to shooters outside its ring and to the grown Titan.
*/
var BANSHEE_ENTRIES = [
	pair("banshee", "brawler", "even"),
	pair("banshee", "speedster", "even"),
	pair("banshee", "vampire", "x", "edge"),
	pair("banshee", "archer", "y", "strong"),
	pair("banshee", "storm", "even"),
	pair("banshee", "frost", "even"),
	pair("banshee", "thorns", "even"),
	pair("banshee", "venom", "even"),
	pair("banshee", "berserker", "y", "edge"),
	pair("banshee", "sniper", "y", "edge"),
	pair("banshee", "quake", "even"),
	pair("banshee", "magnet", "even"),
	pair("banshee", "ghost", "x", "strong"),
	pair("banshee", "necromancer", "even"),
	pair("banshee", "chrono", "y", "strong"),
	pair("banshee", "titan", "y", "strong"),
	pair("banshee", "inferno", "even"),
	pair("banshee", "boomerang", "y", "edge"),
	pair("banshee", "bomber", "even"),
	pair("banshee", "spartan", "even"),
	pair("banshee", "bloom", "even"),
	pair("banshee", "hex", "even"),
	pair("banshee", "spider", "x", "edge"),
	pair("banshee", "battery", "even"),
	pair("banshee", "slime", "y", "edge"),
	pair("banshee", "kraken", "even")
];
// src/sim/counter-map-kraken.ts
/**
* Its tentacles rise where its enemy is heading, hold it almost still and crush it, more for a
* bigger ball. A held ball loses its ability: the Vampire can't bump to heal (an edge since its
* Thirst, ADR 0077), the Spider's anchored
* enemy never bounces into a web, and the grown Titan takes four tentacles. Standing still to
* squeeze makes it a target for heavy aimed hits (the Storm, Sniper and Spartan), and the phased
* Ghost slips the grab.
*/
var KRAKEN_ENTRIES = [
	pair("kraken", "brawler", "x", "edge"),
	pair("kraken", "speedster", "y", "edge"),
	pair("kraken", "vampire", "x", "edge"),
	pair("kraken", "archer", "y", "edge"),
	pair("kraken", "storm", "y", "strong"),
	pair("kraken", "frost", "x", "edge"),
	pair("kraken", "thorns", "x", "edge"),
	pair("kraken", "venom", "even"),
	pair("kraken", "berserker", "even"),
	pair("kraken", "sniper", "y", "strong"),
	pair("kraken", "quake", "even"),
	pair("kraken", "magnet", "even"),
	pair("kraken", "ghost", "y", "strong"),
	pair("kraken", "necromancer", "x", "edge"),
	pair("kraken", "chrono", "x", "edge"),
	pair("kraken", "titan", "x", "strong"),
	pair("kraken", "inferno", "x", "edge"),
	pair("kraken", "boomerang", "y", "edge"),
	pair("kraken", "bomber", "even"),
	pair("kraken", "spartan", "y", "strong"),
	pair("kraken", "bloom", "even"),
	pair("kraken", "hex", "even"),
	pair("kraken", "spider", "x", "strong"),
	pair("kraken", "battery", "even"),
	pair("kraken", "slime", "even")
];
// src/sim/counter-map-mirage.ts
/**
* Aimed attacks go for its shimmering copy: the Archer's arrows and the Boomerang's throws pop air
* while the real Mirage bumps in. Nothing else is fooled: spikes, poison, tentacles, a curse and a
* heal from bumps all find the real ball, and its heavy bump feeds the Thorns and the Vampire.
*/
var MIRAGE_ENTRIES = [
	pair("mirage", "brawler", "even"),
	pair("mirage", "speedster", "even"),
	pair("mirage", "vampire", "y", "edge"),
	pair("mirage", "archer", "x", "strong"),
	pair("mirage", "storm", "even"),
	pair("mirage", "frost", "even"),
	pair("mirage", "thorns", "y", "strong"),
	pair("mirage", "venom", "y", "edge"),
	pair("mirage", "berserker", "even"),
	pair("mirage", "sniper", "even"),
	pair("mirage", "quake", "even"),
	pair("mirage", "magnet", "even"),
	pair("mirage", "ghost", "even"),
	pair("mirage", "necromancer", "even"),
	pair("mirage", "chrono", "even"),
	pair("mirage", "titan", "even"),
	pair("mirage", "inferno", "even"),
	pair("mirage", "boomerang", "x", "strong"),
	pair("mirage", "bomber", "even"),
	pair("mirage", "spartan", "x", "edge"),
	pair("mirage", "bloom", "y", "edge"),
	pair("mirage", "hex", "y", "strong"),
	pair("mirage", "spider", "even"),
	pair("mirage", "battery", "even"),
	pair("mirage", "slime", "even"),
	pair("mirage", "balloon", "even"),
	pair("mirage", "banshee", "even"),
	pair("mirage", "kraken", "y", "edge")
];
// src/sim/counter-map-jouster.ts
/**
* Its lance lands triple head-on and barely scratches at a glance. A still or frail target takes
* the whole lance (the anchored Kraken, the Vampire, the Bloom between regrowths); spikes throw it
* back, and the Slime's small halves and the wall-bouncing Quake turn its charges into glances.
*/
var JOUSTER_ENTRIES = [
	pair("jouster", "brawler", "x", "edge"),
	pair("jouster", "speedster", "even"),
	pair("jouster", "vampire", "x", "strong"),
	pair("jouster", "archer", "x", "edge"),
	pair("jouster", "storm", "even"),
	pair("jouster", "frost", "even"),
	pair("jouster", "thorns", "y", "strong"),
	pair("jouster", "venom", "y", "edge"),
	pair("jouster", "berserker", "even"),
	pair("jouster", "sniper", "even"),
	pair("jouster", "quake", "y", "strong"),
	pair("jouster", "magnet", "x", "edge"),
	pair("jouster", "ghost", "even"),
	pair("jouster", "necromancer", "even"),
	pair("jouster", "chrono", "even"),
	pair("jouster", "titan", "even"),
	pair("jouster", "inferno", "even"),
	pair("jouster", "boomerang", "x", "edge"),
	pair("jouster", "bomber", "even"),
	pair("jouster", "spartan", "even"),
	pair("jouster", "bloom", "x", "strong"),
	pair("jouster", "hex", "even"),
	pair("jouster", "spider", "even"),
	pair("jouster", "battery", "even"),
	pair("jouster", "slime", "y", "strong"),
	pair("jouster", "balloon", "even"),
	pair("jouster", "banshee", "x", "edge"),
	pair("jouster", "kraken", "x", "strong"),
	pair("jouster", "mirage", "even")
];
// src/sim/counter-map-hunter.ts
/**
* Its bump lands harder the slower its prey is moving and softer on fast prey; its snares hold a
* ball that runs into one. Slow prey (the Frost, the shielded Spartan) takes its hardest bumps;
* fast prey (the Speedster, the charging Jouster) takes its softest.
*/
var HUNTER_ENTRIES = [
	pair("hunter", "brawler", "even"),
	pair("hunter", "speedster", "y", "strong"),
	pair("hunter", "vampire", "even"),
	pair("hunter", "archer", "y", "edge"),
	pair("hunter", "storm", "even"),
	pair("hunter", "frost", "x", "strong"),
	pair("hunter", "thorns", "even"),
	pair("hunter", "venom", "even"),
	pair("hunter", "berserker", "even"),
	pair("hunter", "sniper", "even"),
	pair("hunter", "quake", "even"),
	pair("hunter", "magnet", "even"),
	pair("hunter", "ghost", "even"),
	pair("hunter", "necromancer", "even"),
	pair("hunter", "chrono", "even"),
	pair("hunter", "titan", "even"),
	pair("hunter", "inferno", "even"),
	pair("hunter", "boomerang", "even"),
	pair("hunter", "bomber", "y", "edge"),
	pair("hunter", "spartan", "x", "strong"),
	pair("hunter", "bloom", "even"),
	pair("hunter", "hex", "y", "edge"),
	pair("hunter", "spider", "y", "edge"),
	pair("hunter", "battery", "y", "edge"),
	pair("hunter", "slime", "y", "edge"),
	pair("hunter", "balloon", "even"),
	pair("hunter", "banshee", "y", "edge"),
	pair("hunter", "kraken", "y", "edge"),
	pair("hunter", "mirage", "even"),
	pair("hunter", "jouster", "y", "strong"),
	pair("hunter", "tortoise", "x", "strong")
];
// src/sim/counter-map-tortoise.ts
/**
* Its shell takes 3 off every hit, at most half: balls that win by many small hits lose half of each (the Venom's poison, the Boomerang's two-way throws, the Speedster's many bumps, the Necromancer's bites, the Quake's shockwaves, the Inferno's burns). Big single hits barely notice it; the wail skips it; a slow plain bumper is what the Frost slows and the Bloom outlasts.
*/
var TORTOISE_ENTRIES = [
	pair("tortoise", "brawler", "even"),
	pair("tortoise", "speedster", "x", "strong"),
	pair("tortoise", "vampire", "even"),
	pair("tortoise", "archer", "even"),
	pair("tortoise", "storm", "even"),
	pair("tortoise", "frost", "y", "strong"),
	pair("tortoise", "thorns", "even"),
	pair("tortoise", "venom", "x", "strong"),
	pair("tortoise", "berserker", "even"),
	pair("tortoise", "sniper", "even"),
	pair("tortoise", "quake", "x", "edge"),
	pair("tortoise", "magnet", "even"),
	pair("tortoise", "ghost", "even"),
	pair("tortoise", "necromancer", "x", "strong"),
	pair("tortoise", "chrono", "even"),
	pair("tortoise", "titan", "y", "edge"),
	pair("tortoise", "inferno", "x", "edge"),
	pair("tortoise", "boomerang", "x", "strong"),
	pair("tortoise", "bomber", "y", "edge"),
	pair("tortoise", "spartan", "even"),
	pair("tortoise", "bloom", "y", "strong"),
	pair("tortoise", "hex", "even"),
	pair("tortoise", "spider", "even"),
	pair("tortoise", "battery", "even"),
	pair("tortoise", "slime", "even"),
	pair("tortoise", "balloon", "even"),
	pair("tortoise", "banshee", "y", "strong"),
	pair("tortoise", "kraken", "y", "edge"),
	pair("tortoise", "mirage", "even"),
	pair("tortoise", "jouster", "even")
];
// src/sim/counter-map-ra.ts
/**
* It flares after 5.5 s unhurt, burning every ball near it for 38; any hit starts the charge again.
* Balls that hit it often, even lightly (shots, burns, webs, shockwaves), keep it from ever
* flaring; slow, sturdy or healing balls that bump it seldom let it charge and eat the flare.
*/
var RA_ENTRIES = [
	pair("ra", "bloom", "x", "strong"),
	pair("ra", "vampire", "x", "strong"),
	pair("ra", "frost", "x", "strong"),
	pair("ra", "tortoise", "x", "strong"),
	pair("ra", "mirage", "x", "strong"),
	pair("ra", "brawler", "x", "edge"),
	pair("ra", "berserker", "x", "edge"),
	pair("ra", "balloon", "x", "edge"),
	pair("ra", "magnet", "x", "edge"),
	pair("ra", "ghost", "x", "edge"),
	pair("ra", "slime", "x", "edge"),
	pair("ra", "hydra", "x", "edge"),
	pair("ra", "banshee", "even"),
	pair("ra", "thorns", "even"),
	pair("ra", "hex", "even"),
	pair("ra", "spartan", "even"),
	pair("ra", "hunter", "even"),
	pair("ra", "speedster", "even"),
	pair("ra", "battery", "even"),
	pair("ra", "chrono", "even"),
	pair("ra", "necromancer", "even"),
	pair("ra", "sniper", "even"),
	pair("ra", "storm", "even"),
	pair("ra", "titan", "even"),
	pair("ra", "bomber", "even"),
	pair("ra", "venom", "even"),
	pair("ra", "spider", "y", "edge"),
	pair("ra", "kraken", "y", "edge"),
	pair("ra", "quake", "y", "edge"),
	pair("ra", "jouster", "y", "edge"),
	pair("ra", "poseidon", "y", "edge"),
	pair("ra", "inferno", "y", "strong"),
	pair("ra", "boomerang", "y", "strong"),
	pair("ra", "archer", "y", "strong")
];
// src/sim/counter-map-poseidon.ts
/**
* Every 3 s its wave carries its enemy to the far wall, which hurts (14); its own bump is light.
* Balls that need their place on the court (the Spider's webs, the Hunter's snares) or answer only
* bumps (Thorns) lose to it; heavy balls (the grown Titan) and head-on chargers beat it.
*/
var POSEIDON_ENTRIES = [
	pair("poseidon", "spider", "x", "strong"),
	pair("poseidon", "thorns", "x", "strong"),
	pair("poseidon", "bloom", "x", "edge"),
	pair("poseidon", "frost", "x", "edge"),
	pair("poseidon", "chrono", "x", "edge"),
	pair("poseidon", "hunter", "x", "edge"),
	pair("poseidon", "brawler", "even"),
	pair("poseidon", "slime", "even"),
	pair("poseidon", "kraken", "even"),
	pair("poseidon", "battery", "even"),
	pair("poseidon", "spartan", "even"),
	pair("poseidon", "necromancer", "even"),
	pair("poseidon", "vampire", "even"),
	pair("poseidon", "tortoise", "even"),
	pair("poseidon", "mirage", "even"),
	pair("poseidon", "balloon", "even"),
	pair("poseidon", "hex", "even"),
	pair("poseidon", "banshee", "even"),
	pair("poseidon", "inferno", "even"),
	pair("poseidon", "sniper", "even"),
	pair("poseidon", "hydra", "even"),
	pair("poseidon", "storm", "even"),
	pair("poseidon", "speedster", "even"),
	pair("poseidon", "boomerang", "even"),
	pair("poseidon", "archer", "even"),
	pair("poseidon", "venom", "even"),
	pair("poseidon", "berserker", "even"),
	pair("poseidon", "bomber", "y", "edge"),
	pair("poseidon", "quake", "y", "edge"),
	pair("poseidon", "magnet", "y", "edge"),
	pair("poseidon", "ghost", "y", "edge"),
	pair("poseidon", "titan", "y", "strong"),
	pair("poseidon", "jouster", "y", "strong")
];
// src/sim/counter-map-hydra.ts
/**
* Every big hit it takes (10 or more) grows a head that bites harder and slows it. Hard hitters
* feed it heads; small hits (poison, burns, shockwaves, light shots) grow nothing and win.
*/
var HYDRA_ENTRIES = [
	pair("hydra", "tortoise", "x", "strong"),
	pair("hydra", "necromancer", "x", "strong"),
	pair("hydra", "battery", "x", "strong"),
	pair("hydra", "mirage", "x", "strong"),
	pair("hydra", "berserker", "x", "strong"),
	pair("hydra", "magnet", "x", "edge"),
	pair("hydra", "brawler", "x", "edge"),
	pair("hydra", "ghost", "x", "edge"),
	pair("hydra", "balloon", "x", "edge"),
	pair("hydra", "vampire", "x", "edge"),
	pair("hydra", "chrono", "x", "edge"),
	pair("hydra", "speedster", "x", "edge"),
	pair("hydra", "titan", "even"),
	pair("hydra", "archer", "even"),
	pair("hydra", "slime", "even"),
	pair("hydra", "hex", "even"),
	pair("hydra", "frost", "even"),
	pair("hydra", "bloom", "even"),
	pair("hydra", "kraken", "even"),
	pair("hydra", "spider", "even"),
	pair("hydra", "spartan", "even"),
	pair("hydra", "storm", "even"),
	pair("hydra", "bomber", "even"),
	pair("hydra", "jouster", "even"),
	pair("hydra", "sniper", "even"),
	pair("hydra", "banshee", "y", "edge"),
	pair("hydra", "quake", "y", "edge"),
	pair("hydra", "thorns", "y", "edge"),
	pair("hydra", "hunter", "y", "strong"),
	pair("hydra", "boomerang", "y", "strong"),
	pair("hydra", "inferno", "y", "strong"),
	pair("hydra", "venom", "y", "strong")
];
// src/sim/counter-map-scorpion.ts
/**
* Its tail stings an enemy that comes close and flings it back before its bump lands. Balls that
* only hurt by coming close are turned away; shots, area hits and grips never come within reach.
*/
var SCORPION_ENTRIES = [
	pair("scorpion", "hydra", "x", "strong"),
	pair("scorpion", "battery", "x", "strong"),
	pair("scorpion", "golem", "x", "strong"),
	pair("scorpion", "chrono", "x", "strong"),
	pair("scorpion", "hunter", "x", "strong"),
	pair("scorpion", "trickster", "even"),
	pair("scorpion", "brawler", "x", "edge"),
	pair("scorpion", "mirage", "x", "edge"),
	pair("scorpion", "balloon", "x", "edge"),
	pair("scorpion", "thorns", "x", "edge"),
	pair("scorpion", "magnet", "x", "edge"),
	pair("scorpion", "ra", "x", "edge"),
	pair("scorpion", "spider", "x", "edge"),
	pair("scorpion", "vampire", "even"),
	pair("scorpion", "frost", "even"),
	pair("scorpion", "ghost", "even"),
	pair("scorpion", "slime", "even"),
	pair("scorpion", "speedster", "even"),
	pair("scorpion", "venom", "even"),
	pair("scorpion", "titan", "even"),
	pair("scorpion", "berserker", "even"),
	pair("scorpion", "necromancer", "even"),
	pair("scorpion", "hex", "even"),
	pair("scorpion", "storm", "even"),
	pair("scorpion", "jouster", "even"),
	pair("scorpion", "spartan", "even"),
	pair("scorpion", "tortoise", "even"),
	pair("scorpion", "sniper", "y", "edge"),
	pair("scorpion", "bloom", "y", "edge"),
	pair("scorpion", "mole", "y", "edge"),
	pair("scorpion", "boomerang", "y", "edge"),
	pair("scorpion", "bomber", "y", "edge"),
	pair("scorpion", "banshee", "y", "edge"),
	pair("scorpion", "kraken", "y", "edge"),
	pair("scorpion", "pirate", "y", "edge"),
	pair("scorpion", "inferno", "y", "strong"),
	pair("scorpion", "poseidon", "y", "strong"),
	pair("scorpion", "archer", "y", "strong"),
	pair("scorpion", "quake", "y", "strong")
];
// src/sim/counter-map-golem.ts
/**
* Stone: the part of any single hit past its cap lands at a share. Big single hits break on it;
* small, steady hits land whole and wear it down.
*/
var GOLEM_ENTRIES = [
	pair("golem", "brawler", "x", "strong"),
	pair("golem", "magnet", "x", "strong"),
	pair("golem", "battery", "x", "edge"),
	pair("golem", "jouster", "x", "edge"),
	pair("golem", "tortoise", "x", "edge"),
	pair("golem", "mirage", "x", "edge"),
	pair("golem", "balloon", "even"),
	pair("golem", "storm", "even"),
	pair("golem", "hydra", "even"),
	pair("golem", "titan", "even"),
	pair("golem", "vampire", "even"),
	pair("golem", "berserker", "even"),
	pair("golem", "bomber", "even"),
	pair("golem", "slime", "even"),
	pair("golem", "necromancer", "even"),
	pair("golem", "chrono", "even"),
	pair("golem", "spartan", "even"),
	pair("golem", "hunter", "even"),
	pair("golem", "ra", "even"),
	pair("golem", "speedster", "even"),
	pair("golem", "ghost", "even"),
	pair("golem", "inferno", "even"),
	pair("golem", "spider", "even"),
	pair("golem", "hex", "y", "edge"),
	pair("golem", "boomerang", "y", "edge"),
	pair("golem", "sniper", "y", "edge"),
	pair("golem", "banshee", "y", "edge"),
	pair("golem", "frost", "y", "edge"),
	pair("golem", "quake", "y", "edge"),
	pair("golem", "venom", "y", "edge"),
	pair("golem", "mole", "y", "edge"),
	pair("golem", "bloom", "y", "edge"),
	pair("golem", "archer", "y", "edge"),
	pair("golem", "poseidon", "y", "edge"),
	pair("golem", "kraken", "y", "strong"),
	pair("golem", "thorns", "y", "strong")
];
// src/sim/counter-map-mole.ts
/**
* It tunnels at a far enemy and bursts up beside it. Balls that sit back behind zones, webs or
* tentacles are dug under; hits that reach under ground, or a ball already phased, beat it.
*/
var MOLE_ENTRIES = [
	pair("mole", "poseidon", "x", "strong"),
	pair("mole", "ra", "x", "strong"),
	pair("mole", "spider", "x", "strong"),
	pair("mole", "kraken", "x", "strong"),
	pair("mole", "hunter", "x", "edge"),
	pair("mole", "necromancer", "x", "edge"),
	pair("mole", "brawler", "even"),
	pair("mole", "battery", "even"),
	pair("mole", "vampire", "even"),
	pair("mole", "boomerang", "even"),
	pair("mole", "frost", "even"),
	pair("mole", "hex", "even"),
	pair("mole", "thorns", "even"),
	pair("mole", "spartan", "even"),
	pair("mole", "mirage", "even"),
	pair("mole", "balloon", "even"),
	pair("mole", "inferno", "even"),
	pair("mole", "storm", "even"),
	pair("mole", "chrono", "even"),
	pair("mole", "archer", "even"),
	pair("mole", "tortoise", "even"),
	pair("mole", "venom", "even"),
	pair("mole", "sniper", "even"),
	pair("mole", "magnet", "even"),
	pair("mole", "speedster", "even"),
	pair("mole", "bloom", "even"),
	pair("mole", "bomber", "even"),
	pair("mole", "hydra", "even"),
	pair("mole", "slime", "even"),
	pair("mole", "berserker", "y", "edge"),
	pair("mole", "titan", "y", "edge"),
	pair("mole", "jouster", "y", "strong"),
	pair("mole", "ghost", "y", "strong"),
	pair("mole", "quake", "y", "strong"),
	pair("mole", "banshee", "y", "strong")
];
// src/sim/counter-map-trickster.ts
/**
* While its ring is full it turns the next enemy ability hit back on whoever sent it (ADR 0104).
* Balls whose plan is one big ability hit are beaten by their own; balls that only bump give it
* nothing to turn.
*/
var TRICKSTER_ENTRIES = [
	pair("trickster", "sniper", "x", "strong"),
	pair("trickster", "spartan", "x", "strong"),
	pair("trickster", "storm", "x", "edge"),
	pair("trickster", "necromancer", "x", "strong"),
	pair("trickster", "archer", "even"),
	pair("trickster", "boomerang", "even"),
	pair("trickster", "tortoise", "even"),
	pair("trickster", "battery", "even"),
	pair("trickster", "berserker", "even"),
	pair("trickster", "magnet", "even"),
	pair("trickster", "mirage", "even"),
	pair("trickster", "speedster", "x", "edge"),
	pair("trickster", "hunter", "even"),
	pair("trickster", "chrono", "even"),
	pair("trickster", "inferno", "even"),
	pair("trickster", "slime", "even"),
	pair("trickster", "balloon", "even"),
	pair("trickster", "vampire", "y", "edge"),
	pair("trickster", "titan", "even"),
	pair("trickster", "brawler", "even"),
	pair("trickster", "bomber", "x", "edge"),
	pair("trickster", "ghost", "even"),
	pair("trickster", "venom", "even"),
	pair("trickster", "mole", "x", "strong"),
	pair("trickster", "spider", "even"),
	pair("trickster", "bloom", "y", "edge"),
	pair("trickster", "jouster", "y", "edge"),
	pair("trickster", "banshee", "y", "edge"),
	pair("trickster", "poseidon", "x", "edge"),
	pair("trickster", "hex", "x", "strong"),
	pair("trickster", "kraken", "x", "edge"),
	pair("trickster", "frost", "y", "edge"),
	pair("trickster", "quake", "even"),
	pair("trickster", "ra", "even"),
	pair("trickster", "hydra", "y", "strong"),
	pair("trickster", "golem", "y", "strong"),
	pair("trickster", "thorns", "even")
];
// src/sim/counter-map-pirate.ts
/**
* A tough ship whose broadsides hit whatever runs alongside it. Balls that heal off bumps or take
* shots harder lose to it; balls that turn or dodge its big shots beat it.
*/
var PIRATE_ENTRIES = [
	pair("pirate", "vampire", "x", "strong"),
	pair("pirate", "balloon", "x", "strong"),
	pair("pirate", "spider", "x", "edge"),
	pair("pirate", "tortoise", "x", "edge"),
	pair("pirate", "inferno", "x", "edge"),
	pair("pirate", "spartan", "x", "edge"),
	pair("pirate", "brawler", "x", "edge"),
	pair("pirate", "thorns", "x", "edge"),
	pair("pirate", "boomerang", "x", "edge"),
	pair("pirate", "jouster", "even"),
	pair("pirate", "archer", "even"),
	pair("pirate", "poseidon", "even"),
	pair("pirate", "venom", "even"),
	pair("pirate", "frost", "even"),
	pair("pirate", "hunter", "even"),
	pair("pirate", "berserker", "even"),
	pair("pirate", "battery", "even"),
	pair("pirate", "magnet", "even"),
	pair("pirate", "sniper", "even"),
	pair("pirate", "titan", "even"),
	pair("pirate", "hex", "even"),
	pair("pirate", "kraken", "even"),
	pair("pirate", "banshee", "even"),
	pair("pirate", "quake", "even"),
	pair("pirate", "bloom", "even"),
	pair("pirate", "bomber", "even"),
	pair("pirate", "speedster", "even"),
	pair("pirate", "hydra", "even"),
	pair("pirate", "storm", "even"),
	pair("pirate", "ra", "even"),
	pair("pirate", "mole", "even"),
	pair("pirate", "golem", "even"),
	pair("pirate", "ghost", "even"),
	pair("pirate", "necromancer", "even"),
	pair("pirate", "trickster", "y", "edge"),
	pair("pirate", "slime", "even"),
	pair("pirate", "chrono", "y", "strong"),
	pair("pirate", "mirage", "y", "strong")
];
// src/sim/counter-map.ts
/** Every pair of balls exactly once, with its intended result and why (a test checks coverage). */
var COUNTER_MAP = [
	...FIRST_ENTRIES,
	...BATCH_THREE_ENTRIES,
	...BATCH_FOUR_ENTRIES,
	...BATCH_FIVE_ENTRIES,
	...RULES_OUT_STORM_QUAKE_ENTRIES,
	...RULES_OUT_BERSERKER_VAMPIRE_ENTRIES,
	...RULES_OUT_ARCHER_SNIPER_ENTRIES,
	...RULES_OUT_BOOMERANG_ENTRIES,
	...HIT_KIND_CHRONO_ENTRIES,
	...HIT_KIND_GHOST_BLOOM_VENOM_ENTRIES,
	...SPARTAN_ENTRIES,
	...HEX_ENTRIES,
	...SPIDER_ENTRIES,
	...GHOST_ENTRIES,
	...BATTERY_ENTRIES,
	...SLIME_ENTRIES,
	...BALLOON_ENTRIES,
	...BANSHEE_ENTRIES,
	...KRAKEN_ENTRIES,
	...MIRAGE_ENTRIES,
	...JOUSTER_ENTRIES,
	...HUNTER_ENTRIES,
	...TORTOISE_ENTRIES,
	...RA_ENTRIES,
	...POSEIDON_ENTRIES,
	...HYDRA_ENTRIES,
	...SCORPION_ENTRIES,
	...GOLEM_ENTRIES,
	...MOLE_ENTRIES,
	...TRICKSTER_ENTRIES,
	...PIRATE_ENTRIES
];
/** The map entry for a pair, whichever order the pair comes in. */
function counterFor(a, b) {
	return COUNTER_MAP.find((entry) => entry.x === a && entry.y === b || entry.x === b && entry.y === a);
}
/** A pair's favoured ball and its level, or undefined for an even pair (or a mirror). */
function matchupOf(a, b) {
	const entry = a === b ? void 0 : counterFor(a, b);
	if (entry === void 0 || entry.intended === "even") return void 0;
	return {
		favoured: entry.intended === "x" ? entry.x : entry.y,
		level: entry.level
	};
}
function standingOf(ball, opponent) {
	const matchup = matchupOf(ball, opponent);
	if (matchup === void 0) return 0;
	const size = matchup.level === "strong" ? 2 : 1;
	return matchup.favoured === ball ? size : size === 2 ? -2 : -1;
}
// src/sim/bot-model.ts
/**
* Round odds the bot assumes for the favoured side, by level: the middle of each level's band, the
* same levels players read in the manual (ADR 0073). The other side's are what is left.
*/
var LEVEL_ODDS = {
	strong: .7,
	edge: .6,
	even: .5
};
/** The chance `ball` beats `opponent` in one round, by the counter map's level. */
var mapOdds = (ball, opponent) => {
	const standing = standingOf(ball, opponent);
	const size = standing < 0 ? -standing : standing;
	const odds = size === 2 ? LEVEL_ODDS.strong : size === 1 ? LEVEL_ODDS.edge : LEVEL_ODDS.even;
	return standing < 0 ? 1 - odds : odds;
};
var without = (balls, ball) => balls.filter((id) => id !== ball);
var keyOf = (p, lead) => `${p.format}|${[...p.own].sort().join()}|${[...p.opponent].sort().join()}|${String(p.wins)}-${String(p.losses)}/${String(p.winsNeeded)}|${lead}`;
/**
* Who shows first in the round after this one. Reveal alternates (ADR 0021); Showdown's winner
* shows first (ADR 0035).
*/
function nextLead(format, lead, botWon) {
	if (format === "reveal") return lead === "bot" ? "opponent" : "bot";
	return botWon ? "bot" : "opponent";
}
/** The bot's series chance once this round pairs `ball` with `against`, with best play after. */
function afterRound(position, lead, ball, against, memo = /* @__PURE__ */ new Map()) {
	const odds = (position.odds ?? mapOdds)(ball, against);
	const rest = {
		...position,
		own: without(position.own, ball),
		opponent: without(position.opponent, against)
	};
	const won = seriesValue({
		...rest,
		wins: position.wins + 1
	}, nextLead(position.format, lead, true), memo);
	const lost = seriesValue({
		...rest,
		losses: position.losses + 1
	}, nextLead(position.format, lead, false), memo);
	return odds * won + (1 - odds) * lost;
}
/**
* The bot's series chance from `position` when `lead` shows first this round, both sides choosing
* their best: the one showing first takes the choice whose best answer is least bad for it.
*/
function seriesValue(position, lead, memo = /* @__PURE__ */ new Map()) {
	if (position.wins >= position.winsNeeded) return 1;
	if (position.losses >= position.winsNeeded) return 0;
	const [own, against] = [position.own[0], position.opponent[0]];
	if (position.own.length === 1 && own !== void 0 && against !== void 0) return (position.odds ?? mapOdds)(own, against);
	const key = keyOf(position, lead);
	const known = memo.get(key);
	if (known !== void 0) return known;
	const value = (ball, other) => afterRound(position, lead, ball, other, memo);
	const result = lead === "bot" ? Math.max(...position.own.map((ball) => Math.min(...position.opponent.map((y) => value(ball, y))))) : Math.min(...position.opponent.map((y) => Math.max(...position.own.map((ball) => value(ball, y)))));
	memo.set(key, result);
	return result;
}
// src/sim/maximin.ts
/**
* The row mix that maximises the row player's worst case in the zero-sum game `matrix` (rows: the
* maximiser's choices, columns: the minimiser's). Up to 3 x 3 it is the exact small solver Best of
* 3 has always used, so its choices never change; larger games (a Best of 5's opener) use the
* general one.
*/
function maximinMix(matrix) {
	const columns = matrix[0]?.length ?? 0;
	return matrix.length <= 3 && columns <= 3 ? maximinMixSmall(matrix) : maximinMixAny(matrix);
}
/**
* The mix of rows that maximises the row player's worst case in the zero-sum game `matrix` (rows:
* the maximiser's choices, columns: the minimiser's), for up to three rows. Exact: the optimum of a
* game this small is a pure row, a mix of two rows that makes two columns equal, or a mix of three
* that makes three columns equal, so every candidate is tried. Ties keep the earliest candidate.
*/
function maximinMixSmall(matrix) {
	const rows = matrix.length;
	const columns = matrix[0]?.length ?? 0;
	const at = (row, column) => matrix[row]?.[column] ?? 0;
	const worst = (mix) => {
		let lowest = Infinity;
		for (let c = 0; c < columns; c++) {
			let sum = 0;
			for (let r = 0; r < rows; r++) sum += (mix[r] ?? 0) * at(r, c);
			lowest = Math.min(lowest, sum);
		}
		return lowest;
	};
	const pure = (row) => Array.from({ length: rows }, (_, r) => r === row ? 1 : 0);
	const candidates = Array.from({ length: rows }, (_, row) => pure(row));
	for (let i = 0; i < rows; i++) for (let j = i + 1; j < rows; j++) for (let c = 0; c < columns; c++) for (let d = c + 1; d < columns; d++) {
		const slope = at(i, c) - at(j, c) - (at(i, d) - at(j, d));
		if (slope === 0) continue;
		const t = (at(j, d) - at(j, c)) / slope;
		if (t <= 0 || t >= 1) continue;
		const mix = Array.from({ length: rows }, () => 0);
		mix[i] = t;
		mix[j] = 1 - t;
		candidates.push(mix);
	}
	if (rows === 3 && columns === 3) {
		const g = (r, c) => at(r, c) - at(2, c);
		const a1 = g(0, 0) - g(0, 1);
		const b1 = g(1, 0) - g(1, 1);
		const c1 = at(2, 1) - at(2, 0);
		const a2 = g(0, 0) - g(0, 2);
		const b2 = g(1, 0) - g(1, 2);
		const c2 = at(2, 2) - at(2, 0);
		const det = a1 * b2 - a2 * b1;
		if (det !== 0) {
			const x = (c1 * b2 - c2 * b1) / det;
			const y = (a1 * c2 - a2 * c1) / det;
			if (x > 0 && y > 0 && x + y < 1) candidates.push([
				x,
				y,
				1 - x - y
			]);
		}
	}
	let best = candidates[0] ?? [];
	let bestValue = worst(best);
	for (const mix of candidates) {
		const value = worst(mix);
		if (value > bestValue + 1e-12) {
			best = mix;
			bestValue = value;
		}
	}
	return best;
}
/** Solves `a x = b` by Gaussian elimination with partial pivoting; undefined when singular. */
function solve(a, b) {
	const n = b.length;
	const m = a.map((row, i) => [...row, b[i] ?? 0]);
	for (let col = 0; col < n; col++) {
		let pivot = col;
		for (let r = col + 1; r < n; r++) if (Math.abs(m[r]?.[col] ?? 0) > Math.abs(m[pivot]?.[col] ?? 0)) pivot = r;
		if (Math.abs(m[pivot]?.[col] ?? 0) < 1e-12) return void 0;
		[m[col], m[pivot]] = [m[pivot] ?? [], m[col] ?? []];
		const top = m[col] ?? [];
		for (let r = 0; r < n; r++) {
			if (r === col) continue;
			const row = m[r] ?? [];
			const f = (row[col] ?? 0) / (top[col] ?? 1);
			for (let c = col; c <= n; c++) row[c] = (row[c] ?? 0) - f * (top[c] ?? 0);
		}
	}
	return m.map((row, i) => (row[n] ?? 0) / (row[i] ?? 1));
}
function subsets(n, k) {
	if (k === 0) return [[]];
	const out = [];
	const go = (start, picked) => {
		if (picked.length === k) {
			out.push(picked);
			return;
		}
		for (let i = start; i < n; i++) go(i + 1, [...picked, i]);
	};
	go(0, []);
	return out;
}
/**
* The same for any size (ADR 0048, from the Best of 5 measurement's bot): every square support of
* rows and columns, mixed so those columns pay the same. Ties keep the earliest candidate (smallest
* supports first).
*/
function maximinMixAny(matrix) {
	const rows = matrix.length;
	const columns = matrix[0]?.length ?? 0;
	const at = (r, c) => matrix[r]?.[c] ?? 0;
	const worst = (mix) => {
		let lowest = Infinity;
		for (let c = 0; c < columns; c++) {
			let sum = 0;
			for (let r = 0; r < rows; r++) sum += (mix[r] ?? 0) * at(r, c);
			lowest = Math.min(lowest, sum);
		}
		return lowest;
	};
	let best = [];
	let bestValue = -Infinity;
	for (let k = 1; k <= Math.min(rows, columns); k++) for (const rs of subsets(rows, k)) for (const cs of subsets(columns, k)) {
		const a = cs.map((c) => [...rs.map((r) => at(r, c)), -1]);
		a.push([...rs.map(() => 1), 0]);
		const x = solve(a, [...cs.map(() => 0), 1]);
		if (x === void 0 || rs.some((_, i) => (x[i] ?? 0) < -1e-12)) continue;
		const mix = Array.from({ length: rows }, () => 0);
		rs.forEach((r, i) => mix[r] = Math.max(0, x[i] ?? 0));
		const value = worst(mix);
		if (value > bestValue + 1e-12) {
			best = mix;
			bestValue = value;
		}
	}
	return best;
}
// src/sim/series-seeds.ts
/** Salts, so a round seed, an attempt seed and a coin flip never share a stream. */
var ROUND_SALT = 6189317;
var ATTEMPT_SALT = 175629239;
var SUDDEN_DEATH_SALT = 6151751;
/** Reveal's coin toss for who shows first in round 1 (ADR 0029). */
var TOSS_SALT = 1884647509;
/** The seed of round `round` (0-based) of a series. 32-bit integer maths only, exact everywhere. */
function roundSeed(seriesSeed, round) {
	return deriveSeed([
		seriesSeed,
		ROUND_SALT,
		round
	]);
}
/** The seed of play `attempt` (0-based) of a round: the round seed first, then derived ones. */
function attemptSeed(seedOfRound, attempt) {
	return attempt === 0 ? seedOfRound : deriveSeed([
		seedOfRound,
		ATTEMPT_SALT,
		attempt
	]);
}
/** Who wins a round that drew MAX_ATTEMPTS times: a coin flip seeded from the round seed. */
function suddenDeathWinner(seedOfRound) {
	return nextFloat(deriveSeed([seedOfRound, SUDDEN_DEATH_SALT])).value < .5 ? "a" : "b";
}
var sideOfToss = (tossSeed) => nextFloat(tossSeed).value < .5 ? "a" : "b";
/** Reveal's coin toss (ADR 0029) from a series seed alone: the side that shows first in round 1. */
function revealFirst(seriesSeed) {
	return sideOfToss(deriveSeed([seriesSeed, TOSS_SALT]));
}
/** The seed of a series' round `round` (0-based): its own, else derived from the series seed. */
function roundSeedOf(setup, round) {
	const seeds = setup.seeds;
	if (seeds === void 0) return roundSeed(setup.seed, round);
	const own = seeds.rounds[round];
	if (own === void 0) throw new Error(`The series has no seed for round ${String(round + 1)}`);
	return own;
}
/** Who shows first in round 1 of a Reveal series: its own toss, else the series seed's. */
function firstToShowOf(setup) {
	const toss = setup.seeds?.toss;
	return toss === void 0 ? revealFirst(setup.seed) : sideOfToss(toss);
}
/** The seed of the bot's choice stream: its own, else the series seed (as before ADR 0052). */
var botSeedOf = (setup) => setup.seeds?.bot ?? setup.seed;
// src/sim/series-types.ts
var BEST_OF = [3, 5];
var DEFAULT_BEST_OF = 3;
var FORMATS = [
	"blind",
	"reveal",
	"showdown"
];
// src/sim/draft.ts
var DRAFT_SIZES = [
	4,
	6,
	8
];
/** The draft size a series of `bestOf` plays when nothing else is chosen: one ball spare. */
var draftSizeFor = (bestOf) => bestOf === 3 ? 4 : 6;
/** A draft size a setup names, if it is one the game plays at that length. */
var asDraftSize = (value, bestOf) => DRAFT_SIZES.find((size) => size === value && size > bestOf);
var other = (side) => side === "a" ? "b" : "a";
var lineupKindOf = (setup) => setup.lineup ?? "blind";
/** Who drafts first: the side that does not show first in round 1 (the toss, `firstToShowOf`). */
var firstDrafterOf = (setup) => other(firstToShowOf(setup));
/**
* Who picks at each step of a draft of `size` balls a side: the snake A, B, B, A, A, B, B, ...
* from `first`. Both sides end with `size` balls.
*/
function draftOrder(first, size) {
	return Array.from({ length: 2 * size }, (_, index) => index % 4 === 0 || index % 4 === 3 ? first : other(first));
}
function startDraft(first, size) {
	return {
		first,
		size,
		a: [],
		b: []
	};
}
/** Every ball either side has taken. */
var takenOf = (draft) => [...draft.a, ...draft.b];
/** The side due to pick next, or undefined once both have their balls. */
function draftTurn(draft) {
	return draftOrder(draft.first, draft.size)[draft.a.length + draft.b.length];
}
/** The balls still in the pool, in the roster's order. */
function poolOf(draft, roster) {
	const taken = new Set(takenOf(draft));
	return roster.filter((id) => !taken.has(id));
}
/** Records the due side's pick. Throws when the draft is over or the ball is taken or unknown. */
function recordDraftPick(draft, ball, roster) {
	const side = draftTurn(draft);
	if (side === void 0) throw new Error("The draft is over");
	if (!poolOf(draft, roster).includes(ball)) throw new Error(`"${ball}" is not in the pool`);
	return {
		...draft,
		[side]: [...draft[side], ball]
	};
}
/**
* The picks of a finished draft in the order they were made, with who made each: what a replay
* walks. Undefined when the two lineups can't be one draft of this order (wrong sizes).
*/
function draftSteps(first, a, b) {
	if (a.length !== b.length) return void 0;
	const next = {
		a: 0,
		b: 0
	};
	const lineups = {
		a,
		b
	};
	return draftOrder(first, a.length).map((side) => {
		const ball = lineups[side][next[side]] ?? "";
		next[side]++;
		return {
			side,
			ball
		};
	});
}
// src/sim/series.ts
var bestOfOf = (setup) => setup.bestOf ?? 3;
/** Round wins that take a series of this length: a majority of its rounds. */
var winsNeededOf = (bestOf) => (bestOf + 1) / 2;
/** A length a link or a save names, if it is one the game plays. */
var asBestOf = (value) => BEST_OF.find((length) => length === value);
/** True for `size` different ids, all in `validIds`. */
function isValidLineup(ids, validIds, size) {
	return ids.length === size && new Set(ids).size === size && ids.every((id) => validIds.includes(id));
}
function startSeries(setup) {
	return {
		setup,
		rounds: [],
		pending: [],
		winner: void 0,
		picks: []
	};
}
var formatOf = (setup) => setup.format ?? "blind";
var otherSide = (side) => side === "a" ? "b" : "a";
/** A side's balls not yet played in a finished round, in the order it set. */
function remainingOf(state, side) {
	const played = new Set(state.rounds.map((round) => round[side]));
	return state.setup[side].filter((id) => !played.has(id));
}
/** The ball a side plays in the coming round: its pick for that round, else its next in order. */
function nextBallOf(state, side) {
	const round = state.rounds.length;
	return state.picks.find((p) => p.round === round && p.side === side)?.ball ?? remainingOf(state, side)[0];
}
/** Balls a side brings: the series' length, or a draft's size (ADR 0095). */
var lineupSizeOf = (setup) => lineupKindOf(setup) === "draft" ? setup.draftSize ?? bestOfOf(setup) : bestOfOf(setup);
/**
* Rounds whose balls are picked: every round in which a side still has more than one ball left.
* A lineup of the series' length leaves the last round's balls without a choice; a draft's spare
* ball makes every round a pick (ADR 0095).
*/
var pickedRoundsOf = (setup) => Math.min(bestOfOf(setup), lineupSizeOf(setup) - 1);
/**
* Who shows first in each round of a `reveal` series, then who answers (ADR 0021, 0029, 0048): the
* toss winner shows first in round 1, then the sides alternate. A round with one ball left a side
* has no picks: each side plays the ball it has left.
*/
function revealTurnsOf(setup) {
	const first = firstToShowOf(setup);
	return Array.from({ length: pickedRoundsOf(setup) }, (_, round) => {
		const shows = round % 2 === 0 ? first : otherSide(first);
		return [shows, otherSide(shows)];
	});
}
/**
* Who picks in each round of a `showdown` series, in the order the picks are recorded (ADR 0035,
* 0048): round 1 both at once (A's recorded first, but neither sees the other's); in every later
* round but the last, the winner of the round before shows first and the loser answers. The last
* round has no picks, unless a draft left a ball spare (`pickedRoundsOf`). Only rounds whose turns
* are known yet are listed.
*/
function showdownTurnsOf(state) {
	const picking = pickedRoundsOf(state.setup);
	return [["a", "b"], ...state.rounds.slice(0, picking - 1).map((round) => [round.winner, otherSide(round.winner)])];
}
/**
* The side that must pick its ball before the next round, if any: whoever's turn it is in the
* round (`revealTurnsOf`, `showdownTurnsOf`), until every side due has picked. A blind series has
* no picks.
*/
function awaitingPick(state) {
	const format = formatOf(state.setup);
	if (state.winner !== void 0 || state.pending.length > 0 || format === "blind") return void 0;
	const round = state.rounds.length;
	const turns = format === "reveal" ? revealTurnsOf(state.setup) : showdownTurnsOf(state);
	const picked = (side) => state.picks.some((p) => p.round === round && p.side === side);
	return turns[round]?.find((side) => !picked(side));
}
/** Records the due pick. Throws when no pick is due or the ball isn't one the side has left. */
function recordPick(state, ball) {
	const side = awaitingPick(state);
	if (side === void 0) throw new Error("No pick is due");
	if (!remainingOf(state, side).includes(ball)) throw new Error(`"${ball}" is not a ball side ${side} has left`);
	return {
		...state,
		picks: [...state.picks, {
			round: state.rounds.length,
			side,
			ball
		}]
	};
}
/** The setup with every pick so far: what a link stores to replay the series. */
function setupWithPicks(state) {
	if (formatOf(state.setup) === "blind") return state.setup;
	return {
		...state.setup,
		picks: state.picks.map((pick) => pick.ball)
	};
}
/** Round wins so far for each side. */
function scoreOf(state) {
	const wins = (side) => state.rounds.filter((round) => round.winner === side).length;
	return {
		a: wins("a"),
		b: wins("b")
	};
}
/** The next match to play, or undefined once the series is decided or while a pick is due. */
function nextMatch(state) {
	if (state.winner !== void 0 || awaitingPick(state) !== void 0) return void 0;
	const round = state.rounds.length;
	const a = nextBallOf(state, "a");
	const b = nextBallOf(state, "b");
	if (a === void 0 || b === void 0) return void 0;
	const attempt = state.pending.length;
	return {
		round,
		attempt,
		seed: attemptSeed(roundSeedOf(state.setup, round), attempt),
		a,
		b
	};
}
/**
* Records how the next match ended. A win ends the round; a draw replays it with the next attempt
* seed, and the MAX_ATTEMPTS-th draw goes to sudden death. The series ends as soon as a side has
* the wins it needs, so a 2-0 never plays round 3 (nor a 3-0 or 3-1 round 5). Throws once the
* series is decided.
*/
function recordOutcome(state, outcome) {
	const match = nextMatch(state);
	if (match === void 0) throw new Error(awaitingPick(state) === void 0 ? "The series is already decided" : "A pick is due before the next round");
	const outcomes = [...state.pending, outcome];
	if (outcome === "draw" && outcomes.length < 3) return {
		...state,
		pending: outcomes
	};
	const seedOfRound = roundSeedOf(state.setup, match.round);
	const suddenDeath = outcome === "draw";
	const record = {
		round: match.round,
		a: match.a,
		b: match.b,
		seeds: outcomes.map((_, attempt) => attemptSeed(seedOfRound, attempt)),
		outcomes,
		winner: suddenDeath ? suddenDeathWinner(seedOfRound) : outcome,
		suddenDeath
	};
	const next = {
		...state,
		rounds: [...state.rounds, record],
		pending: []
	};
	const score = scoreOf(next);
	const needed = winsNeededOf(bestOfOf(state.setup));
	const winner = score.a >= needed ? "a" : score.b >= needed ? "b" : void 0;
	return {
		...next,
		winner
	};
}
/** Which side a finished match's result favours: slot A is ball-0, slot B is ball-1. */
function outcomeOf(result, world) {
	if (result.kind === "draw") return "draw";
	return result.winnerId === world.balls[0]?.id ? "a" : "b";
}
// src/sim/bot-draw.ts
/** Keeps each of the bot's choices on its own stream, apart from the series' round seeds. */
var BOT_SALT = 2823;
var SHOW_SALT = 21513;
var ANSWER_SALT = 42078;
var OPEN_SALT = 3047;
/** Normal and Hard draw on streams of their own, so a level never shares another's draws. */
var LEVEL_SALTS = {
	easy: 3749,
	normal: 460705,
	hard: 19069
};
var ROLE_SALTS = {
	show: SHOW_SALT,
	answer: ANSWER_SALT,
	open: OPEN_SALT
};
/**
* Different balls uniformly at random, in a random order: every level picks this way. Each ball is
* one draw on the stream, so a Best of 5 lineup is its Best of 3 lineup and two more.
*/
function pickLineup(seed, roster, size = 3) {
	if (new Set(roster).size < size) throw new Error(`A lineup needs ${String(size)} different balls`);
	const random = createStream(deriveSeed([seed, BOT_SALT]));
	const pool = [...new Set(roster)];
	const picked = [];
	while (picked.length < size) {
		const index = Math.floor(random() * pool.length);
		picked.push(...pool.splice(index, 1));
	}
	return picked;
}
var uniform = (balls) => balls.map((ball) => [ball, 1 / balls.length]);
/** The balls in `balls` with the highest score, in their order. */
function bestBy(balls, score, margin = 1e-9) {
	const scores = balls.map(score);
	const best = Math.max(...scores);
	return balls.filter((_, index) => (scores[index] ?? -Infinity) >= best - margin);
}
/** Mixes two weightings: `share` of the first, the rest of the second. */
function blend(share, first, second) {
	const total = /* @__PURE__ */ new Map();
	for (const [ball, weight] of first) total.set(ball, (total.get(ball) ?? 0) + share * weight);
	for (const [ball, weight] of second) total.set(ball, (total.get(ball) ?? 0) + (1 - share) * weight);
	return [...total].filter(([, weight]) => weight > 0);
}
/** A seeded draw from `weights`, in their order. */
function draw(weights, seed) {
	const roll = createStream(seed)();
	let sum = 0;
	for (const [ball, weight] of weights) {
		sum += weight;
		if (roll < sum) return ball;
	}
	const last = weights.at(-1);
	if (last === void 0) throw new Error("No ball to choose from");
	return last[0];
}
// src/sim/ruleset.ts
var RULESET_VERSION = 27;
/**
* Older rulesets whose series this build still verifies and replays exactly (ADR 0073): their
* fights, roster, series rules, seeds and salts are today's, and only their bots differ, which
* are kept (`botFor`). `golden.test.ts` checks each one's frozen known results are today's. A
* bump that changes anything but a bot empties this list (and its retired bots go): ruleset 25
* changed fights (Ra, Poseidon and the Hydra, and the Speedster's speed per stack, ADR 0096), so
* ruleset 24 links show the older-link notice. Ruleset 26 changed nothing a fight, bot or series
* reads: it froze a bundle that carries the draft (ADR 0095, 0097). Ruleset 27 changed fights and
* the roster (the Scorpion, Golem, Mole, Pirate and Trickster, ADR 0105), so this list is empty:
* ruleset 25 and 26 series are verified by their own frozen bundles, with their own bots.
*/
var SAME_FIGHTS_AS = [];
/** True when a series or link made under `ruleset` replays exactly in this build. */
function replaysHere(ruleset) {
	return ruleset === 27 || SAME_FIGHTS_AS.includes(ruleset);
}
// src/sim/bot.ts
/** How often Normal plays the counter map's best choice; otherwise it picks at random. */
var NORMAL_COUNTER_SHARE = .6;
/** Hard mixes the balls it may show first whose value is this close to its best (ADR 0035). */
var HARD_SHOW_MARGIN = .03;
/** The three levels: strong 2, edge 1, even 0, and the levels' odds. */
var LEVELS_READING = {
	standing: standingOf,
	odds: mapOdds
};
/** Its best counter to `shown` by the map: the ball that stands best against it. */
var counterTo = (map, own, shown) => uniform(bestBy(own, (ball) => map.standing(ball, shown)));
/** The balls that do best by the map against the opponent's whole lineup. */
var bestAgainstLineup = (map, own, opponent) => uniform(bestBy(own, (ball) => opponent.reduce((sum, y) => sum + map.standing(ball, y), 0)));
var positionOf = (view, odds) => ({
	format: view.format,
	own: view.own,
	opponent: view.opponent,
	wins: view.wins,
	losses: view.losses,
	winsNeeded: winsNeededOf(view.bestOf ?? 3),
	odds
});
function shownOf(view) {
	if (view.shown === void 0) throw new Error("An answer needs the ball shown first");
	return view.shown;
}
/** A bot level: its weights, and choices drawn from them on its own streams. */
function level(id, weights) {
	const salt = LEVEL_SALTS[id] ?? 0;
	return {
		id,
		pickLineup,
		weights,
		choose(view) {
			return draw(weights(view), deriveSeed([
				view.seed,
				salt,
				ROLE_SALTS[view.role],
				view.round
			]));
		}
	};
}
/** Easy: any of its balls, at random, for every choice. Good for learning the balls. */
var easyBot = level("easy", (view) => uniform(view.own));
/**
* Normal: usually its counter-map best, sometimes anything. Answering, its best counter to the
* shown ball (a strong counter, else an edge, else even...); opening a Showdown, its balls that
* fare best against the opponent's lineup; each NORMAL_COUNTER_SHARE of the time, otherwise at
* random. It shows first at random.
*/
var normalWeights = (map) => (view) => {
	if (view.role === "show") return uniform(view.own);
	return blend(NORMAL_COUNTER_SHARE, view.role === "answer" ? counterTo(map, view.own, shownOf(view)) : bestAgainstLineup(map, view.own, view.opponent), uniform(view.own));
};
var normalBot = level("normal", normalWeights(LEVELS_READING));
/**
* Hard: plays the whole series, not just the round (ADR 0035), valuing positions by the counter
* map (bot-model.ts), at any length (ADR 0048: the bot the Best of 5 measurement played, whose Best
* of 3 choices are the ones Hard always made). Answering, the ball that leaves it the best series
* chance, the last round included.
* Showing first, a ball whose worst answer leaves it within HARD_SHOW_MARGIN of its best, at random
* among them. Opening a Showdown, the mix of balls that no opener of the opponent's can exploit.
*/
var hardWeights = (map) => (view) => {
	const position = positionOf(view, map.odds);
	const memo = /* @__PURE__ */ new Map();
	if (view.role === "answer") {
		const shown = shownOf(view);
		return uniform(bestBy(view.own, (ball) => afterRound(position, "opponent", ball, shown, memo)));
	}
	if (view.role === "show") {
		const worstAnswer = (ball) => Math.min(...view.opponent.map((y) => afterRound(position, "bot", ball, y, memo)));
		return uniform(bestBy(view.own, worstAnswer, HARD_SHOW_MARGIN));
	}
	const mix = maximinMix(view.own.map((ball) => view.opponent.map((y) => afterRound(position, "bot", ball, y, memo))));
	return view.own.map((ball, index) => [ball, mix[index] ?? 0]).filter(([, weight]) => weight > 0);
};
var hardBot = level("hard", hardWeights(LEVELS_READING));
/** Favoured or not, at either level: how the first bot reads the map (it predates levels). */
var SIDES_READING = {
	standing: (ball, opponent) => Math.sign(standingOf(ball, opponent)),
	odds: mapOdds
};
/**
* The first bot (ADR 0017, 0021, 0029), kept so links played against it still replay: it shows
* first at random and answers with its best counter, ties on a seeded coin. Not offered to new
* series. Its streams are the ones it always used.
*/
function firstBot(map) {
	const weights = (view) => view.role === "answer" ? counterTo(map, view.own, shownOf(view)) : uniform(view.own);
	return {
		id: "random",
		pickLineup,
		weights,
		choose(view) {
			const pool = weights(view).map(([ball]) => ball);
			const random = createStream(deriveSeed([
				view.seed,
				ROLE_SALTS[view.role],
				view.round
			]));
			const choice = pool[Math.floor(random() * pool.length)];
			if (choice === void 0) throw new Error("No ball to choose from");
			return choice;
		}
	};
}
var randomBot = firstBot(SIDES_READING);
/** The levels a player can choose, easiest first. */
var BOT_LEVELS = [
	easyBot,
	normalBot,
	hardBot
];
var DEFAULT_BOT = normalBot;
/** Every bot, by id: what a series setup's opponent names (ADR 0022). */
var BOTS = new Map([...BOT_LEVELS, randomBot].map((bot) => [bot.id, bot]));
/**
* The bots of each older ruleset that still replays here (`SAME_FIGHTS_AS`, ADR 0073), by ruleset
* and id: a bot-only change keeps the old bots here, reading the map as they did, so their series
* still verify. Empty since ruleset 21 changed fights (ADR 0074); ruleset 19's went with it.
*/
var KEPT_BOTS = /* @__PURE__ */ new Map();
/** The bot named `id` as it played under `ruleset`, if any. */
function botNamed(id, ruleset = 27) {
	return (KEPT_BOTS.get(ruleset) ?? BOTS).get(id);
}
/** The bot an opponent names under a ruleset, or the default level for a player or unknown id. */
function botFor(opponent, ruleset = 27) {
	return (opponent.kind === "bot" ? botNamed(opponent.bot, ruleset) : void 0) ?? DEFAULT_BOT;
}
/**
* What side B may know before its due pick: the shown ball only when it answers. In a Showdown's
* round 1 the player's opener is recorded first, but the view leaves it out.
*/
function botViewOf(state) {
	if (awaitingPick(state) !== "b") return void 0;
	const format = formatOf(state.setup);
	const round = state.rounds.length;
	const score = scoreOf(state);
	const base = {
		format,
		seed: botSeedOf(state.setup),
		round,
		own: remainingOf(state, "b"),
		opponent: remainingOf(state, "a"),
		wins: score.b,
		losses: score.a,
		...state.setup.bestOf === void 0 ? {} : { bestOf: state.setup.bestOf }
	};
	if (format === "showdown" && round === 0) return {
		...base,
		role: "open"
	};
	const shown = state.picks.find((pick) => pick.round === round && pick.side === "a");
	return shown === void 0 ? {
		...base,
		role: "show"
	} : {
		...base,
		role: "answer",
		shown: shown.ball
	};
}
/** The bot's pick when side B (the bot) is due to pick, else undefined. */
function botPick(bot, state) {
	const view = botViewOf(state);
	return view === void 0 ? void 0 : bot.choose(view);
}
// src/sim/bot-draft.ts
/** Keeps the draft's draws apart from every other stream a bot draws on. */
var DRAFT_SALT = 862967;
/** How often Easy takes a ball that counters one of theirs, when it can; otherwise anything. */
var EASY_COUNTER_SHARE = .35;
/** How often Normal takes its best counter to what it sees; otherwise anything. */
var NORMAL_DRAFT_SHARE = .75;
/** How far `ball` is favoured over `against`, in round odds above even: 0 when it isn't. */
var edgeOver = (ball, against) => {
	const odds = mapOdds(ball, against);
	return odds > .5 ? odds - .5 : 0;
};
/** The mean over `opponent` of the best odds `own` has against each: how well it answers them. */
function coverage(own, opponent) {
	if (own.length === 0 || opponent.length === 0) return 0;
	let sum = 0;
	for (const against of opponent) sum += Math.max(...own.map((ball) => mapOdds(ball, against)));
	return sum / opponent.length;
}
/** What a ball is worth against what they hold: its counters, less what counters it. */
var againstTheirs = (ball, opponent) => opponent.reduce((sum, y) => sum + edgeOver(ball, y) - .5 * edgeOver(y, ball), 0);
/**
* Easy: close to random, with some sense. Now and then it takes a ball that beats one of theirs
* (EASY_COUNTER_SHARE); otherwise any ball left.
*/
function easyDraft(view) {
	const counters = view.pool.filter((ball) => view.opponent.some((y) => edgeOver(ball, y) > 0));
	if (counters.length === 0) return uniform(view.pool);
	return blend(EASY_COUNTER_SHARE, uniform(counters), uniform(view.pool));
}
/**
* Normal: counters what it sees. Its best pick by the map against their balls so far (counters,
* less exposure to them), NORMAL_DRAFT_SHARE of the time; otherwise any ball. Before they have
* picked anything, any ball.
*/
function normalDraft(view) {
	if (view.opponent.length === 0) return uniform(view.pool);
	return blend(NORMAL_DRAFT_SHARE, uniform(bestBy(view.pool, (ball) => againstTheirs(ball, view.opponent))), uniform(view.pool));
}
/**
* Hard: counters and covers its weaknesses. A ball's value is its counters to their balls (less
* exposure), the counters to its own balls it takes away from them, and how much better its
* lineup then answers the balls still in the pool. It takes the best, at random among equals.
*/
function hardDraft(view) {
	const value = (ball) => againstTheirs(ball, view.opponent) + .6 * view.own.reduce((sum, mine) => sum + edgeOver(ball, mine), 0) + .3 * (coverage([...view.own, ball], view.pool) - coverage(view.own, view.pool));
	return uniform(bestBy(view.pool, value));
}
/** Each level's draft, by bot id. The first bot (old links only) never drafts. */
var DRAFTS = /* @__PURE__ */ new Map([
	["easy", easyDraft],
	["normal", normalDraft],
	["hard", hardDraft]
]);
/** Whether the bot named `id` drafts. */
var botDrafts = (id) => DRAFTS.has(id);
/** The weights of the bot named `id` for a draft pick. Throws for a bot that never drafts. */
function draftWeights(id, view) {
	const weights = DRAFTS.get(id);
	if (weights === void 0) throw new Error(`The ${id} bot doesn't draft`);
	return weights(view);
}
/** The ball the bot named `id` takes: a seeded draw from its weights. */
function botDraftPick(id, view) {
	const salt = LEVEL_SALTS[id] ?? 0;
	return draw(draftWeights(id, view), deriveSeed([
		view.seed,
		salt,
		DRAFT_SALT,
		view.pick
	]));
}
/**
* What the bot (side B) may know at its due draft pick, or undefined when it isn't due: the seed
* is its choice stream's (`botSeedOf`).
*/
function draftViewOf(draft, roster, seed) {
	if (draftTurn(draft) !== "b") return void 0;
	return {
		seed,
		pick: draft.a.length + draft.b.length,
		own: draft.b,
		opponent: draft.a,
		pool: poolOf(draft, roster)
	};
}
/**
* Whether side B's balls are the ones the bot named `id` drafts against side A's, pick by pick, in
* a draft `first` started: what a verifier checks of a drafted series against a bot.
*/
function isBotDraft(id, first, a, b, roster, seed) {
	const steps = draftSteps(first, a, b);
	if (steps === void 0 || !botDrafts(id)) return false;
	let draft = startDraft(first, a.length);
	for (const { side, ball } of steps) {
		const view = draftViewOf(draft, roster, seed);
		if (side === "b" && (view === void 0 || botDraftPick(id, view) !== ball)) return false;
		if (!poolOf(draft, roster).includes(ball)) return false;
		draft = recordDraftPick(draft, ball, roster);
	}
	return true;
}
// src/sim/series-decode.ts
/** Every field a setup may have (SeriesSetup). */
var FIELDS = [
	"ruleset",
	"seed",
	"a",
	"b",
	"opponent",
	"format",
	"picks",
	"bestOf",
	"seeds",
	"lineup",
	"draftSize",
	"showTwo",
	"fightsPerRound"
];
var refuse = (reason) => ({
	ok: false,
	reason
});
var isRecord = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** A 32-bit unsigned integer: a seed, a ruleset, a lineup seed. */
var isUint32 = (value) => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 4294967295;
/** `value` as a list of roster ids no longer than `most`, else undefined. */
function idsOf(value, roster, most) {
	if (!Array.isArray(value) || value.length > most) return void 0;
	const ids = [];
	for (const id of value) {
		if (typeof id !== "string" || !roster.includes(id)) return void 0;
		ids.push(id);
	}
	return ids;
}
function opponentOf(value) {
	if (!isRecord(value)) return "Unknown opponent kind";
	const allowed = value["kind"] === "bot" ? [
		"kind",
		"bot",
		"lineupSeed"
	] : ["kind"];
	if (value["kind"] !== "bot" && value["kind"] !== "player") return "Unknown opponent kind";
	const extra = Object.keys(value).find((key) => !allowed.includes(key));
	if (extra !== void 0) return `Unknown opponent field "${extra}"`;
	if (value["kind"] === "player") return { kind: "player" };
	const { bot, lineupSeed } = value;
	if (typeof bot !== "string" || !BOTS.has(bot)) return `No bot "${String(bot)}"`;
	if (!isUint32(lineupSeed)) return "The lineup seed is not a 32-bit integer";
	return {
		kind: "bot",
		bot,
		lineupSeed
	};
}
/**
* A server series' seeds (ADR 0052): exactly the seeds the series uses, so a stored setup has one
* form and no rule quietly falls back to the series seed. One per round; a toss for Reveal or a
* draft (who drafts first, ADR 0095) only; a bot seed only for a bot that makes choices (any format but Blind).
*/
function seedsOf(value, length, format, opponent, drafted) {
	if (!isRecord(value)) return "The seeds are not an object";
	const extra = Object.keys(value).find((key) => ![
		"rounds",
		"toss",
		"bot"
	].includes(key));
	if (extra !== void 0) return `Unknown seeds field "${extra}"`;
	const { rounds, toss, bot } = value;
	const list = Array.isArray(rounds) && rounds.length === length ? Array.from(rounds) : [];
	if (list.length !== length || !list.every(isUint32)) return "The round seeds are not one 32-bit integer per round";
	const tossed = format === "reveal" || drafted;
	if (tossed && !isUint32(toss)) return drafted ? "A draft needs a toss seed" : "A Reveal series needs a toss seed";
	if (!tossed && toss !== void 0) return "Only a Reveal series or a draft has a toss seed";
	const chooses = opponent.kind === "bot" && format !== "blind";
	if (chooses && !isUint32(bot)) return "A bot that chooses needs a bot seed";
	if (!chooses && bot !== void 0) return "Only a bot that chooses has a bot seed";
	return {
		rounds: list,
		...isUint32(toss) ? { toss } : {},
		...isUint32(bot) ? { bot } : {}
	};
}
/**
* A setup's drafted lineups (ADR 0095): undefined for blind ones (no `lineup`, or `blind`, which
* stores as none), else a draft and its size, which it must name: a size the game plays at that
* length, larger than it. Or why not.
*/
function draftOf(raw, length) {
	const { lineup, draftSize } = raw;
	if (lineup === void 0 || lineup === "blind") return draftSize === void 0 ? void 0 : "Only a draft has a draft size";
	if (lineup !== "draft") return "Unknown way to make lineups";
	const size = asDraftSize(draftSize, length);
	return size === void 0 ? "Not a draft size the game plays" : {
		lineup,
		draftSize: size
	};
}
/**
* Ranked's round rules (ADR 0095) are in the setup's type but not played yet: only their defaults
* are accepted (and stored as none), anything else is refused rather than played as something else.
*/
function laterRulesOf(raw) {
	const { showTwo, fightsPerRound } = raw;
	if (showTwo !== void 0 && showTwo !== false) return "Show two is not played yet";
	if (fightsPerRound !== void 0 && fightsPerRound !== 1) return "More than one fight a round is not played yet";
}
/**
* The setup `raw` holds, as a fresh object with exactly its fields, or why it isn't one. The
* roster is the ids a lineup may use, in the order the bot picks from.
*/
function decodeSeriesSetup(raw, roster) {
	if (!isRecord(raw)) return refuse("The series is not an object");
	const unknown = Object.keys(raw).find((key) => !FIELDS.includes(key));
	if (unknown !== void 0) return refuse(`Unknown field "${unknown}"`);
	const { ruleset, seed, a, b, format, picks, bestOf, seeds } = raw;
	if (!isUint32(ruleset)) return refuse("The ruleset is not a 32-bit unsigned integer");
	if (!isUint32(seed)) return refuse("The seed is not a 32-bit unsigned integer");
	const length = bestOf === void 0 ? 3 : asBestOf(bestOf);
	if (length === void 0) return refuse("The series is not Best of 3 or Best of 5");
	const drafting = draftOf(raw, length);
	if (typeof drafting === "string") return refuse(drafting);
	const later = laterRulesOf(raw);
	if (later !== void 0) return refuse(later);
	const size = drafting?.draftSize ?? length;
	const lineupA = idsOf(a, roster, size);
	const lineupB = idsOf(b, roster, size);
	if (lineupA === void 0 || lineupB === void 0 || !isValidLineup(lineupA, roster, size) || !isValidLineup(lineupB, roster, size)) return refuse(`A lineup is not ${String(size)} different balls from the roster`);
	if (drafting !== void 0 && lineupA.some((id) => lineupB.includes(id))) return refuse("A drafted ball is in both lineups");
	const opponent = opponentOf(raw["opponent"]);
	if (typeof opponent === "string") return refuse(opponent);
	const named = FORMATS.find((name) => name === format);
	if (format !== void 0 && named === void 0) return refuse("Unknown format");
	if (drafting !== void 0 && (named ?? "blind") === "blind") return refuse("A draft plays Reveal or Showdown");
	const most = 2 * Math.min(length, size - 1);
	if (Array.isArray(picks) && picks.length > most) return refuse("More picks than any series makes");
	const made = picks === void 0 ? void 0 : idsOf(picks, roster, most);
	if (picks !== void 0 && made === void 0) return refuse("The picks are not balls from the roster");
	const own = seeds === void 0 ? void 0 : seedsOf(seeds, length, named ?? "blind", opponent, drafting !== void 0);
	if (typeof own === "string") return refuse(own);
	return {
		ok: true,
		setup: {
			ruleset,
			seed,
			a: lineupA,
			b: lineupB,
			opponent,
			...named === void 0 || named === "blind" ? {} : { format: named },
			...made === void 0 || made.length === 0 ? {} : { picks: made },
			...length === 3 ? {} : { bestOf: length },
			...drafting ?? {},
			...own === void 0 ? {} : { seeds: own }
		}
	};
}
/** `decodeSeriesSetup` over JSON text, refusing text that isn't JSON. */
function parseSeriesSetup(json, roster) {
	let raw;
	try {
		raw = JSON.parse(json);
	} catch {
		return refuse("The series is not valid JSON");
	}
	return decodeSeriesSetup(raw, roster);
}
// src/sim/vec2.ts
function vec2(x, y) {
	return {
		x,
		y
	};
}
function scale(v, factor) {
	return {
		x: v.x * factor,
		y: v.y * factor
	};
}
/** Returns `v + direction * distance`. */
function addScaled(v, direction, distance) {
	return {
		x: v.x + direction.x * distance,
		y: v.y + direction.y * distance
	};
}
/** `value` kept within `min` and `max` (the one clamp of the sim; exact, no rounding). */
function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}
// src/sim/abilities/split.ts
/** True when `ball` has split or was split off another: it never splits again (once per ball). */
function hasSplit(ball) {
	return ball.side !== void 0;
}
var inside = (position, radius, arenaSize) => ({
	x: clamp(position.x, radius, arenaSize - radius),
	y: clamp(position.y, radius, arenaSize - radius)
});
/**
* `owner` split in two (no trig, ADR 0001): both halves step sideways from its heading, half the
* spread each, and turn 45 degrees from it, one each way. The new ball is a copy (statuses too) on
* the owner's side, appended after every other ball, with id `<side>~<n>`.
*/
function splitBall(owner, request, balls, arenaSize, tick) {
	if (![
		request.keepHealth,
		request.splitHealth,
		request.spread
	].every(Number.isFinite) || request.keepHealth < 1 || request.splitHealth < 1) throw new Error(`"${owner.id}" tried an invalid split`);
	const { x: vx, y: vy } = owner.velocity;
	const speed = Math.sqrt(vx * vx + vy * vy);
	const ux = speed > 0 ? vx / speed : 1;
	const uy = speed > 0 ? vy / speed : 0;
	const px = -uy;
	const py = ux;
	const half = request.spread / 2;
	const diagonal = speed / Math.sqrt(2);
	const side = sideOf(owner);
	const count = balls.filter((ball) => sideOf(ball) === side).length;
	const position = inside({
		x: owner.position.x + px * half,
		y: owner.position.y + py * half
	}, owner.radius, arenaSize);
	const newPosition = inside({
		x: owner.position.x - px * half,
		y: owner.position.y - py * half
	}, owner.radius, arenaSize);
	const added = {
		...owner,
		id: `${side}~${String(count)}`,
		side,
		position: newPosition,
		velocity: {
			x: (ux - px) * diagonal,
			y: (uy - py) * diagonal
		},
		health: Math.round(request.splitHealth),
		abilityState: request.state
	};
	return {
		owner: {
			...owner,
			side,
			position,
			velocity: {
				x: (ux + px) * diagonal,
				y: (uy + py) * diagonal
			},
			health: Math.round(request.keepHealth)
		},
		added,
		event: {
			type: "split",
			tick,
			ballId: owner.id,
			newBallId: added.id,
			position,
			newPosition
		}
	};
}
// src/sim/minions/spawn.ts
/** Gap between the owner's edge and a new minion's edge, so it never starts inside it. */
var SPAWN_GAP$1 = 1;
function assertValid$2(owner, request) {
	const { velocity, radius, damage, lifetimeTicks, maxAlive } = request;
	const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
	if (!(Number.isFinite(speed) && speed > 0 && Number.isFinite(radius) && radius > 0 && Number.isFinite(damage) && damage >= 0 && Number.isInteger(lifetimeTicks) && lifetimeTicks > 0 && Number.isInteger(maxAlive) && maxAlive > 0)) throw new Error(`An ability of "${owner.id}" tried to summon an invalid minion`);
	return speed;
}
/**
* A minion just outside `owner`'s edge, heading along the requested velocity (ADR 0026), or
* nothing when the owner already has `maxAlive` minions or that point is outside the arena (a
* summon into an adjacent wall). Nothing is summoned and no id is used in either case.
*/
function spawnMinion(owner, request, existing, id, arenaSize, tick) {
	const speed = assertValid$2(owner, request);
	if (existing.filter((minion) => minion.ownerId === owner.id).length >= request.maxAlive) return void 0;
	const { velocity, radius } = request;
	const offset = (owner.radius + radius + SPAWN_GAP$1) / speed;
	const position = {
		x: owner.position.x + velocity.x * offset,
		y: owner.position.y + velocity.y * offset
	};
	const max = arenaSize - radius;
	if (!(position.x >= radius && position.x <= max && position.y >= radius && position.y <= max)) return void 0;
	return {
		minion: {
			id,
			ownerId: owner.id,
			position,
			velocity,
			radius,
			damage: request.damage,
			ticksLeft: request.lifetimeTicks
		},
		event: {
			type: "minionSpawned",
			tick,
			minionId: id,
			ownerId: owner.id,
			position,
			velocity
		}
	};
}
// src/sim/projectiles/spawn.ts
/** Gap between the owner's edge and a new projectile's edge, so it never starts touching it. */
var SPAWN_GAP = 1;
function assertValid$1(owner, request) {
	const { velocity, radius, damage, lifetimeTicks } = request;
	const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
	if (!(Number.isFinite(speed) && speed > 0 && Number.isFinite(radius) && radius > 0 && Number.isFinite(damage) && Number.isInteger(lifetimeTicks) && lifetimeTicks > 0 && (request.returnAfterTicks === void 0 || Number.isInteger(request.returnAfterTicks) && request.returnAfterTicks >= 1))) throw new Error(`An ability of "${owner.id}" tried to spawn an invalid projectile`);
	return speed;
}
/**
* Creates a projectile just outside `owner`'s edge, heading along the requested velocity. If that
* point is outside the arena (e.g. fired into an adjacent wall), no projectile is created, but it
* still gets `id` and reports projectileFired then projectileExpired('wall'), so every fired
* projectile has a matching end.
*/
function spawnProjectile(owner, request, id, arenaSize, tick) {
	const speed = assertValid$1(owner, request);
	const { velocity, radius } = request;
	const offset = (owner.radius + radius + SPAWN_GAP) / speed;
	const position = {
		x: owner.position.x + velocity.x * offset,
		y: owner.position.y + velocity.y * offset
	};
	const fired = {
		type: "projectileFired",
		tick,
		projectileId: id,
		ownerId: owner.id,
		position,
		velocity
	};
	const max = arenaSize - radius;
	if (!(position.x >= radius && position.x <= max && position.y >= radius && position.y <= max)) return {
		projectile: void 0,
		events: [fired, {
			type: "projectileExpired",
			tick,
			projectileId: id,
			ownerId: owner.id,
			reason: "wall"
		}]
	};
	return {
		projectile: {
			id,
			ownerId: owner.id,
			position,
			velocity,
			radius,
			damage: request.damage,
			ticksLeft: request.lifetimeTicks,
			...request.returnAfterTicks === void 0 ? {} : { returning: {
				turnTick: tick + request.returnAfterTicks,
				back: false,
				hitIds: []
			} }
		},
		events: [fired]
	};
}
// src/sim/trick.ts
/**
* The balls after `targetId` turns `attackerId`'s hit, and the event, or undefined when it doesn't
* (no `turnHitOf`, not charged, a dead or allied attacker). The turning ball takes its new ability
* state and the two change places; the caller then lands the hit on the attacker.
*/
function turnHit(balls, targetId, attackerId, hit, definitions, arenaSize) {
	const target = balls.find((ball) => ball.id === targetId);
	const attacker = balls.find((ball) => ball.id === attackerId);
	if (target === void 0 || attacker === void 0 || hit.amount <= 0) return void 0;
	if (attacker.health <= 0 || target.health <= 0 || sideOf(attacker) === sideOf(target)) return;
	const state = getDefinition(definitions, target.definitionId).turnHitOf?.(target, hit);
	if (state === void 0) return void 0;
	const size = Number.isFinite(arenaSize) ? arenaSize : ARENA_SIZE;
	const [moved, swapped] = swapPlaces({
		...target,
		abilityState: state
	}, attacker, size);
	return {
		balls: balls.map((ball) => ball.id === targetId ? moved : ball.id === attackerId ? swapped : ball),
		event: {
			type: "hitTurned",
			tick: hit.tick,
			ballId: targetId,
			attackerId,
			via: hit.via,
			from: target.position,
			to: attacker.position
		}
	};
}
/** The two balls after they change places, each keeping its own velocity, kept inside the arena by its own radius. */
function swapPlaces(self, other, arenaSize) {
	const inside = (p, r) => ({
		x: Math.min(arenaSize - r, Math.max(r, p.x)),
		y: Math.min(arenaSize - r, Math.max(r, p.y))
	});
	return [{
		...self,
		position: inside(other.position, self.radius)
	}, {
		...other,
		position: inside(self.position, other.radius)
	}];
}
// src/sim/zones/spawn.ts
function assertValid(owner, request, arenaSize) {
	const { position, radius, damage, delayTicks } = request;
	if (!(Number.isFinite(position.x) && Number.isFinite(position.y) && Number.isFinite(radius) && radius > 0 && radius * 2 <= arenaSize && Number.isFinite(damage) && damage >= 0 && Number.isInteger(delayTicks) && delayTicks >= 1 && (request.status === void 0 || Number.isInteger(request.status.durationTicks) && request.status.durationTicks >= 1) && (request.linger === void 0 || Number.isInteger(request.linger.ticks) && request.linger.ticks >= 1 && Number.isInteger(request.linger.pulseEveryTicks) && request.linger.pulseEveryTicks >= 1) && (request.trigger === void 0 || request.linger === void 0 && Number.isFinite(request.trigger.radius) && request.trigger.radius > 0 && request.trigger.radius <= radius && Number.isInteger(request.trigger.armTicks) && request.trigger.armTicks >= 1))) throw new Error(`An ability of "${owner.id}" tried to spawn an invalid zone`);
}
/**
* Creates a zone for `owner` that strikes `delayTicks` after `tick`, and keeps pulsing until
* `linger.ticks` after that when it lingers (ADR 0034). Its centre is clamped on each axis to
* [radius, arenaSize - radius], so the whole circle is inside the arena (ADR 0006).
*/
function spawnZone(owner, request, id, arenaSize, tick) {
	assertValid(owner, request, arenaSize);
	const { radius } = request;
	const max = arenaSize - radius;
	const zone = {
		id,
		ownerId: owner.id,
		position: {
			x: clamp(request.position.x, radius, max),
			y: clamp(request.position.y, radius, max)
		},
		radius,
		damage: request.damage,
		spawnTick: tick,
		strikeTick: tick + request.delayTicks,
		...request.status === void 0 ? {} : { status: request.status },
		...request.linger === void 0 ? {} : {
			endTick: tick + request.delayTicks + request.linger.ticks,
			pulseEveryTicks: request.linger.pulseEveryTicks
		},
		...request.trigger === void 0 ? {} : { trigger: {
			radius: request.trigger.radius,
			armTick: tick + request.trigger.armTicks
		} }
	};
	return {
		zone,
		event: {
			type: "zoneSpawned",
			tick,
			zoneId: id,
			ownerId: owner.id,
			position: zone.position,
			radius,
			strikeTick: zone.strikeTick
		}
	};
}
// src/sim/abilities/rewind.ts
/**
* `ball` put back at `request`: its position (kept inside the arena), velocity and health (a whole
* number from 1 to `maxHealth`). Statuses, projectiles and zones are not rewound. Throws for a
* non-finite value, which only a bug can produce.
*/
function rewindBall(ball, request, maxHealth, arenaSize, tick) {
	const { position, velocity, health } = request;
	if (![
		position.x,
		position.y,
		velocity.x,
		velocity.y,
		health
	].every(Number.isFinite)) throw new Error(`"${ball.id}" tried to rewind to a non-finite state`);
	const max = arenaSize - ball.radius;
	const to = {
		x: clamp(position.x, ball.radius, max),
		y: clamp(position.y, ball.radius, max)
	};
	const healthAfter = clamp(Math.round(health), 1, maxHealth);
	return {
		ball: {
			...ball,
			position: to,
			velocity,
			health: healthAfter
		},
		event: {
			type: "rewound",
			tick,
			ballId: ball.id,
			from: ball.position,
			to,
			healthBefore: ball.health,
			healthAfter
		}
	};
}
// src/sim/abilities/apply-actions.ts
/** A scene of just these balls, with nothing in flight: for applying one-off actions. */
function sceneOf(balls) {
	return {
		balls,
		projectiles: [],
		nextProjectileId: 0,
		zones: [],
		nextZoneId: 0,
		minions: [],
		nextMinionId: 0
	};
}
function assertFinite(velocity, ownerId) {
	if (!Number.isFinite(velocity.x) || !Number.isFinite(velocity.y)) throw new Error(`An ability of "${ownerId}" produced a non-finite velocity`);
	return velocity;
}
/**
* Applies one hook's actions, in the order returned, on behalf of `ownerId`. Pure: returns the
* changed scene and the events the actions produced. Actions on a defeated target or from a
* defeated owner do nothing (a heal never revives); an unknown target id throws because only a
* bug can produce one.
*/
function applyActions(scene, ownerId, actions, definitions, tick, arenaSize, via) {
	const next = [...scene.balls];
	const projectiles = [...scene.projectiles];
	let { nextProjectileId } = scene;
	const zones = [...scene.zones];
	let { nextZoneId } = scene;
	const minions = [...scene.minions];
	let { nextMinionId } = scene;
	const events = [];
	const indexOf = (id) => {
		const index = next.findIndex((ball) => ball.id === id);
		if (index === -1) throw new Error(`An ability of "${ownerId}" targeted unknown ball "${id}"`);
		return index;
	};
	const update = (id, change) => {
		const index = indexOf(id);
		const ball = next[index];
		if (ball === void 0 || !isAlive(ball)) return;
		const changed = change(ball);
		if (changed !== void 0) next[index] = changed;
	};
	for (const action of actions) switch (action.kind) {
		case "damage": {
			const requested = Math.max(0, action.amount);
			const hitVia = via ?? "onTick";
			const turned = action.unblockable === true ? void 0 : turnHit(next, action.targetId, ownerId, {
				tick,
				via: hitVia,
				amount: requested
			}, definitions, arenaSize);
			if (turned !== void 0) {
				next.splice(0, next.length, ...turned.balls);
				events.push(turned.event);
			}
			const targetId = turned === void 0 ? action.targetId : ownerId;
			const sourceId = turned === void 0 ? ownerId : action.targetId;
			update(targetId, (target) => {
				const defended = action.unblockable === true ? {
					rest: requested,
					event: void 0,
					raised: 0
				} : defendHit(target, sourceId, requested, definitions, tick, hitVia);
				if (defended.event !== void 0) events.push(defended.event);
				const amount = Math.min(target.health, defended.rest);
				if (amount <= 0) return void 0;
				const healthAfter = target.health - amount;
				events.push({
					type: "damage",
					tick,
					targetId: target.id,
					sourceId,
					cause: "ability",
					amount,
					healthAfter,
					multiplier: 1,
					survivedLethal: false,
					...via === void 0 ? {} : { via },
					...defended.event === void 0 ? {} : { reduced: defended.event.reduced },
					...defended.raised > 0 ? { raised: defended.raised } : {}
				});
				return {
					...target,
					health: healthAfter
				};
			});
			break;
		}
		case "heal":
			update(action.targetId, (target) => {
				const { maxHealth } = getDefinition(definitions, target.definitionId);
				const requested = Math.max(0, action.amount);
				const amount = Math.min(maxHealth, target.health + requested) - target.health;
				if (amount <= 0) return void 0;
				const healthAfter = target.health + amount;
				events.push({
					type: "healed",
					tick,
					ballId: target.id,
					sourceId: ownerId,
					amount,
					healthAfter
				});
				return {
					...target,
					health: healthAfter
				};
			});
			break;
		case "setVelocity":
			update(ownerId, (self) => ({
				...self,
				velocity: assertFinite(action.velocity, ownerId)
			}));
			break;
		case "steer":
			assertSteerShare(action.share, ownerId);
			update(action.targetId, (target) => ({
				...target,
				velocity: steerToward(target.position, target.velocity, assertFinite(action.toward, ownerId), action.share)
			}));
			break;
		case "setAbilityState":
			update(ownerId, (self) => ({
				...self,
				abilityState: action.state
			}));
			break;
		case "spawnProjectile":
			update(ownerId, (self) => {
				const id = `projectile-${nextProjectileId}`;
				nextProjectileId++;
				const spawned = spawnProjectile(self, action, id, arenaSize, tick);
				if (spawned.projectile !== void 0) projectiles.push(spawned.projectile);
				events.push(...spawned.events);
			});
			break;
		case "spawnZone":
			update(ownerId, (self) => {
				const spawned = spawnZone(self, action, `zone-${nextZoneId}`, arenaSize, tick);
				nextZoneId++;
				zones.push(spawned.zone);
				events.push(spawned.event);
			});
			break;
		case "spawnMinion":
			update(ownerId, (self) => {
				const spawned = spawnMinion(self, action, minions, `minion-${nextMinionId}`, arenaSize, tick);
				if (spawned === void 0) return void 0;
				nextMinionId++;
				minions.push(spawned.minion);
				events.push(spawned.event);
			});
			break;
		case "applyStatus":
			update(action.targetId, (target) => {
				assertStatusDuration(action.status, action.durationTicks, ownerId);
				const keeps = getDefinition(definitions, target.definitionId).statusResistance;
				const durationTicks = resistedDuration(action.durationTicks, keeps?.[action.status]);
				if (durationTicks === 0) return void 0;
				const applied = withStatus(target, {
					kind: action.status,
					durationTicks
				}, ownerId, tick);
				events.push(applied.event);
				return applied.ball;
			});
			break;
		case "rewind": {
			const index = indexOf(ownerId);
			const self = next[index];
			if (self === void 0) break;
			const { maxHealth } = getDefinition(definitions, self.definitionId);
			const rewound = rewindBall(self, action, maxHealth, arenaSize, tick);
			next[index] = rewound.ball;
			events.push(rewound.event);
			break;
		}
		case "split": {
			const index = indexOf(ownerId);
			const self = next[index];
			if (self === void 0 || !isAlive(self) || hasSplit(self)) break;
			const split = splitBall(self, action, next, arenaSize, tick);
			next[index] = split.owner;
			next.push(split.added);
			events.push(split.event);
			break;
		}
		default: throw new Error(`Unhandled ability action ${JSON.stringify(action)}`);
	}
	return {
		balls: next,
		projectiles,
		nextProjectileId,
		zones,
		nextZoneId,
		minions,
		nextMinionId,
		events
	};
}
/**
* Ability damage from `ownerId` to one ball, through the same path as the `damage` action. Used
* by projectile hits, zone strikes, minions and poison, each naming itself as `via`. `damage` is
* the event, or undefined if nothing was removed (the target was already defeated, the amount was
* 0, or a defence took it all). `events` is what the hit produced: its damage event, and the
* `hitReduced` of a defence that took any of it (ADR 0045).
*/
function dealAbilityDamage(balls, ownerId, targetId, amount, definitions, tick, via) {
	const result = applyActions(sceneOf(balls), ownerId, [{
		kind: "damage",
		targetId,
		amount
	}], definitions, tick, Infinity, via);
	const damage = result.events.find((event) => event.type === "damage");
	return {
		balls: result.balls,
		damage,
		events: result.events
	};
}
// src/sim/abilities/run-hooks.ts
var HOOK_CODES = {
	onTick: 1,
	onWallHit: 2,
	onHitBall: 3,
	onDamageDealt: 4,
	onDamageTaken: 5,
	onKnockedOut: 6
};
/**
* Runs one hook phase: every invocation sees the same snapshot of the world (collect), then all
* returned actions are applied in invocation order, each hook's actions in the order returned
* (apply). Hooks only run for balls alive at the start of the phase. Each hook call that returned
* actions emits `abilityTriggered` just before the events its actions produced.
*/
function runPhase(world, invocations, definitions) {
	const snapshot = world.balls;
	const collected = [];
	const callCounts = /* @__PURE__ */ new Map();
	const isPhased$1 = (ball) => isPhased(ball, getDefinition(definitions, ball.definitionId));
	const maxHealthOf = (ball) => getDefinition(definitions, ball.definitionId).maxHealth;
	const aimPointOf = (ball) => getDefinition(definitions, ball.definitionId).decoyOf?.(ball, world.arena.size) ?? ball.position;
	for (const invocation of invocations) {
		const ballIndex = snapshot.findIndex((ball) => ball.id === invocation.ballId);
		const self = snapshot[ballIndex];
		if (self === void 0 || !isAlive(self) && invocation.hook !== "onKnockedOut") continue;
		const definition = getDefinition(definitions, self.definitionId);
		const call = callCounts.get(self.id) ?? 0;
		callCounts.set(self.id, call + 1);
		const base = {
			world,
			self,
			stats: definition,
			random: createStream(deriveSeed([
				world.rngState,
				world.tick,
				ballIndex,
				HOOK_CODES[invocation.hook],
				call
			])),
			isPhased: isPhased$1,
			maxHealthOf,
			aimPointOf
		};
		const actions = invocation.call(definition, base, snapshot);
		if (actions !== void 0 && actions.length > 0) collected.push({
			ballId: invocation.ballId,
			hook: invocation.hook,
			actions
		});
	}
	let scene = {
		balls: snapshot,
		projectiles: world.projectiles,
		nextProjectileId: world.nextProjectileId,
		zones: world.zones,
		nextZoneId: world.nextZoneId,
		minions: world.minions,
		nextMinionId: world.nextMinionId
	};
	const events = [];
	for (const { ballId, hook, actions } of collected) {
		events.push({
			type: "abilityTriggered",
			tick: world.tick,
			ballId,
			hook
		});
		const result = applyActions(scene, ballId, actions, definitions, world.tick, world.arena.size, hook);
		scene = result;
		events.push(...result.events);
	}
	return {
		balls: scene.balls,
		projectiles: scene.projectiles,
		nextProjectileId: scene.nextProjectileId,
		zones: scene.zones,
		nextZoneId: scene.nextZoneId,
		minions: scene.minions,
		nextMinionId: scene.nextMinionId,
		events
	};
}
function tickInvocations(balls) {
	return balls.map((ball) => ({
		ballId: ball.id,
		hook: "onTick",
		call: (definition, base) => definition.hooks.onTick?.(base)
	}));
}
function wallHitInvocations(bounces) {
	return [...bounces].filter(([, count]) => count > 0).map(([ballId, count]) => ({
		ballId,
		hook: "onWallHit",
		call: (definition, base) => definition.hooks.onWallHit?.({
			...base,
			bounces: count
		})
	}));
}
/**
* Both balls of each new contact, in contact order. A pass through a phased ball (ADR 0026) is no
* hit for the other ball, so only the phased ball's own hook runs: on-touch effects (slow, poison,
* a Speedster's cash-in) need contact.
*/
function hitBallInvocations(newContacts, isPhasedId = () => false) {
	return newContacts.flatMap(({ ballIds: [idA, idB], phased }) => [[idA, idB], [idB, idA]].filter(([ballId]) => !phased || isPhasedId(ballId)).map(([ballId, otherId]) => ({
		ballId,
		hook: "onHitBall",
		call: (definition, base, snapshot) => {
			const other = snapshot.find((ball) => ball.id === otherId);
			return other === void 0 ? void 0 : definition.hooks.onHitBall?.({
				...base,
				other
			});
		}
	})));
}
/** One call per damage event, for the ball that dealt it. */
function damageDealtInvocations(damage) {
	return damage.filter((event) => event.amount > 0).map((event) => ({
		ballId: event.sourceId,
		hook: "onDamageDealt",
		call: (definition, base, snapshot) => {
			const target = snapshot.find((ball) => ball.id === event.targetId);
			return target === void 0 ? void 0 : definition.hooks.onDamageDealt?.({
				...base,
				target,
				amount: event.amount,
				cause: event.cause
			});
		}
	}));
}
/** One call per damage event, for the ball that took it (ADR 0012). */
function damageTakenInvocations(damage) {
	return damage.filter((event) => event.amount > 0).map((event) => ({
		ballId: event.targetId,
		hook: "onDamageTaken",
		call: (definition, base, snapshot) => {
			const attacker = snapshot.find((ball) => ball.id === event.sourceId);
			return attacker === void 0 ? void 0 : definition.hooks.onDamageTaken?.({
				...base,
				attacker,
				amount: event.amount,
				cause: event.cause,
				reduced: event.reduced ?? 0,
				via: event.cause === "contact" ? "contact" : event.via ?? "onTick"
			});
		}
	}));
}
/**
* One call for each ball that was alive at the start of the tick and is at 0 health now, before it
* is defeated (ADR 0034).
*/
function knockedOutInvocations(before, now) {
	const down = new Set(now.filter((ball) => !isAlive(ball)).map((ball) => ball.id));
	return before.filter((ball) => isAlive(ball) && down.has(ball.id)).map((ball) => ({
		ballId: ball.id,
		hook: "onKnockedOut",
		call: (definition, base) => definition.hooks.onKnockedOut?.(base)
	}));
}
// src/sim/collision.ts
/** Used when two centres coincide exactly and there is no direction to separate along. */
var FALLBACK_NORMAL = {
	x: 1,
	y: 0
};
/**
* Extra distance added when separating, in world units. Far below anything visible, but enough
* that rounding can never leave two balls overlapping by a hair and colliding again next tick.
*/
var SEPARATION_MARGIN = 1e-9;
/** Wall-blocked separations try again from the new positions, at most this many times. */
var MAX_SEPARATION_PASSES = 4;
/** Mass is proportional to area, so bigger balls shove smaller ones around. */
function massOf(ball) {
	return ball.radius * ball.radius;
}
function clampToArena(position, radius, arenaSize) {
	const max = arenaSize - radius;
	return vec2(Math.min(max, Math.max(radius, position.x)), Math.min(max, Math.max(radius, position.y)));
}
function overlaps$1(a, b, minDistance) {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	return dx * dx + dy * dy < minDistance * minDistance;
}
/** Unit vector from `from` to `to`, or the fallback if they coincide. */
function directionBetween(from, to) {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const length = Math.sqrt(dx * dx + dy * dy);
	return length === 0 ? FALLBACK_NORMAL : vec2(dx / length, dy / length);
}
/**
* Pushes two overlapping balls apart along the normal, each moving in proportion to the other's
* mass. A ball against a wall cannot take its share, so if they still overlap after clamping to
* the arena, the free ball is moved to just touch the blocked one.
*/
function separate(a, b, normal, penetration, arenaSize) {
	const inverseA = 1 / massOf(a);
	const shareA = inverseA / (inverseA + 1 / massOf(b));
	const minDistance = a.radius + b.radius;
	const push = penetration + SEPARATION_MARGIN;
	let positionA = clampToArena(addScaled(a.position, normal, -push * shareA), a.radius, arenaSize);
	let positionB = clampToArena(addScaled(b.position, normal, push * (1 - shareA)), b.radius, arenaSize);
	const touching = minDistance + SEPARATION_MARGIN;
	for (let pass = 0; pass < MAX_SEPARATION_PASSES; pass++) {
		if (!overlaps$1(positionA, positionB, minDistance)) break;
		const direction = directionBetween(positionA, positionB);
		positionB = clampToArena(addScaled(positionA, direction, touching), b.radius, arenaSize);
		if (!overlaps$1(positionA, positionB, minDistance)) break;
		positionA = clampToArena(addScaled(positionB, direction, -touching), a.radius, arenaSize);
	}
	return [positionA, positionB];
}
/**
* Detects and resolves a collision between two balls. Returns undefined if they do not overlap.
* Otherwise separates them and, if they are approaching, applies an elastic impulse that
* conserves momentum and kinetic energy. Uses only + - * / and Math.sqrt (ADR 0001).
*/
function resolvePair(a, b, arenaSize) {
	const minDistance = a.radius + b.radius;
	if (!overlaps$1(a.position, b.position, minDistance)) return;
	const normal = directionBetween(a.position, b.position);
	const dx = b.position.x - a.position.x;
	const dy = b.position.y - a.position.y;
	const [positionA, positionB] = separate(a, b, normal, minDistance - Math.sqrt(dx * dx + dy * dy), arenaSize);
	const inverseA = 1 / massOf(a);
	const inverseB = 1 / massOf(b);
	const approachA = a.velocity.x * normal.x + a.velocity.y * normal.y;
	const approachB = -(b.velocity.x * normal.x + b.velocity.y * normal.y);
	const closingSpeed = -(approachA + approachB);
	const speedA = Math.sqrt(a.velocity.x * a.velocity.x + a.velocity.y * a.velocity.y);
	const speedB = Math.sqrt(b.velocity.x * b.velocity.x + b.velocity.y * b.velocity.y);
	const impulse = closingSpeed < 0 ? -2 * closingSpeed / (inverseA + inverseB) : 0;
	return {
		a: {
			...a,
			position: positionA,
			velocity: addScaled(a.velocity, normal, -impulse * inverseA)
		},
		b: {
			...b,
			position: positionB,
			velocity: addScaled(b.velocity, normal, impulse * inverseB)
		},
		contact: {
			point: addScaled(positionA, normal, a.radius),
			normal,
			impulse,
			approachSpeeds: [approachA, approachB],
			directness: [speedA === 0 ? 0 : approachA / speedA, speedB === 0 ? 0 : approachB / speedB]
		}
	};
}
/**
* The contact of two overlapping balls that pass through each other (ADR 0026): reported like a
* collision, but nothing moves and no impulse is exchanged.
*/
function passThrough(a, b) {
	const normal = directionBetween(a.position, b.position);
	const approachA = a.velocity.x * normal.x + a.velocity.y * normal.y;
	const approachB = -(b.velocity.x * normal.x + b.velocity.y * normal.y);
	const speedA = Math.sqrt(a.velocity.x * a.velocity.x + a.velocity.y * a.velocity.y);
	const speedB = Math.sqrt(b.velocity.x * b.velocity.x + b.velocity.y * b.velocity.y);
	return {
		point: addScaled(a.position, normal, a.radius),
		normal,
		impulse: 0,
		approachSpeeds: [approachA, approachB],
		directness: [speedA === 0 ? 0 : approachA / speedA, speedB === 0 ? 0 : approachB / speedB]
	};
}
/**
* Resolves every overlapping pair once, in array order (i < j) so the result is deterministic.
* Balls for which `isActive` is false are skipped entirely. A pair for which `passesThrough` is
* true overlaps without being separated or bounced, and is reported with `phased` (ADR 0026).
*/
function resolveCollisions(balls, arenaSize, isActive, passesThrough = () => false) {
	const next = [...balls];
	const contacts = [];
	for (let i = 0; i < next.length; i++) for (let j = i + 1; j < next.length; j++) {
		const a = next[i];
		const b = next[j];
		if (a === void 0 || b === void 0 || !isActive(a) || !isActive(b)) continue;
		if (sideOf(a) === sideOf(b)) continue;
		if (passesThrough(a, b)) {
			if (overlaps$1(a.position, b.position, a.radius + b.radius)) contacts.push({
				ballIds: [a.id, b.id],
				...passThrough(a, b),
				phased: true
			});
			continue;
		}
		const resolution = resolvePair(a, b, arenaSize);
		if (resolution === void 0) continue;
		next[i] = resolution.a;
		next[j] = resolution.b;
		contacts.push({
			ballIds: [a.id, b.id],
			...resolution.contact,
			phased: false
		});
	}
	return {
		balls: next,
		contacts
	};
}
// src/sim/cruise.ts
/**
* The speed a ball travels at in its current ability state: its definition's `cruiseSpeed` if it
* declares one, otherwise its definition speed, reduced while it is slowed (ADR 0012) and again
* while it is held (ADR 0075). Throws for a
* non-finite or non-positive speed, which only a bug can produce.
*/
function cruiseSpeedOf(ball, definition) {
	const own = definition.cruiseSpeed?.(ball.abilityState, definition) ?? definition.speed;
	const slowed = hasStatus(ball, "slowed") ? slowedSpeed(own) : own;
	const speed = hasStatus(ball, "held") ? slowed * HELD_SHARE : slowed;
	if (!Number.isFinite(speed) || speed <= 0) throw new Error(`Ball "${ball.id}" has an invalid cruise speed (${String(speed)})`);
	return speed;
}
/**
* Rescales every live ball's velocity to its cruise speed, keeping its direction (ADR 0008).
* Collisions change where a ball is heading, never how fast it goes. A ball with zero velocity has
* no direction and is left as it is; defeated balls are left alone. Pure: returns new states only
* for balls whose velocity changed.
*/
function applyCruiseSpeed(balls, definitions) {
	return balls.map((ball) => {
		if (!isAlive(ball)) return ball;
		const { x, y } = ball.velocity;
		const current = Math.sqrt(x * x + y * y);
		if (current === 0) return ball;
		const target = cruiseSpeedOf(ball, getDefinition(definitions, ball.definitionId));
		if (current === target) return ball;
		return {
			...ball,
			velocity: scale(ball.velocity, target / current)
		};
	});
}
// src/sim/size.ts
/**
* Sets every live ball that declares `radiusOf` to its radius for `tick`, and moves it back inside
* the arena if it grew into a wall (ADR 0034). An overlap with another ball is left to the next
* tick's collision pass, which separates it like any other. Throws for a radius that isn't a
* positive number fitting the arena, which only a bug can produce. Pure: returns new states only
* for balls whose size changed.
*/
function applySize(balls, definitions, tick, arenaSize) {
	return balls.map((ball) => {
		if (!isAlive(ball)) return ball;
		const radiusOf = getDefinition(definitions, ball.definitionId).radiusOf;
		if (radiusOf === void 0) return ball;
		const radius = radiusOf(ball, tick);
		if (!Number.isFinite(radius) || radius <= 0 || radius * 2 > arenaSize) throw new Error(`Ball "${ball.id}" has an invalid radius (${String(radius)})`);
		if (radius === ball.radius) return ball;
		const max = arenaSize - radius;
		const { x, y } = ball.position;
		return {
			...ball,
			radius,
			position: {
				x: clamp(x, radius, max),
				y: clamp(y, radius, max)
			}
		};
	});
}
// src/sim/match.ts
var RUNNING = { status: "running" };
function sidesOf(balls) {
	const sides = /* @__PURE__ */ new Map();
	for (const ball of balls) {
		const side = sideOf(ball);
		const members = sides.get(side);
		if (members === void 0) sides.set(side, [ball]);
		else members.push(ball);
	}
	return [...sides].map(([id, members]) => ({
		id,
		balls: members
	}));
}
/**
* The side with the highest health fraction wins (its balls' health over its first ball's full
* health); a tie for the top is a draw.
*/
function decideOnHealth(sides, definitions) {
	let leaders = [];
	let best = -1;
	for (const side of sides) {
		const [first] = side.balls;
		if (first === void 0) continue;
		let health = 0;
		for (const ball of side.balls) health += ball.health;
		const fraction = health / getDefinition(definitions, first.definitionId).maxHealth;
		if (fraction > best) {
			best = fraction;
			leaders = [side];
		} else if (fraction === best) leaders.push(side);
	}
	const [winner] = leaders;
	return leaders.length === 1 && winner !== void 0 ? {
		kind: "win",
		winnerId: winner.id
	} : { kind: "draw" };
}
/**
* Decides whether the match is over after `tick`. A side is out when every ball on it is out.
* Knockouts take precedence over the time limit: no side left is a draw, one left wins. Otherwise,
* at the time limit the sides still in are judged on health fraction.
*/
function evaluateMatch(balls, tick, definitions) {
	const alive = sidesOf(balls).filter((side) => side.balls.some(isAlive));
	const [survivor] = alive;
	if (alive.length === 0) return {
		status: "finished",
		result: { kind: "draw" },
		reason: "knockout",
		endTick: tick
	};
	if (alive.length === 1 && survivor !== void 0) return {
		status: "finished",
		result: {
			kind: "win",
			winnerId: survivor.id
		},
		reason: "knockout",
		endTick: tick
	};
	if (tick >= 3600) return {
		status: "finished",
		result: decideOnHealth(alive, definitions),
		reason: "timeLimit",
		endTick: tick
	};
	return RUNNING;
}
// src/sim/movement.ts
/**
* Folds a position that may have travelled past either wall back into [min, max], flipping the
* velocity once per wall hit. Movement is treated as a straight line that reflects off the walls
* like light between two mirrors, so the result is exact no matter how far the ball travelled in
* one tick: a very fast ball bounces several times instead of tunnelling out.
*/
function reflectAxis(position, velocity, min, max) {
	if (position >= min && position <= max) return {
		position,
		velocity,
		bounces: 0
	};
	const range = max - min;
	if (range <= 0) return {
		position: min,
		velocity: 0,
		bounces: 0
	};
	const travelled = position - min;
	const bounces = travelled > range ? Math.floor(travelled / range) : Math.floor(-travelled / range) + 1;
	const period = 2 * range;
	let offset = (position - min) % period;
	if (offset < 0) offset += period;
	const onReturnLeg = offset > range;
	const folded = onReturnLeg ? min + (period - offset) : min + offset;
	return {
		position: Math.min(max, Math.max(min, folded)),
		velocity: onReturnLeg ? -velocity : velocity,
		bounces
	};
}
/** Moves a ball (or any body) one tick along its velocity, bouncing off the arena walls. */
function moveBall(ball, arenaSize) {
	const { position, velocity, radius } = ball;
	if (!Number.isFinite(velocity.x) || !Number.isFinite(velocity.y)) throw new Error(`Ball "${ball.id}" has a non-finite velocity`);
	const min = radius;
	const max = arenaSize - radius;
	const x = reflectAxis(position.x + velocity.x * DT, velocity.x, min, max);
	const y = reflectAxis(position.y + velocity.y * DT, velocity.y, min, max);
	return {
		ball: {
			...ball,
			position: vec2(x.position, y.position),
			velocity: vec2(x.velocity, y.velocity)
		},
		bounces: x.bounces + y.bounces,
		bouncesX: x.bounces,
		bouncesY: y.bounces
	};
}
// src/sim/projectiles/sweep.ts
var dot = (a, b) => a.x * b.x + a.y * b.y;
/**
* Swept circle test on relative motion. A point starts at offset `start` from a circle's centre
* and moves by `travel` (both relative to the circle) over one tick; returns the earliest fraction
* of the tick, in [0, 1], at which it comes within `reach` of the centre, or undefined if it never
* does. Solves |start + s·travel|² = reach² with only + − * / and Math.sqrt (ADR 0001).
*/
function sweepHitTime(start, travel, reach) {
	const c = dot(start, start) - reach * reach;
	if (c <= 0) return 0;
	const a = dot(travel, travel);
	const halfB = dot(start, travel);
	if (a === 0 || halfB >= 0) return void 0;
	const discriminant = halfB * halfB - a * c;
	if (discriminant < 0) return void 0;
	const s = (-halfB - Math.sqrt(discriminant)) / a;
	return s <= 1 ? s : void 0;
}
/**
* Earliest fraction of the tick, in [0, 1], at which a circle of radius `radius` starting at
* `start` and moving by `travel` touches a wall of a `size` × `size` arena, or undefined.
*/
function wallHitTime(start, travel, radius, size) {
	const axis = (position, delta) => {
		if (delta > 0) return (size - radius - position) / delta;
		if (delta < 0) return (radius - position) / delta;
	};
	let earliest;
	for (const s of [axis(start.x, travel.x), axis(start.y, travel.y)]) if (s !== void 0 && s <= 1 && (earliest === void 0 || s < earliest)) earliest = Math.max(0, s);
	return earliest;
}
// src/sim/minions/resolve.ts
var lerp = (a, b, s) => ({
	x: a.x + (b.x - a.x) * s,
	y: a.y + (b.y - a.y) * s
});
var subtract$2 = (a, b) => ({
	x: a.x - b.x,
	y: a.y - b.y
});
/** Time along `travel` (0 to 1) at which a body moving from `position` meets one axis's wall. */
function axisTime(position, delta, min, max) {
	if (delta > 0) return (max - position) / delta;
	if (delta < 0) return (min - position) / delta;
	return Infinity;
}
/**
* The straight pieces of a body's path over one tick, split where it bounces off a wall, so a hit
* test can follow the bend. The same mirror reflection `moveBall` folds into its end position; a
* corner hit splits once and flips both axes.
*/
function pathSegments(start, travel, radius, size) {
	const segments = [];
	const min = radius;
	const max = size - radius;
	let from = start;
	let delta = travel;
	let s0 = 0;
	for (let bend = 0; bend < 4; bend++) {
		const tx = axisTime(from.x, delta.x, min, max);
		const ty = axisTime(from.y, delta.y, min, max);
		const t = Math.max(0, Math.min(tx, ty));
		if (t >= 1) break;
		const to = {
			x: from.x + delta.x * t,
			y: from.y + delta.y * t
		};
		const s1 = s0 + (1 - s0) * t;
		segments.push({
			from,
			to,
			s0,
			s1
		});
		const rest = 1 - t;
		delta = {
			x: (tx <= ty ? -delta.x : delta.x) * rest,
			y: (ty <= tx ? -delta.y : delta.y) * rest
		};
		from = to;
		s0 = s1;
	}
	segments.push({
		from,
		to: {
			x: from.x + delta.x,
			y: from.y + delta.y
		},
		s0,
		s1: 1
	});
	return segments;
}
/**
* The earliest fraction of the tick at which the minion's path touches `ball`, whose centre moves
* in a straight line from `ballStart` to its position now. Swept on relative motion per segment
* (ADR 0005), so a small fast minion can't skip through a ball.
*/
function hitTime(segments, minionRadius, ball, ballStart) {
	for (const { from, to, s0, s1 } of segments) {
		const c0 = lerp(ballStart, ball.position, s0);
		const c1 = lerp(ballStart, ball.position, s1);
		const u = sweepHitTime(subtract$2(from, c0), subtract$2(subtract$2(to, from), subtract$2(c1, c0)), minionRadius + ball.radius);
		if (u !== void 0) return s0 + (s1 - s0) * u;
	}
}
/**
* Moves every minion one tick and resolves what it reaches (ADR 0026). Each moves like a ball:
* straight, folded off the walls by `moveBall`, and given the same seeded turn on a bounce (one
* draw from the world RNG per bouncing minion, in minion order). Its path is swept against every
* live enemy ball's motion this tick; the first it touches takes its damage as the owner's ability
* damage, and the minion pops. Minions ignore each other and their owner. One whose lifetime runs
* out crumbles.
*/
function resolveMinions(minions, balls, startPositions, definitions, arenaSize, rngState, tick) {
	let current = balls;
	let state = rngState;
	const remaining = [];
	const events = [];
	for (const minion of minions) {
		const segments = pathSegments(minion.position, {
			x: minion.velocity.x * DT,
			y: minion.velocity.y * DT
		}, minion.radius, arenaSize);
		const moved = moveBall(minion, arenaSize);
		let { velocity } = moved.ball;
		if (moved.bounces > 0) {
			const draw = nextRange(state, -BOUNCE_MAX_HALF_TAN, BOUNCE_MAX_HALF_TAN);
			state = draw.state;
			velocity = turnBounce(velocity, draw.value, moved.bouncesX > 0, moved.bouncesY > 0);
		}
		let nearest;
		for (const ball of current) {
			if (isAllyOf(current, ball, minion.ownerId) || !isAlive(ball) || isPhased(ball, getDefinition(definitions, ball.definitionId))) continue;
			const s = hitTime(segments, minion.radius, ball, startPositions.get(ball.id) ?? ball.position);
			if (s !== void 0 && (nearest === void 0 || s < nearest.s)) nearest = {
				s,
				ball
			};
		}
		const base = {
			tick,
			minionId: minion.id,
			ownerId: minion.ownerId
		};
		if (nearest !== void 0) {
			const { s, ball } = nearest;
			const segment = segments.find(({ s1 }) => s <= s1) ?? segments[segments.length - 1];
			const point = segment === void 0 ? minion.position : lerp(segment.from, segment.to, segment.s1 === segment.s0 ? 0 : (s - segment.s0) / (segment.s1 - segment.s0));
			const hit = dealAbilityDamage(current, minion.ownerId, ball.id, minion.damage, definitions, tick, "minion");
			current = hit.balls;
			events.push({
				type: "minionHit",
				...base,
				targetId: ball.id,
				point,
				amount: hit.damage?.amount ?? 0
			});
			events.push(...hit.events);
		} else if (minion.ticksLeft <= 1) events.push({
			type: "minionDestroyed",
			...base,
			position: moved.ball.position,
			reason: "lifetime"
		});
		else remaining.push({
			...minion,
			position: moved.ball.position,
			velocity,
			ticksLeft: minion.ticksLeft - 1
		});
	}
	return {
		balls: current,
		minions: remaining,
		rngState: state,
		events
	};
}
// src/sim/projectiles/returning.ts
var subtract$1 = (a, b) => ({
	x: a.x - b.x,
	y: a.y - b.y
});
/** The velocity that heads from `from` straight at `to` at `speed`; unchanged if already there. */
function homing(from, to, speed, fallback) {
	const dx = to.x - from.x;
	const dy = to.y - from.y;
	const distance = Math.sqrt(dx * dx + dy * dy);
	return distance === 0 ? fallback : {
		x: dx / distance * speed,
		y: dy / distance * speed
	};
}
/** Earliest swept touch of `projectile` moving by `travel` against a body moving start → now. */
function touchTime(projectile, travel, body, start) {
	return sweepHitTime(subtract$1(projectile.position, start), subtract$1(travel, subtract$1(body.position, start)), body.radius + projectile.radius);
}
/**
* Moves one returning projectile a tick. In order of where along its path it happens: an enemy
* minion it reaches first destroys it (minions soak shots, ADR 0026); the nearest enemy ball it has
* not hit on this leg takes its damage, and it flies on; on the way back, reaching its owner is a
* catch, and it is gone. On the way out a wall turns it back; on the way back (its path always
* heads into the arena, where its owner is) a wall or a defeated owner drops it.
*/
function resolveReturning(projectile, flight, balls, startPositions, minions, minionStarts, definitions, arenaSize, tick) {
	const base = {
		tick,
		projectileId: projectile.id,
		ownerId: projectile.ownerId
	};
	const leg = !flight.back && tick >= flight.turnTick ? {
		...flight,
		back: true,
		hitIds: []
	} : flight;
	const owner = balls.find((ball) => ball.id === projectile.ownerId);
	if (leg.back && (owner === void 0 || !isAlive(owner))) return {
		balls,
		projectile: void 0,
		destroyedMinionId: void 0,
		events: [{
			type: "projectileExpired",
			...base,
			reason: "lifetime"
		}]
	};
	const speed = Math.sqrt(projectile.velocity.x * projectile.velocity.x + projectile.velocity.y * projectile.velocity.y);
	const velocity = leg.back && owner !== void 0 ? homing(projectile.position, owner.position, speed, projectile.velocity) : projectile.velocity;
	const travel = scale(velocity, DT);
	let ballHit;
	for (const ball of balls) {
		if (isAllyOf(balls, ball, projectile.ownerId) || !isAlive(ball) || leg.hitIds.includes(ball.id)) continue;
		if (isPhased(ball, getDefinition(definitions, ball.definitionId))) continue;
		const s = touchTime(projectile, travel, ball, startPositions.get(ball.id) ?? ball.position);
		if (s !== void 0 && (ballHit === void 0 || s < ballHit.s)) ballHit = {
			s,
			ball
		};
	}
	let minionHit;
	for (const minion of minions) {
		if (sideOfId(balls, minion.ownerId) === sideOfId(balls, projectile.ownerId)) continue;
		const s = touchTime(projectile, travel, minion, minionStarts.get(minion.id) ?? minion.position);
		if (s !== void 0 && (minionHit === void 0 || s < minionHit.s)) minionHit = {
			s,
			minion
		};
	}
	const catchS = leg.back && owner !== void 0 ? touchTime(projectile, travel, owner, startPositions.get(owner.id) ?? owner.position) : void 0;
	const wallS = wallHitTime(projectile.position, travel, projectile.radius, arenaSize);
	const endS = Math.min(catchS ?? Infinity, wallS ?? Infinity);
	if (minionHit !== void 0 && minionHit.s <= endS && minionHit.s < (ballHit?.s ?? Infinity)) {
		const destroyed = minionHit.minion;
		return {
			balls,
			projectile: void 0,
			destroyedMinionId: destroyed.id,
			events: [{
				type: "projectileExpired",
				...base,
				reason: "minion"
			}, {
				type: "minionDestroyed",
				tick,
				minionId: destroyed.id,
				ownerId: destroyed.ownerId,
				position: destroyed.position,
				reason: "projectile",
				byId: projectile.ownerId
			}]
		};
	}
	let current = balls;
	const events = [];
	let hitIds = leg.hitIds;
	if (ballHit !== void 0 && ballHit.s <= endS) {
		const hit = dealAbilityDamage(current, projectile.ownerId, ballHit.ball.id, projectile.damage, definitions, tick, "projectile");
		current = hit.balls;
		hitIds = [...hitIds, ballHit.ball.id];
		events.push({
			type: "projectileHit",
			...base,
			targetId: ballHit.ball.id,
			point: addScaled(projectile.position, travel, ballHit.s),
			amount: hit.damage?.amount ?? 0
		}, ...hit.events);
	}
	const done = (reason) => ({
		balls: current,
		projectile: void 0,
		destroyedMinionId: void 0,
		events: [...events, {
			type: "projectileExpired",
			...base,
			reason
		}]
	});
	if (catchS !== void 0 && catchS <= (wallS ?? Infinity)) return done("caught");
	if (wallS !== void 0) {
		if (leg.back) return done("wall");
		return {
			balls: current,
			projectile: {
				...projectile,
				position: addScaled(projectile.position, travel, wallS),
				velocity,
				ticksLeft: projectile.ticksLeft - 1,
				returning: {
					...leg,
					back: true,
					hitIds: []
				}
			},
			destroyedMinionId: void 0,
			events
		};
	}
	if (projectile.ticksLeft <= 1) return done("lifetime");
	return {
		balls: current,
		projectile: {
			...projectile,
			position: addScaled(projectile.position, travel, 1),
			velocity,
			ticksLeft: projectile.ticksLeft - 1,
			returning: {
				...leg,
				hitIds
			}
		},
		destroyedMinionId: void 0,
		events
	};
}
// src/sim/projectiles/resolve.ts
var subtract = (a, b) => ({
	x: a.x - b.x,
	y: a.y - b.y
});
/**
* Moves every projectile one tick and resolves what it touches (ADR 0005). Each projectile's path
* is swept against each live enemy ball's motion over the tick (from `startPositions` to where the
* ball is now). The nearest hit along the path wins if it comes before the wall; otherwise a wall
* or an exhausted lifetime removes it. Projectiles resolve in creation order and each hit is
* applied before the next is checked, so a ball brought to 0 health by one projectile is passed
* through by the rest. Enemy minions are targets too (ADR 0026), swept on their motion this tick
* (from `minionStarts`): a projectile that reaches one first destroys it and is used up, which is
* how minions soak shots meant for their owner.
*/
function resolveProjectiles(projectiles, balls, startPositions, definitions, arenaSize, tick, minions = [], minionStarts = /* @__PURE__ */ new Map()) {
	let current = balls;
	let standing = minions;
	const remaining = [];
	const events = [];
	for (const projectile of projectiles) {
		if (projectile.returning !== void 0) {
			const flown = resolveReturning(projectile, projectile.returning, current, startPositions, standing, minionStarts, definitions, arenaSize, tick);
			current = flown.balls;
			if (flown.destroyedMinionId !== void 0) standing = standing.filter((minion) => minion.id !== flown.destroyedMinionId);
			if (flown.projectile !== void 0) remaining.push(flown.projectile);
			events.push(...flown.events);
			continue;
		}
		const travel = scale(projectile.velocity, DT);
		let nearest;
		for (const ball of current) {
			if (isAllyOf(current, ball, projectile.ownerId) || !isAlive(ball)) continue;
			if (isPhased(ball, getDefinition(definitions, ball.definitionId))) continue;
			const ballStart = startPositions.get(ball.id) ?? ball.position;
			const s = sweepHitTime(subtract(projectile.position, ballStart), subtract(travel, subtract(ball.position, ballStart)), ball.radius + projectile.radius);
			if (s !== void 0 && (nearest === void 0 || s < nearest.s)) nearest = {
				s,
				ball
			};
		}
		let minionHit;
		for (const minion of standing) {
			if (sideOfId(current, minion.ownerId) === sideOfId(current, projectile.ownerId)) continue;
			const minionStart = minionStarts.get(minion.id) ?? minion.position;
			const s = sweepHitTime(subtract(projectile.position, minionStart), subtract(travel, subtract(minion.position, minionStart)), minion.radius + projectile.radius);
			if (s !== void 0 && (minionHit === void 0 || s < minionHit.s)) minionHit = {
				s,
				minion
			};
		}
		const wallS = wallHitTime(projectile.position, travel, projectile.radius, arenaSize);
		const base = {
			tick,
			projectileId: projectile.id,
			ownerId: projectile.ownerId
		};
		const minionFirst = minionHit !== void 0 && (wallS === void 0 || minionHit.s <= wallS) && (nearest === void 0 || minionHit.s < nearest.s);
		if (minionHit !== void 0 && minionFirst) {
			const destroyed = minionHit.minion;
			standing = standing.filter((minion) => minion.id !== destroyed.id);
			events.push({
				type: "projectileExpired",
				...base,
				reason: "minion"
			}, {
				type: "minionDestroyed",
				tick,
				minionId: destroyed.id,
				ownerId: destroyed.ownerId,
				position: destroyed.position,
				reason: "projectile",
				byId: projectile.ownerId
			});
		} else if (nearest !== void 0 && (wallS === void 0 || nearest.s <= wallS)) {
			const { balls: afterHit, damage, events: hitEvents } = dealAbilityDamage(current, projectile.ownerId, nearest.ball.id, projectile.damage, definitions, tick, "projectile");
			current = afterHit;
			events.push({
				type: "projectileHit",
				...base,
				targetId: nearest.ball.id,
				point: addScaled(projectile.position, travel, nearest.s),
				amount: damage?.amount ?? 0
			});
			events.push(...hitEvents);
		} else if (wallS !== void 0) events.push({
			type: "projectileExpired",
			...base,
			reason: "wall"
		});
		else if (projectile.ticksLeft <= 1) events.push({
			type: "projectileExpired",
			...base,
			reason: "lifetime"
		});
		else remaining.push({
			...projectile,
			position: addScaled(projectile.position, travel, 1),
			ticksLeft: projectile.ticksLeft - 1
		});
	}
	return {
		balls: current,
		projectiles: remaining,
		minions: standing,
		events
	};
}
// src/sim/status-effects.ts
/**
* Every live poisoned ball whose poison is due this tick takes POISON_DAMAGE as ability damage from
* the poison's source, through the same path as the `damage` action, so it is the source's damage
* and feeds its onDamageDealt. Balls resolve in array order. A poison whose source has been
* defeated still ticks, like an arrow still in flight (ADR 0005).
*/
function resolvePoison(balls, definitions, tick) {
	let current = balls;
	const damage = [];
	const events = [];
	for (const ball of balls) {
		const poison = ball.statuses.find((status) => status.kind === "poisoned");
		if (poison === void 0 || !isAlive(ball) || !isPoisonTick(poison.sinceTick, tick)) continue;
		const result = dealAbilityDamage(current, poison.sourceId, ball.id, 5, definitions, tick, "poison");
		current = result.balls;
		if (result.damage !== void 0) damage.push(result.damage);
		events.push(...result.events);
	}
	return {
		balls: current,
		damage,
		events
	};
}
// src/sim/zones/trigger.ts
/** True when a body moving from `start` to `now` touched a still circle at `centre`. */
function touched(centre, start, now, reach) {
	return sweepHitTime({
		x: start.x - centre.x,
		y: start.y - centre.y
	}, {
		x: now.x - start.x,
		y: now.y - start.y
	}, reach) !== void 0;
}
/**
* Who sets `zone` off on `tick`, or undefined: the first live, solid enemy ball (in ball order)
* whose path this tick touched its trigger circle. Only an armed zone that hasn't struck can be set
* off. Minions pass over it (a skull is no weight), and so does a phased ball, which passes through
* balls and skulls alike: setting one off is a touch (ADR 0026, 0028). Its strike still catches
* both.
*/
function triggeredBy(zone, tick, balls, startPositions, definitions) {
	const { trigger } = zone;
	if (trigger === void 0 || tick < trigger.armTick || tick >= zone.strikeTick) return void 0;
	for (const ball of balls) {
		if (isAllyOf(balls, ball, zone.ownerId) || !isAlive(ball)) continue;
		if (isPhased(ball, getDefinition(definitions, ball.definitionId))) continue;
		const start = startPositions.get(ball.id) ?? ball.position;
		if (touched(zone.position, start, ball.position, trigger.radius + ball.radius)) return ball.id;
	}
}
// src/sim/zones/resolve.ts
/** Strict overlap, as for ball collisions; squared distances, so no sqrt and no rounding. */
function overlaps(zone, ball) {
	const dx = ball.position.x - zone.position.x;
	const dy = ball.position.y - zone.position.y;
	const reach = zone.radius + ball.radius;
	return dx * dx + dy * dy < reach * reach;
}
/**
* Which strike of `zone` falls on `tick`: 0 for its first, then 1, 2, ... for a lasting zone's
* pulses (ADR 0034); undefined when it doesn't strike on this tick.
*/
function pulseAt(zone, tick) {
	if (tick === zone.strikeTick) return 0;
	const { endTick, pulseEveryTicks } = zone;
	if (endTick === void 0 || pulseEveryTicks === void 0) return void 0;
	if (tick < zone.strikeTick || tick > endTick) return void 0;
	const since = tick - zone.strikeTick;
	return since % pulseEveryTicks === 0 ? since / pulseEveryTicks : void 0;
}
/** True once a zone has nothing left to do after `tick`: it struck once, or its time is up. */
function isSpent(zone, tick) {
	return tick >= (zone.endTick ?? zone.strikeTick);
}
/**
* Strikes every zone whose strike tick is `tick` (ADR 0006), and every lasting zone whose pulse
* falls on it (ADR 0034). Each one deals its damage to every
* live ball other than its owner that overlaps it now, then is removed; the rest are kept as they
* are. Zones strike in spawn order and each strike is applied before the next, so a ball brought
* to 0 health by one zone is not hit by the next. One owner's lasting zones never stack (ADR 0045): a
* ball they all overlap on one tick is burned by the first only. A zone with a status applies it to each ball it
* hit, right after that ball's damage (ADR 0009); a ball the strike defeated gets none. Then it
* destroys every enemy minion inside it (ADR 0026). A zone with a trigger (ADR 0043) also strikes
* early, on the tick a solid enemy ball first touches its body once it is armed, swept on its
* motion this tick (from `startPositions`).
*/
function resolveZones(zones, balls, definitions, tick, minions = [], startPositions = /* @__PURE__ */ new Map()) {
	let current = balls;
	let standing = minions;
	const remaining = [];
	const events = [];
	const burned = /* @__PURE__ */ new Set();
	for (const zone of zones) {
		const setOffBy = triggeredBy(zone, tick, current, startPositions, definitions);
		const pulse = setOffBy === void 0 ? pulseAt(zone, tick) : 0;
		if (pulse === void 0) {
			if (!isSpent(zone, tick)) remaining.push(zone);
			continue;
		}
		if (setOffBy === void 0 && !isSpent(zone, tick)) remaining.push(zone);
		const hitIds = [];
		const damage = [];
		for (const ball of current) {
			if (isAllyOf(current, ball, zone.ownerId) || !isAlive(ball) || !overlaps(zone, ball)) continue;
			const lasting = zone.endTick !== void 0;
			const burnKey = `${zone.ownerId}>${ball.id}`;
			if (lasting && burned.has(burnKey)) continue;
			if (lasting) burned.add(burnKey);
			const result = dealAbilityDamage(current, zone.ownerId, ball.id, zone.damage, definitions, tick, zone.endTick === void 0 ? "zone" : "zonePulse");
			current = result.balls;
			damage.push(...result.events);
			if (result.damage === void 0) continue;
			hitIds.push(ball.id);
			if (zone.status !== void 0) {
				const applied = applyActions(sceneOf(current), zone.ownerId, [{
					kind: "applyStatus",
					targetId: ball.id,
					status: zone.status.kind,
					durationTicks: zone.status.durationTicks
				}], definitions, tick, Infinity);
				current = applied.balls;
				damage.push(...applied.events);
			}
		}
		events.push({
			type: "zoneStruck",
			tick,
			zoneId: zone.id,
			ownerId: zone.ownerId,
			position: zone.position,
			radius: zone.radius,
			hitIds,
			...zone.endTick === void 0 ? {} : { pulse },
			...setOffBy === void 0 ? {} : { triggeredBy: setOffBy }
		}, ...damage);
		const allied = (minion) => sideOfId(current, minion.ownerId) === sideOfId(current, zone.ownerId);
		for (const minion of standing) {
			if (allied(minion) || !overlaps(zone, minion)) continue;
			events.push({
				type: "minionDestroyed",
				tick,
				minionId: minion.id,
				ownerId: minion.ownerId,
				position: minion.position,
				reason: "zone",
				byId: zone.ownerId
			});
		}
		standing = standing.filter((minion) => allied(minion) || !overlaps(zone, minion));
	}
	return {
		balls: current,
		zones: remaining,
		minions: standing,
		events
	};
}
// src/sim/step.ts
/**
* Advances the world by exactly one tick of DT seconds and reports what happened. Pure: returns a
* new world and never mutates the input, so callers can keep earlier states for comparison or
* replay. `definitions` must be the same lookup every tick of a match.
*
* Order within a tick (ADR 0003, 0004, 0005, 0006, 0008, 0009, 0012, 0043); events come out in
* the same order. Wherever damage is dealt below, the target's `incomingDamageOf` (armor, a fade)
* takes its share first, and only the rest lands (ADR 0045); before that, a ball that turns hits
* (`turnHitOf`, trick.ts, ADR 0104) may send an ability hit back to its attacker:
*  1. A finished match is returned as is, with no events.
*  2. Statuses whose expiry tick is this tick are removed (ADR 0009), so every hook below already
*     sees them gone.
*  3. onTick hooks, then their actions.
*  4. Live balls move and bounce off walls; each ball that bounced gets a small seeded turn
*     (ADR 0004), which advances the world RNG.
*  5. onWallHit hooks for balls that bounced, then their actions.
*  6. Ball collisions: separation and elastic impulse (momentum-conserving physics). A pair with a
*     phased ball overlaps and passes through instead (ADR 0026).
*  7. Contact damage for new contacts (scaled by directness, lethal tiebreak); none for a pass
*     through a phased ball.
*  8. onHitBall hooks for both balls of each new contact, then their actions; for a pass through a
*     phased ball, only the phased ball's own hook (ADR 0026).
*  9. Minions move like balls (wall fold and seeded turn) and pop on the first enemy ball their
*     swept path touches, for ability damage (ADR 0026). Minions summoned in steps 3-8 already
*     move this tick.
* 9b. Projectiles move and resolve: swept against each ball's (and minion's) motion this tick,
*     the nearest hit before a wall deals ability damage (ADR 0005), or destroys an enemy minion
*     that comes first. Projectiles spawned in steps 3-8 already move this tick. A returning
*     projectile (ADR 0043) turns on its turn tick or at a wall, then homes on its owner; a hit
*     doesn't stop it (once per ball each way), its owner catches it, and a minion stops it.
* 10. Zones whose strike tick is this tick strike: each deals ability damage to every live ball
*     other than its owner that overlaps it now, then applies its status (if any) to the balls it
*     hit, destroys every enemy minion inside it, then is removed (ADR 0006, 0009, 0026). A zone
*     always strikes at least one tick after it was spawned. A zone with a trigger (a bomb,
*     ADR 0043) also strikes now if a solid enemy ball's swept path touched its body this tick, once
*     it is armed.
* 11. Poison ticks: every poisoned ball whose poison is due takes its source's ability damage
*     (ADR 0012).
* 12. onDamageDealt hooks for every damage event so far this tick (contact, projectile, zone and
*     poison), then their actions. Damage from these actions does not fire onDamageDealt again;
*     projectiles they spawn start moving next tick.
* 13. onDamageTaken hooks for every damage event so far this tick, including damage from step 12's
*     actions, then their actions (ADR 0012). Damage from these actions fires neither
*     onDamageDealt nor onDamageTaken, so nothing can chain or loop.
* 13b. onKnockedOut hooks for balls that went from alive to 0 health this tick, then their
*     actions: a `rewind` puts the ball back in the match (ADR 0034). Fires no other hooks.
* 14. ballDefeated for balls that went from alive to 0 health this tick.
* 15. Cruise speed: every live ball's velocity is rescaled to its cruise speed, keeping its
*     direction (ADR 0008); slowed balls go slower (ADR 0012). Then size: a ball that declares
*     `radiusOf` takes its radius for this tick and is kept inside the arena (ADR 0034). Last, so
*     both read ability state and statuses after every hook of the tick; they emit no events.
* 16. Contacts are updated and the match end is decided.
*
* Sides (ADR 0059): a `split` action (in any phase's actions, once per ball) appends a second ball
* on the owner's side. It runs every later phase like any ball; allies never touch or hit each
* other, and a side is out only when every ball on it is.
*/
function step$1(world, definitions) {
	if (world.match.status === "finished") return {
		world,
		events: []
	};
	for (const ball of world.balls) getDefinition(definitions, ball.definitionId);
	const tick = world.tick + 1;
	const { size } = world.arena;
	const events = [];
	const expiry = expireStatuses(world.balls, tick);
	let balls = expiry.balls;
	events.push(...expiry.events);
	let { rngState, projectiles, nextProjectileId, zones, nextZoneId, minions, nextMinionId } = world;
	const phase = (invocations) => {
		if (invocations.length === 0) return;
		const result = runPhase({
			...world,
			tick,
			balls,
			rngState,
			projectiles,
			nextProjectileId,
			zones,
			nextZoneId,
			minions,
			nextMinionId
		}, invocations, definitions);
		balls = result.balls;
		projectiles = result.projectiles;
		nextProjectileId = result.nextProjectileId;
		zones = result.zones;
		nextZoneId = result.nextZoneId;
		minions = result.minions;
		nextMinionId = result.nextMinionId;
		events.push(...result.events);
	};
	phase(tickInvocations(balls));
	const startPositions = new Map(balls.map((ball) => [ball.id, ball.position]));
	const movements = balls.map((ball) => isAlive(ball) ? moveBall(ball, size) : {
		ball,
		bounces: 0,
		bouncesX: 0,
		bouncesY: 0
	});
	const variance = applyBounceVariance(movements, rngState);
	balls = variance.balls;
	rngState = variance.rngState;
	phase(wallHitInvocations(new Map(movements.map(({ ball, bounces }) => [ball.id, bounces]))));
	const isPhasedBall = (ball) => isPhased(ball, getDefinition(definitions, ball.definitionId));
	const beforeCollisions = balls;
	const collisions = resolveCollisions(balls, size, isAlive, (a, b) => isPhasedBall(a) || isPhasedBall(b));
	balls = collisions.balls;
	const previousContacts = new Set(world.contacts);
	const collidedKeys = collisions.contacts.map(({ ballIds }) => pairKey(ballIds[0], ballIds[1]));
	const newContacts = collisions.contacts.filter((_contact, index) => !previousContacts.has(collidedKeys[index] ?? ""));
	events.push(...newContacts.map(({ ballIds, point, normal, impulse, phased }) => ({
		type: "collision",
		tick,
		ballIds,
		point,
		normal,
		impulse,
		...phased ? { phased } : {}
	})));
	const combat = applyContactDamage(balls, newContacts, definitions, tick, beforeCollisions);
	balls = combat.balls;
	events.push(...combat.reduced, ...combat.damage);
	const phasedIds = new Set(balls.filter(isPhasedBall).map((ball) => ball.id));
	phase(hitBallInvocations(newContacts, (id) => phasedIds.has(id)));
	const minionStarts = new Map(minions.map((minion) => [minion.id, minion.position]));
	const summoned = resolveMinions(minions, balls, startPositions, definitions, size, rngState, tick);
	balls = summoned.balls;
	minions = summoned.minions;
	rngState = summoned.rngState;
	events.push(...summoned.events);
	const flight = resolveProjectiles(projectiles, balls, startPositions, definitions, size, tick, minions, minionStarts);
	balls = flight.balls;
	projectiles = flight.projectiles;
	minions = flight.minions;
	events.push(...flight.events);
	const strikes = resolveZones(zones, balls, definitions, tick, minions, startPositions);
	balls = strikes.balls;
	zones = strikes.zones;
	minions = strikes.minions;
	events.push(...strikes.events);
	const poison = resolvePoison(balls, definitions, tick);
	balls = poison.balls;
	events.push(...poison.events);
	const damageSoFar = () => events.filter((event) => event.type === "damage");
	phase(damageDealtInvocations(damageSoFar()));
	phase(damageTakenInvocations(damageSoFar()));
	phase(knockedOutInvocations(world.balls, balls));
	events.push(...defeatsThisTick(world.balls, balls, events, tick));
	balls = applyCruiseSpeed(balls, definitions);
	balls = applySize(balls, definitions, tick, size);
	const match = evaluateMatch(balls, tick, definitions);
	if (match.status === "finished") events.push({
		type: "matchEnded",
		tick,
		result: match.result,
		reason: match.reason
	});
	return {
		world: {
			...world,
			tick,
			balls,
			rngState,
			projectiles,
			nextProjectileId,
			zones,
			nextZoneId,
			minions,
			nextMinionId,
			contacts: nextContacts(balls, world.contacts, collidedKeys),
			match
		},
		events
	};
}
// src/sim/world.ts
/**
* Uniformly random direction, using rejection sampling inside the unit circle. Avoids
* Math.cos/sin, which are not guaranteed identical across engines (ADR 0001).
*/
function randomDirection(state) {
	let current = state;
	for (;;) {
		const x = nextRange(current, -1, 1);
		const y = nextRange(x.state, -1, 1);
		current = y.state;
		const lengthSquared = x.value * x.value + y.value * y.value;
		if (lengthSquared > 1e-6 && lengthSquared <= 1) {
			const length = Math.sqrt(lengthSquared);
			return {
				value: vec2(x.value / length, y.value / length),
				state: current
			};
		}
	}
}
function newBall(definition, index, position, direction) {
	return {
		id: `ball-${index}`,
		definitionId: definition.id,
		position,
		velocity: scale(direction, definition.speed),
		radius: definition.radius,
		health: definition.maxHealth,
		abilityState: definition.initialAbilityState,
		statuses: []
	};
}
/**
* Each ball gets its own vertical strip of the arena so balls never start overlapping, a random
* position inside it, and a random launch direction.
*/
function randomStart(seed, definitions, size) {
	const stripWidth = size / definitions.length;
	let rngState = seedRng(seed);
	return {
		balls: definitions.map((definition, index) => {
			const { radius } = definition;
			if (radius * 2 > stripWidth) throw new Error(`Ball "${definition.id}" is too large for a ${definitions.length}-ball arena`);
			const stripStart = index * stripWidth;
			const x = nextRange(rngState, stripStart + radius, stripStart + stripWidth - radius);
			const y = nextRange(x.state, radius, size - radius);
			const direction = randomDirection(y.state);
			rngState = direction.state;
			return newBall(definition, index, vec2(x.value, y.value), direction.value);
		}),
		rngState
	};
}
/** Creates the opening state of a match. */
function createWorld$1(seed, definitions) {
	if (definitions.length < 2) throw new Error("A match needs at least two balls");
	const arena = { size: ARENA_SIZE };
	const { balls, rngState } = randomStart(seed, definitions, arena.size);
	return {
		tick: 0,
		arena,
		balls,
		rngState,
		contacts: [],
		match: { status: "running" },
		projectiles: [],
		nextProjectileId: 0,
		zones: [],
		nextZoneId: 0,
		minions: [],
		nextMinionId: 0
	};
}
// src/sim/series-verify.ts
/** The opening world of a series match. */
function matchWorld$1(match, definitions) {
	return createWorld$1(match.seed, [getDefinition(definitions, match.a), getDefinition(definitions, match.b)]);
}
/** Plays a match to its end, headlessly. Every match ends (ADR 0002), so this terminates. */
function playToEnd$1(world, definitions) {
	let current = world;
	while (current.match.status === "running") current = step$1(current, definitions).world;
	return current;
}
var fail = (reason) => ({
	ok: false,
	reason
});
/**
* Plays the whole series and says whether its setup is one the rules allow. It takes anything
* (a link, a save, a request body) and never throws. Valid means: a setup in form
* (`decodeSeriesSetup`: known fields, format and opponent; a length the game plays, Best of 3 or
* 5, ADR 0048; two lineups of that many different balls from the roster); played under today's
* ruleset or one whose fights are today's (`replaysHere`, ADR 0073); for a bot opponent, the lineup that bot picks from its lineup seed (a draft: its every draft pick, ADR 0095) and, at every pick it
* was due, the pick it makes; every pick legal when it was made, none missing and none left over.
* The roster is the lookup's ids in insertion order (the order the bot picks from), which
* `indexDefinitions` keeps.
*/
function verifySeries$1(raw, definitions) {
	const roster = [...definitions.keys()];
	const decoded = decodeSeriesSetup(raw, roster);
	if (!decoded.ok) return fail(decoded.reason);
	const { setup } = decoded;
	if (!replaysHere(setup.ruleset)) return fail(`Played under ruleset ${String(setup.ruleset)}, not ${String(27)}`);
	const bestOf = setup.bestOf ?? 3;
	const { opponent } = setup;
	const bot = opponent.kind === "bot" ? botNamed(opponent.bot, setup.ruleset) : void 0;
	if (opponent.kind === "bot" && bot !== void 0 && lineupKindOf(setup) === "draft") {
		const first = firstDrafterOf(setup);
		if (!isBotDraft(bot.id, first, setup.a, setup.b, roster, botSeedOf(setup))) return fail(`Side B is not the draft the ${opponent.bot} bot makes`);
	} else if (opponent.kind === "bot" && bot !== void 0) {
		if (bot.pickLineup(opponent.lineupSeed, roster, bestOf).some((id, index) => setup.b[index] !== id)) return fail(`Side B is not the lineup the ${opponent.bot} bot picks`);
	}
	let state = startSeries(setup);
	const picks = setup.picks ?? [];
	for (;;) {
		const due = awaitingPick(state);
		if (due !== void 0) {
			const pick = picks[state.picks.length];
			if (pick === void 0) return fail("The series needs a pick it was not given");
			if (due === "b" && bot !== void 0 && pick !== botPick(bot, state)) return fail(`Pick ${state.picks.length + 1} is not the one the bot makes`);
			if (!remainingOf(state, due).includes(pick)) return fail(`"${pick}" is not a ball side ${due} has left`);
			state = recordPick(state, pick);
			continue;
		}
		const match = nextMatch(state);
		if (match === void 0) break;
		const end = playToEnd$1(matchWorld$1(match, definitions), definitions);
		if (end.match.status !== "finished") return fail("A match ended without a result");
		state = recordOutcome(state, outcomeOf(end.match.result, end));
	}
	if (picks.length > state.picks.length) return fail("The series was given picks it never used");
	return {
		ok: true,
		state
	};
}
/**
* The whole series, played headlessly: `verifySeries` for callers that hold a setup they know is
* valid (tests, measurement scripts). Throws with the reason when it isn't.
*/
function playSeries$1(setup, definitions) {
	const verdict = verifySeries$1(setup, definitions);
	if (!verdict.ok) throw new Error(verdict.reason);
	return verdict.state;
}
// src/sim/index.ts
/** Every ball id, in the order the bot picks from. */
var ROSTER = [...BALL_LOOKUP.keys()];
/** The opening world of a match between two balls, by id. Throws on an id not in the roster. */
var createWorld = (seed, a, b) => createWorld$1(seed, [getDefinition(BALL_LOOKUP, a), getDefinition(BALL_LOOKUP, b)]);
/** One tick (ADR 0001): the next world and what happened in it. */
var step = (world) => step$1(world, BALL_LOOKUP);
/** Plays a match to its end, headlessly. */
var playToEnd = (world) => playToEnd$1(world, BALL_LOOKUP);
/** The opening world of a series match. */
var matchWorld = (match) => matchWorld$1(match, BALL_LOOKUP);
/** Whether a series setup (from anywhere: a link, a save, a request body) is valid; never throws. */
var verifySeries = (raw) => verifySeries$1(raw, BALL_LOOKUP);
/** The whole series of a setup known to be valid. Throws with the reason when it isn't. */
var playSeries = (setup) => playSeries$1(setup, BALL_LOOKUP);
export { BEST_OF, BOTS, BOT_LEVELS, DEFAULT_BEST_OF, DRAFT_SIZES, FORMATS, ROSTER, RULESET_VERSION, awaitingPick, bestOfOf, botDraftPick, botDrafts, botFor, botPick, botViewOf, createWorld, decodeSeriesSetup, draftOrder, draftSizeFor, draftTurn, draftViewOf, firstDrafterOf, formatOf, lineupKindOf, lineupSizeOf, matchWorld, nextBallOf, nextMatch, outcomeOf, parseSeriesSetup, playSeries, playToEnd, poolOf, recordDraftPick, recordOutcome, recordPick, remainingOf, revealTurnsOf, scoreOf, setupWithPicks, showdownTurnsOf, startDraft, startSeries, step, verifySeries, winsNeededOf };

import type { BallState, Vec2 } from '../../sim/types.ts';

/**
 * The canvas calls a ball design uses. A subset of CanvasRenderingContext2D, declared here so
 * design code and its tests don't depend on the DOM lib; a real 2D context satisfies it.
 */
export interface Painter {
  fillStyle: unknown;
  strokeStyle: unknown;
  lineWidth: number;
  lineCap: CanvasLineCapLike;
  lineJoin: CanvasLineJoinLike;
  globalAlpha: number;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(angle: number): void;
  scale(x: number, y: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  arc(x: number, y: number, radius: number, start: number, end: number, ccw?: boolean): void;
  rect(x: number, y: number, width: number, height: number): void;
  fill(): void;
  stroke(): void;
  clip(): void;
  setLineDash(segments: number[]): void;
}

type CanvasLineCapLike = 'butt' | 'round' | 'square';
type CanvasLineJoinLike = 'bevel' | 'miter' | 'round';

/** What a design needs to draw one ball. Plain data, read from the world; never written back. */
export interface DesignView {
  readonly ball: BallState;
  readonly radius: number;
  /** The ball's colour as drawn (already lighter for a mirror match's ball B). */
  readonly base: string;
  /** The ball's one accent colour, from the theme. */
  readonly accent: string;
  readonly tick: number;
  /** Unit vector the design faces, for designs that rotate; undefined if it has none. */
  readonly heading: Vec2 | undefined;
  /** Heal effect strength, 1 just healed down to 0. */
  readonly heal: number;
  /** A hit just glanced off its defence (the glance ring, glance-ring.ts): 1 down to 0; 0 when absent. */
  readonly glance?: number;
  /** How far through the Tortoise's duck into its shell (tortoise-duck.ts): 0 to 1; absent when none. */
  readonly duck?: number;
  /**
   * True when the ball is small on screen (see useSimpleDesign): drop fine detail and thicken the
   * main shape so it still reads at phone size.
   */
  readonly simple: boolean;
  /** How many of the ball's own projectiles are in the air (a thrown boomerang, a spear). */
  readonly shotsOut: number;
  /** How many of the ball's own minions are in play (the Necromancer's skull). */
  readonly minionsOut: number;
  /** How a floating ball drifts, world units a second (drift.ts); still when absent. */
  readonly drift?: Vec2;
  /** Reduced motion: a design's own wavering (the Mirage's heat) holds still. */
  readonly still?: boolean;
}

/**
 * How one kind of ball looks. `draw` paints the markings in a local frame: origin at the ball's
 * centre, +x along `heading` for rotating designs, y down. It must stay inside the ball.
 */
export interface BallDesign {
  readonly draw: (painter: Painter, view: DesignView) => void;
  /**
   * The body's own outline, for a ball that isn't a plain circle (the Slime's wobbling jelly): a
   * closed path in the design's frame, used for the fill, the flash and the outline. It may leave
   * the circle by a few percent of r, never more than an icon's padding (12% of r).
   */
  readonly outline?: (painter: Painter, view: DesignView) => void;
  /**
   * Painted after the outline, in the same frame: a part that stands proud of the ball and may
   * break its edge a little (the Spartan's crest), never more than an icon's padding (12% of r).
   */
  readonly over?: (painter: Painter, view: DesignView) => void;
  /** Floats over the court: it casts a shadow on the floor (the Balloon, ADR 0075; shadows.ts). */
  readonly floats?: boolean;
  /**
   * Phased means under ground (the Mole, ADR 0104): drawn solid, as earth, never see-through like
   * the Ghost (phased-look.ts).
   */
  readonly underground?: boolean;
  /** Where `heading` comes from: none, the ball's velocity, or its aim at the nearest enemy. */
  readonly facing: 'none' | 'velocity' | 'aim';
  /**
   * How the ball's zones look when they strike: a lightning bolt (the default), a clean shockwave
   * ring that sweeps out to the zone's edge, nothing beyond the burning patch's own flare, or a
   * bomb's blast: a warm flash with a ring sweeping out (ADR 0043), or a trap's snap: jaws closing
   * with a short shake and a puff of dust (the Hunter's snares, ADR 0091).
   */
  readonly strike?: 'bolt' | 'shockwave' | 'burn' | 'blast' | 'snap';
  /**
   * How the ball's shots look in flight: a round head with a streak in the ball's colour (the
   * default), a spear, or an iron cannonball (the Pirate's).
   */
  readonly shot?: 'dot' | 'spear' | 'cannonball';
  /**
   * A shot that comes back, drawn by the ball's own design as it flies (the Boomerang's): `scale`
   * world units to one r, centred on the shot, turned by the caller (projectiles.ts).
   */
  readonly flying?: (painter: Painter, scale: number) => void;
}

/**
 * The Quake's shockwave (ADR 0100 addendum, Quake B): while a zone charges, pale rings gather from
 * its edge to its centre; when it strikes, the ground heaves outward, a band of dust with a bright
 * crest. Its sizes and timings sit beside the drawing (zone-geometry.ts, quake-shockwave.ts).
 */
export const QUAKE = {
  /** The rings and the heave's crest: pale stone, light on the dark floor. */
  quakeStone: '#e7e5e4',
  /** The heave's band of dust, under its crest. */
  quakeDust: '#a8a29e',
} as const;

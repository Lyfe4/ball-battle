// The renderer's tokens for reading hits and misses (ADR 0100), spread into its theme (theme.ts)
// and read from there. Sizes are world units: the court is 1000 across, about 0.37 px a unit on a
// phone, so a stroke under about 7 units would be a hairline there.
//
// A hit's sparks wear the hitter's colour on hitSparkEdge; its ring and a two-way head-on bump's
// meeting flash are hitRing (hits.ts, draw-hits.ts, the ADR 0100 addendum on hit effects v3).
//
// A shot that ends on a wall leaves a puff (three soft circles) and two chips in its owner's colour.
// The Sniper's laser stays a beat after its shot as a fading trace. The Storm's strike that misses
// leaves a scorch and a thin bolt, and its circle's edge ticks inward for its last zoneEdgeTicks.
export const HIT_MARKS = {
  hitSparkEdge: 'rgba(29, 22, 64, 0.9)',
  hitRing: '#ffffff',
  puffColor: '#ffffff',
  puffAlpha: 0.5,
  puffMs: 420,
  puffGrow: 0.5,
  puffChipWidth: 9,
  puffChipFrom: 14,
  puffChipLength: 24,
  puffChipTravel: 22,
  puffCap: 12,
  laserTraceMs: 600,
  laserTraceWidth: 6,
  laserTraceAlpha: 0.85,
  scorch: 'rgba(8, 5, 20, 0.55)',
  scorchRadius: 44,
  missBoltWidth: 3.5,
  missBoltAlpha: 0.85,
  missRingAlpha: 0.4,
  missRingWidth: 4,
  zoneEdgeTicks: 18,
  zoneEdgeMarks: 12,
  zoneEdgeLength: 0.17,
  zoneEdgeWidth: 7,
  zoneEdgeColor: '#ffffff',
} as const;

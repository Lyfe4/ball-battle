// The renderer's tokens for reading hits and misses (ADR 0100), spread into its theme (theme.ts)
// and read from there. Sizes are world units: the court is 1000 across, about 0.37 px a unit on a
// phone, so a stroke under about 7 units would be a hairline there.
//
// A bump's burst says how head-on it was, from its damage event's `multiplier`: under
// burstAngled a glance scuffs two short streaks; up to burstHeadOn an angled hit throws two sparks
// each side; from burstHeadOn a head-on hit is a star of three a side with a ring. Each lasts its
// own time, at most burstCap alive. With `?direct`, a head-on bump also shows a "Direct!" sticker.
//
// A shot that ends on a wall leaves a puff (three soft circles) and two chips in its owner's colour.
// The Sniper's laser stays a beat after its shot as a fading trace. The Storm's strike that misses
// leaves a scorch and a thin bolt, and its circle's edge ticks inward for its last zoneEdgeTicks.
export const HIT_MARKS = {
  burstColor: '#fff7d6',
  burstAngled: 0.5,
  burstHeadOn: 0.9,
  burstInset: 6,
  burstInner: 14,
  burstGlanceLength: 34,
  burstGlanceWidth: 10,
  burstAngledLength: 39,
  burstAngledWidth: 10,
  burstHeadOnLength: 58,
  burstHeadOnWidth: 11,
  burstSpread: 0.45,
  burstGrow: 18,
  burstRing: 62,
  burstRingWidth: 7,
  burstRingAlpha: 0.6,
  burstGlanceMs: 170,
  burstAngledMs: 210,
  burstHeadOnMs: 260,
  burstCap: 16,
  directText: 'Direct!',
  directSize: 50,
  directRise: 30,
  directLift: 96,
  directFill: '#ffffff',
  directEdge: '#1d1640',
  directMs: 700,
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

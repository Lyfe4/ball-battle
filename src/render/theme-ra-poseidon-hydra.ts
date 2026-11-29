/** Renderer tokens for Ra, Poseidon and the Hydra (ADR 0095), spread into `theme`. */
export const RA_POSEIDON_HYDRA = {
  /** Ra: its sun's white-hot core, the pale gold of its rays, the eye's kohl. */
  raCore: '#fff4c2',
  raRay: '#ffe08a',
  raRayHot: '#ffffff',
  raKohl: '#4a2300',
  /** Ra's charge meter: an unlit ray, a ray snuffed by a hit, the smoke it puffs. */
  raRayDim: '#8a4a0c',
  /** The halo round a charging Ra: warm gold, white-gold when nearly full. */
  raHalo: '#ffc94d',
  raHaloHot: '#fff0b0',
  raFizzle: '#8a7a6a',
  raSmoke: '#7d7488',
  raFizzleTicks: 24,
  /** The halo's pulse, a period from slow (empty) to fast (full): never more than 3 a second. */
  raPulseSlowTicks: 48,
  raPulseFastTicks: 20,
  /** The shiver just before a flare, and the sparks drawing in over its last second. */
  raShiverTicks: 12,
  raGatherTicks: 60,
  /** The flare: Ra white-hot, the burst on the court, the scorch on what it hit. */
  raFlashTicks: 16,
  raFlareTicks: 30,
  raScorchTicks: 50,
  raFlareInner: '#fffbe6',
  raFlareRing: '#fff1b8',
  raSpark: '#ffd166',
  raEmber: '#ff7a1a',
  raChar: '#2b1405',
  /** Ra's flare: the ring that sweeps out to its reach, and how long it takes. */
  flareRing: '#fff1b8',
  flareTicks: 18,
  flareLine: 14,
  /** How far past its edge Ra's charge glow reaches when full, as a fraction of r (≤ 0.12). */
  flareGlow: 0.12,
  /** Poseidon: its trident's gold, the sea's foam and its deep. */
  poseidonGold: '#f2c14e',
  poseidonBronze: '#5a3608',
  poseidonShine: '#fff4c8',
  poseidonGem: '#36d6c3',
  poseidonFoam: '#e0f7ff',
  poseidonDeep: '#15306e',
  /** Poseidon's wave on the court: the water band and its crest. */
  waveDeep: 'rgba(40, 110, 220, 0.85)',
  waveLight: 'rgba(130, 200, 255, 0.95)',
  waveCrest: '#d9f2ff',
  waveShadow: '#123a7a',
  waveFoam: '#ffffff',
  waveAlpha: 0.62,
  /** The swell before a wave, the water draining after it, the splash at the wall. */
  swellTicks: 30,
  waveDrainTicks: 14,
  splashTicks: 26,
  /** The Hydra: its scales on the body, its heads, horns, throat, mouth and eyes. */
  hydraScale: '#0b4f3f',
  hydraHead: '#5fd2a0',
  hydraNeck: '#3fb886',
  hydraNeckBack: '#2c8f68',
  hydraFrill: '#4cc493',
  hydraBody: '#1f9a78',
  hydraHorn: '#e9e2c4',
  hydraThroat: '#cfeccf',
  hydraMouth: '#5a1322',
  hydraEye: '#ffc93c',
  /** A new head: it grows in over hydraGrowTicks; the slash and flying scales last hydraBurstTicks. */
  hydraGrowTicks: 16,
  hydraBurstTicks: 26,
  hydraSlash: '#f2fff6',
  hydraFleck: '#2fb486',
} as const;

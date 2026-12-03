// Shares of an effect's life, written once for every effect and design: a share kept between 0 and
// 1, and the ease most of them settle with.

/** `value` kept between 0 and 1. */
export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Eases out: fast at first, settling at the end. */
export const easeOut = (t: number): number => 1 - (1 - t) * (1 - t);

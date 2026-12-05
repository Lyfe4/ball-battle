// The balls of ruleset 27 (ADR 0105): the Scorpion's tail whipping in and stinging, a big hit
// breaking on the Golem's stone, the Mole digging in and bursting up, the Pirate's broadside and its
// cannonball landing, and the Trickster's card filling and its trick (ADR 0064).
import { noise, tone } from '../synth.ts';
import { C3, C4, C5, C6, D4, E5, E6, G3, G5, G6, type Voice } from './scale.ts';

export const BALLS_27_VOICES = {
  /**
   * The Scorpion's tail strikes: a thin whip of air rising, then a sharp needle of a note that drops
   * at once, over a tiny dry tick.
   */
  sting(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    noise(kit, {
      filter: 'bandpass',
      from: 2500,
      to: 6500,
      q: 6,
      at,
      length: 0.05,
      gain: 0.18 * level,
      attack: 0.03,
    });
    tone(kit, {
      type: 'triangle',
      from: E6,
      to: G5,
      glide: 0.05,
      at: at + 0.04,
      length: 0.09,
      gain: 0.16 * level,
      detune,
    });
    noise(kit, { filter: 'highpass', from: 6000, at: at + 0.04, length: 0.012, gain: 0.2 * level });
  },
  /**
   * A big hit breaks on the Golem's stone: a low gritty crunch of rock over a dull thud, and the
   * gold of its eyes flaring as a soft bell that rings on after.
   */
  stone(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    noise(kit, { filter: 'lowpass', from: 700, to: 250, at, length: 0.14, gain: 0.45 * level });
    noise(kit, {
      filter: 'bandpass',
      from: 1300,
      q: 2,
      at: at + 0.01,
      length: 0.08,
      gain: 0.18 * level,
    });
    tone(kit, {
      type: 'triangle',
      from: C3 * 1.5,
      to: C3,
      glide: 0.06,
      at,
      length: 0.12,
      gain: 0.3 * level,
      detune,
    });
    tone(kit, { from: E5, at: at + 0.05, length: 0.45, gain: 0.07 * level, detune, attack: 0.02 });
    tone(kit, { from: E5 * 2.76, at: at + 0.05, length: 0.18, gain: 0.025 * level, detune });
  },
  /**
   * The Mole dives: four slow scrabbles of earth, low and muffled, over a note sinking out of hearing.
   */
  dig(kit, at) {
    [1100, 800, 1000, 700].forEach((hz, index) => {
      noise(kit, {
        filter: 'bandpass',
        from: hz,
        to: hz * 0.6,
        q: 1.2,
        at: at + index * 0.09,
        length: 0.07,
        gain: 0.26 - index * 0.04,
      });
    });
    tone(kit, { type: 'triangle', from: C3, to: C3 / 2, glide: 0.4, at, length: 0.42, gain: 0.16 });
  },
  /**
   * The Mole bursts up: a rush of earth rising into a low pop, then clods pattering down around it.
   */
  burst(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    noise(kit, {
      filter: 'lowpass',
      from: 300,
      to: 2200,
      at,
      length: 0.14,
      gain: 0.35 * level,
      attack: 0.08,
    });
    tone(kit, {
      type: 'triangle',
      from: C3,
      to: C4,
      glide: 0.1,
      at,
      length: 0.16,
      gain: 0.26 * level,
      detune,
    });
    [1500, 1100, 1800, 1300].forEach((hz, index) => {
      noise(kit, {
        filter: 'bandpass',
        from: hz,
        q: 3,
        at: at + 0.15 + index * 0.045,
        length: 0.03,
        gain: (0.22 - index * 0.04) * level,
      });
    });
  },
  /**
   * The Pirate's broadside: a crack of powder, then two short booms well apart, one from each side,
   * each a quick falling note under a puff of smoke.
   */
  broadside(kit, at) {
    for (const [after, level] of [
      [0, 1],
      [0.16, 0.8],
    ] as const) {
      const when = at + after;
      noise(kit, {
        filter: 'bandpass',
        from: 2200,
        q: 1.5,
        at: when,
        length: 0.03,
        gain: 0.3 * level,
      });
      tone(kit, {
        from: D4 / 2,
        to: G3 / 2,
        glide: 0.08,
        at: when,
        length: 0.2,
        gain: 0.4 * level,
      });
      noise(kit, {
        filter: 'lowpass',
        from: 1400,
        to: 400,
        at: when,
        length: 0.18,
        gain: 0.25 * level,
      });
    }
  },
  /** A cannonball lands: a hard knock, then a rattle of wood chips falling after it. */
  cannonHit(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    tone(kit, {
      type: 'triangle',
      from: E5 / 2,
      to: C4,
      glide: 0.04,
      at,
      length: 0.08,
      gain: 0.3 * level,
      detune,
    });
    noise(kit, { filter: 'bandpass', from: 2000, q: 3, at, length: 0.04, gain: 0.3 * level });
    [1200, 1600, 1000].forEach((hz, index) => {
      noise(kit, {
        filter: 'bandpass',
        from: hz,
        q: 5,
        at: at + 0.07 + index * 0.04,
        length: 0.025,
        gain: (0.16 - index * 0.04) * level,
      });
    });
  },
  /**
   * The Trickster's trick: a playful whoop up and back down as the two balls swap, a puff of smoke,
   * and a little sparkle as the hit lands on its sender.
   */
  trick(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    tone(kit, { from: C5, to: C6, glide: 0.07, at, length: 0.08, gain: 0.14 * level, detune });
    tone(kit, {
      from: G5,
      to: C5,
      glide: 0.08,
      at: at + 0.08,
      length: 0.1,
      gain: 0.12 * level,
      detune,
    });
    noise(kit, {
      filter: 'bandpass',
      from: 1800,
      q: 1.5,
      at: at + 0.04,
      length: 0.22,
      gain: 0.14 * level,
      attack: 0.06,
    });
    tone(kit, { from: E6, at: at + 0.18, length: 0.08, gain: 0.05 * level, detune });
    tone(kit, { from: G6, at: at + 0.23, length: 0.1, gain: 0.04 * level, detune });
  },
  /** The Trickster's card fills: a soft two-note chime, low then high, like a card turned over. */
  trickReady(kit, at) {
    tone(kit, { type: 'triangle', from: G5, at, length: 0.16, gain: 0.08, attack: 0.01 });
    tone(kit, {
      type: 'triangle',
      from: C6,
      at: at + 0.09,
      length: 0.28,
      gain: 0.08,
      attack: 0.01,
    });
  },
} satisfies Record<string, Voice>;

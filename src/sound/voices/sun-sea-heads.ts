// Ra, Poseidon and the Hydra (ADR 0096, 0064): Ra's flare and the fizzle of a charge a hit cut
// short, Poseidon's wave rushing in and the splash as it throws a ball into the wall, and the
// Hydra's hiss as a new head bursts out.
import { noise, tone } from '../synth.ts';
import { C5, E5, E6, G4, G5, G6, A4, D4, type Voice } from './scale.ts';

export const SUN_SEA_HEADS_VOICES = {
  /**
   * Ra flares: a bright chord swelling up from the middle (a rising major arpeggio in soft
   * triangles) under a breath of high air, the whole thing bright and quick to fade.
   */
  flare(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    [G4, C5, E5, G5].forEach((pitch, index) => {
      tone(kit, {
        type: 'triangle',
        from: pitch,
        to: pitch * 2,
        glide: 0.12,
        at: at + index * 0.025,
        length: 0.42,
        gain: 0.16 * level,
        attack: 0.02,
        detune,
      });
    });
    noise(kit, {
      filter: 'highpass',
      from: 2400,
      to: 6000,
      at,
      length: 0.35,
      gain: 0.16 * level,
      attack: 0.04,
    });
  },
  /**
   * A hit cuts Ra's charge short: a dry, falling sizzle, like water on a hot stone, with a small
   * sad drop under it. Quieter for a smaller charge.
   */
  fizzle(kit, at, { gain, detune }) {
    const level = 0.4 + 0.6 * gain;
    noise(kit, {
      filter: 'bandpass',
      from: 5200,
      to: 1800,
      q: 1.4,
      at,
      length: 0.22,
      gain: 0.22 * level,
    });
    tone(kit, { from: E5, to: A4, glide: 0.16, at, length: 0.18, gain: 0.08 * level, detune });
  },
  /**
   * Poseidon's wave comes in: a low rushing swell of filtered noise rising and falling, with a deep
   * round tone under it.
   */
  wave(kit, at, { gain, detune }) {
    const level = 0.5 + 0.5 * gain;
    noise(kit, {
      filter: 'lowpass',
      from: 300,
      to: 1400,
      q: 0.8,
      at,
      length: 0.6,
      gain: 0.36 * level,
      attack: 0.18,
    });
    tone(kit, {
      from: D4 / 2,
      to: G4 / 2,
      glide: 0.4,
      at,
      length: 0.5,
      gain: 0.14 * level,
      attack: 0.12,
      detune,
    });
  },
  /**
   * A carried ball crashes into the wall: a wet slap and a spray of bright droplets after it.
   */
  splash(kit, at, { gain, detune }) {
    const level = 0.6 + 0.4 * gain;
    noise(kit, { filter: 'lowpass', from: 900, at, length: 0.09, gain: 0.5 * level });
    noise(kit, {
      filter: 'highpass',
      from: 3000,
      to: 5000,
      at: at + 0.03,
      length: 0.28,
      gain: 0.2 * level,
      attack: 0.02,
    });
    [E6, G6, E6].forEach((pitch, index) => {
      tone(kit, {
        from: pitch,
        at: at + 0.05 + index * 0.05,
        length: 0.05,
        gain: 0.05 * level,
        detune,
      });
    });
  },
  /**
   * A Hydra head bursts out: a long serpent hiss (a narrow band of high noise) opening up, with a
   * short low snap of jaws at its start.
   */
  hiss(kit, at, { gain, detune }) {
    const level = 0.5 + 0.5 * gain;
    tone(kit, {
      type: 'triangle',
      from: G4 / 2,
      to: D4 / 2,
      glide: 0.05,
      at,
      length: 0.08,
      gain: 0.2 * level,
      detune,
    });
    noise(kit, {
      filter: 'bandpass',
      from: 4200,
      to: 6800,
      q: 6,
      at: at + 0.02,
      length: 0.45,
      gain: 0.3 * level,
      attack: 0.05,
    });
  },
} satisfies Record<string, Voice>;

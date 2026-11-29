// The game's sound, installed once by main.ts (like the settings menu). Anything may ask for a sound
// by name; before install, with sound off, before the first tap, or before the sound's own chunk
// (kit.ts) has come, nothing plays. A fight's ticks are heard through `fightTick`, which reads the
// arena's events (cues.ts) and lets through only what the gate allows on real time, so 2x speed and
// streams of small hits stay calm. This file is in the first script and holds only the choices and
// which control makes which sound; everything that makes a sound is the chunk, asked for at install.
import { gainOf, loadSound, saveSound, type SoundSettings } from '../app/sound-settings.ts';
import type { SimEvent, WorldState } from '../sim/types.ts';
import type { Cue } from './cues.ts';
import type { SoundKit } from './kit.ts';
import { PRESSABLE } from '../ui/press.ts';
import type { SoundName, UiCue } from './voices.ts';

/**
 * What a control says when pressed, by its `data-sound`: the key moments (Play, Send challenge,
 * Accept, Rematch) `tap`, as they always have; Back and Close `back`; a control that makes a sound
 * of its own (a pick locking in, Fight!, Hear it, the sound switch) `own`, so a tap is one sound;
 * every other control a soft `press`, half as loud as a key moment's tap.
 */
export type PressSound = 'tap' | 'back' | 'press' | undefined;

/** The sound a click on `target` makes, if any: none for a disabled or busy control. */
export function pressSoundOf(target: EventTarget | null): PressSound {
  if (!(target instanceof Element)) return undefined;
  const control = target.closest<HTMLElement>(PRESSABLE);
  if (control === null) return undefined;
  if (control instanceof HTMLButtonElement && control.disabled) return undefined;
  if (control.getAttribute('aria-disabled') === 'true') return undefined;
  if (control.getAttribute('aria-busy') === 'true') return undefined;
  const sound = control.dataset['sound'];
  if (sound === 'own') return undefined;
  return sound === 'tap' || sound === 'back' ? sound : 'press';
}

interface Installed {
  readonly storage: () => Storage;
  settings: SoundSettings;
  /** The sound itself, once its chunk has come. */
  kit?: SoundKit;
}

let installed: Installed | undefined;

/** The kit, when sound is on and its chunk has come; else nothing plays. */
const playing = (): SoundKit | undefined =>
  installed?.settings.on === true ? installed.kit : undefined;

/**
 * Starts sound for the page, with the remembered choice, and asks for the sound's chunk at once.
 * Controls sound from now on: a click (a tap, a mouse, or Enter or Space on a focused control) is
 * heard once, before its handler runs. Only a person's click: a page passing a click on, or the
 * home demo, makes none. Resolves when the chunk has come (a test's wait; the page never waits).
 */
export function installSound(storage: () => Storage): Promise<void> {
  const settings = loadSound(storage);
  const own: Installed = { storage, settings };
  installed = own;
  document.addEventListener(
    'click',
    (event) => {
      const sound = pressSoundOf(event.target);
      // Key moments too (ADR 0070): a person's click only, through the gate, so a click passed on
      // or a double tap on Play is one sound.
      if (sound !== undefined && event.isTrusted) playing()?.menuCue(sound);
    },
    { capture: true },
  );
  return import('./kit.ts').then(
    ({ createSoundKit }) => {
      own.kit = createSoundKit(gainOf(own.settings));
    },
    () => {
      // A chunk that never came (offline, a deploy since): the game plays on in silence.
    },
  );
}

export function soundSettings(): SoundSettings | undefined {
  return installed?.settings;
}

export function setSoundSettings(next: SoundSettings): void {
  if (installed === undefined) return;
  installed.settings = next;
  installed.kit?.setVolume(gainOf(next));
  saveSound(installed.storage, next);
}

/** A sound outside a fight (the countdown, the coin, a pick, the series' end). */
export function cue(name: UiCue): void {
  playing()?.cue(name);
}

/**
 * The sound board: any sound by name at `strength`, through the same gate a fight uses
 * for fight sounds, so a burst there sounds as a burst in a fight would.
 */
export function boardPlay(name: SoundName, strength = 1): void {
  playing()?.boardPlay(name, strength);
}

/**
 * One tick of a fight on screen, at real time `nowMs`: which sounds it makes, through the gate.
 * Pure reading and a little arithmetic; the sounds themselves are made after the frame.
 */
export function fightTick(
  events: readonly SimEvent[],
  previous: WorldState,
  world: WorldState,
  nowMs: number,
): void {
  playing()?.fightTick(events, previous, world, nowMs);
}

/** The sound board: one tick's cues of a fight played as sound alone, through the fight's gate. */
export function boardCues(cues: readonly Cue[]): void {
  playing()?.boardCues(cues);
}

/** Whether a sound played now would be heard: installed, on, its chunk come, audio running. */
export function soundReady(): boolean {
  return playing()?.ready() === true;
}

/** Whether sound is on: the manual offers "Hear it" only then. */
export function soundOn(): boolean {
  return installed?.settings.on === true;
}

/**
 * A ball's own sounds, one after another, as its manual page plays them (ball-sounds.ts): what its
 * ability sounds like in a fight, at full strength.
 */
export function hearBall(id: string): void {
  playing()?.hearBall(id);
}

/** A new match on screen: the gate starts over. */
export function fightReset(): void {
  installed?.kit?.fightReset();
}

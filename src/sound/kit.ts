// What makes the game's sound (ADR 0064): the engine, every voice, the fight's cues and their gate.
// A chunk of its own, asked for as the page starts (sound.ts), so the first script holds none of
// it: no sound can play before a first tap anyway, and until the chunk has come a sound is skipped
// exactly as one before that tap is, never queued.
import type { SimEvent, WorldState } from '../sim/types.ts';
import { BALL_SOUNDS } from './ball-sounds.ts';
import { cuesOf, type Cue, type FightCue } from './cues.ts';
import { createSoundEngine } from './engine.ts';
import { createGate } from './gate.ts';
import { FIGHT_RULES, MENU_RULES } from './rules.ts';
import type { Play, SoundName, UiCue } from './voices.ts';
import { VARIETY } from './variety.ts';

/** Time between a ball's sounds when the manual plays them. */
const HEAR_GAP_MS = 550;

/** The sounds, made: every call plays or skips at once, never waits and never throws. */
export interface SoundKit {
  /** A control's soft tick, through its own gate: one per tap, quieter in a quick run. */
  menuCue(name: 'tap' | 'press' | 'back'): void;
  /** A sound outside a fight (the countdown, the coin, a pick, the series' end). */
  cue(name: UiCue): void;
  /** The sound board: any sound by name at `strength`, through a fight's gate where it has one. */
  boardPlay(name: SoundName, strength: number): void;
  /** One tick of a fight on screen, at real time `nowMs` (sound.ts's `fightTick`). */
  fightTick(
    events: readonly SimEvent[],
    previous: WorldState,
    world: WorldState,
    nowMs: number,
  ): void;
  /** The sound board: one tick's cues of a fight played as sound alone. */
  boardCues(cues: readonly Cue[]): void;
  /** A ball's own sounds, one after another, as its manual page plays them. */
  hearBall(id: string): void;
  /** A new match on screen: the gate starts over. */
  fightReset(): void;
  setVolume(volume: number): void;
  /** Whether a sound played now would be heard (audio runs, after a tap). */
  ready(): boolean;
}

/** Fight sounds chosen during a frame, made after it (`flush`). */
interface Pending {
  readonly name: FightCue;
  readonly play: Play;
  readonly pan: number;
}

/** The game's sound at `volume` (0 to 1). */
export function createSoundKit(volume: number): SoundKit {
  const engine = createSoundEngine(volume);
  const gate = createGate(FIGHT_RULES);
  const menuGate = createGate(MENU_RULES);
  let turn = 0;
  let pending: Pending[] = [];
  let flushing = false;

  const nextDetune = (): number => {
    turn = (turn + 1) % VARIETY.length;
    return VARIETY[turn] ?? 0;
  };

  /**
   * Makes the frame's sounds once the frame is done: a timer runs after the browser has drawn, so
   * building audio nodes never lengthens a frame (iPhone Low Power Mode gives each 33 ms, ADR
   * 0063). Each sound is scheduled a few ms ahead on the audio clock anyway (engine.ts), so the
   * wait is not heard.
   */
  const flush = (): void => {
    flushing = false;
    const due = pending;
    pending = [];
    for (const one of due) engine.play(one.name, one.play, one.pan);
  };

  return {
    menuCue(name) {
      const [share = 0] = menuGate.pass([{ kind: name, strength: 1 }], performance.now());
      if (share > 0) engine.play(name, { gain: share, detune: nextDetune() });
    },
    cue(name) {
      engine.play(name, { gain: 1, detune: 0 });
    },
    boardPlay(name, strength) {
      if (!(name in FIGHT_RULES)) {
        engine.play(name, { gain: 1, detune: 0 });
        return;
      }
      const kind = name as FightCue;
      const [share = 0] = gate.pass([{ kind, strength }], performance.now());
      if (share > 0) {
        engine.play(kind, { gain: share * (0.45 + 0.55 * strength), detune: nextDetune() });
      }
    },
    fightTick(events, previous, world, nowMs) {
      // Pure reading and a little arithmetic here; the sounds themselves are made after the frame.
      if (!engine.ready()) return;
      const cues = cuesOf(events, previous, world);
      if (cues.length === 0) return;
      const gains = gate.pass(cues, nowMs);
      cues.forEach((one, index) => {
        const share = gains[index] ?? 0;
        if (share <= 0) return;
        // Light hits are still heard: strength sets the level from 45% up.
        const gain = share * (0.45 + 0.55 * one.strength);
        pending.push({ name: one.kind, play: { gain, detune: nextDetune() }, pan: one.pan });
      });
      if (pending.length > 0 && !flushing) {
        flushing = true;
        setTimeout(flush, 0);
      }
    },
    boardCues(cues) {
      const gains = gate.pass(cues, performance.now());
      cues.forEach((one, index) => {
        const share = gains[index] ?? 0;
        if (share > 0) {
          const play = { gain: share * (0.45 + 0.55 * one.strength), detune: nextDetune() };
          engine.play(one.kind, play, one.pan);
        }
      });
    },
    hearBall(id) {
      (BALL_SOUNDS[id] ?? []).forEach((name, index) => {
        setTimeout(() => {
          engine.play(name, { gain: 0.9, detune: 0 });
        }, index * HEAR_GAP_MS);
      });
    },
    fightReset() {
      gate.reset();
      pending = [];
    },
    setVolume(level) {
      engine.setVolume(level);
    },
    ready: () => engine.ready(),
  };
}

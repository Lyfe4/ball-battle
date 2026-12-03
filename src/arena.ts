// The arena: the match on screen, its battle-feel effects and the frame loop that advances it
// (ADR 0007). main.ts decides which match to show and which screen is up; this module only plays
// and draws one match at a time.
import {
  advanceFrame,
  interpolationAlpha,
  heldFrameMs,
  settleHold,
  startPlayback,
  type Playback,
} from './app/playback.ts';
import { reducedMotion } from './app/motion.ts';
import { isClockBusy } from './app/presentation-clock.ts';
import { MAX_FRAME_MS } from './app/fixed-step.ts';
import { scaleFrame } from './app/speed.ts';
import type { Tips } from './app/tips.ts';
import { fitCanvasToContainer } from './render/canvas.ts';
import { createDrift } from './render/drift.ts';
import { drawWorld } from './render/draw.ts';
import { createEffects } from './render/effects.ts';
import { createArenaTicks } from './arena-ticks.ts';
import { interpolateWorld } from './render/interpolate.ts';
import { createMoments } from './render/moments.ts';
import { smearsOf } from './render/motion-smear.ts';
import { createRewinds } from './render/rewind.ts';
import { createSourceChips } from './render/source-chips.ts';
import { cue, fightReset, fightTick } from './sound/sound.ts';
import { introLook } from './render/motion.ts';
import { theme } from './render/theme.ts';
import { step } from './sim/step.ts';
import type { Side } from './sim/series.ts';
import type { DefinitionLookup, WorldState } from './sim/types.ts';
import { createArenaTips } from './ui/arena-tips.ts';
import type { FrameTip } from './ui/frame-tip.ts';
import { createReadyCard, type ReadyMoment } from './ui/ready-card.ts';
import { settingsCoverCourt } from './ui/settings-menu.ts';
import { element } from './ui/dom.ts';
import type { Box } from './ui/tooltip-place.ts';
import { createWinnerSticker } from './ui/winner-sticker.ts';

/** What the arena needs from the page around it. */
export interface ArenaHost {
  /** True while something covers the match (a dialog): no time passes, like a hidden tab. */
  isPaused(): boolean;
  /**
   * How fast real time plays at the shown world's `tick`: the chosen speed (a tutorial round's
   * start slower, tutorial-pace.ts), or a live fight's rate (1, or catching up).
   */
  readonly speed: (tick: number) => number;
  /** After a frame's ticks: the series records a finished match here. */
  afterTicks(world: WorldState): void;
  /**
   * After every draw, with the sim's latest world, whether the result is showing, and whether the
   * Winner sticker's moment is over: a screen that dims or covers the arena waits for that, so the
   * celebration plays at full brightness (ADR 0033).
   */
  drawn(world: WorldState, resultShown: boolean, celebrated: boolean): void;
  /** Tips in the arena (ADR 0036). */
  readonly tips: Tips;
  /** What the match on screen is: the home demo, a Free play match or a series round (ADR 0037). */
  moment(): ReadyMoment;
  /** The player's side of the match on screen; undefined in Free play (the ready card's mark). */
  yourSide(): Side | undefined;
  /** Says once, after a fight, why fights drawn at about 30 a second look less smooth (ADR 0063). */
  readonly frameTip: FrameTip;
}

/**
 * The intro left while a match is held on its ready moment: every ball has popped in, and the rest
 * of the intro (a short beat) runs after Fight! before the first tick.
 */
const READY_FLOOR_MS = theme.introMs - theme.introStaggerMs - theme.introPopMs;
/** A frame at 60 Hz: how a live fight already under way is played on to its moment. */
const LIVE_FRAME_MS = 1000 / 60;

export interface Arena {
  /**
   * Puts a new match on screen: playback and effects start over. `finished` shows a match that has
   * already ended as it ended: no intro, no Fight! to wait on, no effects to replay.
   */
  show(world: WorldState, finished?: boolean): void;
  /**
   * A live fight (ADR 0053) already `elapsedMs` of real time under way at 1x: the match is played
   * on headlessly to that moment, effects and all, then shown from there.
   */
  showAt(world: WorldState, elapsedMs: number): void;
  /** Starts a match held on its ready moment, as Fight! would: a live fight at its server time. */
  release(): void;
  /** The ready card's countdown in place of Fight! (a live fight), or none. */
  countdown(text: string | undefined): void;
  /** Draws the match on screen again (e.g. after the HUD changed around it). */
  redraw(): void;
  /** Sizes the canvas to the layout as it stands and draws it: the first screen is laid out. */
  readonly fit: () => void;
  /** The sim's latest world. */
  world(): WorldState;
  /** Focuses what the player does next: Fight! when the match waits on it, else the arena. */
  focus(): void;
  /** True once the match's intro has played and both balls are fully drawn. */
  introOver(): boolean;
  /**
   * Real time played since the match left its ready moment (Fight!, a live fight's release, or the
   * point `showAt` put it at): a live fight compares it with the server's clock to catch up.
   */
  playedMs(): number;
  /** The drawn court on screen, if it shows (none behind a setup screen, ADR 0044). */
  readonly court: () => Box | undefined;
}

/**
 * Plays `initial` at once and keeps the frame loop running for the life of the page. Each frame
 * advances the fixed-step sim on presentation time, applies the events' effects and draws when
 * anything moved.
 */
export function createArena(
  canvas: HTMLCanvasElement,
  container: HTMLElement,
  lookup: DefinitionLookup,
  initial: WorldState,
  host: ArenaHost,
): Arena {
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('Canvas 2D is not supported in this browser');
  const ctx = context;
  const effects = createEffects();
  const rewinds = createRewinds();
  const moments = createMoments();
  const drift = createDrift();
  const sourceChips = createSourceChips();
  const reducedMotionQuery = reducedMotion();
  let playback: Playback = startPlayback(initial, theme.introMs);
  let lastFrameMs: number | undefined;
  /** The worlds drawn on the last frames (blended), oldest first, and this frame's real length. */
  let drawnBefore: WorldState[] = [];
  let drawingFrameMs = 0;
  let canvasView = { canvasPixels: 0, cssPixels: 0 };
  /**
   * Set when a frame threw (the sim throws on purpose for impossible values): the match stops where
   * it was and a message shows, until the next `show`. The loop itself keeps running.
   */
  let failed = false;
  const failure = element(
    'p',
    'arena-error',
    'Something went wrong in this match, so it stopped. Reload the page to try again.',
  );
  failure.setAttribute('role', 'alert');
  failure.hidden = true;
  container.append(failure);
  const sticker = createWinnerSticker(container, lookup);
  // The page's caption line under the match; an arena without the page (a test) keeps its own.
  const caption = document.getElementById('arena-caption') ?? element('p', 'arena-caption');
  const tips = createArenaTips(container, caption, lookup, host.tips);
  /** Each tick on screen, a knockout's finishing ability seen through (finish.ts). */
  const onScreen = createArenaTicks({ effects, rewinds, moments, sourceChips, tips });
  /** True while the match waits on its ready moment's Fight! (ADR 0037): no tick runs. */
  let held = false;
  /** Real time played since the match left its ready moment, at whatever rate it ran. */
  let played = 0;
  /** The frame being played: its real time, counted in `playedMs` before its rate is chosen. */
  let pending = 0;
  /**
   * Whether the fight's ticks are heard: not the home demo (a first impression, before any choice)
   * and not a live fight being played on headlessly to its moment, which would sound every skipped
   * hit at once.
   */
  let audible = false;
  /** The countdown line last shown, so a line asked for again is not heard again. */
  let counted = '';
  const ready = createReadyCard(container, lookup, host.tips, () => {
    cue('fight');
    held = false;
    played = 0;
    lastFrameMs = undefined;
    canvas.focus({ preventScroll: true });
  });

  /**
   * Draws the world between the last two ticks (so motion is smooth at any refresh rate) with
   * every effect at the current effect time.
   */
  function render(): void {
    const { world, effectMs: now } = playback;
    // The device's setting or the game's, each frame (motion.ts): either can change mid-fight.
    const reduced = reducedMotionQuery.matches;
    effects.setReducedMotion(reduced);
    const shown = onScreen.finishes.drawn(world, now);
    const drawn = interpolateWorld(playback.previous, shown, interpolationAlpha(playback));
    const smears = smearsOf(drawnBefore, drawn, drawingFrameMs, reduced);
    drawnBefore = [...drawnBefore, drawn].slice(-theme.smearFrames);
    drift.update(drawn, now, reduced);
    drawWorld(ctx, drawn, lookup, canvasView, {
      flash: (ballId) => effects.flash(ballId, now),
      heal: (ballId) => effects.heal(ballId, now),
      healAmount: (ballId) => effects.healAmount(ballId),
      sparks: effects.sparks(now),
      strikes: effects.strikes(now),
      shake: effects.shake(now),
      squash: (ballId) => effects.squash(ballId, now),
      ghost: (ballId, health) => effects.ghost(ballId, health, now),
      particles: effects.particles(now),
      knockouts: effects.knockouts(now),
      winner: effects.winner(now),
      intro: (index) => introLook(index, now, reduced),
      glance: (ballId) => effects.glance(ballId, now),
      duck: (ballId) => effects.duck(ballId, now),
      rewinds: rewinds.trails(now),
      splits: moments.splits(now),
      snaps: moments.snaps(now),
      pops: moments.pops(now),
      copyPops: moments.copyPops(now),
      lances: moments.lances(now),
      drift: (ballId) => drift.of(ballId),
      smears,
      chips: sourceChips.chips(now),
      reducedMotion: reduced,
    });
    // Due just after a knockout's slow-mo, or at once for a time-limit end.
    sticker.update(world, effects.stickerVisible(now));
    const over = world.match.status === 'finished' && effects.celebrationOver(now);
    // A tip belongs to the fight: once it is over it goes (idempotent; DOM writes only on change),
    // never left on the dimmed court between rounds as text at 30% opacity.
    if (over) tips.start(false);
    tips.update(drawn, now, reduced);
    host.drawn(world, effects.resultVisible(now), effects.celebrationOver(now));
    host.frameTip.settle(over);
  }

  /**
   * One frame. Scheduled before anything can throw, so an error never stops the loop silently: it
   * stops this match with a visible message, and the next match shown plays normally.
   */
  function frame(nowMs: number): void {
    requestAnimationFrame(frame);
    if (failed) return;
    try {
      advance(nowMs);
    } catch (error) {
      failed = true;
      lastFrameMs = undefined;
      failure.hidden = false;
      console.error('The match stopped: a frame threw.', error);
    }
  }

  function advance(nowMs: number): void {
    // The match pauses while a dialog covers it, like a hidden tab: no time passes, so it carries
    // on exactly where it stopped. The loop asks rather than listening for the dialog's close
    // event, which did not fire in a background tab (ADR 0011). Settings over the court hold it the
    // same way until they close, so nothing is missed (ADR 0044).
    if (host.isPaused() || settingsCoverCourt()) {
      lastFrameMs = undefined;
      return;
    }
    // Held and fully popped in: nothing moves until Fight!, so nothing is drawn either.
    if (held && playback.clock.introMs <= READY_FLOOR_MS) {
      lastFrameMs = nowMs;
      return;
    }
    if (lastFrameMs !== undefined) {
      const wasBusy = isClockBusy(playback.clock);
      const resultWasShown = effects.resultVisible(playback.effectMs);
      const wasCelebrated = effects.celebrationOver(playback.effectMs);
      // The rate is chosen for the moment this frame shows, so it counts this frame's time too.
      pending = held ? 0 : Math.min(Math.max(nowMs - lastFrameMs, 0), MAX_FRAME_MS);
      const frameMs = scaleFrame(nowMs - lastFrameMs, host.speed(playback.world.tick));
      pending = 0;
      // Counted as the clock counts it: a stalled frame plays at most MAX_FRAME_MS.
      if (!held) played += Math.min(Math.max(frameMs, 0), MAX_FRAME_MS);
      // A fight frame's real gap: sustained slow frames earn a line after the fight.
      if (!held && playback.world.match.status === 'running') {
        host.frameTip.frame(nowMs - lastFrameMs);
      }
      const ticks = play(frameMs);
      host.afterTicks(playback.world);
      // Draw every frame while the match runs (balls move between ticks), while the intro, a
      // hit-stop or slow-mo runs, after the match ends while effects (the knockout sequence, the
      // final flash) play out, and on the frame the result appears: its delay outlasts every
      // effect, so without this the result (and its buttons) would wait for some unrelated redraw.
      const running = playback.world.match.status === 'running';
      const busy = wasBusy || isClockBusy(playback.clock);
      const resultAppeared =
        effects.resultVisible(playback.effectMs) !== resultWasShown ||
        effects.celebrationOver(playback.effectMs) !== wasCelebrated;
      if (
        running ||
        ticks > 0 ||
        busy ||
        resultAppeared ||
        effects.isActive(playback.effectMs) ||
        rewinds.isActive(playback.effectMs) ||
        moments.isActive(playback.effectMs) ||
        onScreen.finishes.running(playback.effectMs) ||
        sourceChips.isActive(playback.effectMs) ||
        tips.isActive(playback.effectMs)
      ) {
        drawingFrameMs = nowMs - lastFrameMs;
        render();
        drawingFrameMs = 0;
      }
    }
    lastFrameMs = nowMs;
  }

  /**
   * Plays `frameMs` of presentation time: whole ticks as the clock allows, their effects applied.
   * Held on the ready moment, the pop-in plays, then time stops before the first tick, at exactly
   * the same moment however the frames fell, so the same opening is drawn every time it is shown.
   * Returns how many ticks ran.
   */
  function play(frameMs: number): number {
    const reduced = reducedMotionQuery.matches;
    const outcome = advanceFrame(
      playback,
      held ? heldFrameMs(playback.clock, frameMs, READY_FLOOR_MS) : frameMs,
      (world) => step(world, lookup),
      ({ result }) => onScreen.feel(result, reduced),
    );
    playback = held
      ? settleHold(outcome.playback, theme.introMs, READY_FLOOR_MS)
      : outcome.playback;
    onScreen.played(outcome.ticks, playback, reduced, (events, previous, result) => {
      if (audible && events.length > 0)
        fightTick(events, previous, result.world, performance.now());
    });
    return outcome.ticks.length;
  }

  // Browsers pause requestAnimationFrame in hidden tabs. Restart timing on return so the match
  // picks up where it paused instead of counting the time away.
  document.addEventListener('visibilitychange', () => {
    lastFrameMs = undefined;
  });

  const canvasFit = fitCanvasToContainer(canvas, container, (size) => {
    canvasView = { canvasPixels: size.pixels, cssPixels: size.cssPixels };
    render();
  });
  requestAnimationFrame(frame);

  return {
    show(world, finished = false) {
      failed = false;
      failure.hidden = true;
      const moment = host.moment();
      tips.start(moment !== 'demo' && moment !== 'still' && !finished);
      audible = moment !== 'demo' && moment !== 'still' && !finished;
      host.frameTip.start(audible);
      counted = '';
      fightReset();
      // A finished match never waits on Fight!: the ready card treats it as it treats the demo.
      held = ready.start(world, finished ? 'demo' : moment, host.yourSide());
      // A finished match starts with its intro already over, so both balls are drawn at once.
      playback = finished
        ? { ...startPlayback(world, 0), effectMs: theme.introMs }
        : startPlayback(world, theme.introMs);
      effects.reset();
      onScreen.finishes.reset();
      rewinds.reset();
      moments.reset();
      sourceChips.reset();
      played = 0;
      lastFrameMs = undefined;
      drawnBefore = [];
      render();
    },
    showAt(world, elapsedMs) {
      this.show(world);
      ready.release();
      held = false;
      played = Math.max(0, elapsedMs);
      // Frame by frame at 60 Hz, as a page that had been watching would have played it, silently.
      const heard = audible;
      audible = false;
      for (let left = elapsedMs; left > 0; left -= LIVE_FRAME_MS) {
        play(Math.min(left, LIVE_FRAME_MS));
      }
      audible = heard;
      lastFrameMs = undefined;
      render();
    },
    release() {
      if (ready.release()) {
        cue('fight');
        held = false;
        played = 0;
        lastFrameMs = undefined;
      }
    },
    countdown(text) {
      const line = text ?? '';
      // Heard as each line appears, on the timer set for its moment: the same moment on both phones.
      if (line !== counted && line !== '') cue(/^\d$/.test(line) ? 'count' : 'getReady');
      counted = line;
      ready.countdown(text);
    },
    redraw: render,
    fit: () => {
      canvasFit.fit();
    },
    focus() {
      if (!ready.focus()) canvas.focus();
    },
    world: () => playback.world,
    introOver: () => playback.effectMs >= theme.introMs,
    playedMs: () => played + pending,
    court() {
      const box = canvas.getBoundingClientRect();
      return box.width > 0 && box.height > 0 ? box : undefined;
    },
  };
}

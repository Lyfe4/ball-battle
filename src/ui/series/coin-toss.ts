import { TOSS_FLIP_MS } from '../../api/live.ts';
import { catchUpRate } from '../../app/live-play.ts';
import {
  coinFace,
  offlineToss,
  nextStageChange,
  tossStage,
  tossWords,
  type TossStage,
  type TossTimes,
} from '../../app/coin-toss.ts';
import type { Side } from '../../sim/series.ts';
import { cue } from '../../sound/sound.ts';
import { element, setAttr, setText } from '../dom.ts';
import { BOT_SEATS, otherSide, type Seats } from './seats.ts';
import type { SeriesMoment } from './series-view.ts';
import { reducedMotion as motionQuery } from '../../app/motion.ts';

/** One toss to show: who won it, a key that names it, the seats, and its moments on `now`'s clock. */
export interface TossPlay {
  readonly first: Side;
  readonly key: string;
  readonly seats: Seats;
  readonly times: TossTimes;
  /** The clock `times` are on: this device's (offline) or the server's as this page knows it. */
  readonly now: () => number;
  /** The words under the coin, when not who shows first (the draft's: who picks first). */
  readonly words?: (stage: TossStage) => string;
}

export interface CoinToss {
  readonly element: HTMLElement;
  /** Shows `play` at its stage now (hidden when undefined or over); returns that stage. */
  show(play: TossPlay | undefined): TossStage | undefined;
}

/**
 * The flip: up, five whole turns, down onto the winner's face with a squash. It rises by a share of
 * the coin's own height (a translate percentage), so it scales with the coin at every screen size.
 */
const FLIP: Keyframe[] = [
  {
    offset: 0,
    transform: 'translateY(0) rotateX(0deg) scale(1, 1)',
    easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)',
  },
  {
    offset: 0.42,
    transform: 'translateY(-70%) rotateX(1080deg) scale(1.08, 1.08)',
    easing: 'cubic-bezier(0.6, 0, 0.9, 0.45)',
  },
  { offset: 0.8, transform: 'translateY(0) rotateX(1800deg) scale(1, 1)', easing: 'ease-out' },
  {
    offset: 0.88,
    transform: 'translateY(0) rotateX(1800deg) scale(1.12, 0.84)',
    easing: 'ease-out',
  },
  { offset: 1, transform: 'translateY(0) rotateX(1800deg) scale(1, 1)' },
];
/** A flip joined later than this into it makes no sound: the ting would no longer match the coin. */
const JOIN_SOUND_MS = 300;

/** The stages in the order a toss passes through them: a shown toss never goes back. */
const ORDER: readonly TossStage[] = ['ready', 'flipping', 'landed', 'done'];
const later = (one: TossStage, other: TossStage | undefined): TossStage =>
  other !== undefined && ORDER.indexOf(other) > ORDER.indexOf(one) ? other : one;

/** The shadow under it shrinks and fades as the coin rises. */
const SHADOW: Keyframe[] = [
  { offset: 0, transform: 'scale(1)', opacity: 1, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
  {
    offset: 0.42,
    transform: 'scale(0.55)',
    opacity: 0.45,
    easing: 'cubic-bezier(0.6, 0, 0.9, 0.45)',
  },
  { offset: 0.8, transform: 'scale(1)', opacity: 1 },
  { offset: 1, transform: 'scale(1)', opacity: 1 },
];

/**
 * Reveal's coin toss as a moment (ADR 0061), the same part offline and live: a big Sticker Pop coin,
 * "You" on the player's yellow face and the other side's short label ("Bot", "P4821") on the pink
 * one, that flips for TOSS_FLIP_MS and lands on the winner, then says who shows first in full under
 * it. Live, "Get ready" comes first, and a page that learns of the toss late joins the flip where it
 * has got to (the animation's own clock), so both phones show the same moment. With reduced motion
 * the coin stays still, a "?" over it, and fades to the winner's face as it lands.
 */
export function createCoinToss(onStage: () => void): CoinToss {
  const root = element('div', 'coin-toss');
  root.hidden = true;
  const stage = element('div', 'coin-toss-stage');
  stage.setAttribute('aria-hidden', 'true');
  const coin = element('div', 'coin-toss-coin');
  const front = element('span', 'coin-toss-face');
  const back = element('span', 'coin-toss-face coin-toss-back');
  const frontLabel = element('span', 'coin-toss-label');
  const backLabel = element('span', 'coin-toss-label');
  front.append(frontLabel);
  back.append(backLabel);
  coin.append(front, back, element('span', 'coin-toss-blank', '?'));
  const shadow = element('div', 'coin-toss-shadow');
  stage.append(coin, shadow);
  const words = element('p', 'coin-toss-words');
  words.setAttribute('aria-live', 'polite');
  root.append(stage, words);

  const reducedMotion = motionQuery();
  /** A face's label: one of four or five characters ("P4821") is set smaller, to fit the coin. */
  const label = (node: HTMLElement, text: string) => {
    setText(node, text);
    setAttr(node, 'data-long', String(text.length > 3));
  };
  let current: TossPlay | undefined;
  let shown: TossStage | undefined;
  let timer: number | undefined;
  let flips: Animation[] = [];

  function stopFlip(): void {
    for (const flip of flips) flip.cancel();
    flips = [];
  }

  /** The flip from where it has got to (`elapsed` ms in), on the animation's own clock. */
  function startFlip(elapsed: number): void {
    stopFlip();
    if (reducedMotion.matches) return;
    flips = [coin.animate(FLIP, TOSS_FLIP_MS), shadow.animate(SHADOW, TOSS_FLIP_MS)];
    for (const flip of flips) flip.currentTime = Math.min(TOSS_FLIP_MS, Math.max(0, elapsed));
  }

  /**
   * The flip steered towards where it should be `elapsed` ms in: live, this page's estimate of the
   * server's clock improves with each answer, and a toss comes right after the start, when the
   * estimate rests on an answer or two and can move by hundreds of ms. Put straight back there, the
   * coin jumped, or flipped again from part-way (a playtest saw it stutter on the first game, the
   * one whose clock is new). Like a live fight (ADR 0063) it runs a little faster or slower instead
   * until it is on the clock again, so it always plays smoothly and still lands with the other
   * phone's.
   */
  function keepTime(elapsed: number): void {
    const at = Math.min(TOSS_FLIP_MS, Math.max(0, elapsed));
    for (const flip of flips) {
      if (flip.playState === 'finished') continue;
      flip.playbackRate = catchUpRate(at - Number(flip.currentTime ?? 0));
    }
  }

  /**
   * Draws the stage now and sets one timer for the moment it next changes. Asked again with the same
   * toss (every display tick live), it re-reads the clock: the stage, the flip and the timer follow
   * a better estimate of the server's time.
   */
  function draw(): TossStage | undefined {
    if (timer !== undefined) window.clearTimeout(timer);
    timer = undefined;
    const play = current;
    if (play === undefined) {
      root.hidden = true;
      stopFlip();
      shown = undefined;
      return undefined;
    }
    const now = play.now();
    // Forwards only: a clock estimate that moves back never takes the coin back to Get ready.
    const next = later(tossStage(play.times, now), shown);
    root.hidden = next === 'done';
    // A flip under way runs to its landing on its own clock, steered, never cut short or restarted.
    if (next === 'flipping' || next === 'landed') keepTime(now - play.times.flipAt);
    if (next !== shown) {
      if (next === 'flipping') startFlip(now - play.times.flipAt);
      else if (next !== 'landed') stopFlip();
      // Heard only from its start: a page that joins the flip late, or sees it landed, stays quiet.
      if (next === 'flipping' && now - play.times.flipAt < JOIN_SOUND_MS) cue('coinFlip');
      if (next === 'landed' && shown === 'flipping') cue('coinLand');
      shown = next;
      setAttr(root, 'data-stage', next);
      setText(words, play.words?.(next) ?? tossWords(next, play.first, play.seats));
    }
    const wait = nextStageChange(play.times, now);
    if (wait !== undefined) {
      timer = window.setTimeout(() => {
        draw();
        onStage();
      }, wait);
    }
    return next;
  }

  return {
    element: root,
    show(play) {
      const same =
        play?.key === current?.key &&
        play?.times.flipAt === current?.times.flipAt &&
        play?.times.doneAt === current?.times.doneAt;
      if (same && shown !== undefined) return draw();
      current = play;
      shown = undefined;
      if (play !== undefined) {
        // The winner's face lands up; the colours follow the seats: yellow is always the player's.
        setAttr(coin, 'data-first', play.first === play.seats.you ? 'you' : 'them');
        label(frontLabel, coinFace(play.seats, play.first));
        label(backLabel, coinFace(play.seats, otherSide(play.first)));
      }
      return draw();
    },
  };
}

export interface SeriesToss {
  readonly element: HTMLElement;
  /**
   * Shows round 1's toss (`first`, who won it; undefined when there is none) while it plays; true
   * until it is over. Live, its times are the server's (none before both players are here);
   * otherwise it flips as the pick (`picking`) first shows, once per series.
   */
  tossing(moment: SeriesMoment, first: Side | undefined, picking: boolean): boolean;
}

/** The series panel's toss: a rematch opened here offline, or a live match. */
export function createSeriesToss(onStage: () => void): SeriesToss {
  const toss = createCoinToss(onStage);
  const tossed = new Map<number, TossTimes>();
  const deviceNow = () => Date.now();
  return {
    element: toss.element,
    tossing(moment, first, picking) {
      const seed = moment.state.setup.seed;
      let times: TossTimes | undefined;
      if (first !== undefined && moment.online?.live === true) times = moment.online.toss;
      else if (first !== undefined) {
        times = tossed.get(seed);
        if (times === undefined && picking) {
          times = offlineToss(deviceNow());
          tossed.set(seed, times);
        }
      }
      const stage = toss.show(
        first === undefined || times === undefined
          ? undefined
          : {
              first,
              key: String(seed),
              seats: moment.seats ?? BOT_SEATS,
              times,
              now: moment.online?.now ?? deviceNow,
            },
      );
      return stage !== undefined && stage !== 'done';
    },
  };
}

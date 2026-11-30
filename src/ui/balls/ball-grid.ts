import { drawBallIcon } from '../../render/ball-icon.ts';
import type { BallDefinition } from '../../sim/types.ts';
import { MARKS, STRONG_MARKS } from './marks.ts';
import { element, setText } from '../dom.ts';
import { markSymbol } from '../symbol-tooltip.ts';
import { gridMove } from '../grid-nav.ts';
import type { Level } from '../../sim/counter-map.ts';
import type { Lean } from './matchups.ts';

/** Drawing size on a tile, in CSS pixels: big enough that the designs carry the tile. */
const TILE_ICON_PX = 56;
/** The small drawing beside a mark of the ball it is against (the draft's hints). */
const VS_ICON_PX = 16;

export interface BallGridState {
  /** Tiles shown as chosen (aria-pressed). */
  readonly pressed: readonly string[];
  /** Tiles that can't be picked, each with a short note shown on it (e.g. "In slot 2"). */
  readonly unavailable?: ReadonlyMap<string, string>;
  /**
   * A short note on a tile that can still be tapped, shown on it and read with its name (the
   * lineup's "Slot 2 ✕": a tap takes the ball out). `spoken` is the note in words.
   */
  readonly notes?: ReadonlyMap<string, { readonly shown: string; readonly spoken: string }>;
  /**
   * ▲ or ▼ on each tile for how it fares against `against` (quick match), or against a ball of its
   * own (`againstOf`: the draft's hint against the bot's picks, ADR 0095).
   */
  readonly marks?: {
    readonly against: string;
    /** Each tile's own opponent, by name, where tiles differ. */
    readonly againstOf?: ReadonlyMap<string, string>;
    readonly leans: ReadonlyMap<string, Lean>;
    /** Each tile's level against the other ball, when not even (ADR 0073). */
    readonly levels?: ReadonlyMap<string, Level | undefined>;
    /** Each mark's tooltip, naming both balls and who has the edge (ADR 0037). */
    readonly tips?: ReadonlyMap<string, readonly string[]>;
    /**
     * The ball each tile's mark is against, drawn small beside the mark (the draft, where every
     * tile's mark is against one of several balls: so it says which).
     */
    readonly againstBall?: ReadonlyMap<string, BallDefinition>;
  };
}

export interface BallGrid {
  readonly element: HTMLElement;
  update(state: BallGridState): void;
  /** Moves focus into the grid: to `id`, else the first pressed tile, else the first available. */
  focus(id?: string): void;
}

export interface BallGridOptions {
  /** Names the group for screen readers, e.g. "Balls". */
  readonly label: string;
  readonly onPick: (id: string) => void;
}

/**
 * Every ball as a tile: the real drawing, large, and the name, no description (the manual
 * holds that), so the whole roster fits on a phone screen without scrolling or clipping. Tiles are
 * buttons in a group with roving focus: arrows, Home and End move, Enter or Space picks, Tab leaves
 * the grid in one step (ADR 0011). Shared by the quick-match setup, the lineup and the manual.
 */
export function createBallGrid(
  balls: readonly BallDefinition[],
  options: BallGridOptions,
): BallGrid {
  const grid = element('div', 'ball-grid');
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', options.label);
  let state: BallGridState = { pressed: [] };

  const tiles = balls.map((ball) => {
    const tile = element('button', 'ball-tile choice');
    tile.type = 'button';
    tile.dataset['ballId'] = ball.id;
    const icon = element('canvas', 'ball-tile-icon');
    icon.setAttribute('aria-hidden', 'true');
    drawBallIcon(icon, ball, TILE_ICON_PX);
    const mark = element('span', 'ball-tile-mark');
    mark.setAttribute('aria-hidden', 'true');
    const note = element('span', 'ball-tile-note');
    const name = element('span', 'ball-tile-name', ball.name);
    const vs = element('canvas', 'ball-tile-vs');
    vs.setAttribute('aria-hidden', 'true');
    vs.hidden = true;
    tile.append(mark, vs, icon, name, note);
    tile.addEventListener('click', () => {
      if (tile.getAttribute('aria-disabled') === 'true') return;
      options.onPick(ball.id);
    });
    return { tile, mark, vs, note, ball, vsShown: '' };
  });
  grid.append(...tiles.map(({ tile }) => tile));

  grid.addEventListener('keydown', (event) => {
    const index = tiles.findIndex(({ tile }) => tile === document.activeElement);
    if (index < 0) return;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const next = gridMove(index, event.key, tiles.length, columns);
    if (next === undefined) return;
    event.preventDefault();
    focusTile(next);
  });

  /** Roving focus: only one tile is in the tab order, so Tab leaves the grid in one step. */
  function rove(index: number): void {
    tiles.forEach(({ tile }, i) => {
      tile.tabIndex = i === index ? 0 : -1;
    });
  }

  function focusTile(index: number): void {
    rove(index);
    tiles[index]?.tile.focus();
  }

  /** The tile that should hold the tab stop: the first pressed, else the first available. */
  function homeIndex(): number {
    const pressed = tiles.findIndex(({ ball }) => state.pressed.includes(ball.id));
    if (pressed >= 0) return pressed;
    return Math.max(
      0,
      tiles.findIndex(({ ball }) => state.unavailable?.has(ball.id) !== true),
    );
  }

  function update(next: BallGridState): void {
    state = next;
    for (const entry of tiles) {
      const { tile, mark, vs, note, ball } = entry;
      tile.setAttribute('aria-pressed', String(next.pressed.includes(ball.id)));
      const reason = next.unavailable?.get(ball.id);
      if (reason === undefined) tile.removeAttribute('aria-disabled');
      else tile.setAttribute('aria-disabled', 'true');
      const tapNote = next.notes?.get(ball.id);
      setText(note, reason ?? tapNote?.shown ?? '');
      const spoken = reason ?? tapNote?.spoken;
      const lean = next.marks?.leans.get(ball.id) ?? 'even';
      // Even is left blank in a grid, so the counters stand out (the legend says so).
      const strong = lean !== 'even' && next.marks?.levels?.get(ball.id) === 'strong';
      setText(mark, lean === 'even' ? '' : strong ? STRONG_MARKS[lean] : MARKS[lean]);
      mark.dataset['lean'] = lean;
      if (strong) mark.dataset['level'] = 'strong';
      else delete mark.dataset['level'];
      const tip = next.marks?.tips?.get(ball.id);
      const symbol =
        lean === 'even'
          ? undefined
          : strong
            ? lean === 'favoured'
              ? 'strongFavoured'
              : 'strongUnfavoured'
            : lean;
      markSymbol(mark, symbol, tip === undefined ? {} : { tip });
      // Which ball the mark is against, drawn small beside it; drawn again only when it changes.
      const versus = lean === 'even' ? undefined : next.marks?.againstBall?.get(ball.id);
      vs.hidden = versus === undefined;
      if (versus === undefined) delete tile.dataset['vs'];
      else tile.dataset['vs'] = versus.id;
      if (versus !== undefined && entry.vsShown !== versus.id) drawBallIcon(vs, versus, VS_ICON_PX);
      entry.vsShown = versus?.id ?? '';
      const how = strong ? 'strongly' : 'slightly';
      const against =
        next.marks === undefined || lean === 'even'
          ? ''
          : `, ${next.marks.levels === undefined ? '' : `${how} `}${lean} against ${next.marks.againstOf?.get(ball.id) ?? next.marks.against}`;
      tile.setAttribute(
        'aria-label',
        `${ball.name}${against}${spoken === undefined ? '' : `, ${spoken}`}`,
      );
    }
    // Keep the tab stop where focus is; otherwise put it on the chosen tile.
    const focused = tiles.findIndex(({ tile }) => tile === document.activeElement);
    rove(focused >= 0 ? focused : homeIndex());
  }

  update(state);
  return {
    element: grid,
    update,
    focus(id) {
      const wanted = tiles.findIndex(({ ball }) => ball.id === id);
      focusTile(wanted >= 0 ? wanted : homeIndex());
    },
  };
}

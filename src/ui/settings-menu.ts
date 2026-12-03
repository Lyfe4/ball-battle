// Settings (ADR 0040, 0044): one small menu behind a gear that sits beside every `?` and at the top
// of every screen. There is one panel on the page, opened by whichever gear was pressed, so it
// looks the same everywhere (and like the legend: the shared info panel). It floats over the page
// (never pushing the layout), placed under its gear with its right edge on the gear's row, kept off
// a fight's court where it can and inside the visible screen. One form everywhere (ADR 0081
// addendum of 2026-11-24): the same width, headings, rows and spacing on every screen; when
// nothing keeps it off the court it covers it, and the match waits (`settingsCoverCourt`). A live
// match can't wait (it plays on the server's clock, ADR 0053), so there it never covers the court:
// it takes the room beside it and scrolls inside itself (ADR 0054). The gear toggles it; Close,
// Escape and a tap outside close it, and focus returns to the gear. Everything in it is saved per
// device by the code it calls.
// The panel itself (building, placing, opening and closing it) is settings-panel.ts, a chunk asked
// for as the page starts: the gear is drawn at once, in its place; the panel only on a press.
import type { PlaybackSpeed } from '../app/speed.ts';
import type { Tips } from '../app/tips.ts';
import { element } from './dom.ts';
import type { Box } from './tooltip-place.ts';
import {
  applyMotion,
  reduceMotionChosen,
  setReduceMotion,
  systemReducesMotion,
} from '../app/motion.ts';
import type { SettingsPanel } from './settings-panel.ts';

/** What the menu reads and changes, set once by main.ts. */
export interface SettingsHost {
  readonly tips: Tips;
  readonly speed: () => PlaybackSpeed;
  /** The in-fight speed buttons and this menu show the same remembered choice. */
  readonly setSpeed: (speed: PlaybackSpeed) => void;
  /** A match's court on screen, if one shows (not home's demo): the menu keeps off it (ADR 0044). */
  readonly court: () => Box | undefined;
  /**
   * Whether the match on screen may wait while the menu covers its court (ADR 0044). False for a
   * live match, which plays on the server's clock: the menu then never covers the court (ADR 0054).
   */
  readonly mayWait: () => boolean;
  /** The sound group (settings-sound.ts): on or off, and a volume. */
  readonly sound?: { readonly element: HTMLElement; refresh(): void };
  /** Online play's group ("Forget me"), in builds that have it (ADR 0052). */
  readonly online?: { readonly element: HTMLElement; refresh(): void };
}

/** The panel's id, which every gear controls (given to settings-panel.ts). */
const PANEL_ID = 'settings-panel';

/** The game's own Reduce motion (motion.ts), as the panel reads and sets it. */
export interface MotionChoice {
  readonly reduceMotionChosen: () => boolean;
  readonly setReduceMotion: (on: boolean) => void;
  readonly systemReducesMotion: () => boolean;
}
const SVG = 'http://www.w3.org/2000/svg';

/** A chunky eight-tooth gear with a round hole, drawn as a path so it is the same on every device. */
const GEAR =
  'M10.17 4.62L10.28 1.64L13.72 1.64L13.83 4.62L15.92 5.49L18.1 3.46L20.54 5.9L18.51 8.08' +
  'L19.38 10.17L22.36 10.28L22.36 13.72L19.38 13.83L18.51 15.92L20.54 18.1L18.1 20.54' +
  'L15.92 18.51L13.83 19.38L13.72 22.36L10.28 22.36L10.17 19.38L8.08 18.51L5.9 20.54L3.46 18.1' +
  'L5.49 15.92L4.62 13.83L1.64 13.72L1.64 10.28L4.62 10.17L5.49 8.08L3.46 5.9L5.9 3.46L8.08 5.49Z' +
  'M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z';

function gearIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'settings-gear');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', GEAR);
  path.setAttribute('fill-rule', 'evenodd');
  svg.append(path);
  return svg;
}

let host: SettingsHost | undefined;
let panel: SettingsPanel | undefined;
let loading: Promise<void> | undefined;
/** A gear pressed before the panel's chunk came: opened when it lands. */
let waiting: HTMLButtonElement | undefined;

function load(): void {
  loading ??= import('./settings-panel.ts')
    .then(({ createSettingsPanel }) => {
      panel = createSettingsPanel(
        () => host,
        {
          reduceMotionChosen,
          setReduceMotion,
          systemReducesMotion,
        },
        PANEL_ID,
      );
      const gear = waiting;
      waiting = undefined;
      if (gear?.isConnected === true) panel.toggle(gear);
    })
    .catch(() => {
      // Not loaded (offline as the page started): the next press asks again.
      loading = undefined;
    });
}

/** Called once by main.ts, before any gear can be pressed. */
export function installSettings(next: SettingsHost): void {
  host = next;
  // The game's own Reduce motion on the root, as the page starts (motion.ts).
  applyMotion();
  load();
}

/** Resolves once the panel's chunk has come (a test's wait before pressing a gear; the page never waits). */
export function settingsLoaded(): Promise<void> {
  load();
  return loading ?? Promise.resolve();
}

/** A gear that opens the page's one settings menu (and closes it when it is open for this gear). */
export function createSettingsToggle(): HTMLButtonElement {
  const gear = element('button', 'settings-toggle');
  gear.type = 'button';
  gear.setAttribute('aria-label', 'Settings');
  gear.setAttribute('aria-expanded', 'false');
  gear.setAttribute('aria-controls', PANEL_ID);
  gear.append(gearIcon());
  gear.addEventListener('click', () => {
    if (panel !== undefined) {
      panel.toggle(gear);
      return;
    }
    waiting = waiting === gear ? undefined : gear;
    load();
  });
  return gear;
}

/** True while the open menu covers the court: the match waits until it closes (ADR 0044). */
export function settingsCoverCourt(): boolean {
  return panel?.covers() ?? false;
}

/** Shows the in-fight speed's change in an open menu. */
export function refreshSettings(): void {
  panel?.refresh();
}

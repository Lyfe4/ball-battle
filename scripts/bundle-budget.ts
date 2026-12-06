// The bundle's size budget (2026-11-27), checked with the bundle's contents (check-bundle.ts) in
// `pnpm build` and `pnpm build:online`, so CI's build job holds it with no job of its own. Sizes
// are gzipped, as a phone downloads them. Measured the day it was set: the online build's scripts
// 152 kB and stylesheets 22.5 kB (production's 118 kB and 22.5 kB); the budget leaves room for a few
// features, and a change past it says by how much, so splitting a rarely used screen out (or
// raising the budget, in the pull request that needs it, saying why) is a decision, not a drift.
// The first script (what index.html loads, before any chunk) has a budget of its own since online
// play became a chunk (online-lazy.ts, 2026-11-28): about 168 kB before, 132.4 kB after in the online
// build, so online code that creeps back into it fails the build. The scripts' total went from 180 to
// 190 kB with the draft (ADR 0095, 2026-11-29): about 4 kB, now what Play starts, so not a rarely
// used screen to split out (a chunk counts toward this total anyway); the first script stays at 140.
// Raised again (2026-11-29, ruleset 25, ADR 0096): Ra, Poseidon and the Hydra (looks, court effects,
// sounds, 99 matchup reasons) add about 6 kB to the scripts and the first script; every ball is drawn
// on the home screen's fight, so their looks can't be a chunk. With the draft: the online
// build's scripts 191.8 kB, its first script 148.8 kB (production's 146.3 and 142.3 kB).
// Slimmed (2026-11-29): the sound (its engine, every voice, the fight's cues) became a chunk asked
// for as the page starts (sound/kit.ts), and the waiting card no longer brings a friend's sheet
// (person-disc.ts): the online build's first script 148.8 to 139.3 kB, its scripts 191.8 to 192.1
// kB (a chunk's own wrapping). Both budgets down to about 3 kB over that: 143 and 195 kB.
// The draft's hints in full and its coin toss (ADR 0095 addendum of 2026-11-30) add about 1.6 kB to
// what Play starts (the online build's scripts 195.0 kB): the scripts' budget up to 197 kB.
// The counter map's 595 reasons (about 45 kB of text) became a chunk of their own, asked for the
// first time a screen needs one (ADR 0098, 2026-11-30): the online build's first script 139.7 to
// 129.2 kB, its scripts 193.4 to 195.8 kB (the reasons gzip less well apart, 12.7 kB, and the
// chunk's wrapping). With the draft's hints and the knockout's finish beside it: the first script
// 131.4 kB and the scripts 198.2 kB. Both budgets about 3 kB over that: 134 and 201 kB.
// Feedback 1 (2026-12-03, ADR 0101, 0046 and 0090 addenda): the TERMS table, resuming a draft, the
// chosen ball's line under the lineup and the draft, and the manual's step bar are all on screens
// Play starts or the Balls tab, so not a chunk; they took the online build's scripts from 198.2 to
// 201.3 kB (the first script 132.3 kB). The scripts' budget up to 204 kB, the first script's kept.
// Reading hits and misses (ADR 0100, 2026-12-03): the bump bursts, wall puffs, the Sniper's trace,
// the Storm's miss and landing, and the head-on tip are drawn in every fight, the home screen's
// included, so they can't be a chunk. With feedback 1's screens beside them: the online build's
// first script 135.3 kB and its scripts 203.9 kB. Budgets about 2 and 3 kB over that, room for the
// Sniper's and the Inferno's looks after it: 137 and 207 kB.
// Over again (2026-12-04): the account's progress (#306) and the Quake's shockwave (#307) took the
// online build's first script to 137.1 kB. The settings menu's panel became a chunk asked for as
// the page starts (settings-panel.ts): nothing of it shows until a gear is pressed. Its code and
// the menu's placing rules left the first script, 137.1 to 135.0 kB; the scripts 206.3 kB. The
// panel imports no code from the first script's modules but what they hand it: an import of
// motion.ts (which keeps state) made the bundler move it, with dom.ts and the close button, into a
// shared chunk index.html loads at start, which only hid them from this check.
// The looks batch (2026-12-04, ADR 0100 addenda): with the progress sync (#311) and #314's savings
// in main, the Inferno's layered fire took the online build's scripts from 206.9 to 207.1 kB (the
// first script 132.0 kB). Everything it adds is drawn in a fight; its colours and circles share the
// render helpers, and no dead theme token or code was left to take out. The scripts' budget up to
// 208 kB, the smallest step past it; the first script's kept.
// The rest of the batch: the Boomerang, the Storm and the draft on a desktop fit in it (207.99
// kB); free play's header and Change balls row on a desktop took the scripts to 208.1 kB (the first
// script 133.1 kB). Up to 209 kB, the smallest step again; the first script's kept.
// The series' screens (the vs Bot setup, the lineups, the draft against the bot, the fight's panel
// and the result, 2026-12-04) became a chunk asked for as the page starts (series-lazy.ts): none of
// it shows on home, a tab or a cold link until a series opens, and a route there waits for it
// (route-gate.ts). The online build's first script 133.3 to 117.1 kB (production's 130.5 to 115.0),
// the scripts 208.3 to 211.1 kB (the series' code gzips less well apart, and online play's chunk
// shares it). Lighthouse (mobile, throttled) on home, a lineup link and a manual link: first and
// largest paint unchanged (about 1.58 s), no layout shift, blocking time about 90 ms less. The first
// script's budget down to 120 kB; the scripts' up to 212 kB, the smallest step past it. index.html
// preloads no chunk and the legal pages load no script, both checked here: the bundler hoisted
// start-time modules into preloaded side chunks the first time, and then put the legal pages'
// stylesheet entries in the game's script, until vite.config.ts kept the game page's modules together.
// Ruleset 27 (2026-12-06, ADR 0105 and its addendum): five balls (looks, court puffs, sounds, 185
// matchup reasons) took the online build's first script to about 128 kB and its scripts to 227.1 kB.
// Saved first: each ball's How it works moved out of the definitions into the manual's chunk
// (ui/balls/how-it-works/), read by nothing else, 3.4 kB off the first script (to 124.6 kB;
// production's 125.8 to 122.4 kB). The rest is drawn in every fight, the home screen's included
// (every ball can play there), so not a chunk; the reasons and sounds already are. The first
// script's budget up to 125 kB and the scripts' to 228 kB, the smallest steps past them.
// The balls' designs (2026-12-06, ADR 0094 addendum of that day): every ball is drawn on the home
// screen's fight, so the designs are needed for its first paint, but nothing needs them before the
// first paint either: they became a chunk asked for as the page starts (looks-lazy.ts), beside the
// font, and the first paint and every move wait for it. The online build's first script 124.9 to
// 103.2 kB (production's 122.7 to 101.0), the scripts 227.4 to 228.4 kB (the chunk's own wrapping;
// the effects' shared helpers stay in the first script, in files of their own). The first script's
// budget down to 106 kB, room for small looks without the designs creeping back; the scripts' up
// to 231 kB, about 3 kB over, as the first script's: a visual change adds to both.
// The series' stylesheets (2026-12-07): the stylesheets were 27.9 of their 28 kB, all in the one
// index.html loads before the first paint. The series' screens and the live match's (src/series.css)
// moved to the series chunk, which loads them with its code (screens/series.ts, and online play's
// chunk, which loads it): no series screen shows before the chunk, so none shows before its styles.
// The stylesheet index.html loads 25.2 to 18.3 kB; all stylesheets 27.9 to 28.9 kB (the series'
// rules gzip less well apart). The first stylesheet gets a budget of its own, as the first script
// has; the total keeps its own, both a little over what they hold.
import { gzipSync } from 'node:zlib';

const STYLES_TOTAL_KB = 30;
const FIRST_STYLES_KB = 19.5;

/**
 * Gzipped bytes allowed for all of a build's scripts, for its first script alone, and for all of
 * its stylesheets, and for the stylesheet index.html loads alone.
 */
export const BUDGET = {
  scripts: 231 * 1024,
  firstScript: 106 * 1024,
  styles: STYLES_TOTAL_KB * 1024,
  firstStyles: FIRST_STYLES_KB * 1024,
} as const;

export interface BundledFile {
  readonly name: string;
  readonly text: string;
}

export const gzipped = (text: string): number => gzipSync(text).length;

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} kB`;

/** The script index.html loads itself (`/assets/main-….js`), if the build has a page. */
export function firstScriptOf(files: readonly BundledFile[]): BundledFile | undefined {
  const page = files.find((file) => file.name === 'index.html');
  const src = page?.text.match(/<script type="module"[^>]*\ssrc="\/([^"]+)"/)?.[1];
  if (src === undefined) return undefined;
  return files.find((file) => file.name.replaceAll('\\', '/') === src);
}

/** The stylesheet index.html links itself (`/assets/main-….css`), if the build has a page. */
export function firstStylesOf(files: readonly BundledFile[]): BundledFile | undefined {
  const page = files.find((file) => file.name === 'index.html');
  const href = page?.text.match(/<link rel="stylesheet"[^>]*\shref="\/([^"]+)"/)?.[1];
  if (href === undefined) return undefined;
  return files.find((file) => file.name.replaceAll('\\', '/') === href);
}

/** The first stylesheet's gzipped size (0 where the build has no page). */
function firstStylesSize(files: readonly BundledFile[]): number {
  const first = firstStylesOf(files);
  return first === undefined ? 0 : gzipped(first.text);
}

/** The first script's gzipped size (0 where the build has no page). */
function firstScriptSize(files: readonly BundledFile[]): number {
  const first = firstScriptOf(files);
  return first === undefined ? 0 : gzipped(first.text);
}

/** Each kind's total against its budget: a line per kind over it. */
export function budgetProblems(files: readonly BundledFile[]): string[] {
  const total = (pattern: RegExp) =>
    files
      .filter((file) => pattern.test(file.name))
      .reduce((sum, file) => sum + gzipped(file.text), 0);
  const scripts = total(/\.js$/);
  const styles = total(/\.css$/);
  const problems: string[] = [];
  if (scripts > BUDGET.scripts) {
    problems.push(`scripts are ${kb(scripts)} gzipped, over the ${kb(BUDGET.scripts)} budget`);
  }
  const firstSize = firstScriptSize(files);
  if (firstSize > BUDGET.firstScript) {
    problems.push(
      `the first script is ${kb(firstSize)} gzipped, over its ${kb(BUDGET.firstScript)} budget`,
    );
  }
  if (styles > BUDGET.styles) {
    problems.push(`stylesheets are ${kb(styles)} gzipped, over the ${kb(BUDGET.styles)} budget`);
  }
  const firstStyles = firstStylesSize(files);
  if (firstStyles > BUDGET.firstStyles) {
    problems.push(
      `the first stylesheet is ${kb(firstStyles)} gzipped, over its ${kb(BUDGET.firstStyles)} budget`,
    );
  }
  return [...problems, ...pageProblems(files)];
}

/**
 * What each page loads at start beyond its own files: index.html preloads no chunk (a chunk it
 * preloads is first-script code this budget would not see) and the legal pages load no script.
 */
function pageProblems(files: readonly BundledFile[]): string[] {
  return files.flatMap(({ name, text }) => {
    if (name === 'index.html') {
      return text.includes('rel="modulepreload"') ? ['index.html preloads a chunk at start'] : [];
    }
    return name.endsWith('.html') && text.includes('<script') ? [`${name} loads a script`] : [];
  });
}

/** One line for the build's log: what each kind weighs now. */
export function budgetLine(files: readonly BundledFile[]): string {
  const sum = (pattern: RegExp) =>
    files
      .filter((file) => pattern.test(file.name))
      .reduce((total, file) => total + gzipped(file.text), 0);
  return `scripts ${kb(sum(/\.js$/))} of ${kb(BUDGET.scripts)} (the first ${kb(firstScriptSize(files))} of ${kb(BUDGET.firstScript)}), stylesheets ${kb(sum(/\.css$/))} of ${kb(BUDGET.styles)} (the first ${kb(firstStylesSize(files))} of ${kb(BUDGET.firstStyles)}), all gzipped`;
}

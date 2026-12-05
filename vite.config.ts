import { fileURLToPath } from 'node:url';
import { playwright } from '@vitest/browser-playwright';
import { normalizePath, type Plugin } from 'vite';
import { configDefaults, defineConfig, type TestProjectInlineConfiguration } from 'vitest/config';
import type { BrowserCommand } from 'vitest/node';
import { fontPreload } from './scripts/font-preload.ts';
import { LOCAL_SECURITY_HEADERS } from './scripts/security-headers.ts';
import { firstVisitCounter, firstVisitRequests } from './scripts/first-visit.ts';
import { slowChunks } from './scripts/slow-chunk.ts';

/** Before every browser test file: no series saved by another file's flow (ADR 0042). */
const BROWSER_SETUP = 'src/flows/browser-setup.ts';

const seedModule = (file: string) => normalizePath(fileURLToPath(new URL(file, import.meta.url)));
const FRESH_SEED = seedModule('./src/app/fresh-seed.ts');
const FIXED_SEED = seedModule('./src/flows/fixed-seed.ts');

/**
 * Pinned seeds in every browser project: the page's fresh-seed module (crypto) is swapped for
 * fixed-seed.ts, so a flow fights the same series on every run and a failure can be replayed.
 * Only the test projects use it; the build and the dev server keep real random seeds.
 */
const fixedSeeds: Plugin = {
  name: 'ballbattle-fixed-seeds',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (!source.endsWith('fresh-seed.ts')) return null;
    const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
    return resolved !== null && normalizePath(resolved.id) === FRESH_SEED ? FIXED_SEED : null;
  },
};

const MAIN = seedModule('./src/main.ts');

/**
 * A page loaded in a frame by a flow (reload-support.ts) runs outside the test runner, where
 * Vitest's rewrite of `import()` (`__vitest_browser_runner__.wrapDynamicImport`) has no runner:
 * the page's first chunk import (the Balls manual, manual-lazy.ts) threw and the page never
 * started. The same pass-through Vitest itself prepends to a worker, before the page's script,
 * kept when the runner is there. Only the test projects use it.
 */
const framedImports: Plugin = {
  name: 'ballbattle-framed-imports',
  transform(code, id) {
    if (normalizePath(id.split('?')[0] ?? '') !== MAIN) return null;
    // On the page script's first line, so its lines keep their numbers.
    const shim =
      'globalThis.__vitest_browser_runner__ ??= { wrapDynamicImport: (load) => load() };';
    return { code: `${shim} ${code}`, map: null };
  },
};

const tap: BrowserCommand<[selector: string]> = async (context, selector) => {
  await context.iframe.locator(selector).first().tap();
};

/**
 * Prefers reduced motion, or not, for the whole page (reduced-motion.browser.test.ts, ADR 0087):
 * Playwright's media emulation, the same in every engine.
 */
const reduceMotion: BrowserCommand<[on: boolean]> = async (context, on) => {
  await context.page.emulateMedia({ reducedMotion: on ? 'reduce' : 'no-preference' });
};

/**
 * A press at a point of the element marked `data-press-here` (settings-checks.ts): a finger's tap
 * on a touch phone, else a mouse click. Relative to the element, so the test frame's own
 * place on the page doesn't matter.
 */
const pressAt: BrowserCommand<[x: number, y: number, touch: boolean]> = async (
  context,
  x,
  y,
  touch,
) => {
  const target = context.iframe.locator('[data-press-here]').first();
  if (touch) await target.tap({ position: { x, y } });
  else await target.click({ position: { x, y } });
};

/**
 * Firefox headless draws about 180 frames a second where Chromium and WebKit draw 60, so each
 * Firefox page ran the arena three times as often as the others and was the busiest page on a
 * loaded machine: its clicks then waited behind its own frames, past their timeout. A 60 Hz
 * screen, as the other engines have (the game itself plays the same at any refresh rate).
 */
const launchOptions = { firefoxUserPrefs: { 'layout.frame_rate': 60 } };

/**
 * A touch phone project (ADR 0037, 0039): a context with touch at a fixed phone size, and a `tap`
 * command that taps like a finger (Playwright's own tap, which sends touch events and lets the
 * browser make the pointer events and click from them).
 */
function phoneProject(
  name: string,
  suffix: string,
  width: number,
  height: number,
  also: readonly string[] = [],
): TestProjectInlineConfiguration {
  return {
    extends: true,
    plugins: [fixedSeeds, framedImports, firstVisitCounter, slowChunks],
    test: {
      name,
      include: [`src/**/*.${suffix}.browser.test.ts`, ...also],
      browser: {
        enabled: true,
        provider: playwright({ launchOptions, contextOptions: { hasTouch: true } }),
        headless: true,
        screenshotFailures: false,
        viewport: { width, height },
        instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
        commands: { tap, pressAt, firstVisitRequests },
      },
      setupFiles: [BROWSER_SETUP],
    },
  };
}

export default defineConfig({
  // The game's one font file preloaded in the built page (ADR 0087).
  plugins: [fontPreload()],
  build: {
    target: 'es2023',
    // No modulepreload polyfill (about 0.4 kB gzipped of the first script, ADR 0100 addendum,
    // Quake B): every browser es2023 reaches preloads modules itself but Safari 16, where the
    // polyfill only hurried a chunk's imports; the chunks load the same without it.
    modulePreload: { polyfill: false },
    // The game, and the privacy policy and terms as pages of their own (ADR 0069): plain HTML that
    // reads without the game's script. The dev-only pages (styleguide, brand, sounds) stay out.
    rolldownOptions: {
      // The build's switches (ACCOUNTS_BUILD is ONLINE_BUILD && VITE_ACCOUNTS, app/*-build.ts) are
      // constants folded into each condition, two steps deep, so a switched-off branch leaves the
      // bundle in a chunk too (online play's, online-lazy.ts), where the minifier can't see them.
      optimization: { inlineConst: { mode: 'smart', pass: 2 } },
      // Everything the first script imports stays in it. Without this, a chunk asked for later that
      // shares modules with the first script could split them into chunks of their own, which the
      // first script imports and index.html preloads: still loaded at start, only hidden from the
      // first script's budget (the series' screens, 2026-12-04; the settings panel, #309).
      // The series' parts that online play shares (the panel, the pick rows) are one chunk with the
      // bot series' screens (series-lazy.ts) rather than a file of their own.
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'main',
              tags: ['$initial'],
              // Not the legal pages' own entries (their stylesheet only), which would load the game.
              test: /^(?!.*(?:[\\/]src[\\/]legal[\\/]|(?:privacy|terms)\.html))/,
              priority: 2,
            },
            { name: 'series', test: /[\\/]src[\\/](screens|ui)[\\/]series/, priority: 1 },
          ],
        },
      },
      input: {
        main: 'index.html',
        privacy: 'privacy.html',
        terms: 'terms.html',
      },
    },
  },
  server: {
    // One fixed port for every session and contributor; fail loudly if it is taken rather than
    // silently moving to the next free one.
    port: 5199,
    strictPort: true,
    // The series' screens are a chunk the page asks for as it starts (series-lazy.ts): dozens of
    // modules here, transformed as the server starts rather than on the first page's request, so a
    // browser flow's first wait isn't the server's cold start. The balls' designs too (looks-lazy.ts).
    warmup: { clientFiles: ['./src/screens/series.ts', './src/render/ball-designs/index.ts'] },
  },
  preview: {
    // `pnpm build && pnpm preview` serves dist/ with the production security headers (the same
    // set netlify.toml sets, plus the local stack's Realtime for the poke, ADR 0082), so the CSP
    // can be checked locally. The dev server has none: Vite's HMR client injects inline styles
    // that a strict CSP would block.
    port: 4199,
    strictPort: true,
    headers: { ...LOCAL_SECURITY_HEADERS },
  },
  test: {
    environment: 'node',
    // Three suites: "unit" (pnpm test) stays fast; "slow" (pnpm test:slow) holds the roster-wide
    // tests that play every matchup for whole matches; "browsers" (pnpm test:browsers) runs the
    // known match results in Chromium, Firefox and WebKit (ADR 0023). CI runs each as its own job.
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
          exclude: [
            ...configDefaults.exclude,
            '**/*.slow.test.ts',
            '**/*.browser.test.ts',
            '**/*.db.test.ts',
            '**/*.online.test.ts',
          ],
        },
      },
      {
        // Online play through the real page (ADR 0052): two browser contexts against `netlify dev`
        // serving an online build. Needs Supabase, `pnpm build:online` and `netlify dev` first.
        extends: true,
        test: {
          name: 'online',
          include: ['src/flows/*.online.test.ts'],
          testTimeout: 600_000,
          // One file at a time: each plays live matches on two phones against the server's clock,
          // and six at once overload one machine until fights stop keeping time.
          fileParallelism: false,
        },
      },
      {
        // The API against a local Supabase (ADR 0052, "Tests and CI"): `pnpm exec supabase start`
        // first. Files run one at a time, as two would share the one database.
        extends: true,
        test: {
          name: 'db',
          include: ['src/server/**/*.db.test.ts'],
          globalSetup: ['src/server/test/local-supabase.ts'],
          fileParallelism: false,
          testTimeout: 20_000,
        },
      },
      {
        extends: true,
        test: { name: 'slow', include: ['src/**/*.slow.test.ts', 'scripts/**/*.slow.test.ts'] },
      },
      {
        extends: true,
        plugins: [fixedSeeds, framedImports, slowChunks],
        test: {
          name: 'browsers',
          // The known match results, and flows through the real page (`*.browser.test.ts`).
          include: ['src/golden/*.test.ts', 'src/**/*.browser.test.ts'],
          exclude: [
            ...configDefaults.exclude,
            '**/*.wide.browser.test.ts',
            '**/*.full.browser.test.ts',
            '**/*.touch.browser.test.ts',
            '**/*.iphone.browser.test.ts',
            '**/*.safari.browser.test.ts',
            '**/*.landscape.browser.test.ts',
            '**/*.landscape-small.browser.test.ts',
          ],
          setupFiles: [BROWSER_SETUP],
          browser: {
            enabled: true,
            provider: playwright({ launchOptions }),
            headless: true,
            // There is no page to see: a failure is a list of matches, not a screenshot.
            screenshotFailures: false,
            // V8, SpiderMonkey and JavaScriptCore: every engine a player or a server might run.
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
            commands: { reduceMotion },
          },
        },
      },
      {
        extends: true,
        plugins: [fixedSeeds, framedImports, slowChunks],
        test: {
          // Flows that need a desktop screen (a mouse hover, the arena beside a result), at a fixed
          // size: resizing the viewport during a run upset the session history of later files in
          // WebKit, so Back left the page.
          name: 'browsers-wide',
          include: ['src/**/*.wide.browser.test.ts'],
          setupFiles: [BROWSER_SETUP],
          browser: {
            enabled: true,
            provider: playwright({ launchOptions }),
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1280, height: 800 },
            commands: { pressAt },
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
      {
        extends: true,
        plugins: [fixedSeeds, framedImports, slowChunks],
        test: {
          // Flows that must also hold on a full HD screen (`*.full.browser.test.ts`, ADR 0038), where
          // the legend bug was found: fixed at 1920 x 1080 for the same reason as browsers-wide.
          name: 'browsers-full',
          include: ['src/**/*.full.browser.test.ts'],
          setupFiles: [BROWSER_SETUP],
          browser: {
            enabled: true,
            provider: playwright({ launchOptions }),
            headless: true,
            screenshotFailures: false,
            viewport: { width: 1920, height: 1080 },
            commands: { pressAt },
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
      // Flows on a touch phone (`*.touch.browser.test.ts`, ADR 0037).
      phoneProject('browsers-touch', 'touch', 375, 812),
      // A 390 x 844 iPhone with no browser chrome, and the same phone in Safari with its toolbars
      // shown (390 x 664), where the series arena shrank (ADR 0039).
      phoneProject('browsers-iphone', 'iphone', 390, 844),
      phoneProject('browsers-safari', 'safari', 390, 664),
      // A phone turned sideways: the beside layout below the desktop width (ADR 0067).
      phoneProject('browsers-landscape', 'landscape', 812, 375),
      // The smallest common phone sideways in Safari (ADR 0067 addendum of 2026-11-22): an iPhone
      // SE's width, and an iPhone 13's height less Safari's bar at the top and the home bar's safe
      // area (measured from a real iPhone 13: about 844 x 327 visible, the court 290 square). The
      // sideways flows run here too.
      phoneProject('browsers-landscape-small', 'landscape-small', 667, 320, [
        'src/**/*.landscape.browser.test.ts',
      ]),
    ],
  },
});

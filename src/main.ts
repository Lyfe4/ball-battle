import './style.css';
import { screenKeyOf } from './app/history-rules.ts';
import { withScreenMotion } from './ui/screen-motion.ts';
import { createMoves } from './app/moves.ts';
import { showWhenLaidOut } from './app/first-paint.ts';
import { createNavigation } from './app/navigation.ts';
import { parseRoute, writeHomeParams, type Route } from './app/route.ts';
import { createRouter } from './app/router.ts';
import { afterReady, bothReady, gateRoutes, type ReadyFor } from './app/route-gate.ts';
import { initialAppState, isCalmMoment, readyMomentOf, screenTitle } from './app/screen-rules.ts';
import { generateSeed } from './app/fresh-seed.ts';
import { readMode } from './app/series-url.ts';
import { loadSpeed, playbackSpeedFor, saveSpeed, type PlaybackSpeed } from './app/speed.ts';
import { browserStorage as storage } from './app/storage.ts';
import { tips } from './app/tips-device.ts';
import { createArena } from './arena.ts';
import { createHomeController } from './screens/home.ts';
import { createBallLink, createLazyManual } from './screens/manual-lazy.ts';
import { createOutdatedController } from './screens/outdated.ts';
import { inboxViews } from './screens/inbox-views.ts';
import { mountShell } from './screens/shell.ts';
import { createQuickController } from './screens/quick.ts';
import { onlineFor } from './screens/online-lazy.ts';
import type { OnlineMount } from './screens/online-mount.ts';
import { createLazySeriesScreens, seriesRoots } from './screens/series-lazy.ts';
import { createLazyLooks } from './screens/looks-lazy.ts';
import { createSeriesStage } from './screens/series-stage.ts';
import { installNewVersion } from './screens/new-version.ts';
import { BALL_LOOKUP, BALLS } from './sim/balls/index.ts';
import { getDefinition } from './sim/definitions.ts';
import type { WorldState } from './sim/types.ts';
import { createWorld } from './sim/world.ts';
import { createHud } from './ui/hud.ts';
import { getElement } from './ui/dom.ts';
import { createSpeedToggle } from './ui/speed-toggle.ts';
import { installSettings, refreshSettings } from './ui/settings-menu.ts';
import { createSoundSettings } from './ui/settings-sound.ts';
import { installSound } from './sound/sound.ts';
import { installPressFeedback } from './ui/press.ts';
import { installSymbolTooltips } from './ui/symbol-tooltip.ts';
import { installFrameMeter } from './ui/frame-meter.ts';
import { createFrameTip } from './ui/frame-tip.ts';

const stage = getElement('stage', HTMLElement);
// The balls' designs, asked for first: nothing that draws a ball shows before they come (looks.ts).
const looks = createLazyLooks(stage, () => {
  arena.redraw();
});
// Sound waits for the first tap (sound.ts); a finger's tap shows on what it presses, and never as
// a focus ring (press.ts).
void installSound(storage);
installPressFeedback();
// What each symbol means, on hover with a mouse or on keyboard focus (never on touch).
installSymbolTooltips();
// A diagnostic for a real phone: `?frames` shows the frame rate (ADR 0063 addendum).
installFrameMeter(new URL(window.location.href).searchParams);
const hudRoot = getElement('hud-status', HTMLDivElement);
// A tab left open across a deploy says so at a calm moment (ADR 0066).
const newVersion = installNewVersion(getElement('update-notice', HTMLDivElement));
const speedRoot = getElement('hud-speed', HTMLDivElement);

// Which screen a URL is on, for the Back rules (ADR 0025); no series replay is needed for that.
const navigation = createNavigation(window, (url) =>
  screenKeyOf(parseRoute(url.searchParams, BALL_LOOKUP, false)),
);
const currentRoute = (): Route => parseRoute(new URL(location.href).searchParams, BALL_LOOKUP);
const initialRoute = currentRoute();
const state = initialAppState(initialRoute, loadSpeed(storage), generateSeed);
/** The match on the arena has ended and its result is showing. */
let matchOver = false;

const hud = createHud(hudRoot, BALL_LOOKUP, {
  onReplay: () => {
    quick.startMatch(state.matchup, state.seed);
  },
  onNewMatch: () => {
    quick.startMatch(state.matchup, generateSeed());
  },
});

// Each screen change with its motion (ADR 0087): the URL's route, or the one given. Online play,
// the manual, the series and the balls' designs wait for their code (*-lazy.ts), the screen on show
// staying till then.
const showRoute = withScreenMotion(screenKeyOf, currentRoute, (route) => {
  router.show(route);
});
const readyFor: ReadyFor = (to) =>
  bothReady(
    looks.ready(),
    to === 'manual' ? manual.ready() : to === 'series' ? seriesScreens.ready() : online.ready(to),
  );
const showCurrentRoute = gateRoutes(currentRoute, readyFor, showRoute);
const { go, replaceWith, goHome, backOrHome } = createMoves(navigation, showCurrentRoute);

const home = createHomeController(getElement('home', HTMLElement), BALLS, BALL_LOOKUP, {
  showWorld,
  go,
  held: () => seriesScreens.held(),
  resume: () => {
    seriesScreens.resume();
  },
  forget: () => {
    seriesScreens.forget();
  },
  // Online play is made below, and only in builds with it: home offers a friend only there; who
  // by name (ADR 0089) only with accounts.
  friends: () => online,
});

const manual = createLazyManual(getElement('manual', HTMLElement), BALLS, {
  go,
  back: backOrHome,
});

const outdated = createOutdatedController(getElement('outdated', HTMLElement), {
  navigation,
  showCurrentRoute,
  goHome,
});

// The shell's screens (ADR 0081) until their own pull requests fill them: Friends, Profile, Ranks.
const shell = mountShell(getElement('shell-screen', HTMLElement), { go, goHome, backOrHome });

const quick = createQuickController(
  getElement('quick-setup', HTMLElement),
  getElement('match-actions', HTMLDivElement),
  BALLS,
  BALL_LOOKUP,
  {
    navigation,
    go,
    state,
    showWorld,
    goHome,
    started: () => {
      arena.focus();
    },
    ballLink: createBallLink(go),
  },
);

const seriesScreens = createLazySeriesScreens(seriesRoots(), BALLS, BALL_LOOKUP, {
  navigation,
  go,
  replaceWith,
  showWorld,
  showFinished: (world, seed) => {
    showWorld(world, seed, true);
  },
  storage,
  tips,
  worldsShown: () => worldsShown,
  started: () => {
    arena.focus();
  },
  layoutChanged: showControls,
  redraw: () => {
    arena.redraw();
  },
  exitToHome: () => {
    goHome('replace');
  },
});

const { setup: seriesSetup, play: series } = seriesScreens;

// Online play (ADR 0052), only in builds that have it: production holds none of it. Its code is a
// chunk of its own, asked for now (online-lazy.ts).
const online: OnlineMount = onlineFor({
  navigation,
  go,
  replaceWith,
  goHome,
  showWorld,
  arena: () => arena,
  worldsShown: () => worldsShown,
  showControls,
  redraw: () => {
    arena.redraw();
  },
  waiting: inboxViews(shell),
  reshow: showCurrentRoute,
});
// The avatar on every tab screen and atop the rail (ADR 0081), in a build with accounts.
if (online.avatars !== undefined) shell.holdAvatars(online.avatars);

const router = createRouter(
  {
    home: {
      show: () => {
        // An old Other modes link (ADR 0055) opens home: its address says so too.
        if (window.location.search !== '') navigation.replace(writeHomeParams);
        home.open();
        online.homeShown();
        newVersion.homeShown();
      },
      leave: () => {
        home.leave();
      },
    },
    manual: {
      show: (route) => {
        manual.show(route.ball, route.chart);
        const ball = BALL_LOOKUP.get(route.ball ?? '');
        if (ball !== undefined) document.title = screenTitle('manual', undefined, ball.name);
      },
    },
    pick: {
      show: (route) => {
        quick.open(route.matchup);
      },
    },
    outdated: {
      show: (route) => {
        outdated.show(route);
      },
    },
    match: {
      show: (route, from) => {
        quick.showMatch(route, from);
      },
    },
    series: seriesScreens.screen,
    ...shell.handlers,
    ...online.handlers,
  },
  initialRoute.screen,
  showControls,
);

const arena = createArena(
  getElement('arena', HTMLCanvasElement),
  getElement('arena-container', HTMLDivElement),
  BALL_LOOKUP,
  createWorld(state.seed, [
    getDefinition(BALL_LOOKUP, state.matchup.a),
    getDefinition(BALL_LOOKUP, state.matchup.b),
  ]),
  {
    // Nothing plays behind a setup screen, nor on home while the demo waits (reduced motion): it
    // holds the frame after its intro, so both balls show.
    isPaused: () =>
      seriesStage.isSetup() ||
      (router.current() === 'home' && home.isWaiting() && arena.introOver()),
    frameTip: createFrameTip(getElement('frame-tip', HTMLParagraphElement), tips),
    // A live fight plays at 1x, gently catching up with the server's moment (ADR 0053, 0063).
    speed: (tick) =>
      online.isLive()
        ? online.liveRate(arena.playedMs())
        : playbackSpeedFor(router.current(), state.speed, series.paceAt(tick)),
    afterTicks: (world) => {
      series.settle(world);
      online.settle(world);
    },
    tips,
    moment: () =>
      readyMomentOf(router.current(), seriesStage.onScreen(), online.isLive(), home.isWaiting()),
    yourSide: () => seriesStage.yourSide(),
    drawn: (world, resultShown, celebrated) => {
      hud.update(world, resultShown);
      // A finished Free play match has no use for speed: it makes way (ADR 0039).
      const over = world.match.status === 'finished' && resultShown;
      if (over !== matchOver) {
        matchOver = over;
        showControls();
      }
      // The round screen waits for the Winner sticker's moment (ADR 0033).
      series.update(world, celebrated);
      online.update(world, celebrated);
      if (router.current() === 'home') home.drawn(resultShown);
    },
  },
);

/** One remembered speed: the in-fight buttons and the settings menu both show and change it. */
function setSpeed(next: PlaybackSpeed): void {
  state.speed = next;
  saveSpeed(storage, next);
  speedToggle.select(next);
  refreshSettings();
}
const speedToggle = createSpeedToggle(speedRoot, state.speed, setSpeed);
// A live match plays on the server's clock: settings never make it wait (ADR 0054).
const mayWait = () => !online.isLive();
const settingsHost = {
  tips,
  speed: () => state.speed,
  setSpeed,
  // Home's demo is no match: the menu sits by its gear over it, as on every other screen.
  court: () => (router.current() === 'home' ? undefined : arena.court()),
  mayWait,
  sound: createSoundSettings(),
};
installSettings({ ...settingsHost, ...online.settings });

/** Every world put on the arena so far: a held series checks whether its match is still there. */
let worldsShown = 0;

/**
 * Puts a new world on screen: playback, effects and the HUD start over. `finished` shows a match
 * that has already ended as it ended, with no intro or Fight! (a round's result after a reload).
 */
function showWorld(world: WorldState, shownSeed: number, finished = false): void {
  worldsShown += 1;
  state.seed = shownSeed;
  hud.setMatch(world);
  arena.show(world, finished);
  // After the series that showed it has noted the world as its own (its shownAt).
  queueMicrotask(seriesStage.markRoundOnArena);
}

// The series on screen: whether a setup is up instead, and whether its round is on the arena.
const seriesStage = createSeriesStage(stage, () => router.current(), online, series);

/** Which controls show on the screen: home, a setup alone, or the match with its controls. */
function showControls(): void {
  const screen = router.current();
  const setup = seriesStage.isSetup();
  stage.toggleAttribute('data-setup', setup);
  stage.toggleAttribute('data-home', screen === 'home');
  stage.dataset['screen'] = screen;
  home.setVisible(screen === 'home');
  manual.setVisible(screen === 'manual');
  outdated.setVisible(screen === 'outdated');
  shell.setVisible(screen, screen === 'online' && online.noticeShown());
  quick.setVisible(screen === 'pick' || screen === 'match' ? screen : 'other');
  seriesSetup.setVisible(screen === 'series' && setup);
  // Between series rounds and at the end the arena, health and speed make way for the round
  // screen (ADR 0025): the track and the result say what they would.
  const phase = screen === 'online' ? online.phase() : series.phase();
  const roundOver = seriesStage.onScreen() && phase !== undefined && phase !== 'playing';
  seriesStage.markRound(roundOver);
  newVersion.setCalm(isCalmMoment(screen, screen === 'series' ? phase : undefined));
  online.screenChanged(screen, { matchOver, phase, live: online.isLive() });
  hudRoot.hidden = setup || screen === 'home' || roundOver;
  const noSpeed = setup || screen === 'home' || roundOver || (screen === 'match' && matchOver);
  // Live fights are 1x only (ADR 0053): a line takes the toggle's place.
  speedRoot.hidden = online.footLine(screen === 'online', noSpeed);
  series.setVisible(screen === 'series');
  online.setVisible(screen);
  hud.setSeriesMode(
    seriesStage.onScreen() && seriesStage.playing(),
    screen === 'online' ? online.sides() : undefined,
  );
  // A series screen's title names its length (ADR 0048); its setup, its opponent (ADR 0055).
  const params = new URLSearchParams(window.location.search);
  const botSetup = screenKeyOf(parseRoute(params, BALL_LOOKUP, false)) === 'series-rules';
  document.title = screenTitle(screen, readMode(params.get('mode')), undefined, botSetup);
}

navigation.onChange(showCurrentRoute);

// Something is on the arena from the first frame: the link's match (its URL corrected if an id was
// invalid), or a match behind a setup screen, which keeps its own URL; home puts on its demo.
showCurrentRoute(initialRoute);
// The first screen is laid out: the stage shows in one frame, in the font (ADR 0087). A link to an
// online screen or the Balls manual is laid out once its code has come (or failed): never a blank
// screen, never a screen whose content lands after it shows.
afterReady(readyFor(initialRoute.screen), () => {
  showWhenLaidOut(window, stage, arena.fit);
});

import { chronoDesign } from './chrono.ts';
import { infernoDesign } from './inferno.ts';
import { titanDesign } from './titan.ts';
import { archerDesign } from './archer.ts';
import { berserkerDesign } from './berserker.ts';
import { brawlerDesign } from './brawler.ts';
import { frostDesign } from './frost.ts';
import { ghostDesign } from './ghost.ts';
import { magnetDesign } from './magnet.ts';
import { necromancerDesign } from './necromancer.ts';
import { quakeDesign } from './quake.ts';
import { sniperDesign } from './sniper.ts';
import { speedsterDesign } from './speedster.ts';
import { stormDesign } from './storm.ts';
import { thornsDesign } from './thorns.ts';
import type { BallDesign } from './types.ts';
import { vampireDesign } from './vampire.ts';
import { venomDesign } from './venom.ts';
import { boomerangDesign } from './boomerang.ts';
import { bomberDesign } from './bomber.ts';
import { spartanDesign } from './spartan.ts';
import { bloomDesign } from './bloom.ts';
import { hexDesign } from './hex.ts';
import { spiderDesign } from './spider.ts';
import { batteryDesign } from './battery.ts';
import { slimeDesign } from './slime.ts';
import { balloonDesign } from './balloon.ts';
import { bansheeDesign } from './banshee.ts';
import { krakenDesign } from './kraken.ts';
import { mirageDesign } from './mirage.ts';
import { jousterDesign } from './jouster.ts';
import { hunterDesign } from './hunter.ts';
import { tortoiseDesign } from './tortoise.ts';
import { raDesign } from './ra.ts';
import { poseidonDesign } from './poseidon.ts';
import { hydraDesign } from './hydra.ts';
import { scorpionDesign } from './balls4/scorpion.ts';
import { golemDesign } from './balls4/golem.ts';
import { moleDesign } from './balls4/mole.ts';
import { pirateDesign } from './balls4/pirate.ts';
import { tricksterDesign } from './balls4/trickster.ts';

/**
 * How each kind of ball looks, keyed by definition id. A ball without an entry is drawn as a
 * plain disc in its colour. Add a new ball's design here.
 */
export const BALL_DESIGNS: ReadonlyMap<string, BallDesign> = new Map([
  ['brawler', brawlerDesign],
  ['speedster', speedsterDesign],
  ['vampire', vampireDesign],
  ['archer', archerDesign],
  ['storm', stormDesign],
  ['frost', frostDesign],
  ['thorns', thornsDesign],
  ['venom', venomDesign],
  ['berserker', berserkerDesign],
  ['sniper', sniperDesign],
  ['quake', quakeDesign],
  ['magnet', magnetDesign],
  ['ghost', ghostDesign],
  ['necromancer', necromancerDesign],
  ['chrono', chronoDesign],
  ['titan', titanDesign],
  ['inferno', infernoDesign],
  ['boomerang', boomerangDesign],
  ['bomber', bomberDesign],
  ['spartan', spartanDesign],
  ['bloom', bloomDesign],
  ['hex', hexDesign],
  ['spider', spiderDesign],
  ['battery', batteryDesign],
  ['slime', slimeDesign],
  ['balloon', balloonDesign],
  ['banshee', bansheeDesign],
  ['kraken', krakenDesign],
  ['mirage', mirageDesign],
  ['jouster', jousterDesign],
  ['hunter', hunterDesign],
  ['tortoise', tortoiseDesign],
  ['ra', raDesign],
  ['poseidon', poseidonDesign],
  ['hydra', hydraDesign],
  ['scorpion', scorpionDesign],
  ['golem', golemDesign],
  ['mole', moleDesign],
  ['pirate', pirateDesign],
  ['trickster', tricksterDesign],
]);

import { indexDefinitions } from '../definitions.ts';
import type { BallDefinition } from '../types.ts';
import { archer } from './archer.ts';
import { berserker } from './berserker.ts';
import { brawler } from './brawler.ts';
import { frost } from './frost.ts';
import { quake } from './quake.ts';
import { sniper } from './sniper.ts';
import { speedster } from './speedster.ts';
import { storm } from './storm.ts';
import { thorns } from './thorns.ts';
import { vampire } from './vampire.ts';
import { venom } from './venom.ts';
import { magnet } from './magnet.ts';
import { ghost } from './ghost.ts';
import { necromancer } from './necromancer.ts';
import { chrono } from './chrono.ts';
import { titan } from './titan.ts';
import { inferno } from './inferno.ts';
import { boomerang } from './boomerang.ts';
import { bomber } from './bomber.ts';
import { spartan } from './spartan.ts';
import { bloom } from './bloom.ts';
import { hex } from './hex.ts';
import { spider } from './spider.ts';
import { battery } from './battery.ts';
import { slime } from './slime.ts';
import { balloon } from './balloon.ts';
import { banshee } from './banshee.ts';
import { kraken } from './kraken.ts';
import { mirage } from './mirage.ts';
import { jouster } from './jouster.ts';
import { hunter } from './hunter.ts';
import { tortoise } from './tortoise.ts';
import { ra } from './ra.ts';
import { poseidon } from './poseidon.ts';
import { hydra } from './hydra.ts';
import { scorpion } from './scorpion.ts';
import { golem } from './golem.ts';
import { mole } from './mole.ts';
import { pirate } from './pirate.ts';
import { trickster } from './trickster.ts';

/** Every playable ball, in picker order. Add a new ball's file here. */
export const BALLS: readonly BallDefinition[] = [
  brawler,
  speedster,
  vampire,
  archer,
  storm,
  frost,
  thorns,
  scorpion,
  venom,
  berserker,
  sniper,
  hunter,
  quake,
  magnet,
  ghost,
  mole,
  necromancer,
  chrono,
  titan,
  tortoise,
  golem,
  inferno,
  ra,
  boomerang,
  bomber,
  spartan,
  pirate,
  bloom,
  hex,
  spider,
  battery,
  slime,
  hydra,
  balloon,
  banshee,
  kraken,
  poseidon,
  mirage,
  trickster,
  jouster,
];

export const BALL_LOOKUP = indexDefinitions(BALLS);

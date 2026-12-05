// Every counter-map pair's reason (ADR 0098), keyed "x|y" as the pair is in the map: a chunk of
// its own, asked for once the page has shown (../reasons.ts), never in the first script.
import { BALLOON_REASONS } from './reasons-balloon.ts';
import { BANSHEE_REASONS } from './reasons-banshee.ts';
import { BATCH_THREE_REASONS } from './reasons-batch-3.ts';
import { BATCH_FOUR_REASONS } from './reasons-batch-4.ts';
import { BATCH_FIVE_REASONS } from './reasons-batch-5.ts';
import { BATTERY_REASONS } from './reasons-battery.ts';
import { FIRST_REASONS } from './reasons-first.ts';
import { GHOST_REASONS } from './reasons-ghost.ts';
import { GOLEM_REASONS } from './reasons-golem.ts';
import { HEX_REASONS } from './reasons-hex.ts';
import { HIT_KIND_CHRONO_REASONS } from './reasons-hit-kinds-chrono.ts';
import { HIT_KIND_GHOST_BLOOM_VENOM_REASONS } from './reasons-hit-kinds-ghost-bloom-venom.ts';
import { HUNTER_REASONS } from './reasons-hunter.ts';
import { HYDRA_REASONS } from './reasons-hydra.ts';
import { JOUSTER_REASONS } from './reasons-jouster.ts';
import { KRAKEN_REASONS } from './reasons-kraken.ts';
import { MIRAGE_REASONS } from './reasons-mirage.ts';
import { MOLE_REASONS } from './reasons-mole.ts';
import { PIRATE_REASONS } from './reasons-pirate.ts';
import { POSEIDON_REASONS } from './reasons-poseidon.ts';
import { RA_REASONS } from './reasons-ra.ts';
import { RULES_OUT_ARCHER_SNIPER_REASONS } from './reasons-rules-out-archer-sniper.ts';
import { RULES_OUT_BERSERKER_VAMPIRE_REASONS } from './reasons-rules-out-berserker-vampire.ts';
import { RULES_OUT_BOOMERANG_REASONS } from './reasons-rules-out-boomerang.ts';
import { RULES_OUT_STORM_QUAKE_REASONS } from './reasons-rules-out-storm-quake.ts';
import { SCORPION_REASONS } from './reasons-scorpion.ts';
import { SLIME_REASONS } from './reasons-slime.ts';
import { SPARTAN_REASONS } from './reasons-spartan.ts';
import { SPIDER_REASONS } from './reasons-spider.ts';
import { TORTOISE_REASONS } from './reasons-tortoise.ts';
import { TRICKSTER_REASONS } from './reasons-trickster.ts';

export const COUNTER_REASONS: Readonly<Record<string, string>> = {
  ...BALLOON_REASONS,
  ...BANSHEE_REASONS,
  ...BATCH_THREE_REASONS,
  ...BATCH_FOUR_REASONS,
  ...BATCH_FIVE_REASONS,
  ...BATTERY_REASONS,
  ...FIRST_REASONS,
  ...GHOST_REASONS,
  ...GOLEM_REASONS,
  ...HEX_REASONS,
  ...HIT_KIND_CHRONO_REASONS,
  ...HIT_KIND_GHOST_BLOOM_VENOM_REASONS,
  ...HUNTER_REASONS,
  ...HYDRA_REASONS,
  ...JOUSTER_REASONS,
  ...KRAKEN_REASONS,
  ...MIRAGE_REASONS,
  ...MOLE_REASONS,
  ...PIRATE_REASONS,
  ...POSEIDON_REASONS,
  ...RA_REASONS,
  ...RULES_OUT_ARCHER_SNIPER_REASONS,
  ...RULES_OUT_BERSERKER_VAMPIRE_REASONS,
  ...RULES_OUT_BOOMERANG_REASONS,
  ...RULES_OUT_STORM_QUAKE_REASONS,
  ...SCORPION_REASONS,
  ...SLIME_REASONS,
  ...SPARTAN_REASONS,
  ...SPIDER_REASONS,
  ...TORTOISE_REASONS,
  ...TRICKSTER_REASONS,
};
